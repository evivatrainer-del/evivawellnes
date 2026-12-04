// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Indique um amigo: leitura/gravação no servidor (service_role).
// Sem a migração: leitura volta vazia com migracao=false e a gravação devolve
// erro claro — a página e o admin avisam em vez de quebrar.

import { supa } from "@/modulos/ponte";
import { chaveTelefone, CONFIG_INDICACAO_PADRAO, distribuirPresentes, interesseDaIndicacao, lerConfigIndicacao, observacaoDaIndicacao, ORIGEM_INDICACAO, type AmigoValido, type ConfigIndicacao } from "./logica";

export const ERRO_MIGRACAO = "Falta rodar o SQL do módulo Indicações no Supabase (src/modulos/indicacoes/sql/001-indicacoes.sql).";
const semTabela = (m: string) => /does not exist|schema cache|could not find/i.test(m);

export type Indicacao = {
  id: string;
  indicador_id: string;
  nome: string;
  telefone: string;
  sobre: string;
  lead_id: string | null;
  valida: boolean;
  avisado_em: string | null;
  criado_em: string;
};

// As tabelas do módulo existem no Supabase deste site? (SQL 001 colado)
export async function moduloNoAr(): Promise<boolean> {
  try {
    // leitura normal de propósito: a consulta só-cabeçalho (head) volta SEM
    // erro com a tabela inexistente, e o botão aparecia antes do SQL colado
    const { error } = await supa().from("indicacoes").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}

export async function lerConfigIndicacaoDb(): Promise<ConfigIndicacao> {
  try {
    const { data, error } = await supa().from("ajustes").select("valor").eq("chave", "indicacao_presente").maybeSingle();
    if (error || !data) return { ...CONFIG_INDICACAO_PADRAO };
    return lerConfigIndicacao((data as { valor?: unknown }).valor);
  } catch {
    return { ...CONFIG_INDICACAO_PADRAO };
  }
}

export async function gravarConfigIndicacao(c: ConfigIndicacao): Promise<{ erro?: string }> {
  const { error } = await supa().from("ajustes").upsert({ chave: "indicacao_presente", valor: c, atualizado_em: new Date().toISOString() }, { onConflict: "chave" });
  if (!error) return {};
  return { erro: semTabela(error.message) ? ERRO_MIGRACAO : "Não consegui salvar." };
}

export async function indicacoesDoUsuario(userId: string): Promise<{ lista: Indicacao[]; entregues: number; migracao: boolean }> {
  try {
    const [a, b] = await Promise.all([
      supa().from("indicacoes").select("*").eq("indicador_id", userId).order("criado_em", { ascending: false }),
      supa().from("indicacao_presentes").select("entregues").eq("user_id", userId).maybeSingle(),
    ]);
    if (a.error) return { lista: [], entregues: 0, migracao: !semTabela(a.error.message) };
    return { lista: (a.data ?? []) as Indicacao[], entregues: Number((b.data as { entregues?: number } | null)?.entregues ?? 0), migracao: true };
  } catch {
    return { lista: [], entregues: 0, migracao: true };
  }
}

// Telefones que já existem: leads do CRM e alunos do Clube (por chave de telefone).
async function telefonesConhecidos(): Promise<Set<string>> {
  const out = new Set<string>();
  const db = supa();
  for (let de = 0; de < 20_000; de += 1000) {
    const { data, error } = await db.from("leads").select("telefone").range(de, de + 999);
    if (error || !data?.length) break;
    data.forEach((l) => out.add(chaveTelefone(String(l.telefone ?? ""))));
    if (data.length < 1000) break;
  }
  for (let de = 0; de < 20_000; de += 1000) {
    const { data, error } = await db.from("users").select("whatsapp").range(de, de + 999);
    if (error || !data?.length) break;
    data.forEach((u) => out.add(chaveTelefone(String(u.whatsapp ?? ""))));
    if (data.length < 1000) break;
  }
  out.delete("");
  return out;
}

// Grava os amigos: cada um NOVO vira lead no CRM (origem "indicacao", com quem
// indicou e o "sobre" na observação). Quem já estava no CRM / já é aluno entra
// como indicação não-válida (não conta para o presente e não duplica o lead).
// Amigo que o próprio aluno já tinha indicado antes é pulado.
export async function registrarIndicacoes(indicador: { id: string; nome: string }, amigos: AmigoValido[]): Promise<{ erro?: string; novas?: Indicacao[] }> {
  const db = supa();
  const ja = await indicacoesDoUsuario(indicador.id);
  if (!ja.migracao) return { erro: ERRO_MIGRACAO };
  const minhas = new Set(ja.lista.map((i) => chaveTelefone(i.telefone)));
  const conhecidos = await telefonesConhecidos();
  const novas: Indicacao[] = [];
  for (const a of amigos) {
    const k = chaveTelefone(a.telefone);
    if (minhas.has(k)) continue;
    const valida = !conhecidos.has(k);
    let lead_id: string | null = null;
    if (valida) {
      const { data } = await db
        .from("leads")
        .insert({ nome: a.nome, telefone: a.telefone, email: "", interesse: interesseDaIndicacao(indicador.nome), origem: ORIGEM_INDICACAO, observacao: observacaoDaIndicacao(indicador.nome, a.sobre) })
        .select("id")
        .single();
      lead_id = (data as { id?: string } | null)?.id ?? null;
      conhecidos.add(k);
    }
    const { data: ind, error } = await db
      .from("indicacoes")
      .insert({ indicador_id: indicador.id, nome: a.nome, telefone: a.telefone, sobre: a.sobre, lead_id, valida })
      .select("*")
      .single();
    if (error) {
      if (semTabela(error.message)) return { erro: ERRO_MIGRACAO };
      continue;
    }
    novas.push(ind as Indicacao);
    minhas.add(k);
  }
  return { novas };
}

export async function marcarAvisado(userId: string, id: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await supa().from("indicacoes").update({ avisado_em: new Date().toISOString() }).eq("id", id).eq("indicador_id", userId).is("avisado_em", null);
}

export type LinhaAdminIndicacao = {
  user_id: string;
  nome: string;
  whatsapp: string;
  indicacoes: Indicacao[];
  entregues: number;
  leadStatus: Record<string, string>;
};

export async function resumoIndicacoesAdmin(): Promise<{ linhas: LinhaAdminIndicacao[]; migracao: boolean }> {
  try {
    const db = supa();
    const { data, error } = await db.from("indicacoes").select("*").order("criado_em", { ascending: false }).limit(2000);
    if (error) return { linhas: [], migracao: !semTabela(error.message) };
    const lista = (data ?? []) as Indicacao[];
    if (!lista.length) return { linhas: [], migracao: true };
    const ids = [...new Set(lista.map((i) => i.indicador_id))];
    const leadIds = lista.map((i) => i.lead_id).filter(Boolean) as string[];
    const [us, ent, lds] = await Promise.all([
      db.from("users").select("id, nome, whatsapp").in("id", ids),
      db.from("indicacao_presentes").select("user_id, entregues").in("user_id", ids),
      leadIds.length ? db.from("leads").select("id, status").in("id", leadIds) : Promise.resolve({ data: [] as { id: string; status: string }[] }),
    ]);
    const nomes = new Map((us.data ?? []).map((u) => [u.id as string, u as { nome: string; whatsapp: string }]));
    const entregues = new Map((ent.data ?? []).map((e) => [e.user_id as string, Number(e.entregues ?? 0)]));
    const leadStatus = Object.fromEntries(((lds.data ?? []) as { id: string; status: string }[]).map((l) => [l.id, l.status || "novo"]));
    const linhas = ids.map((id) => ({
      user_id: id,
      nome: nomes.get(id)?.nome ?? "(aluno removido)",
      whatsapp: nomes.get(id)?.whatsapp ?? "",
      indicacoes: lista.filter((i) => i.indicador_id === id),
      entregues: entregues.get(id) ?? 0,
      leadStatus,
    }));
    return { linhas, migracao: true };
  } catch {
    return { linhas: [], migracao: true };
  }
}

export async function ajustarEntregues(userId: string, delta: 1 | -1): Promise<{ erro?: string }> {
  const db = supa();
  const { data, error } = await db.from("indicacao_presentes").select("entregues").eq("user_id", userId).maybeSingle();
  if (error) return { erro: semTabela(error.message) ? ERRO_MIGRACAO : "Não consegui salvar." };
  const atual = Number((data as { entregues?: number } | null)?.entregues ?? 0);
  const novo = Math.max(0, atual + delta);
  const { error: e2 } = await db.from("indicacao_presentes").upsert({ user_id: userId, entregues: novo, atualizado_em: new Date().toISOString() }, { onConflict: "user_id" });
  return e2 ? { erro: "Não consegui salvar." } : {};
}

// Estoque de brindes: distribuição da academia inteira (quem liberou primeiro).
export async function distribuicaoDePresentes(cfg: ConfigIndicacao) {
  try {
    const { data, error } = await supa().from("indicacoes").select("indicador_id, valida, avisado_em").eq("valida", true).not("avisado_em", "is", null).limit(5000);
    if (error) return distribuirPresentes([], cfg.a_cada, cfg.estoque);
    return distribuirPresentes((data ?? []) as { indicador_id: string; valida: boolean; avisado_em: string | null }[], cfg.a_cada, cfg.estoque);
  } catch {
    return distribuirPresentes([], cfg.a_cada, cfg.estoque);
  }
}
