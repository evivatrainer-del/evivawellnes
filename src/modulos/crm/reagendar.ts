// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
//
// Reagendar aula experimental no CRM (pedido do Bruno, 11/11/2026): quem
// marcou e não foi não vira coluna nova. O card ganha a DATA NOVA no
// `interesse` (no mesmo formato do site: o aviso do grupo do CorePV e o
// painel do coach leem a data daí), volta para Confirmado, a observação ganha
// uma linha do que aconteceu e o card mostra "2ª tentativa", "3ª"... Na 2ª
// falta o CRM sugere Perdido (não move sozinho). Puro: servidor, tela e testes.
//
// A GRADE é de cada academia e chega pela ponte (`GRADE_EXPERIMENTAL`), em
// formato serializável (vai para o navegador como prop):
//   { modalidades: [{ nome, apelidos?, dias: { "1": ["06:00", ...], "6": [] } }],
//     especiais?: [{ modalidade, dia, aviso, sufixo, whats }] }
// Dia da semana 0 = domingo … 6 = sábado. Lista vazia = horário livre
// (só o dia). `especiais` = regra de um dia/modalidade (ex.: experimental paga).

export type ModalidadeGrade = { nome: string; apelidos?: string[]; dias: Record<string, string[]> };
export type RegraEspecial = { modalidade: string; dia: number; aviso: string; sufixo: string; whats: string };
export type GradeExperimental = { modalidades: ModalidadeGrade[]; especiais?: RegraEspecial[] };
export type Fechada = { data: string; motivo: string };

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const TENTATIVA = /\s*\((\d+)ª tentativa\)/;

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const modalidadesDe = (g: GradeExperimental): string[] => g.modalidades.map((m) => m.nome);
const modalidade = (g: GradeExperimental, nome: string) => g.modalidades.find((m) => m.nome === nome);

// Modalidade escrita no interesse do lead: a PRIMEIRA da lista da grade cujo
// nome ou apelido aparece no texto (a ponte põe "Kids" antes de "Cross",
// "HYROX" antes de "Crosstraining" quando o HYROX vem como sufixo). null se
// nenhuma aparece.
export function modalidadeDoInteresse(g: GradeExperimental, interesse: string | null | undefined): string | null {
  const t = semAcento(interesse ?? "");
  return g.modalidades.find((m) => [m.nome, ...(m.apelidos ?? [])].some((termo) => semAcento(termo) && t.includes(semAcento(termo))))?.nome ?? null;
}

// Quantas vezes a aula já foi marcada: 1 (original) se o texto não diz.
export function tentativaDo(interesse: string | null | undefined): number {
  const m = TENTATIVA.exec(interesse ?? "");
  return m ? Math.max(1, Number(m[1])) : 1;
}

