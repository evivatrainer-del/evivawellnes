// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Formatos de bloco (migração 22): For Time (Murph) e AMRAP. Funções puras,
// iguais no telão, no celular e no servidor. O HYROX continua em calculo.ts.
//
// Cada toque "terminei" grava um progresso com seq = nº do bloco concluído.
// Bloco atual = blocos[feitos % N]. AMRAP: rounds = floor(feitos / N); o
// placar é feitos (blocos completos) + extra (metros/reps no bloco incompleto,
// informado no fim). For Time: chega quando feitos = N; com time cap, quem não
// terminou é classificado por feitos + extra.
//
// Ordem livre (migração 23, race_provas.ordem_livre também nos formatos de
// bloco): box cheio, cada atleta vai para estação que estiver livre. O round r
// continua sendo as conclusões seq ((r-1)·N, r·N], mas cada conclusão diz QUAL
// bloco fechou (race_progresso.bloco, índice 0-based) e o round só fecha quando
// os N blocos apareceram, em qualquer ordem. Onde o atleta está agora vem de
// race_atletas.bloco_atual ("ir"); sem ele, está "escolhendo". O placar é o
// mesmo (blocos completos); o extra vale para o bloco_atual.

export type Formato = "hyrox" | "fortime" | "amrap";

export type Bloco = { nome: string; unidade?: "m" | "reps" | null; qtd?: number | null };

export type Progresso = {
  id: string;
  prova_id: string;
  atleta_id: string;
  seq: number;
  em: string;
  client_id: string | null;
  // migração 23: índice 0-based do bloco concluído (null/ausente = sequencial)
  bloco?: number | null;
  // migração 25 (evento ATHX): workout do bloco (só o W3 grava progresso)
  workout?: number | null;
};

export type FaseBlocos = "aguardando" | "em_prova" | "finalizado" | "dnf";

export type SituacaoBlocos = {
  atletaId: string;
  largada: number | null;
  fase: FaseBlocos;
  feitos: number; // blocos completos (contíguos a partir do 1)
  rounds: number; // AMRAP: rounds completos
  noRound: number; // blocos completos no round atual
  // índice 0-based do bloco em andamento (null se finalizado). Ordem livre:
  // a estação para onde o atleta foi (bloco_atual), ou null = escolhendo.
  blocoAtual: number | null;
  extra: number | null; // metros/reps no bloco incompleto
  total: number | null; // For Time finalizado: ms; AMRAP: = time cap
  ultimoEm: number | null;
  duracoes: number[]; // ms de cada bloco concluído, na ordem (seq 1..feitos)
  indices: number[]; // índice do bloco de cada conclusão (seq 1..feitos); sequencial = (seq-1) % N
  fimEm: number | null; // ms epoch em que acabou (chegada ou time cap)
  capEsgotado: boolean;
  ordemLivre: boolean;
  feitosNoRound: number[]; // índices (ordenados) dos blocos já fechados no round atual
  faltam: number[]; // índices (ordenados) que ainda faltam no round atual
  // onde o atleta está: numa estação, escolhendo (ordem livre, sem bloco_atual) ou fora de prova
  onde: "estacao" | "escolhendo" | null;
};

// Índice do bloco de uma conclusão: o gravado (ordem livre) ou, sem ele, o da
// sequência. Fora da faixa também cai na sequência (dado velho ou corrompido).
export function indiceDoBloco(seq: number, bloco: number | null | undefined, n: number, ordemLivre: boolean): number {
  const seqIdx = ((seq - 1) % n + n) % n;
  if (!ordemLivre || bloco == null) return seqIdx;
  return Number.isInteger(bloco) && bloco >= 0 && bloco < n ? bloco : seqIdx;
}

// Blocos já fechados no round atual e os que faltam, a partir dos índices das
// conclusões (1..feitos). AMRAP dá a volta a cada N; For Time é um round só.
export function roundAtual(indices: number[], n: number, formato: Formato): { feitosNoRound: number[]; faltam: number[] } {
  const feitos = indices.length;
  const inicio = formato === "amrap" ? feitos - (feitos % n) : 0;
  const set = new Set(indices.slice(inicio));
  const feitosNoRound: number[] = [];
  const faltam: number[] = [];
  for (let i = 0; i < n; i++) (set.has(i) ? feitosNoRound : faltam).push(i);
  return { feitosNoRound, faltam };
}

