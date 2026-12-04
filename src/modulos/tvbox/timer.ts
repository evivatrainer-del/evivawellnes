// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Relógio da TV Box, calculado a partir do estado gravado (tabela
// `tvbox_estado`, migração 28) — NUNCA contado localmente: a TV que recarrega
// volta exatamente no ponto. Todas as horas são do servidor (o navegador
// corrige o próprio relógio por /clube/api/tvbox (GET), mesmo padrão do ProvaProvider).
//
// Corrida = { inicio_em, pausado_em, pausa_ms, ajuste_s }:
//   inicio_em  hora em que o relógio sai do zero (play + 3 s de contagem 3-2-1)
//   pausado_em hora da pausa em curso (null = rodando)
//   pausa_ms   pausas já encerradas, somadas
//   ajuste_s   +/- 1 min do coach: muda a DURAÇÃO quando o bloco tem tempo
//              (AMRAP, cap, rest) e o DECORRIDO quando não tem (livre, EMOM)
// Funções puras; testes em timer.test.ts.

import { partesDaAula, type Aula, type Timer } from "./aula";

export const CONTAGEM_MS = 3000;

export type Corrida = { inicio_em: string; pausado_em: string | null; pausa_ms: number; ajuste_s: number };

export type Fase = "aguardando" | "contagem" | "valendo" | "pausado" | "fim";

export type Leitura = {
  fase: Fase;
  contagem: number | null; // 3, 2, 1 na contagem
  decorrido_ms: number; // desde o zero (já com ajuste no livre/EMOM)
  mostrador_ms: number; // o número grande
  regressivo: boolean;
  serie: number | null; // EMOM: série atual (1..N)
  series: number | null;
  restante_ms: number | null; // até o fim do bloco (null = sem fim)
  volta_restante_ms: number | null; // EMOM: até a próxima série
  descanso: boolean; // bloco de rest
  alerta: null | "ultimo_minuto" | "dez_segundos";
};

const ms = (iso: string | null | undefined): number => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : NaN;
};

// Timer que vale de fato: sem timer, o play roda um cronômetro livre.
export const timerEfetivo = (t: Timer | null | undefined): Timer => t ?? { tipo: "livre", duracao_s: null };

// Duração total em ms (null = sem fim)
function duracaoMs(t: Timer, ajuste_s: number): number | null {
  if (t.tipo === "livre") return null;
  // com descanso dentro da série: termina no fim da última parte valendo
  if (t.tipo === "emom") return ((t.intervalo_s ?? 60) * (t.series ?? 1) - (t.descanso_s ?? 0)) * 1000;
  if (t.duracao_s == null) return null; // for time sem cap
  return Math.max(0, (t.duracao_s + ajuste_s) * 1000);
}

const ajustaDecorrido = (t: Timer) => t.tipo === "livre" || t.tipo === "emom" || (t.tipo === "fortime" && t.duracao_s == null);

