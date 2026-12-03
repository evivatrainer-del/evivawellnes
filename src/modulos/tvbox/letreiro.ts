// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Letreiro da TV Box (pedido do Bruno, 11/11/2026): faixa fina embaixo da
// TV com avisos da academia passando, sem atrapalhar a aula. Três fontes:
// 1) eventos cadastrados no sistema com data de hoje em diante (entram sozinhos);
// 2) avisos escritos pelo admin (Admin → Letreiro da TV), um por linha;
// 3) o crédito fixo da Core Solution, sempre no fim de cada volta.
// Os avisos moram na própria `tvbox_estado` (linha tela="letreiro", coluna
// aula = {letreiro: {...}}): a TV já lê essa tabela com a chave pública, então
// não precisou de migração nova e a mudança chega na TV em até 1 minuto.
// Puro (sem servidor): usado pela TV, pelo admin e pelos testes.

export const TELA_LETREIRO = "letreiro";
export const AVISO_MAX = 140;
export const AVISOS_MAX = 12;
export const CREDITO = "Produzido por Core Solution · A solução de IA para sua empresa · (62) 98119-3700";

export type ConfigLetreiro = { ligado: boolean; avisos: string[] };
export type EventoLetreiro = { nome: string; data: string };

export const LETREIRO_PADRAO: ConfigLetreiro = { ligado: true, avisos: [] };

const limpa = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, AVISO_MAX);

// Texto do admin (um aviso por linha) → lista limpa, sem vazios e repetidos.
export function avisosDoTexto(texto: string): string[] {
  const vistos = new Set<string>();
  const out: string[] = [];
  for (const l of String(texto ?? "").split(/\r?\n/)) {
    const a = limpa(l);
    if (!a || vistos.has(a.toLowerCase())) continue;
    vistos.add(a.toLowerCase());
    out.push(a);
    if (out.length >= AVISOS_MAX) break;
  }
  return out;
}

// Linha de `tvbox_estado` (ou o jsonb `aula` dela) → config. Qualquer coisa
// estranha vira o padrão (ligado, sem avisos): o crédito sempre aparece.
export function lerConfigLetreiro(aula: unknown): ConfigLetreiro {
  const l = aula && typeof aula === "object" ? (aula as { letreiro?: unknown }).letreiro : null;
  if (!l || typeof l !== "object") return { ...LETREIRO_PADRAO };
  const o = l as { ligado?: unknown; avisos?: unknown };
  const avisos = Array.isArray(o.avisos) ? avisosDoTexto(o.avisos.map((x) => String(x ?? "")).join("\n")) : [];
  return { ligado: o.ligado !== false, avisos };
}

const ddmm = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d);

// O que passa no letreiro, na ordem: eventos (mais perto primeiro), avisos,
// crédito. Desligado = a faixa some inteira (a aula ganha a altura dela).
export function itensDoLetreiro(cfg: ConfigLetreiro, eventos: EventoLetreiro[], hoje: string): string[] {
  if (!cfg.ligado) return [];
  const evs = eventos
    .filter((e) => e.data >= hoje && e.nome && !/^TESTE/i.test(e.nome))
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 4)
    .map((e) => `${e.data === hoje ? "Hoje" : ddmm(e.data)} · ${limpa(e.nome)}`);
  return [...evs, ...cfg.avisos, CREDITO];
}