// Ordem livre: o bloco `bloco` pode ser a conclusão de número `seq`? Confere
// contra o que já foi concluído no mesmo round. Devolve o motivo da recusa ou
// null quando pode. Serve no servidor (validação) e nos testes.
export function motivoRecusaLivre(
  concluidos: { seq: number; bloco: number | null | undefined }[],
  seq: number,
  bloco: number | null | undefined,
  n: number,
  formato: Formato,
): string | null {
  if (bloco == null || !Number.isInteger(bloco) || bloco < 0 || bloco >= n) return "bloco inválido";
  const tam = formato === "amrap" ? n : Math.max(n, 1);
  const r = Math.floor((seq - 1) / tam);
  const mesmoRound = concluidos.filter((c) => c.seq !== seq && Math.floor((c.seq - 1) / tam) === r);
  if (mesmoRound.some((c) => indiceDoBloco(c.seq, c.bloco, n, true) === bloco)) return "bloco já feito neste round";
  return null;
}

export function situarBlocos(
  atleta: { id: string; dnf?: boolean; extra?: number | null; bloco_atual?: number | null },
  largadaIso: string | null | undefined,
  progresso: Progresso[],
  formato: Formato,
  blocos: Bloco[],
  timeCapS: number | null | undefined,
  agora: number,
  ordemLivre = false,
): SituacaoBlocos {
  const n = Math.max(1, blocos.length);
  const largada = largadaIso ? Date.parse(largadaIso) : null;
  const porSeq = new Map<number, { t: number; bloco: number | null | undefined }>();
  for (const p of progresso) {
    if (p.atleta_id !== atleta.id) continue;
    const t = Date.parse(p.em);
    if (Number.isFinite(t) && p.seq >= 1) porSeq.set(p.seq, { t, bloco: p.bloco });
  }
  const capMs = timeCapS && timeCapS > 0 ? timeCapS * 1000 : null;
  const capEm = largada != null && capMs != null ? largada + capMs : null;
  // só conta sequência contígua (um seq faltando = toque perdido/desfeito) e
  // só bloco fechado ATÉ o time cap: toque depois do "TEMPO!" não vale (QA 19/10)
  let feitos = 0;
  while (porSeq.has(feitos + 1) && (capEm == null || porSeq.get(feitos + 1)!.t <= capEm)) feitos++;
  if (formato === "fortime") feitos = Math.min(feitos, n);

  const duracoes: number[] = [];
  const indices: number[] = [];
  let anterior = largada;
  for (let s = 1; s <= feitos; s++) {
    const { t, bloco } = porSeq.get(s)!;
    duracoes.push(anterior != null ? Math.max(0, t - anterior) : 0);
    indices.push(indiceDoBloco(s, bloco, n, ordemLivre));
    anterior = t;
  }
  const ultimoEm = feitos > 0 ? porSeq.get(feitos)!.t : null;
  const capEsgotado = capEm != null && agora >= capEm;

  let fase: FaseBlocos;
  let total: number | null = null;
  let fimEm: number | null = null;
  if (atleta.dnf) fase = "dnf";
  else if (largada == null) fase = "aguardando";
  else if (formato === "fortime" && feitos >= n) {
    fase = "finalizado";
    total = ultimoEm! - largada;
    fimEm = ultimoEm;
  } else if (capEsgotado) {
    fase = "finalizado";
    total = capMs;
    fimEm = capEm;
  } else fase = "em_prova";

  const terminouTudo = formato === "fortime" && feitos >= n;
  const { feitosNoRound, faltam } = terminouTudo ? { feitosNoRound: indices.slice(), faltam: [] as number[] } : roundAtual(indices, n, formato);
  let blocoAtual: number | null;
  if (terminouTudo) blocoAtual = null;
  else if (ordemLivre) {
    // a estação escolhida só vale se ainda falta no round (TERMINEI limpa; dado velho não conta)
    const b = atleta.bloco_atual;
    blocoAtual = b != null && Number.isInteger(b) && faltam.includes(b) ? b : null;
  } else blocoAtual = feitos % n;
  const emProvaOuCap = fase === "em_prova" || (fase === "finalizado" && !terminouTudo);
  return {
    atletaId: atleta.id,
    largada,
    fase,
    feitos,
    rounds: formato === "amrap" ? Math.floor(feitos / n) : 0,
    noRound: formato === "amrap" ? feitos % n : feitos,
    blocoAtual,
    extra: terminouTudo ? null : (atleta.extra ?? null),
    total,
    ultimoEm,
    duracoes,
    indices,
    fimEm,
    capEsgotado,
    ordemLivre,
    feitosNoRound,
    faltam,
    onde: !emProvaOuCap ? null : blocoAtual != null ? "estacao" : "escolhendo",
  };
}

