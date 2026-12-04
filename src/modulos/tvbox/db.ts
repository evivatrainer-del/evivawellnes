// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// TV Box e aula completa do dia no banco (migração 28). Só servidor
// (service_role). Sem a migração:
// - ler a aula cai no treino do dia antigo (um bloco só) e avisa;
// - salvar a semana grava só o WOD principal de cada dia (colunas antigas) e avisa;
// - resultado e TV devolvem ERRO_MIGRACAO_28.

import { supa } from "@/modulos/ponte";

type User = { id: string };
import { hojeBrt } from "./grade";
import { checkinDoTreino } from "@/modulos/ponte";
import { diasEntre, duracaoDeTexto, semMigracao24, validarAtividade } from "./atividade";
import { aulaDoLegado, legadoDaAula, sanitizarAula, wodPrincipal, type Aula, type BlocoAula } from "./aula";
import { registroParaResultado, type RegistroDia } from "./juntar";
import { fmtResultado, lerResultado, tipoResultadoDoBloco, validarResultado, type EntradaResultado, type Resultado } from "./resultado";
import { aplicarAcao, estadoDaLinha, TELA_PRINCIPAL, type EstadoTv } from "./timer";
import { LETREIRO_PADRAO, lerConfigLetreiro, TELA_LETREIRO, type ConfigLetreiro, type EventoLetreiro } from "./letreiro";

export const ERRO_MIGRACAO_28 = "Falta rodar o SQL do módulo TV Box no Supabase (src/modulos/tvbox/sql/001-tvbox.sql)";

// Registro de treino do aluno (tabela `atividades`). Só o que a TV Box usa.
export type Atividade = {
  id: string;
  user_id: string;
  data: string;
  tipo: string;
  origem: string;
  titulo: string | null;
  duracao_s: number | null;
  distancia_m: number | null;
  kcal: number | null;
  fc_max: number | null;
  fc_media: number | null;
  obs: string | null;
  prova_id?: string | null;
  atleta_id?: string | null;
  criado_em: string;
};

export function semMigracao28(msg: string | null | undefined): boolean {
  return !!msg && /aula|resultado|tvbox_estado/i.test(msg) && /does not exist|schema cache|could not find/i.test(msg);
}

