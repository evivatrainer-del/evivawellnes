// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Aula completa do dia (TV Box, migração 28): o coach cola o texto da semana
// e o parser separa por data (dd/mm/aaaa) e, dentro do dia, nos BLOCOS da
// aula — Alongamento/Mobilidade, Warm Up, Força/Complex (A, B, C…), WOD
// (WOD 1, WOD 2, WOD Duplas, WOD RX…), Rest, Sugestão de Cargas e Obs. Cada
// bloco tem título, linhas (exercícios), notas (linhas com *) e um TIMER:
//   AMRAP: 10 min / AMRAP: 35'           → regressivo
//   For time + Time Cap: 14 minutos       → progressivo até o cap
//   Every 1:45 min x 3 Sets / EMOM / E2MOM → intervalos (série n de N)
//   Rest 3 min                            → descanso
//   Warm Up … Time Cap: 6 minutos / 10 min → cap do aquecimento
// Determinístico, sem IA. Funções puras (cliente e servidor): a prévia do
// coach roda no navegador e o servidor reaplica `sanitizarAula` antes de gravar.
// Testes: aula.test.ts (os 5 dias da semana 46/2026 em fixtures/).

import { blocosDeTexto, type Bloco, type Formato } from "./blocos";

export type TipoTimer = "amrap" | "fortime" | "emom" | "rest" | "livre";

// amrap/rest: duracao_s obrigatória (regressivo). fortime: duracao_s = cap
// (null = sem cap, progressivo livre). emom: intervalo_s × series (duracao_s =
// produto). livre: progressivo sem fim.
// emom com descanso_s: cada série = (intervalo_s - descanso_s) valendo + descanso_s
// de descanso ("4 Sets - 3 min ON / 1 min OFF"); sem descanso depois da última.
export type Timer = { tipo: TipoTimer; duracao_s: number | null; intervalo_s?: number | null; series?: number | null; descanso_s?: number | null };

export type TipoBloco = "mobilidade" | "warmup" | "forca" | "wod" | "rest" | "cargas" | "obs" | "outro";

export type BlocoAula = {
  id: string;
  tipo: TipoBloco;
  titulo: string; // "Warm Up", "Força A", "Complex B", "WOD 1", "WOD RX"
  grupo: string | null; // cabeçalho que abriu o grupo: "Trabalho de Força - Ginástica"
  subtitulo: string | null; // o resto do cabeçalho: "2 Rounds", "Every 1:45 min x 3 Sets", "Duplas - AMRAP: 35'"
  linhas: string[]; // exercícios; "" = respiro entre grupos de linhas
  notas: string[]; // linhas com * e observações do bloco
  timer: Timer | null;
  rounds: number | null;
  duplas: boolean;
};

export type Aula = { v: 1; rotulo: string | null; blocos: BlocoAula[] };
export type DiaAula = { data: string; aula: Aula };

// Blocos de apoio não são "partes" da aula (não entram no rodapé nem na
// navegação): aparecem junto do WOD.
export const ehApoio = (b: Pick<BlocoAula, "tipo">): boolean => b.tipo === "cargas" || b.tipo === "obs";

const MIN = 60;

// "14" / "1:45" → segundos (minutos[:segundos])
function minSeg(m: string, s?: string): number {
  return Number(m) * MIN + (s ? Number(s) : 0);
}

