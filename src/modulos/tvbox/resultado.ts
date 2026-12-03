// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Resultado que o aluno posta do treino do dia (coluna `atividades.resultado`,
// migração 28). O formato segue o bloco: AMRAP = rounds + reps; For Time =
// tempo, ou reps feitas no cap; força = carga; resto = texto livre. Nível
// opcional RX/AM/SC e a turma (horário). Funções puras; testes em resultado.test.ts.

import type { BlocoAula } from "./aula";

export type TipoResultado = "amrap" | "fortime" | "forca" | "livre";
export const NIVEIS = ["RX", "AM", "SC"] as const;
export type Nivel = (typeof NIVEIS)[number];

export type Resultado = {
  v: 1;
  bloco: string; // id do bloco na aula ("wod-4")
  bloco_titulo: string;
  tipo: TipoResultado;
  rounds?: number | null;
  reps?: number | null;
  tempo_s?: number | null; // For Time terminado
  no_cap?: boolean; // For Time não terminado: vale `reps` no cap
  carga?: number | null; // força
  unidade?: "kg" | "lb" | null;
  texto?: string | null;
  nivel?: Nivel | null;
  turma?: string | null; // "09:00"
  fonte?: "solo" | null; // veio do "Fazer sozinho" (o postado à mão não tem): ver juntar.ts
};

export function tipoResultadoDoBloco(b: Pick<BlocoAula, "tipo" | "timer">): TipoResultado {
  if (b.timer?.tipo === "amrap") return "amrap";
  if (b.timer?.tipo === "fortime" && b.tipo !== "warmup") return "fortime";
  if (b.tipo === "forca") return "forca";
  return "livre";
}

// Blocos em que faz sentido postar resultado: WOD e força
export const blocoComResultado = (b: Pick<BlocoAula, "tipo">): boolean => b.tipo === "wod" || b.tipo === "forca";

// "12:34" / "1:02:03" / "9'30" / "12,34" → segundos. Só dígitos (teclado
// numérico do iPhone não tem ":"): "1234" = 12:34, "934" = 9:34, "12" = 12 min,
// "10234" = 1:02:34. Antes "1234" virava 1234 s (20:34) e estourava o time cap.
export function tempoDeTexto(v: unknown): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const hms = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(s);
  if (hms) return Number(hms[2]) < 60 && Number(hms[3]) < 60 ? Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3]) : NaN;
  const ms = /^(\d{1,3})[:'.,](\d{2})"?$/.exec(s);
  if (ms) return Number(ms[2]) < 60 ? Number(ms[1]) * 60 + Number(ms[2]) : NaN;
  if (/^\d{1,2}$/.test(s)) return Number(s) * 60;
  if (/^\d{3,4}$/.test(s)) return tempoDeTexto(`${s.slice(0, -2)}:${s.slice(-2)}`);
  if (/^\d{5,6}$/.test(s)) return tempoDeTexto(`${s.slice(0, -4)}:${s.slice(-4, -2)}:${s.slice(-2)}`);
  return NaN;
}