// Quantos atletas estão em cada estação agora (ordem livre): conta o
// bloco_atual de quem está em prova. `exceto` tira o próprio atleta (a tela
// dele mostra os OUTROS). Índice = bloco.
export function ocupacaoEstacoes(sits: SituacaoBlocos[], n: number, exceto?: string | null): number[] {
  const oc: number[] = Array(Math.max(1, n)).fill(0);
  for (const s of sits) {
    if (s.atletaId === exceto || s.fase !== "em_prova" || s.blocoAtual == null) continue;
    if (s.blocoAtual >= 0 && s.blocoAtual < oc.length) oc[s.blocoAtual]++;
  }
  return oc;
}

// UI otimista do "onde estou" (ordem livre): o que está na fila/enviado e o
// Realtime ainda não devolveu vence o servidor. Itens em ordem cronológica
// (enviadas antes da fila): o último manda — "ir" → aquele bloco; "terminei"
// → nenhum (o servidor limpa o bloco_atual ao fechar o bloco).
export function blocoAtualLocal(
  servidor: number | null | undefined,
  locais: { atleta_id: string; seq?: number; ir?: boolean; bloco?: number | null }[],
  atletaId: string,
): number | null {
  let r: number | null | undefined = servidor ?? null;
  for (const m of locais) {
    if (m.atleta_id !== atletaId) continue;
    r = m.ir ? (m.bloco ?? null) : null;
  }
  return r ?? null;
}

// Fração do bloco incompleto (para desempate entre quem parou no mesmo bloco).
function fracao(s: SituacaoBlocos, blocos: Bloco[]): number {
  if (s.blocoAtual == null || s.extra == null) return 0;
  const b = blocos[s.blocoAtual];
  if (!b?.qtd || b.qtd <= 0) return 0;
  return Math.min(0.999, Math.max(0, s.extra / b.qtd));
}

// Ranking: For Time — quem terminou, por tempo; depois por feitos+extra.
// AMRAP — feitos + fração do extra desc; empate: chegou ao último bloco antes.
export function ordenarBlocos<T extends { sit: SituacaoBlocos }>(lista: T[], formato: Formato, blocos: Bloco[]): T[] {
  const peso = (s: SituacaoBlocos) => (s.fase === "dnf" ? 3 : s.fase === "aguardando" ? 2 : 0);
  return [...lista].sort((A, B) => {
    const a = A.sit;
    const b = B.sit;
    if (peso(a) !== peso(b)) return peso(a) - peso(b);
    if (formato === "fortime") {
      const fa = a.total != null && a.feitos >= blocos.length;
      const fb = b.total != null && b.feitos >= blocos.length;
      if (fa !== fb) return fa ? -1 : 1;
      if (fa && fb) return (a.total ?? 0) - (b.total ?? 0);
    }
    const pa = a.feitos + fracao(a, blocos);
    const pb = b.feitos + fracao(b, blocos);
    if (pa !== pb) return pb - pa;
    const ta = (a.ultimoEm ?? Infinity) - (a.largada ?? 0);
    const tb = (b.ultimoEm ?? Infinity) - (b.largada ?? 0);
    return ta - tb;
  });
}

const fmtQtd = (v: number, u: Bloco["unidade"]) => `${Number.isInteger(v) ? v : v.toFixed(1)}${u === "m" ? " m" : u === "reps" ? " reps" : ""}`;

// "3 rounds + 4 blocos + 25 m" (AMRAP) | "32:10" (For Time) | "4 de 5 blocos + 60 reps"
export function placar(s: SituacaoBlocos, formato: Formato, blocos: Bloco[], fmtTempo: (ms: number | null) => string): string {
  const n = blocos.length;
  const extra = s.extra != null && s.extra > 0 && s.blocoAtual != null ? ` + ${fmtQtd(s.extra, blocos[s.blocoAtual]?.unidade)}` : "";
  if (formato === "fortime") {
    if (s.feitos >= n && s.total != null) return fmtTempo(s.total);
    return `${s.feitos} de ${n} blocos${extra}`;
  }
  const r = s.rounds === 1 ? "1 round" : `${s.rounds} rounds`;
  const b = s.noRound === 1 ? "1 bloco" : `${s.noRound} blocos`;
  if (s.rounds === 0) return `${b}${extra}`;
  return s.noRound > 0 ? `${r} + ${b}${extra}` : `${r}${extra}`;
}

// ---------- Modelos prontos ----------