export function lerTimer(timer: Timer | null | undefined, c: Corrida | null | undefined, agora: number): Leitura {
  const t = timerEfetivo(timer);
  const regressivo = t.tipo === "amrap" || t.tipo === "rest" || t.tipo === "emom";
  const descanso = t.tipo === "rest";
  const series = t.tipo === "emom" ? (t.series ?? 1) : null;
  const ajuste = c?.ajuste_s ?? 0;
  const dur = duracaoMs(t, ajustaDecorrido(t) ? 0 : ajuste);
  const base: Leitura = {
    fase: "aguardando",
    contagem: null,
    decorrido_ms: 0,
    mostrador_ms: t.tipo === "emom" ? ((t.intervalo_s ?? 60) - (t.descanso_s ?? 0)) * 1000 : regressivo ? (dur ?? 0) : 0,
    regressivo,
    serie: series ? 1 : null,
    series,
    restante_ms: dur,
    volta_restante_ms: t.tipo === "emom" ? (t.intervalo_s ?? 60) * 1000 : null,
    descanso,
    alerta: null,
  };
  const inicio = ms(c?.inicio_em);
  if (!c || !Number.isFinite(inicio)) return base;
  const pausa = ms(c.pausado_em);
  const ref = Number.isFinite(pausa) ? pausa : agora;
  const bruto = ref - inicio - (c.pausa_ms || 0);
  if (bruto < 0) {
    return { ...base, fase: Number.isFinite(pausa) ? "pausado" : "contagem", contagem: Math.min(3, Math.ceil(-bruto / 1000)) };
  }
  const dec = Math.max(0, bruto + (ajustaDecorrido(t) ? ajuste * 1000 : 0));
  const out: Leitura = { ...base, decorrido_ms: dec, fase: Number.isFinite(pausa) ? "pausado" : "valendo" };

  if (dur != null && dec >= dur) {
    return {
      ...out,
      fase: "fim",
      mostrador_ms: regressivo ? 0 : dur,
      restante_ms: 0,
      serie: series,
      volta_restante_ms: series ? 0 : null,
    };
  }
  if (t.tipo === "emom") {
    const passo = (t.intervalo_s ?? 60) * 1000;
    const serie = Math.min(series ?? 1, Math.floor(dec / passo) + 1);
    const volta = passo - (dec % passo);
    out.serie = serie;
    out.volta_restante_ms = volta;
    out.mostrador_ms = volta;
    // ON / OFF: o relógio mostra o que falta da parte (valendo ou descanso)
    const off = (t.descanso_s ?? 0) * 1000;
    if (off > 0) {
      const naVolta = dec % passo;
      const on = passo - off;
      if (naVolta < on) out.mostrador_ms = on - naVolta;
      else {
        out.descanso = true;
        out.mostrador_ms = passo - naVolta;
      }
    }
  } else {
    out.mostrador_ms = regressivo ? (dur ?? 0) - dec : dec;
  }
  out.restante_ms = dur == null ? null : dur - dec;
  const alvo = out.restante_ms;
  if (alvo != null && t.tipo !== "rest") {
    if (alvo <= 10_000) out.alerta = "dez_segundos";
    else if (alvo <= 60_000 && (dur ?? 0) > 60_000) out.alerta = "ultimo_minuto";
  }
  return out;
}