const diaSemanaDe = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();
export const rotuloDiaCurto = (iso: string) => `${SEMANA[diaSemanaDe(iso)]}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function somar(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const temAula = (g: GradeExperimental, nome: string, iso: string) => !!modalidade(g, nome)?.dias[String(diaSemanaDe(iso))];

export type OpcaoDia = { data: string; rotulo: string; fechada: string | null };

// Antecedência mínima para remarcar para HOJE (mesma regra do agendamento).
export const ANTECEDENCIA_MIN = 60;
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
// Minutos do relógio de Brasília agora (0..1439).
export function minutoBrt(agoraMs: number): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(agoraMs));
  return minutos(p);
}

// Próximos dias de aula da modalidade (a partir de hoje), com as datas
// fechadas do admin marcadas (aparecem riscadas, não dá para escolher).
// `minAgora` (minutos de Brasília): hoje só entra se ainda sobrar horário.
export function diasParaReagendar(g: GradeExperimental, nome: string, hoje: string, fechadas: Fechada[], quantos = 10, minAgora?: number): OpcaoDia[] {
  const out: OpcaoDia[] = [];
  for (let i = 0; out.length < quantos && i < 35; i++) {
    const d = somar(hoje, i);
    if (!temAula(g, nome, d)) continue;
    if (i === 0 && minAgora !== undefined && horasDaGrade(g, nome, d).length && !horasParaReagendar(g, nome, d, hoje, minAgora).length) continue;
    out.push({ data: d, rotulo: (i === 0 ? "Hoje · " : "") + rotuloDiaCurto(d), fechada: fechadas.find((f) => f.data === d)?.motivo ?? null });
  }
  return out;
}

const horasDaGrade = (g: GradeExperimental, nome: string, data: string): string[] => modalidade(g, nome)?.dias[String(diaSemanaDe(data))] ?? [];

// Horários do dia; se o dia é HOJE, só os que ainda dão tempo.
export function horasParaReagendar(g: GradeExperimental, nome: string, data: string, hoje?: string, minAgora?: number): string[] {
  const h = horasDaGrade(g, nome, data);
  if (data !== hoje || minAgora === undefined) return h;
  return h.filter((x) => minutos(x) - minAgora >= ANTECEDENCIA_MIN);
}

export const regraEspecial = (g: GradeExperimental, nome: string, data: string): RegraEspecial | null =>
  (g.especiais ?? []).find((r) => r.modalidade === nome && r.dia === diaSemanaDe(data)) ?? null;

// Texto novo do interesse. A parte "modalidade + dia + hora" é escrita pelo
// SITE (`formatar`, vem da ponte: cada academia tem o seu formato e quem lê o
// campo depende dele); o módulo só acrescenta a regra especial e a tentativa.
export type FormatarInteresse = (modalidade: string, dataIso: string, hora: string | null) => string;
export const formatoPadrao: FormatarInteresse = (nome, data, hora) => [nome, rotuloDiaCurto(data), hora].filter(Boolean).join(" — ");

export function interesseReagendado(g: GradeExperimental, nome: string, data: string, hora: string | null, tentativa: number, formatar: FormatarInteresse = formatoPadrao): string {
  const partes = formatar(nome, data, hora);
  const esp = regraEspecial(g, nome, data);
  return `${partes}${esp ? ` (${esp.sufixo})` : ""} (${tentativa}ª tentativa)`;
}

// "Qui, 05/11 19:30" a partir do interesse antigo, para o histórico.
export function resumoDoInteresse(interesse: string | null | undefined): string {
  const t = (interesse ?? "").replace(TENTATIVA, "").replace(/\s*\([^)]*\)\s*$/, "");
  const dia = /\b\d{1,2}\/\d{1,2}\b/.exec(t)?.[0];
  const hora = /\b\d{1,2}:\d{2}\b/.exec(t)?.[0];
  return [dia, hora].filter(Boolean).join(" ") || t.trim() || "sem data";
}

// Linha do histórico no FIM da observação (teto 300: perde o começo da antiga).
export function observacaoComReagendamento(antiga: string | null | undefined, de: string, para: string, hoje: string, faltou: boolean): string {
  const nota = `Reagendado ${hoje.slice(8, 10)}/${hoje.slice(5, 7)}: de ${de} para ${para}${faltou ? " (faltou)" : ""}`;
  const base = (antiga ?? "").trim();
  const junto = base ? `${base} | ${nota}` : nota;
  return junto.length <= 300 ? junto : junto.slice(junto.length - 300);
}

export type PedidoReagendar = { modalidade: string; data: string; hora: string | null };

// Valida o pedido contra a grade e as datas fechadas. Devolve o erro em português.
export function validarReagendamento(g: GradeExperimental, p: PedidoReagendar, hoje: string, fechadas: Fechada[], minAgora?: number): string | null {
  if (!modalidade(g, p.modalidade)) return "Escolhe a modalidade.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.data)) return "Escolhe o dia.";
  if (p.data < hoje) return "Esse dia já passou.";
  if (p.data > somar(hoje, 60)) return "Reagenda para no máximo 60 dias.";
  if (!temAula(g, p.modalidade, p.data)) return `Não tem ${p.modalidade} nesse dia da semana.`;
  const f = fechadas.find((x) => x.data === p.data);
  if (f) return `Dia fechado: ${f.motivo}.`;
  const horas = horasDaGrade(g, p.modalidade, p.data);
  if (horas.length && !(p.hora && horas.includes(p.hora))) return "Escolhe o horário.";
  if (p.hora && p.data === hoje && minAgora !== undefined && minutos(p.hora) - minAgora < ANTECEDENCIA_MIN) return "Esse horário de hoje já passou ou está em cima da hora.";
  return null;
}

export function mensagemWhatsReagendada(g: GradeExperimental, marca: string, nome: string, mod: string, data: string, hora: string | null): string {
  const primeiro = (nome || "").trim().split(/\s+/)[0] || "atleta";
  const quando = `${rotuloDiaCurto(data).toLowerCase()}${hora ? ` às ${hora}` : ""}`;
  const esp = regraEspecial(g, mod, data);
  return `Fala, ${primeiro}! Aqui é ${marca}. Remarquei tua aula experimental de ${mod} para ${quando}.${esp ? ` ${esp.whats}` : ""} Te esperamos, qualquer coisa me chama aqui.`;
}

// Taxa de falta das experimentais: faltou ÷ (faltou + quem veio).
export function taxaDeFalta(status: (string | null | undefined)[]): { faltou: number; base: number; pct: number | null } {
  const veio = status.filter((s) => s === "veio" || s === "em_negociacao" || s === "matriculou").length;
  const faltou = status.filter((s) => s === "faltou").length;
  const base = veio + faltou;
  return { faltou, base, pct: base ? Math.round((faltou / base) * 100) : null };
}