// Máscara do campo de tempo enquanto digita: "1234" aparece "12:34" (o aluno
// vê o que vai salvar). Sempre a partir dos dígitos: "12:34" digitado no
// Android dá o mesmo.
export function mascaraTempo(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 6);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${Number(d.slice(0, -2))}:${d.slice(-2)}`;
  return `${Number(d.slice(0, -4))}:${d.slice(-4, -2)}:${d.slice(-2)}`;
}

const num = (v: unknown): number | null => {
  const s = String(v ?? "").trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

export type EntradaResultado = {
  bloco?: unknown;
  bloco_titulo?: unknown;
  tipo?: unknown;
  rounds?: unknown;
  reps?: unknown;
  tempo?: unknown; // "mm:ss"
  no_cap?: unknown;
  carga?: unknown;
  unidade?: unknown;
  texto?: unknown;
  nivel?: unknown;
  turma?: unknown;
};

export function validarResultado(e: EntradaResultado, capS?: number | null): { ok: true; valor: Resultado } | { ok: false; erro: string } {
  const tipo = (["amrap", "fortime", "forca", "livre"] as const).find((t) => t === e.tipo);
  if (!tipo) return { ok: false, erro: "Tipo de resultado inválido." };
  const bloco = String(e.bloco ?? "").trim().slice(0, 40);
  if (!/^[a-z]+-\d{1,2}$/.test(bloco)) return { ok: false, erro: "Bloco inválido." };
  const nivelTxt = String(e.nivel ?? "").trim().toUpperCase();
  const nivel = (NIVEIS as readonly string[]).includes(nivelTxt) ? (nivelTxt as Nivel) : null;
  const turmaTxt = String(e.turma ?? "").trim();
  const turma = /^\d{2}:\d{2}$/.test(turmaTxt) ? turmaTxt : null;
  const valor: Resultado = { v: 1, bloco, bloco_titulo: String(e.bloco_titulo ?? "").trim().slice(0, 60) || "WOD", tipo, nivel, turma };

  if (tipo === "amrap") {
    const rounds = num(e.rounds);
    const reps = num(e.reps);
    if (rounds == null && reps == null) return { ok: false, erro: "Informe os rounds (e as reps a mais, se tiver)." };
    if (rounds != null && (Number.isNaN(rounds) || rounds < 0 || rounds > 999 || !Number.isInteger(rounds))) return { ok: false, erro: "Rounds: número inteiro." };
    if (reps != null && (Number.isNaN(reps) || reps < 0 || reps > 9999 || !Number.isInteger(reps))) return { ok: false, erro: "Reps: número inteiro." };
    valor.rounds = rounds ?? 0;
    valor.reps = reps ?? 0;
  } else if (tipo === "fortime") {
    const noCap = e.no_cap === true || e.no_cap === "1" || e.no_cap === "on";
    if (noCap) {
      const reps = num(e.reps);
      if (reps == null || Number.isNaN(reps) || reps < 0 || reps > 9999 || !Number.isInteger(reps)) return { ok: false, erro: "Não terminou no cap: informe quantas reps fez." };
      valor.no_cap = true;
      valor.reps = reps;
    } else {
      const t = tempoDeTexto(e.tempo);
      if (t == null || Number.isNaN(t) || t <= 0 || t > 6 * 3600) return { ok: false, erro: "Tempo: use mm:ss (ex.: 12:34)." };
      if (capS && t > capS) return { ok: false, erro: "O tempo passou do time cap: marque que não terminou e informe as reps." };
      valor.tempo_s = t;
    }
  } else if (tipo === "forca") {
    const carga = num(e.carga);
    if (carga == null || Number.isNaN(carga) || carga <= 0 || carga > 1000) return { ok: false, erro: "Carga: número (ex.: 80)." };
    valor.carga = Math.round(carga * 10) / 10;
    valor.unidade = e.unidade === "lb" ? "lb" : "kg";
  }
  const texto = String(e.texto ?? "").trim().slice(0, 200) || null;
  if (tipo === "livre" && !texto) return { ok: false, erro: "Escreva o seu resultado." };
  valor.texto = texto;
  return { ok: true, valor };
}

const fmtTempo = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

export function fmtResultado(r: Resultado): string {
  if (r.tipo === "amrap") {
    const rd = r.rounds ?? 0;
    const rp = r.reps ?? 0;
    return `${rd} ${rd === 1 ? "round" : "rounds"}${rp ? ` + ${rp} reps` : ""}`;
  }
  if (r.tipo === "fortime") return r.no_cap ? `Cap + ${r.reps ?? 0} reps` : fmtTempo(r.tempo_s ?? 0);
  if (r.tipo === "forca") return `${String(r.carga ?? 0).replace(".", ",")} ${r.unidade ?? "kg"}`;
  return r.texto ?? "";
}

const ORDEM_NIVEL: Record<string, number> = { RX: 0, AM: 1, SC: 2 };
const kg = (r: Resultado) => (r.carga ?? 0) * (r.unidade === "lb" ? 0.4536 : 1);

// Ordem do quadro do dia: nível (RX, AM, SC, sem nível) e, dentro dele, o
// melhor resultado (mais rounds+reps; menor tempo; quem terminou antes de
// quem ficou no cap, e no cap mais reps; mais carga). Livre fica na ordem de chegada.
export function compararResultados(a: Resultado, b: Resultado): number {
  const na = ORDEM_NIVEL[a.nivel ?? ""] ?? 3;
  const nb = ORDEM_NIVEL[b.nivel ?? ""] ?? 3;
  if (na !== nb) return na - nb;
  if (a.tipo === "amrap" && b.tipo === "amrap") return (b.rounds ?? 0) - (a.rounds ?? 0) || (b.reps ?? 0) - (a.reps ?? 0);
  if (a.tipo === "fortime" && b.tipo === "fortime") {
    if (!!a.no_cap !== !!b.no_cap) return a.no_cap ? 1 : -1;
    return a.no_cap ? (b.reps ?? 0) - (a.reps ?? 0) : (a.tempo_s ?? 0) - (b.tempo_s ?? 0);
  }
  if (a.tipo === "forca" && b.tipo === "forca") return kg(b) - kg(a);
  return 0;
}

export function lerResultado(v: unknown): Resultado | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Resultado;
  return typeof r.bloco === "string" && typeof r.tipo === "string" ? r : null;
}