// "07:42"; regressivo arredonda para cima (mostra 00:01 até acabar), progressivo para baixo
export function fmtRelogio(msTotal: number, regressivo: boolean): string {
  const s = Math.max(0, regressivo ? Math.ceil(msTotal / 1000 - 1e-9) : Math.floor(msTotal / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${String(m).padStart(2, "0")}:${ss}`;
}

// ---------- estado da TV e ações do coach ----------

export type EstadoTv = {
  tela: string;
  data: string | null; // AAAA-MM-DD da aula na tela
  modalidade: string | null; // "Cross", "HYROX"... (null = deduzir da grade)
  horario: string | null; // "09:00" (null = deduzir da grade)
  parte: number; // índice em partesDaAula(aula)
  livre: boolean; // cronômetro livre no lugar do timer da parte
  corrida: Corrida | null;
  aula: Aula | null; // retrato da aula (a TV lê com a chave pública só esta tabela)
  atualizado_em: string | null;
};

export type Acao =
  | { tipo: "parte"; parte: number }
  | { tipo: "proximo" }
  | { tipo: "anterior" }
  | { tipo: "play" }
  | { tipo: "pausar" }
  | { tipo: "retomar" }
  | { tipo: "zerar" }
  | { tipo: "ajustar"; segundos: number }
  | { tipo: "livre" }
  | { tipo: "turma"; modalidade: string | null; horario: string | null }
  | { tipo: "aula"; data: string; aula: Aula | null }
  // interna (servidor, nunca do celular): o coach editou a aula do dia que está
  // na TV; troca o conteúdo e mantém a parte e o relógio onde estavam
  | { tipo: "atualizar_aula"; data: string; aula: Aula | null };

export const ACOES = ["parte", "proximo", "anterior", "play", "pausar", "retomar", "zerar", "ajustar", "livre", "turma", "aula"] as const;

export const estadoVazio = (tela: string): EstadoTv => ({ tela, data: null, modalidade: null, horario: null, parte: 0, livre: false, corrida: null, aula: null, atualizado_em: null });

export function timerDaParte(e: Pick<EstadoTv, "aula" | "parte" | "livre">): Timer | null {
  if (e.livre) return { tipo: "livre", duracao_s: null };
  if (!e.aula) return null;
  return partesDaAula(e.aula)[e.parte]?.timer ?? null;
}

const isoDe = (t: number) => new Date(t).toISOString();

// Parte que é só descanso (bloco "Rest")
export function parteEhRest(aula: Pick<Aula, "blocos">, parte: number): boolean {
  const p = partesDaAula(aula)[parte];
  return !!p && p.blocos.every((i) => aula.blocos[i]?.tipo === "rest");
}

// Quando o relógio da parte acaba sozinho (ms do servidor), ou null se não acaba
function fimDaParte(e: EstadoTv): number | null {
  const c = e.corrida;
  if (!c || c.pausado_em) return null;
  const t = timerEfetivo(timerDaParte(e));
  const ajuste = c.ajuste_s ?? 0;
  const ajustaDec = ajustaDecorrido(t);
  const dur = duracaoMs(t, ajustaDec ? 0 : ajuste);
  if (dur == null) return null;
  const inicio = Date.parse(c.inicio_em);
  if (!Number.isFinite(inicio)) return null;
  return inicio + (c.pausa_ms || 0) + dur - (ajustaDec ? ajuste * 1000 : 0);
}

// REST ENCADEADO (15/11/2026): "WOD 1 · Rest 4 min · WOD 2" roda sozinho.
// Acabou a parte e a próxima é Rest → o Rest começa na hora; acabou o Rest →
// a parte seguinte começa na hora, já valendo. Pausado não anda; cronômetro
// livre não encadeia. Puro: a TV, o controle e o servidor chegam no mesmo
// estado só pelo relógio, sem ninguém gravar nada no meio.
export function estadoEncadeado(e: EstadoTv, agora: number): EstadoTv {
  let cur = e;
  for (let guarda = 0; guarda < 6; guarda++) {
    if (!cur.aula || !cur.corrida || cur.livre || cur.corrida.pausado_em) return cur;
    const n = partesDaAula(cur.aula).length;
    if (cur.parte + 1 >= n) return cur;
    if (!parteEhRest(cur.aula, cur.parte + 1) && !parteEhRest(cur.aula, cur.parte)) return cur;
    const fim = fimDaParte(cur);
    if (fim == null || agora < fim) return cur;
    cur = { ...cur, parte: cur.parte + 1, livre: false, corrida: { inicio_em: isoDe(fim), pausado_em: null, pausa_ms: 0, ajuste_s: 0 } };
  }
  return cur;
}

// Aplica a ação do coach. `agora` = hora do servidor. Devolve o estado novo
// (mesmo objeto se a ação não muda nada, ex.: pausar o que já está pausado).
export function aplicarAcao(e: EstadoTv, a: Acao, agora: number): EstadoTv {
  const n = e.aula ? partesDaAula(e.aula).length : 0;
  const carimbo = { atualizado_em: isoDe(agora) };
  const irPara = (p: number): EstadoTv => {
    const parte = Math.max(0, Math.min(Math.max(0, n - 1), p));
    if (parte === e.parte && !e.corrida && !e.livre) return e;
    // ir para um Rest já começa o descanso (sem 3-2-1); ele emenda na parte seguinte
    if (e.aula && parte !== e.parte && parteEhRest(e.aula, parte)) return { ...e, ...carimbo, parte, livre: false, corrida: { inicio_em: isoDe(agora), pausado_em: null, pausa_ms: 0, ajuste_s: 0 } };
    return { ...e, ...carimbo, parte, corrida: null, livre: false };
  };
  switch (a.tipo) {
    case "parte":
      return irPara(Math.round(a.parte));
    case "proximo":
      return irPara(e.parte + 1);
    case "anterior":
      return irPara(e.parte - 1);
    case "play":
      // play num relógio que acabou ou nunca rodou: começa do zero, com 3-2-1
      return { ...e, ...carimbo, corrida: { inicio_em: isoDe(agora + CONTAGEM_MS), pausado_em: null, pausa_ms: 0, ajuste_s: e.corrida?.ajuste_s ?? 0 } };
    case "pausar":
      if (!e.corrida || e.corrida.pausado_em) return e;
      return { ...e, ...carimbo, corrida: { ...e.corrida, pausado_em: isoDe(agora) } };
    case "retomar": {
      if (!e.corrida?.pausado_em) return e;
      const p = Date.parse(e.corrida.pausado_em);
      return { ...e, ...carimbo, corrida: { ...e.corrida, pausado_em: null, pausa_ms: (e.corrida.pausa_ms || 0) + Math.max(0, agora - p) } };
    }
    case "zerar":
      return { ...e, ...carimbo, corrida: null, livre: false };
    case "ajustar": {
      const d = Math.max(-600, Math.min(600, Math.round(a.segundos)));
      if (!d) return e;
      const timer = timerEfetivo(timerDaParte(e));
      const atual = e.corrida?.ajuste_s ?? 0;
      let ajuste = atual + d;
      // duração nunca fica negativa
      if (!ajustaDecorrido(timer) && timer.duracao_s != null) ajuste = Math.max(-timer.duracao_s, ajuste);
      // só com o relógio já disparado (antes do play o mostrador é a duração do bloco)
      if (!e.corrida) return e;
      return { ...e, ...carimbo, corrida: { ...e.corrida, ajuste_s: ajuste } };
    }
    case "livre":
      return { ...e, ...carimbo, livre: true, corrida: { inicio_em: isoDe(agora + CONTAGEM_MS), pausado_em: null, pausa_ms: 0, ajuste_s: 0 } };
    case "turma":
      return { ...e, ...carimbo, modalidade: a.modalidade?.trim().slice(0, 30) || null, horario: a.horario && /^\d{2}:\d{2}$/.test(a.horario) ? a.horario : null };
    case "aula":
      return { ...e, ...carimbo, data: a.data, aula: a.aula, parte: 0, corrida: null, livre: false };
    case "atualizar_aula": {
      if (e.data !== a.data) return e;
      const m = a.aula ? partesDaAula(a.aula).length : 0;
      return { ...e, ...carimbo, aula: a.aula, parte: Math.max(0, Math.min(Math.max(0, m - 1), e.parte)) };
    }
  }
}

// Valida a ação crua que veio do celular do coach
export function lerAcao(v: unknown): Acao | null {
  if (!v || typeof v !== "object") return null;
  const a = v as Record<string, unknown>;
  switch (a.tipo) {
    case "parte":
      return Number.isFinite(Number(a.parte)) ? { tipo: "parte", parte: Number(a.parte) } : null;
    case "ajustar":
      return Number.isFinite(Number(a.segundos)) ? { tipo: "ajustar", segundos: Number(a.segundos) } : null;
    case "turma":
      return { tipo: "turma", modalidade: a.modalidade ? String(a.modalidade) : null, horario: a.horario ? String(a.horario) : null };
    case "proximo":
    case "anterior":
    case "play":
    case "pausar":
    case "retomar":
    case "zerar":
    case "livre":
      return { tipo: a.tipo };
    default:
      return null;
  }
}

// Linha do banco → EstadoTv (tolerante a coluna faltando)
export function estadoDaLinha(l: Record<string, unknown> | null | undefined, tela: string): EstadoTv {
  if (!l) return estadoVazio(tela);
  const c = l.corrida as Corrida | null;
  return {
    tela: String(l.tela ?? tela),
    data: (l.data as string | null) ?? null,
    modalidade: (l.modalidade as string | null) ?? null,
    horario: (l.horario as string | null) ?? null,
    parte: Number(l.parte ?? 0) || 0,
    livre: l.livre === true,
    corrida: c && typeof c === "object" && typeof c.inicio_em === "string" ? { inicio_em: c.inicio_em, pausado_em: c.pausado_em ?? null, pausa_ms: Number(c.pausa_ms) || 0, ajuste_s: Number(c.ajuste_s) || 0 } : null,
    aula: (l.aula as Aula | null) ?? null,
    atualizado_em: (l.atualizado_em as string | null) ?? null,
  };
}

export const TELA_PRINCIPAL = "principal";
export const telaValida = (t: unknown): string | null => {
  const s = String(t ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{1,40}$/.test(s) ? s : null;
};
