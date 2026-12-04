// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.

// Tempo PARADO dos leads no CRM (pedido do Bruno, 11/11/2026): três selos
// (amarelo, laranja, vermelho) a partir de prazos em dias que o admin define
// no próprio CRM → "Prazos dos selos" (tabela `ajustes`, SQL 001 do módulo; padrão
// 10/20/30). Conta desde `mexido_em` (SQL 001 do módulo: última mudança de coluna
// ou de observação); lead antigo conta da chegada. Card ativo sem observação
// ganha "sem observação". Perdido e Matriculou são fim de linha: sem selo.

export const STATUS_FINAIS = ["perdido", "matriculou"];
export type Prazos = [number, number, number];
export const PRAZOS_PADRAO: Prazos = [10, 20, 30];
export const PRAZO_MAX = 365;

type LeadMin = { status?: string | null; criado_em: string; mexido_em?: string | null; observacao?: string | null; origem?: string | null };

const DIA = 86_400_000;

// Qualquer coisa → três prazos inteiros, crescentes, entre 1 e 365. Se não
// der para montar isso, volta o padrão (o selo nunca some por config ruim).
export function lerPrazos(v: unknown): Prazos {
  if (!Array.isArray(v) || v.length !== 3) return [...PRAZOS_PADRAO];
  const n = v.map((x) => Math.round(Number(x)));
  if (n.some((x) => !Number.isFinite(x) || x < 1 || x > PRAZO_MAX)) return [...PRAZOS_PADRAO];
  if (!(n[0] < n[1] && n[1] < n[2])) return [...PRAZOS_PADRAO];
  return n as Prazos;
}

// Validação do formulário do admin, com mensagem para quem digitou.
export function validarPrazos(v: unknown[]): { ok: true; prazos: Prazos } | { ok: false; erro: string } {
  const n = v.map((x) => Number(String(x ?? "").trim()));
  if (n.length !== 3 || n.some((x) => !Number.isInteger(x))) return { ok: false, erro: "Preenche os três prazos com números inteiros de dias." };
  if (n.some((x) => x < 1 || x > PRAZO_MAX)) return { ok: false, erro: `Cada prazo vai de 1 a ${PRAZO_MAX} dias.` };
  if (!(n[0] < n[1] && n[1] < n[2])) return { ok: false, erro: "Os prazos têm que crescer: amarelo < laranja < vermelho." };
  return { ok: true, prazos: n as Prazos };
}

export const leadAtivo = (l: LeadMin): boolean => !STATUS_FINAIS.includes(l.status || "novo");

export function diasParado(l: LeadMin, agora: number): number {
  const t = Date.parse(l.mexido_em || l.criado_em);
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.floor((agora - t) / DIA));
}

// Nível do selo: 0 amarelo, 1 laranja, 2 vermelho; null = sem selo.
export function nivelParado(l: LeadMin, agora: number, prazos: Prazos = PRAZOS_PADRAO): 0 | 1 | 2 | null {
  if (!leadAtivo(l)) return null;
  const d = diasParado(l, agora);
  if (d >= prazos[2]) return 2;
  if (d >= prazos[1]) return 1;
  if (d >= prazos[0]) return 0;
  return null;
}

export const pedeObservacao = (l: LeadMin): boolean => leadAtivo(l) && !(l.observacao ?? "").trim();

export type FiltroCrm = "todos" | "n0" | "n1" | "n2" | "semobs" | "indicacao";

export function passaFiltro(l: LeadMin, f: FiltroCrm, agora: number, prazos: Prazos = PRAZOS_PADRAO): boolean {
  if (f === "todos") return true;
  if (f === "semobs") return pedeObservacao(l);
  if (f === "indicacao") return l.origem === "indicacao";
  const nivel = nivelParado(l, agora, prazos);
  const minimo = f === "n2" ? 2 : f === "n1" ? 1 : 0;
  return nivel !== null && nivel >= minimo;
}