export type Modelo = { id: string; nome: string; formato: Formato; blocos: Bloco[]; time_cap_s: number | null; descricao: string };

export const MODELOS: Modelo[] = [
  {
    id: "murph",
    nome: "Murph",
    formato: "fortime",
    time_cap_s: null,
    descricao: "1 mile run, 100 pull-ups, 200 push-ups, 300 squats, 1 mile run. Divide as reps como quiser dentro de cada bloco.",
    blocos: [
      { nome: "1 mile Run", unidade: "m", qtd: 1609 },
      { nome: "100 Pull-ups", unidade: "reps", qtd: 100 },
      { nome: "200 Push-ups", unidade: "reps", qtd: 200 },
      { nome: "300 Air Squats", unidade: "reps", qtd: 300 },
      { nome: "1 mile Run", unidade: "m", qtd: 1609 },
    ],
  },
  {
    id: "hyrox-amrap-40",
    nome: "HYROX AMRAP 40'",
    formato: "amrap",
    time_cap_s: 40 * 60,
    descricao: "Preparação Hybrid Outdoor. 200 m run juntos entre cada estação, em loop por 40 minutos.",
    blocos: [
      { nome: "200 m Run (juntos)", unidade: "m", qtd: 200 },
      { nome: "500 m SkiErg / Row", unidade: "m", qtd: 500 },
      { nome: "200 m Run (juntos)", unidade: "m", qtd: 200 },
      { nome: "40 m Sled Push 150/100 kg", unidade: "m", qtd: 40 },
      { nome: "200 m Run (juntos)", unidade: "m", qtd: 200 },
      { nome: "60 m Burpee Broad Jump", unidade: "m", qtd: 60 },
      { nome: "200 m Run (juntos)", unidade: "m", qtd: 200 },
      { nome: "100 m Farmer's Carry", unidade: "m", qtd: 100 },
      { nome: "200 m Run (juntos)", unidade: "m", qtd: 200 },
      { nome: "60 m Walking Lunges 50/35 lb", unidade: "m", qtd: 60 },
      { nome: "200 m Run (juntos)", unidade: "m", qtd: 200 },
      { nome: "40 Wall Balls 20/14 lb", unidade: "reps", qtd: 40 },
    ],
  },
];

// Treino livre: um bloco por linha. Reconhece "200m Run", "40 Wall Balls",
// "60m Burpees", "1 mile Run" para saber a unidade e a quantidade do extra.
export function blocosDeTexto(texto: string): Bloco[] {
  return texto
    .split("\n")
    .map((l) => l.replace(/^[\s*•\-–]+/, "").trim())
    .filter((l) => l.length > 1 && !/^(time ?cap|amrap|for time)\b/i.test(l))
    .slice(0, 40)
    .map((nome) => {
      const mile = /^(\d+(?:[.,]\d+)?)\s*miles?\b/i.exec(nome);
      if (mile) return { nome, unidade: "m" as const, qtd: Math.round(Number(mile[1].replace(",", ".")) * 1609) };
      const km = /^(\d+(?:[.,]\d+)?)\s*km\b/i.exec(nome);
      if (km) return { nome, unidade: "m" as const, qtd: Math.round(Number(km[1].replace(",", ".")) * 1000) };
      const m = /^(\d+)\s*m\b/i.exec(nome);
      if (m) return { nome, unidade: "m" as const, qtd: Number(m[1]) };
      const r = /^(\d+)\s+\D/.exec(nome);
      if (r) return { nome, unidade: "reps" as const, qtd: Number(r[1]) };
      return { nome, unidade: null, qtd: null };
    });
}

// Lê o time cap e o tipo do texto colado no treino livre: "Time Cap: 40
// minutos", "AMRAP: 40 min", "AMRAP 25'". Devolve null quando não acha.
export function lerTimeCapDoTexto(texto: string): { time_cap_s: number | null; amrap: boolean } {
  const amrap = /\bamrap\b/i.test(texto);
  const m =
    /time\s*cap[^\d]{0,6}(\d{1,3})(?:\s*[:h]\s*(\d{2}))?/i.exec(texto) ??
    /amrap[^\d]{0,6}(\d{1,3})\s*(?:min|'|minutos)/i.exec(texto);
  if (!m) return { time_cap_s: null, amrap };
  const min = Number(m[1]);
  const seg = m[2] ? Number(m[2]) : 0;
  const total = min * 60 + seg;
  return { time_cap_s: total >= 60 && total <= 180 * 60 ? total : null, amrap };
}