// Cap de "Time Cap: 14 minutos", "TC 30'", "Time Cap 6'"; null se não tem.
export function capDoTexto(t: string): number | null {
  const m = /(?:time\s*cap|\btc)\s*[:\-–]?\s*(\d{1,3})(?::(\d{2}))?\s*(?:min(?:utos?)?|'|’)?/i.exec(t);
  if (!m) return null;
  const s = minSeg(m[1], m[2]);
  return s >= 30 && s <= 180 * MIN ? s : null;
}

// Timer escrito numa linha (cabeçalho do bloco). null quando não acha.
// "4 Sets - 3 min ON / 1min OFF" · "3' on 1' off x 4" · "5 rounds 40s on / 20s off"
const RE_ONOFF_SERIES_ANTES = /(\d{1,2})\s*(?:sets?|s[ée]ries?|rounds?|x)\s*[-–:]?\s*(\d{1,3})(?::(\d{2}))?\s*(min(?:utos?)?|'|’|s|seg(?:undos)?|")?\s*on\b\s*[\/|,\-–]?\s*(\d{1,3})(?::(\d{2}))?\s*(min(?:utos?)?|'|’|s|seg(?:undos)?|")?\s*off\b/i;
const RE_ONOFF_SERIES_DEPOIS = /(\d{1,3})(?::(\d{2}))?\s*(min(?:utos?)?|'|’|s|seg(?:undos)?|")?\s*on\b\s*[\/|,\-–]?\s*(\d{1,3})(?::(\d{2}))?\s*(min(?:utos?)?|'|’|s|seg(?:undos)?|")?\s*off\b\s*[-–:]?\s*x\s*(\d{1,2})/i;
const segDe = (n: string, ss: string | undefined, un: string | undefined): number => {
  if (ss) return Number(n) * MIN + Number(ss);
  return un && /^(s|seg|")/i.test(un) ? Number(n) : Number(n) * MIN;
};
export function timerOnOff(t: string): Timer | null {
  let on: number, off: number, series: number;
  const a = RE_ONOFF_SERIES_ANTES.exec(t);
  const b = a ? null : RE_ONOFF_SERIES_DEPOIS.exec(t);
  if (a) [series, on, off] = [Number(a[1]), segDe(a[2], a[3], a[4]), segDe(a[5], a[6], a[7])];
  else if (b) [series, on, off] = [Number(b[7]), segDe(b[1], b[2], b[3]), segDe(b[4], b[5], b[6])];
  else return null;
  if (series < 1 || series > 60 || on < 10 || off < 5) return null;
  const intervalo = on + off;
  return { tipo: "emom", duracao_s: intervalo * series - off, intervalo_s: intervalo, series, descanso_s: off };
}

export function timerDoTexto(t: string): Timer | null {
  const onoff = timerOnOff(t);
  if (onoff) return onoff;
  const every = /every\s+(\d{1,2})(?::(\d{2}))?\s*(?:min(?:utos?)?|'|’)?\s*x\s*(\d{1,2})\b/i.exec(t);
  if (every) {
    const intervalo = minSeg(every[1], every[2]);
    const series = Number(every[3]);
    if (intervalo >= 10 && series >= 1) return { tipo: "emom", duracao_s: intervalo * series, intervalo_s: intervalo, series };
  }
  // EMOM 10 (10 séries de 1 min) · E2MOM 10' (10 min em voltas de 2 min) · E3MOM x 5
  const emom = /\be(\d?)mom\b\s*[:\-–]?\s*(x\s*)?(\d{1,3})?\s*(min(?:utos?)?|'|’)?/i.exec(t);
  if (emom) {
    const passo = (emom[1] ? Number(emom[1]) : 1) * MIN;
    const n = emom[3] ? Number(emom[3]) : null;
    if (n) {
      // "x 5" = séries; "10 min" / "10'" = tempo total; número solo no EMOM = minutos
      const series = emom[2] ? n : emom[4] || emom[1] ? Math.max(1, Math.round((n * MIN) / passo)) : n;
      return { tipo: "emom", duracao_s: passo * series, intervalo_s: passo, series };
    }
  }
  const amrap = /amrap\s*[:\-–]?\s*(\d{1,3})(?::(\d{2}))?\s*(?:min(?:utos?)?|'|’)?/i.exec(t);
  if (amrap) {
    const s = minSeg(amrap[1], amrap[2]);
    if (s >= 30 && s <= 180 * MIN) return { tipo: "amrap", duracao_s: s };
  }
  if (/for\s*time/i.test(t)) return { tipo: "fortime", duracao_s: capDoTexto(t) };
  const cap = capDoTexto(t);
  if (cap) return { tipo: "fortime", duracao_s: cap };
  return null;
}

const DIA_SEMANA = /\b(segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)\b/i;
const RE_DATA = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b\s*[-–:]?\s*(.*)$/;
const RE_SEPARADOR = /^[—–\-_=~*]{3,}$/;
const RE_PONTOS = /^[.…·\s]+$/;
const RE_GRUPO = /^(trabalho\s+de\s+for[cç]a|for[cç]a|complex|levantamento|skill|t[ée]cnica)\b/i;
const RE_LETRA = /^([A-H])\s*[-–:)]\s*(.+)$/;
const RE_WARMUP = /^warm[\s-]*up\b\s*[:\-–]?\s*(.*)$/i;
const RE_MOBILIDADE = /^(alongamento|mobilidade)\b/i;
const RE_WOD = /^(wod(?:\s+(?!amrap|emom|for\b|e\dmom)[^\s:\-–]+)?)\s*(?:[-–:]\s*(.*))?$/i;
const RE_REST = /^(?:rest|descanso)\b\s*[:\-–]?\s*(\d{1,2})(?::(\d{2}))?\s*(min(?:utos?)?|'|’|s|seg(?:undos)?)?\s*$/i;
const RE_CARGAS = /^sugest[aã]o\s+de\s+cargas?\b\s*:?\s*(.*)$/i;
const RE_OBS = /^obs(?:erva[cç][aã]o)?\s*[:.\-–]\s*(.*)$/i;
const RE_OUTRO = /^(cash\s*out|buy\s*in|acess[oó]rios?|metcon|finisher)\b\s*[:\-–]?\s*(.*)$/i;
const RE_TIMECAP = /^time\s*cap\b/i;

const limparFim = (s: string) => s.replace(/[\s:;,\-–]+$/, "").trim();

// "AAAA-MM-DD" válido
export function dataIso(dia: number, mes: number, ano: number): string | null {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || ano < 2000 || ano > 2100) return null;
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCMonth() !== mes - 1) return null;
  return d.toISOString().slice(0, 10);
}

// Linha que é nota/observação, não exercício
function pareceNota(l: string): boolean {
  if (/^\d/.test(l)) return false;
  if (l.startsWith("(")) return true;
  return /\.$/.test(l) && l.split(/\s+/).length >= 3;
}

type Montagem = { blocos: BlocoAula[]; atual: BlocoAula | null; grupo: string | null; branco: boolean; ultimaNota: boolean };

function novoBloco(m: Montagem, b: Omit<BlocoAula, "id" | "linhas" | "notas" | "rounds" | "duplas"> & Partial<Pick<BlocoAula, "linhas" | "notas" | "rounds" | "duplas">>): BlocoAula {
  const bloco: BlocoAula = { id: "", linhas: [], notas: [], rounds: null, duplas: false, ...b };
  m.blocos.push(bloco);
  m.atual = bloco;
  m.branco = false;
  m.ultimaNota = false;
  return bloco;
}

const roundsDe = (t: string): number | null => {
  const r = /(\d{1,2})\s*rounds?\b/i.exec(t);
  return r ? Number(r[1]) : null;
};

// Frases de um texto corrido ("Aquecer X. Ativação Y.") viram linhas
const frases = (t: string): string[] =>
  t
    .split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/)
    .map((s) => s.trim())
    .filter(Boolean);

function abrirWarmup(m: Montagem, resto: string) {
  let texto = limparFim(resto);
  let timer: Timer | null = null;
  const rounds = roundsDe(texto);
  // "… 10 min" no fim do texto do aquecimento = cap
  const fim = /(?:^|[\s.])(\d{1,2})\s*(?:min(?:utos?)?|'|’)\.?$/i.exec(texto);
  if (fim) {
    timer = { tipo: "fortime", duracao_s: Number(fim[1]) * MIN };
    texto = limparFim(texto.slice(0, fim.index + (fim[0].startsWith(".") ? 1 : 0)));
  }
  const cap = capDoTexto(texto);
  if (cap) timer = { tipo: "fortime", duracao_s: cap };
  const soRounds = rounds != null && /^\d{1,2}\s*rounds?$/i.test(texto);
  novoBloco(m, {
    tipo: "warmup",
    titulo: "Warm Up",
    grupo: null,
    subtitulo: soRounds ? texto : null,
    linhas: soRounds || !texto ? [] : frases(texto),
    timer,
    rounds,
  });
}

function linhaDeConteudo(m: Montagem, l: string) {
  if (!m.atual) {
    // conteúdo depois de um cabeçalho de grupo sem letra ("Força" + exercícios)
    if (m.grupo) novoBloco(m, { tipo: "forca", titulo: m.grupo, grupo: null, subtitulo: null, timer: timerDoTexto(m.grupo) });
    else novoBloco(m, { tipo: "outro", titulo: "Treino", grupo: null, subtitulo: null, timer: null });
  }
  const b = m.atual!;
  // "4 Sets - 3 min ON / 1min OFF" logo no começo do WOD: vira o timer do bloco
  if (!b.timer && b.linhas.length === 0) {
    const t = timerOnOff(l);
    if (t) b.timer = t;
  }
  if (RE_PONTOS.test(l)) {
    if (b.linhas[b.linhas.length - 1] !== "…") b.linhas.push("…");
    m.branco = false;
    m.ultimaNota = false;
    return;
  }
  const estrela = /^\*+\s*/.exec(l);
  if (b.tipo !== "cargas" && (estrela || pareceNota(l))) {
    b.notas.push(estrela ? l.slice(estrela[0].length).trim() : l);
    m.ultimaNota = true;
    m.branco = false;
    return;
  }
  if (m.branco && b.linhas.length > 0) b.linhas.push("");
  b.linhas.push(l);
  m.branco = false;
  m.ultimaNota = false;
}

// EMOM / Every com ESTAÇÕES (15/11/2026): "A - EMOM: 06 Min" seguido de
// "A - …", "B - …", "C - …" = um minuto em cada estação, na ordem, repetindo.
// A linha com letra entra no bloco do EMOM quando é a PRÓXIMA letra da
// sequência (começando em A), não traz tempo próprio e o bloco só tem
// estações até aqui. "B - Every 1:30 x 5" (tem tempo) abre bloco novo.
export const RE_ESTACAO = /^([A-H]) - (.+)$/;

export function estacoesDoBloco(b: Pick<BlocoAula, "timer" | "linhas">): { letra: string; texto: string }[] {
  if (b.timer?.tipo !== "emom") return [];
  const out: { letra: string; texto: string }[] = [];
  for (const l of b.linhas) {
    const e = RE_ESTACAO.exec(l);
    if (!e || e[1] !== String.fromCharCode(65 + out.length)) return out.length >= 2 ? out : [];
    out.push({ letra: e[1], texto: e[2] });
  }
  return out.length >= 2 ? out : [];
}

// Estação da série atual (1..N) num EMOM com estações: A, B, C, A, B, C…
export function estacaoDaSerie(b: Pick<BlocoAula, "timer" | "linhas">, serie: number | null | undefined): number | null {
  const est = estacoesDoBloco(b);
  if (!est.length || !serie) return null;
  return (serie - 1) % est.length;
}

function absorverEstacao(m: Montagem, letra: string, resto: string): boolean {
  const a = m.atual;
  if (!a || a.timer?.tipo !== "emom" || !resto || timerDoTexto(resto)) return false;
  // até aqui o bloco só tem estações em sequência (A, B, …)
  const ja: string[] = [];
  for (const l of a.linhas) {
    const e = RE_ESTACAO.exec(l);
    if (!e || e[1] !== String.fromCharCode(65 + ja.length)) return false;
    ja.push(e[1]);
  }
  if (letra.toUpperCase() !== String.fromCharCode(65 + ja.length)) return false;
  a.linhas.push(`${letra.toUpperCase()} - ${resto}`);
  m.branco = false;
  m.ultimaNota = false;
  return true;
}

// Um dia (as linhas entre uma data e a próxima)
export function parsearDia(linhas: string[], rotuloInicial: string | null = null): Aula {
  const m: Montagem = { blocos: [], atual: null, grupo: null, branco: false, ultimaNota: false };
  let rotulo: string | null = rotuloInicial;

  for (const bruta of linhas) {
    const l = bruta.replace(/\s+/g, " ").trim();
    if (!l) {
      m.branco = true;
      m.ultimaNota = false;
      continue;
    }
    if (RE_SEPARADOR.test(l)) {
      m.atual = null;
      m.grupo = null;
      m.branco = false;
      continue;
    }
    if (m.blocos.length === 0 && !m.atual && DIA_SEMANA.test(l) && !RE_WOD.test(l)) {
      rotulo = l.replace(/^treino\s*[-–:]\s*/i, "").trim();
      continue;
    }
    if (/^semana\b/i.test(l)) continue;

    let g: RegExpExecArray | null;
    if (RE_MOBILIDADE.test(l)) {
      m.grupo = null;
      novoBloco(m, { tipo: "mobilidade", titulo: l, grupo: null, subtitulo: null, timer: timerDoTexto(l) });
    } else if ((g = RE_WARMUP.exec(l))) {
      m.grupo = null;
      abrirWarmup(m, g[1]);
    } else if ((g = RE_LETRA.exec(l)) && absorverEstacao(m, g[1], limparFim(g[2]))) {
      // estação do EMOM/Every logo acima ("A - 10 Strict HSPU"): fica no mesmo bloco
    } else if ((g = RE_LETRA.exec(l))) {
      const resto = limparFim(g[2]);
      const nome = m.grupo && /^complex/i.test(m.grupo) ? "Complex" : "Força";
      novoBloco(m, { tipo: "forca", titulo: `${nome} ${g[1].toUpperCase()}`, grupo: m.grupo, subtitulo: resto || null, timer: timerDoTexto(resto), rounds: roundsDe(resto) });
    } else if (RE_GRUPO.test(l)) {
      m.grupo = l;
      m.atual = null;
      m.branco = false;
    } else if ((g = RE_WOD.exec(l))) {
      m.grupo = null;
      const titulo = g[1].replace(/^wod/i, "WOD").trim();
      const resto = limparFim(g[2] ?? "");
      novoBloco(m, { tipo: "wod", titulo, grupo: null, subtitulo: resto || null, timer: timerDoTexto(l), rounds: roundsDe(resto), duplas: /\bduplas?\b/i.test(l) });
    } else if ((g = RE_REST.exec(l))) {
      m.grupo = null;
      const seg = g[3] && /^s/i.test(g[3]) ? Number(g[1]) : minSeg(g[1], g[2]);
      novoBloco(m, { tipo: "rest", titulo: "Rest", grupo: null, subtitulo: l, timer: seg > 0 ? { tipo: "rest", duracao_s: seg } : null });
    } else if ((g = RE_CARGAS.exec(l))) {
      m.grupo = null;
      novoBloco(m, { tipo: "cargas", titulo: "Sugestão de Cargas", grupo: null, subtitulo: null, timer: null, linhas: g[1] ? [g[1]] : [] });
    } else if ((g = RE_OBS.exec(l))) {
      m.grupo = null;
      novoBloco(m, { tipo: "obs", titulo: "Obs", grupo: null, subtitulo: null, timer: null });
      if (g[1]) m.atual!.notas.push(g[1]);
      m.ultimaNota = true;
    } else if ((g = RE_OUTRO.exec(l))) {
      m.grupo = null;
      novoBloco(m, { tipo: "outro", titulo: g[1], grupo: null, subtitulo: limparFim(g[2]) || null, timer: timerDoTexto(l), rounds: roundsDe(g[2]) });
    } else if (RE_TIMECAP.test(l)) {
      const cap = capDoTexto(l);
      const alvo = m.atual ?? m.blocos[m.blocos.length - 1];
      if (cap && alvo) {
        if (!alvo.timer || alvo.timer.tipo === "fortime" || alvo.timer.tipo === "livre") alvo.timer = { tipo: "fortime", duracao_s: cap };
      }
      m.branco = false;
    } else {
      linhaDeConteudo(m, l);
    }
  }

  const blocos = m.blocos
    .map((b) => ({ ...b, linhas: aparar(b.linhas) }))
    .filter((b) => b.linhas.length > 0 || b.notas.length > 0 || b.timer || b.subtitulo || b.tipo === "mobilidade" || b.tipo === "rest");
  blocos.forEach((b, i) => (b.id = `${b.tipo}-${i}`));
  return { v: 1, rotulo, blocos };
}

// tira respiros ("") do começo, do fim e repetidos
function aparar(l: string[]): string[] {
  const out: string[] = [];
  for (const x of l) if (x !== "" || (out.length > 0 && out[out.length - 1] !== "")) out.push(x);
  while (out.length && out[out.length - 1] === "") out.pop();
  return out;
}

// A semana inteira: um DiaAula por data encontrada, na ordem do texto.
// Mesma data repetida: vale a última.
export function parsearSemana(texto: string): DiaAula[] {
  const linhas = String(texto ?? "").replace(/\r/g, "").split("\n");
  const dias: { data: string; rotulo: string | null; linhas: string[] }[] = [];
  let atual: (typeof dias)[number] | null = null;
  for (const bruta of linhas) {
    const l = bruta.trim();
    const d = RE_DATA.exec(l);
    const iso = d ? dataIso(Number(d[1]), Number(d[2]), Number(d[3])) : null;
    if (d && iso) {
      atual = { data: iso, rotulo: d[4] && DIA_SEMANA.test(d[4]) ? d[4].replace(/^treino\s*[-–:]\s*/i, "") : null, linhas: [] };
      dias.push(atual);
      continue;
    }
    if (atual) atual.linhas.push(bruta);
  }
  const porData = new Map<string, DiaAula>();
  for (const d of dias) porData.set(d.data, { data: d.data, aula: parsearDia(d.linhas, d.rotulo) });
  return [...porData.values()];
}

// ---------- partes da aula (navegação, rodapé da TV) ----------

export type Parte = { blocos: number[]; rotulo: string; timer: Timer | null };

const mesmoTimer = (a: Timer | null, b: Timer | null) =>
  !!a && !!b && a.tipo === b.tipo && a.duracao_s === b.duracao_s && (a.intervalo_s ?? null) === (b.intervalo_s ?? null);

function rotuloCurto(b: BlocoAula): string {
  if (b.tipo === "warmup") return "WARM-UP";
  if (b.tipo === "mobilidade") return /^alongamento/i.test(b.titulo) ? "ALONGAMENTO" : "MOBILIDADE";
  if (b.tipo === "rest") return "REST";
  return b.titulo.toUpperCase();
}

// Partes = blocos que não são de apoio; WODs seguidos com o mesmo timer (sem
// rest entre eles) são versões do mesmo treino (Scaled/RX) e viram UMA parte,
// mostrada lado a lado na TV.
export function partesDaAula(aula: Pick<Aula, "blocos">): Parte[] {
  const partes: Parte[] = [];
  aula.blocos.forEach((b, i) => {
    if (ehApoio(b)) return;
    const ult = partes[partes.length - 1];
    const prev = ult ? aula.blocos[ult.blocos[ult.blocos.length - 1]] : null;
    if (ult && prev && b.tipo === "wod" && prev.tipo === "wod" && mesmoTimer(prev.timer, b.timer) && ult.blocos.length < 3) {
      ult.blocos.push(i);
      ult.rotulo = "WOD";
      return;
    }
    partes.push({ blocos: [i], rotulo: rotuloCurto(b), timer: b.timer });
  });
  return partes;
}

// ---------- textos ----------

const fmtMin = (s: number) => (s % 60 === 0 ? `${s / 60}'` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
const fmtMinSeg = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function rotuloTimer(t: Timer | null): string {
  if (!t) return "";
  if (t.tipo === "amrap") return `AMRAP ${fmtMin(t.duracao_s ?? 0)}`;
  if (t.tipo === "fortime") return t.duracao_s ? `FOR TIME - TC ${fmtMin(t.duracao_s)}` : "FOR TIME";
  if (t.tipo === "emom" && t.descanso_s) {
    const on = (t.intervalo_s ?? 60) - t.descanso_s;
    return `${t.series ?? 1} x ${fmtMin(on)} ON / ${fmtMin(t.descanso_s)} OFF`;
  }
  if (t.tipo === "emom") {
    const passo = t.intervalo_s ?? 60;
    const n = t.series ?? 1;
    // a cada minuto = EMOM (minutos totais); a cada 2/3 min = E2MOM/E3MOM; resto = Every
    if (passo === 60) return `EMOM ${n} MIN`;
    if (passo % 60 === 0 && passo <= 300) return `E${passo / 60}MOM ${(passo / 60) * n} MIN`;
    return `EVERY ${fmtMinSeg(passo)} x ${n}`;
  }
  if (t.tipo === "rest") return `REST ${fmtMin(t.duracao_s ?? 0)}`;
  return "CRONÔMETRO LIVRE";
}

// Linha de formato do cartão: "DUPLAS - 3 ROUNDS - FOR TIME - TC 14'"
export function formatoDoBloco(b: Pick<BlocoAula, "tipo" | "timer" | "rounds" | "duplas" | "subtitulo">): string {
  const p: string[] = [];
  if (b.duplas) p.push("DUPLAS");
  if (b.rounds) p.push(`${b.rounds} ${b.rounds === 1 ? "ROUND" : "ROUNDS"}`);
  // aquecimento com cap: "TC 6'" (não é For Time)
  if (b.tipo === "warmup" && b.timer?.tipo === "fortime" && b.timer.duracao_s) p.push(`TC ${fmtMin(b.timer.duracao_s)}`);
  else if (b.timer && b.tipo !== "rest") {
    if (b.timer.tipo === "emom" && b.timer.descanso_s && b.subtitulo && !timerDoTexto(b.subtitulo)) p.push(b.subtitulo.toUpperCase());
    p.push(rotuloTimer(b.timer));
  }
  else if (b.tipo === "rest" && b.timer) p.push(rotuloTimer(b.timer));
  if (p.length === 0 && b.subtitulo) return b.subtitulo.toUpperCase();
  return p.join(" - ");
}

// Cargas do dia: [{nivel:"RX", carga:"135/95lbs"}]
export function cargasDaAula(aula: Pick<Aula, "blocos">): { nivel: string; carga: string }[] {
  const out: { nivel: string; carga: string }[] = [];
  for (const b of aula.blocos) {
    if (b.tipo !== "cargas") continue;
    for (const l of b.linhas) {
      const m = /^(RX|AM|SC|Scaled|Iniciante|Intermedi[aá]rio|Avan[cç]ado)\s*[-–:]\s*(.+)$/i.exec(l.trim());
      if (m) out.push({ nivel: m[1].toUpperCase(), carga: m[2].trim() });
      else if (l.trim()) out.push({ nivel: "", carga: l.trim() });
    }
  }
  return out;
}

export const notasDeObs = (aula: Pick<Aula, "blocos">): string[] => aula.blocos.filter((b) => b.tipo === "obs").flatMap((b) => b.notas);

// ---------- compatibilidade com o treino do dia antigo ----------

// WOD principal: o primeiro WOD com AMRAP/For Time; senão o primeiro WOD.
export function wodPrincipal(aula: Pick<Aula, "blocos">): BlocoAula | null {
  const wods = aula.blocos.filter((b) => b.tipo === "wod");
  return wods.find((b) => b.timer?.tipo === "amrap" || b.timer?.tipo === "fortime") ?? wods[0] ?? null;
}

// Preenche titulo/formato/blocos/time_cap_s do treino_do_dia a partir do WOD
// principal, para o "Fazer sozinho" e o ranking do dia seguirem funcionando.
export function legadoDaAula(aula: Aula): { titulo: string; formato: Formato; blocos: Bloco[]; time_cap_s: number | null } {
  const w = wodPrincipal(aula);
  if (!w) return { titulo: (aula.rotulo || "Treino do dia").slice(0, 80), formato: "fortime", blocos: [], time_cap_s: null };
  const amrap = w.timer?.tipo === "amrap";
  const base = blocosDeTexto(w.linhas.filter((l) => l && l !== "…").join("\n"));
  let blocos = base;
  if (!amrap && w.rounds && w.rounds > 1 && base.length > 0) {
    blocos = [];
    for (let r = 0; r < w.rounds && blocos.length + base.length <= 40; r++) blocos.push(...base);
  }
  // "WOD Duplas · DUPLAS · AMRAP 35'" → sem repetir o que já está no título
  const fmt = formatoDoBloco(w)
    .split(" - ")
    .filter((p) => !w.titulo.toUpperCase().includes(p))
    .join(" - ");
  const titulo = `${w.titulo}${fmt ? ` · ${fmt.replace(/ - /g, " · ")}` : ""}`.slice(0, 80);
  return { titulo, formato: amrap ? "amrap" : "fortime", blocos: blocos.slice(0, 40), time_cap_s: w.timer?.duracao_s ?? null };
}

// ---------- validação do que vem do navegador ----------

const TIPOS_BLOCO: TipoBloco[] = ["mobilidade", "warmup", "forca", "wod", "rest", "cargas", "obs", "outro"];
const TIPOS_TIMER: TipoTimer[] = ["amrap", "fortime", "emom", "rest", "livre"];
const txt = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const inteiro = (v: unknown, min: number, max: number): number | null => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

export function sanitizarTimer(v: unknown): Timer | null {
  if (!v || typeof v !== "object") return null;
  const t = v as Record<string, unknown>;
  const tipo = TIPOS_TIMER.includes(t.tipo as TipoTimer) ? (t.tipo as TipoTimer) : null;
  if (!tipo) return null;
  if (tipo === "livre") return { tipo, duracao_s: null };
  if (tipo === "emom") {
    const intervalo = inteiro(t.intervalo_s, 10, 30 * MIN);
    const series = inteiro(t.series, 1, 60);
    if (!intervalo || !series) return null;
    const descanso = inteiro(t.descanso_s, 5, intervalo - 10);
    if (descanso) return { tipo, duracao_s: intervalo * series - descanso, intervalo_s: intervalo, series, descanso_s: descanso };
    return { tipo, duracao_s: intervalo * series, intervalo_s: intervalo, series };
  }
  const dur = inteiro(t.duracao_s, 10, 180 * MIN);
  if (tipo === "fortime") return { tipo, duracao_s: dur };
  return dur ? { tipo, duracao_s: dur } : null;
}

// Aula vinda do formulário/JSON: corta tamanhos, descarta lixo, refaz ids.
export function sanitizarAula(v: unknown): Aula | null {
  if (!v || typeof v !== "object") return null;
  const a = v as Record<string, unknown>;
  const lista = Array.isArray(a.blocos) ? a.blocos.slice(0, 30) : [];
  const blocos: BlocoAula[] = [];
  for (const x of lista) {
    if (!x || typeof x !== "object") continue;
    const b = x as Record<string, unknown>;
    const tipo = TIPOS_BLOCO.includes(b.tipo as TipoBloco) ? (b.tipo as TipoBloco) : "outro";
    const titulo = txt(b.titulo, 60) || "Bloco";
    const linhas = (Array.isArray(b.linhas) ? b.linhas : []).slice(0, 40).map((l) => txt(l, 160));
    const notas = (Array.isArray(b.notas) ? b.notas : []).slice(0, 12).map((l) => txt(l, 300)).filter(Boolean);
    // id que já veio (dia salvo e editado) fica: resultado postado aponta para ele
    const idVeio = typeof b.id === "string" && new RegExp(`^${tipo}-\\d{1,2}$`).test(b.id) ? b.id : "";
    blocos.push({
      id: idVeio,
      tipo,
      titulo,
      grupo: txt(b.grupo, 80) || null,
      subtitulo: txt(b.subtitulo, 120) || null,
      linhas: aparar(linhas),
      notas,
      timer: sanitizarTimer(b.timer),
      rounds: inteiro(b.rounds, 1, 99),
      duplas: b.duplas === true,
    });
  }
  if (blocos.length === 0) return null;
  // Sem id (bloco novo/colado): tipo-posição. Antes TODOS eram renumerados, e
  // remover um bloco no "Editar o treino deste dia" mudava wod-4 para wod-3: o
  // resultado já postado sumia do aluno e o próximo post duplicava.
  const usados = new Set(blocos.map((b) => b.id).filter(Boolean));
  if (usados.size !== blocos.filter((b) => b.id).length) {
    // id repetido: refaz todos
    blocos.forEach((b) => (b.id = ""));
    usados.clear();
  }
  blocos.forEach((b, i) => {
    if (b.id) return;
    let n = i;
    while (usados.has(`${b.tipo}-${n}`) && n < 99) n++;
    b.id = `${b.tipo}-${n}`;
    usados.add(b.id);
  });
  return { v: 1, rotulo: txt(a.rotulo, 60) || null, blocos };
}

// Texto editável de um bloco: linhas normais + notas com "* " na frente.
export function textoDoBloco(b: Pick<BlocoAula, "linhas" | "notas">): string {
  return [...b.linhas, ...(b.notas.length ? (b.linhas.length ? [""] : []).concat(b.notas.map((n) => `* ${n}`)) : [])].join("\n");
}

export function blocoComTexto<T extends Pick<BlocoAula, "linhas" | "notas">>(b: T, texto: string): T {
  const linhas: string[] = [];
  const notas: string[] = [];
  for (const bruta of texto.replace(/\r/g, "").split("\n")) {
    const l = bruta.trim();
    if (/^\*/.test(l)) notas.push(l.replace(/^\*+\s*/, ""));
    else linhas.push(l);
  }
  return { ...b, linhas: aparar(linhas), notas: notas.filter(Boolean) };
}

// Dia postado pela tela antiga (sem `aula`): vira uma aula de um bloco só,
// para TV e o Clube mostrarem igual.
export function aulaDoLegado(t: { titulo: string; formato: Formato; blocos: Bloco[]; time_cap_s: number | null; obs?: string | null }): Aula | null {
  if (!t.titulo && t.blocos.length === 0) return null;
  const timer: Timer | null = t.formato === "amrap" && t.time_cap_s ? { tipo: "amrap", duracao_s: t.time_cap_s } : t.formato === "fortime" ? { tipo: "fortime", duracao_s: t.time_cap_s } : null;
  return {
    v: 1,
    rotulo: null,
    blocos: [{ id: "wod-0", tipo: "wod", titulo: t.titulo || "WOD", grupo: null, subtitulo: null, linhas: t.blocos.map((b) => b.nome), notas: t.obs ? [t.obs] : [], timer, rounds: null, duplas: false }],
  };
}