const DIA = 86_400_000;
export const somarDias = (data: string, n: number) => new Date(Date.parse(`${data}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
// segunda-feira da semana da data
export function segundaDa(data: string): string {
  const dow = new Date(`${data}T12:00:00Z`).getUTCDay();
  return somarDias(data, dow === 0 ? -6 : 1 - dow);
}

export type DiaPostado = { data: string; titulo: string; aula: Aula | null; completo: boolean };

type Linha = Record<string, unknown>;

function aulaDaLinha(l: Linha): { aula: Aula | null; completo: boolean } {
  const completa = sanitizarAula(l.aula);
  if (completa) return { aula: completa, completo: true };
  const blocos = Array.isArray(l.blocos) ? (l.blocos as { nome: string }[]) : [];
  const f = String(l.formato ?? "fortime");
  return {
    aula: aulaDoLegado({ titulo: String(l.titulo ?? ""), formato: f === "amrap" || f === "hyrox" ? f : "fortime", blocos, time_cap_s: typeof l.time_cap_s === "number" ? l.time_cap_s : null, obs: (l.obs as string | null) ?? null }),
    completo: false,
  };
}

// A migração 28 rodou? (as duas coisas que ela cria)
export async function temMigracao28(): Promise<boolean> {
  try {
    const db = supa();
    const [a, b] = await Promise.all([db.from("treino_do_dia").select("aula").limit(1), db.from("tvbox_estado").select("tela").limit(1)]);
    return !a.error && !b.error;
  } catch {
    return false;
  }
}

// Aula de uma data. `migracao24=false`: nem o treino do dia existe ainda.
export async function aulaDoDia(data: string): Promise<{ dia: DiaPostado | null; migracao24: boolean }> {
  try {
    const { data: l, error } = await supa().from("treino_do_dia").select("*").eq("data", data).maybeSingle();
    if (error) return { dia: null, migracao24: !semMigracao24(error.message) };
    if (!l) return { dia: null, migracao24: true };
    return { dia: { data, titulo: String(l.titulo ?? ""), ...aulaDaLinha(l as Linha) }, migracao24: true };
  } catch {
    return { dia: null, migracao24: false };
  }
}

// Dias postados num intervalo (inclusive), na ordem
export async function diasPostados(de: string, ate: string): Promise<DiaPostado[]> {
  try {
    const { data, error } = await supa().from("treino_do_dia").select("*").gte("data", de).lte("data", ate).order("data");
    if (error) return [];
    return (data ?? []).map((l) => ({ data: String(l.data), titulo: String(l.titulo ?? ""), ...aulaDaLinha(l as Linha) }));
  } catch {
    return [];
  }
}

export type ResultadoSemana = { ok: true; salvos: string[]; semAula: boolean } | { ok: false; erro: string };

// Grava os dias da semana colada. Data aceita: de 7 dias atrás (corrigir a
// semana corrente) a 120 dias à frente. Cada dia: aula completa + WOD
// principal nas colunas antigas.
export async function salvarSemana(user: Pick<User, "id">, entrada: unknown): Promise<ResultadoSemana> {
  const hoje = hojeBrt();
  const lista = Array.isArray(entrada) ? entrada.slice(0, 14) : [];
  const linhas: Record<string, unknown>[] = [];
  for (const x of lista) {
    const d = x as { data?: unknown; aula?: unknown };
    const data = String(d?.data ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(`${data}T00:00:00Z`))) return { ok: false, erro: `Data inválida: ${data || "(vazia)"}.` };
    const dif = diasEntre(data, hoje);
    if (dif < -7) return { ok: false, erro: `${data.split("-").reverse().join("/")} já passou há mais de uma semana.` };
    if (dif > 120) return { ok: false, erro: `${data.split("-").reverse().join("/")} está longe demais (até 120 dias).` };
    const aula = sanitizarAula(d.aula);
    if (!aula) return { ok: false, erro: `O dia ${data.split("-").reverse().join("/")} ficou sem nenhum bloco.` };
    linhas.push({ data, ...legadoDaAula(aula), aula, criado_por: user.id, atualizado_em: new Date().toISOString() });
  }
  if (linhas.length === 0) return { ok: false, erro: "Nenhum dia para salvar: cole a semana com as datas (dd/mm/aaaa)." };
  const db = supa();
  const { error } = await db.from("treino_do_dia").upsert(linhas, { onConflict: "data" });
  if (!error) return { ok: true, salvos: linhas.map((l) => String(l.data)), semAula: false };
  if (semMigracao28(error.message)) {
    // sem a coluna nova: grava o WOD principal (Treino do dia / Fazer sozinho seguem funcionando)
    const { error: e2 } = await db.from("treino_do_dia").upsert(
      linhas.map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== "aula"))),
      { onConflict: "data" },
    );
    if (!e2) return { ok: true, salvos: linhas.map((l) => String(l.data)), semAula: true };
    return { ok: false, erro: semMigracao24(e2.message) ? ERRO_MIGRACAO_28 : "Não consegui salvar a semana." };
  }
  return { ok: false, erro: semMigracao24(error.message) ? ERRO_MIGRACAO_28 : "Não consegui salvar a semana." };
}

// ---------- resultados do aluno ----------

export type ResultadoPostado = { id: string; user_id: string; nome: string; data: string; resultado: Resultado; criado_em: string; prova_id?: string | null };

const RESULTADO_SEL = "id, user_id, data, titulo, resultado, criado_em, prova_id";

// Registro do dia do aluno (treino do dia: com resultado ou pós-treino do solo)
export type RegistroDoDia = RegistroDia & Atividade & { resultado: Resultado | null };

// Atividades do treino do dia de um aluno numa data (base da junção, juntar.ts)
export async function registrosDoDia(userId: string, data: string): Promise<RegistroDoDia[]> {
  try {
    const { data: ls, error } = await supa().from("atividades").select("*").eq("user_id", userId).eq("data", data).order("criado_em");
    if (error) return [];
    return (ls ?? []).map((l) => ({ ...(l as Atividade), resultado: lerResultado((l as Linha).resultado) })) as RegistroDoDia[];
  } catch {
    return [];
  }
}

export async function meusResultados(userId: string, data: string): Promise<{ lista: ResultadoPostado[]; migracao: boolean }> {
  try {
    const { data: ls, error } = await supa().from("atividades").select(RESULTADO_SEL).eq("user_id", userId).eq("data", data).not("resultado", "is", null).order("criado_em");
    if (error) return { lista: [], migracao: !semMigracao28(error.message) && !semMigracao24(error.message) };
    return { lista: (ls ?? []).flatMap((l) => paraPostado(l as Linha, "")), migracao: true };
  } catch {
    return { lista: [], migracao: false };
  }
}

function paraPostado(l: Linha, nome: string): ResultadoPostado[] {
  const r = lerResultado(l.resultado);
  return r ? [{ id: String(l.id), user_id: String(l.user_id), nome, data: String(l.data), resultado: r, criado_em: String(l.criado_em ?? ""), prova_id: (l.prova_id as string | null) ?? null }] : [];
}

// Todos os resultados postados de um dia, com o nome de cada um
export async function resultadosDoDia(data: string): Promise<{ lista: ResultadoPostado[]; migracao: boolean }> {
  try {
    const db = supa();
    const { data: ls, error } = await db.from("atividades").select(RESULTADO_SEL).eq("data", data).not("resultado", "is", null).order("criado_em").limit(1000);
    if (error) return { lista: [], migracao: false };
    const ids = [...new Set((ls ?? []).map((l) => String(l.user_id)))];
    const nomes = new Map<string, string>();
    if (ids.length) {
      const { data: us } = await db.from("users").select("id, nome").in("id", ids);
      for (const u of us ?? []) nomes.set(String(u.id), String(u.nome ?? ""));
    }
    return { lista: (ls ?? []).flatMap((l) => paraPostado(l as Linha, nomes.get(String(l.user_id)) ?? "Atleta")), migracao: true };
  } catch {
    return { lista: [], migracao: false };
  }
}

export type ResultadoPostar = { ok: true; id: string; checkinCriado: boolean } | { ok: false; erro: string };

export type EntradaPostar = EntradaResultado & { duracao?: unknown; kcal?: unknown; fc_max?: unknown; fc_media?: unknown };

// Posta (ou atualiza) o resultado do aluno, junto com duração, calorias e FC
// do relógio (opcionais). Um registro por bloco por dia e, no WOD principal,
// o mesmo registro do "Fazer sozinho" (regra em juntar.ts). Vira atividade do
// dia (origem treino_do_dia) e dispara o check-in automático (1 por dia).
export async function postarResultado(user: Pick<User, "id">, data: string, entrada: EntradaPostar): Promise<ResultadoPostar> {
  const { dia } = await aulaDoDia(data);
  if (!dia?.aula) return { ok: false, erro: "Não há treino postado nesse dia." };
  const bloco = dia.aula.blocos.find((b) => b.id === String(entrada.bloco ?? ""));
  if (!bloco) return { ok: false, erro: "Bloco não encontrado no treino do dia." };
  const tipo = tipoResultadoDoBloco(bloco);
  const cap = bloco.timer?.tipo === "fortime" ? bloco.timer.duracao_s : null;
  const v = validarResultado({ ...entrada, tipo, bloco_titulo: bloco.titulo }, cap);
  if (!v.ok) return v;
  const titulo = `${bloco.titulo} · ${fmtResultado(v.valor)}`.slice(0, 120);
  // duração: a que o aluno digitou (h:mm); sem ela, o tempo do For Time ou o
  // cap para quem ficou no cap; AMRAP/força sem duração digitada ficam sem
  const dig = duracaoDeTexto(entrada.duracao);
  if (dig != null && Number.isNaN(dig)) return { ok: false, erro: "Duração: use h:mm (ex.: 0:45)." };
  const duracao_s = dig ?? v.valor.tempo_s ?? (v.valor.no_cap ? cap : null);
  const a = validarAtividade({ tipo: "treino", origem: "treino_do_dia", data, titulo, duracao_s, kcal: entrada.kcal, fc_max: entrada.fc_max, fc_media: entrada.fc_media }, hojeBrt());
  if (!a.ok) return a;
  const relogio = { duracao_s: a.valor.duracao_s, kcal: a.valor.kcal, fc_max: a.valor.fc_max, fc_media: a.valor.fc_media };
  const db = supa();
  try {
    const { data: ls, error: e0 } = await db.from("atividades").select("id, origem, atleta_id, prova_id, resultado").eq("user_id", user.id).eq("data", data);
    if (e0) throw e0;
    const lista: RegistroDia[] = (ls ?? []).map((l) => ({ id: String(l.id), origem: String(l.origem ?? ""), atleta_id: (l.atleta_id as string | null) ?? null, prova_id: (l.prova_id as string | null) ?? null, resultado: lerResultado(l.resultado) }));
    const ja = registroParaResultado(lista, bloco.id, wodPrincipal(dia.aula)?.id ?? null);
    let salvo: Atividade;
    if (ja) {
      const { data: up, error } = await db.from("atividades").update({ titulo, resultado: v.valor, origem: "treino_do_dia", ...relogio }).eq("id", ja.id).eq("user_id", user.id).select("*").single();
      if (error) throw error;
      salvo = up as Atividade;
      await db.from("checkins").update({ titulo }).eq("atividade_id", salvo.id).eq("user_id", user.id).is("challenge_id", null);
    } else {
      const { data: ins, error } = await db.from("atividades").insert({ ...a.valor, user_id: user.id, resultado: v.valor }).select("*").single();
      if (error) throw error;
      salvo = ins as Atividade;
    }
    // check-in de presença: cada site decide (ponte); sem check-in, false
    const checkinCriado = await checkinDoTreino(user.id, salvo).catch(() => false);
    return { ok: true, id: salvo.id, checkinCriado };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
    if (semMigracao28(msg)) return { ok: false, erro: ERRO_MIGRACAO_28 };
    if (semMigracao24(msg)) return { ok: false, erro: ERRO_MIGRACAO_28 };
    return { ok: false, erro: "Não consegui salvar o resultado. Tenta de novo." };
  }
}

// Apagar: o mesmo caminho do registro livre (o check-in de presença acompanha)
export async function apagarResultado(user: Pick<User, "id">, id: string): Promise<{ erro?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { erro: "Registro inválido." };
  const db = supa();
  const { data } = await db.from("atividades").select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!data) return { erro: "Registro não encontrado." };
  // check-in de presença que nasceu deste registro (onde existir) sai junto
  await db.from("checkins").delete().eq("atividade_id", id).eq("user_id", user.id).is("challenge_id", null);
  const { error } = await db.from("atividades").delete().eq("id", id).eq("user_id", user.id);
  return error ? { erro: "Não consegui apagar. Tenta de novo." } : {};
}

export type { BlocoAula };

// ---------- estado da TV ----------

export async function lerEstadoTv(tela: string): Promise<{ estado: EstadoTv; migracao: boolean }> {
  try {
    const { data, error } = await supa().from("tvbox_estado").select("*").eq("tela", tela).maybeSingle();
    if (error) return { estado: estadoDaLinha(null, tela), migracao: false };
    return { estado: estadoDaLinha(data as Linha | null, tela), migracao: true };
  } catch {
    return { estado: estadoDaLinha(null, tela), migracao: false };
  }
}

// Coach editou dias já postados (no meio do dia, entre uma turma e outra): a TV
// de verdade que estiver mostrando um desses dias troca o conteúdo na hora,
// sem perder a parte nem o relógio.
export async function atualizarTvComDias(datas: string[]): Promise<void> {
  const { estado, migracao } = await lerEstadoTv(TELA_PRINCIPAL);
  if (!migracao || !estado.data || !datas.includes(estado.data)) return;
  const { dia } = await aulaDoDia(estado.data);
  if (!dia?.aula) return;
  const novo = aplicarAcao(estado, { tipo: "atualizar_aula", data: estado.data, aula: dia.aula }, Date.now());
  if (novo !== estado) await gravarEstadoTv(novo);
}

export async function gravarEstadoTv(e: EstadoTv): Promise<{ erro?: string }> {
  const { error } = await supa()
    .from("tvbox_estado")
    .upsert({ tela: e.tela, data: e.data, modalidade: e.modalidade, horario: e.horario, parte: e.parte, livre: e.livre, corrida: e.corrida, aula: e.aula, atualizado_em: e.atualizado_em ?? new Date().toISOString() }, { onConflict: "tela" });
  if (!error) return {};
  return { erro: semMigracao28(error.message) ? ERRO_MIGRACAO_28 : "Não consegui atualizar a TV." };
}

// ---- Letreiro da TV (lib/tvbox/letreiro.ts) ----

// Config do letreiro (avisos do admin). Sem a migração 28 ou sem a linha: padrão.
export async function lerLetreiro(): Promise<ConfigLetreiro> {
  try {
    const { data, error } = await supa().from("tvbox_estado").select("aula").eq("tela", TELA_LETREIRO).maybeSingle();
    if (error || !data) return { ...LETREIRO_PADRAO };
    return lerConfigLetreiro((data as { aula?: unknown }).aula);
  } catch {
    return { ...LETREIRO_PADRAO };
  }
}

export async function gravarLetreiro(cfg: ConfigLetreiro): Promise<{ erro?: string }> {
  const { error } = await supa()
    .from("tvbox_estado")
    .upsert({ tela: TELA_LETREIRO, aula: { letreiro: cfg }, atualizado_em: new Date().toISOString() }, { onConflict: "tela" });
  if (!error) return {};
  return { erro: semMigracao28(error.message) ? ERRO_MIGRACAO_28 : "Não consegui salvar o letreiro." };
}

// Eventos de verdade (evento ATHX/HYROX e prova oficial) de hoje em diante,
// para o letreiro. Prova do Clube (treino de aluno) e TESTE ficam de fora.
export async function proximosEventosLetreiro(hoje: string): Promise<EventoLetreiro[]> {
  try {
    const { data, error } = await supa().from("race_provas").select("nome, data, tipo").gte("data", hoje).in("tipo", ["evento", "oficial"]).order("data").limit(10);
    if (error) return [];
    return ((data ?? []) as { nome: string; data: string }[]).filter((e) => !/^TESTE/i.test(e.nome)).map((e) => ({ nome: e.nome, data: String(e.data).slice(0, 10) }));
  } catch {
    return [];
  }
}
