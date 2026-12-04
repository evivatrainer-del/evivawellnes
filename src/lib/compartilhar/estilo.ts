// Estilos do "Compartilhar no Instagram" (pedido do Bruno, 18/11/2026):
// modelos prontos que a pessoa folheia com setas (clássico, minimal, só o
// número...) e, por cima, ajustes livres: TAMANHO (o mais pedido), cor do
// texto, cor de destaque, fonte, alinhamento, rótulos, cartão, assinatura,
// qual número é o destaque e, na imagem pronta, fundo (marca, preto ou a
// própria foto) e posição.
//
// Tudo puro e testável (layout com `medir` injetável). O desenho em canvas
// fica no fim do arquivo. Os itens (o que vai na imagem) continuam vindo de
// compartilhar.ts: aqui só se decide COMO eles aparecem.
//
// Tamanho no adesivo: o PNG tem sempre 1080 de largura (o Instagram cola o
// adesivo numa largura padrão), então "P" ocupa menos da largura de verdade
// e chega menor no Stories, sem a pessoa precisar pinçar.

import {
  LARGURA,
  STORY_ALTURA,
  STORY_MARGEM_SEGURA,
  encaixarPx,
  fundoStory,
  type DadosCompartilhar,
  type FontesCompartilhar,
  type FormatoImagem,
  type ItemCompartilhar,
  type Medir,
  itensDisponiveis,
  itensLigados,
  medirComCtx,
  quebrarPlacar,
} from "./compartilhar";

export type Arranjo = "pilha" | "linha" | "numero" | "coluna";
export type Tamanho = "P" | "M" | "G";

export type Opcoes = {
  arranjo: Arranjo;
  tamanho: Tamanho;
  tinta: "claro" | "escuro"; // texto branco (foto escura) ou preto (foto clara)
  destaque: "verde" | "neutro"; // cor dos rótulos e selos
  fonte: "condensada" | "moderna" | "leve"; // fonte dos números
  alinhar: "esquerda" | "centro";
  rotulos: boolean; // "DURAÇÃO", "CALORIAS" em cima dos números
  cartao: boolean; // fundo translúcido atrás do conteúdo
  assinatura: "logo" | "logo_pequena" | "texto";
  heroi: string | null; // id do item em destaque (null = automático)
  fundo: "marca" | "preto" | "foto"; // só imagem pronta
  posicao: "topo" | "meio" | "base"; // só imagem pronta
};

export const ESCALA: Record<Tamanho, number> = { P: 0.68, M: 1, G: 1.3 };

type Estilo = Omit<Opcoes, "heroi" | "fundo" | "posicao">;

// Modelos prontos, na ordem das setas. O primeiro é o visual de antes.
export const MODELOS: { id: string; nome: string; estilo: Estilo }[] = [
  { id: "classico", nome: "Clássico", estilo: { arranjo: "pilha", tamanho: "M", tinta: "claro", destaque: "verde", fonte: "condensada", alinhar: "esquerda", rotulos: true, cartao: false, assinatura: "logo" } },
  { id: "minimal", nome: "Minimal", estilo: { arranjo: "linha", tamanho: "P", tinta: "claro", destaque: "verde", fonte: "moderna", alinhar: "esquerda", rotulos: true, cartao: false, assinatura: "logo_pequena" } },
  { id: "numero", nome: "Só o número", estilo: { arranjo: "numero", tamanho: "G", tinta: "claro", destaque: "verde", fonte: "condensada", alinhar: "centro", rotulos: true, cartao: false, assinatura: "logo_pequena" } },
  { id: "cartao", nome: "Cartão", estilo: { arranjo: "pilha", tamanho: "M", tinta: "claro", destaque: "verde", fonte: "condensada", alinhar: "esquerda", rotulos: true, cartao: true, assinatura: "logo" } },
  { id: "lista", nome: "Lista", estilo: { arranjo: "coluna", tamanho: "P", tinta: "claro", destaque: "verde", fonte: "moderna", alinhar: "esquerda", rotulos: true, cartao: false, assinatura: "logo_pequena" } },
  { id: "centro", nome: "Centralizado", estilo: { arranjo: "linha", tamanho: "M", tinta: "claro", destaque: "verde", fonte: "condensada", alinhar: "centro", rotulos: true, cartao: false, assinatura: "logo" } },
  { id: "discreto", nome: "Discreto", estilo: { arranjo: "linha", tamanho: "P", tinta: "claro", destaque: "neutro", fonte: "leve", alinhar: "esquerda", rotulos: false, cartao: false, assinatura: "texto" } },
  { id: "claro", nome: "Foto clara", estilo: { arranjo: "pilha", tamanho: "M", tinta: "escuro", destaque: "verde", fonte: "condensada", alinhar: "esquerda", rotulos: true, cartao: false, assinatura: "logo" } },
];

export const OPCOES_PADRAO: Opcoes = { ...MODELOS[0].estilo, heroi: null, fundo: "marca", posicao: "meio" };

const CHAVES_ESTILO: (keyof Estilo)[] = ["arranjo", "tamanho", "tinta", "destaque", "fonte", "alinhar", "rotulos", "cartao", "assinatura"];

// Índice do modelo que bate com as opções atuais (-1 = personalizado).
export function modeloDe(op: Opcoes): number {
  return MODELOS.findIndex((m) => CHAVES_ESTILO.every((k) => m.estilo[k] === op[k]));
}

// Aplica um modelo sem perder o que é da imagem (fundo, posição, destaque).
export function aplicarModelo(op: Opcoes, i: number): Opcoes {
  const m = MODELOS[((i % MODELOS.length) + MODELOS.length) % MODELOS.length];
  return { ...op, ...m.estilo };
}

const VALORES: { [K in keyof Opcoes]?: readonly unknown[] } = {
  arranjo: ["pilha", "linha", "numero", "coluna"],
  tamanho: ["P", "M", "G"],
  tinta: ["claro", "escuro"],
  destaque: ["verde", "neutro"],
  fonte: ["condensada", "moderna", "leve"],
  alinhar: ["esquerda", "centro"],
  rotulos: [true, false],
  cartao: [true, false],
  assinatura: ["logo", "logo_pequena", "texto"],
  fundo: ["marca", "preto", "foto"],
  posicao: ["topo", "meio", "base"],
};

// Lê o favorito guardado no aparelho (qualquer lixo cai no padrão, campo a
// campo). "foto" não volta: a foto não fica guardada.
export function normalizarOpcoes(x: unknown): Opcoes {
  const o = { ...OPCOES_PADRAO };
  if (!x || typeof x !== "object") return o;
  const src = x as Record<string, unknown>;
  for (const k of Object.keys(VALORES) as (keyof Opcoes)[]) {
    if (VALORES[k]!.includes(src[k])) (o as Record<string, unknown>)[k] = src[k];
  }
  if (typeof src.heroi === "string" && src.heroi.length < 40) o.heroi = src.heroi;
  if (o.fundo === "foto") o.fundo = "marca";
  return o;
}

// Itens ligados com o destaque escolhido: o item `heroi` vira o número grande
// (se estiver ligado); sem escolha, vale o herói natural (tempo/placar) ou a
// primeira métrica.
export function itensComDestaque(itens: ItemCompartilhar[], heroi: string | null): ItemCompartilhar[] {
  const candidatos = candidatosDestaque(itens);
  const alvo = (heroi && candidatos.find((i) => i.id === heroi)) || candidatos.find((i) => i.heroi) || candidatos[0] || null;
  return itens.map((i) => ({ ...i, heroi: alvo != null && i.id === alvo.id }));
}

// Itens que podem ser destaque (para folha oferecer).
export function candidatosDestaque(itens: ItemCompartilhar[]): ItemCompartilhar[] {
  // nível (RX/AM/SC) não é número: não vira destaque
  return itens.filter((i) => !["nome", "treino", "data", "categoria", "nivel"].includes(i.id));
}

// ---------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------

export type Cor = "texto" | "suave" | "destaque";

export type Peca =
  | { tipo: "txt"; texto: string; x: number; y: number; px: number; familia: string; peso: number; cor: Cor; tracking: number }
  | { tipo: "logo"; x: number; y: number; w: number; h: number }
  | { tipo: "selo"; texto: string; x: number; y: number; px: number; w: number; h: number };

export type LayoutEstilo = {
  largura: number;
  altura: number;
  pecas: Peca[];
  painel: { x: number; y: number; w: number; h: number; r: number } | null;
  conteudo: { y: number; h: number }; // faixa ocupada (para o degradê da foto)
  rodape: boolean; // story com fundo da marca/preto: @ + site no pé
};

// Linha do layout: peças com x relativo ao início da linha, y relativo ao topo.
type Linha = { w: number; h: number; pecas: Peca[]; gapDepois: number };

type Fonte = { familia: string; peso: number; base: number }; // base: fator de altura útil

function fonteValor(op: Opcoes, f: FontesCompartilhar): Fonte {
  if (op.fonte === "moderna") return { familia: f.titulo, peso: 600, base: 0.74 };
  if (op.fonte === "leve") return { familia: f.texto, peso: 500, base: 0.72 };
  return { familia: f.display, peso: 400, base: 0.92 };
}

function larguraTxt(medir: Medir, texto: string, px: number, familia: string, peso: number, tracking: number) {
  return medir(texto, px, familia, peso) + tracking * Math.max(0, texto.length - 1);
}

function txt(medir: Medir, texto: string, px: number, familia: string, peso: number, cor: Cor, tracking = 0): { peca: Peca; w: number } {
  return { peca: { tipo: "txt", texto, x: 0, y: 0, px, familia, peso, cor, tracking }, w: larguraTxt(medir, texto, px, familia, peso, tracking) };
}

// rótulo pequeno em caixa alta, espaçado (cabe na largura reduzindo)
function rotulo(medir: Medir, texto: string, px0: number, f: FontesCompartilhar, maxW: number, cor: Cor = "destaque") {
  const t = texto.toUpperCase();
  let px = px0;
  while (px > 14 && larguraTxt(medir, t, px, f.texto, 700, Math.round(px * 0.18)) > maxW) px -= 2;
  return txt(medir, t, px, f.texto, 700, cor, Math.round(px * 0.18));
}

function linhaTexto(p: { peca: Peca; w: number }, px: number, gap: number): Linha {
  const peca = { ...p.peca, y: px } as Peca;
  return { w: p.w, h: Math.round(px * 1.12), pecas: [peca], gapDepois: gap };
}

// Bloco métrica: rótulo em cima, valor embaixo (ou só valor sem rótulos).
function blocoMetrica(medir: Medir, it: ItemCompartilhar, pxV0: number, pxR: number, fv: Fonte, f: FontesCompartilhar, op: Opcoes, maxW: number, s: number) {
  const pxV = encaixarPx(medir, it.valor, pxV0, fv.familia, maxW, Math.round(pxV0 * 0.45), fv.peso);
  const v = txt(medir, it.valor, pxV, fv.familia, fv.peso, "texto");
  const pecas: Peca[] = [];
  let topo = 0;
  let w = v.w;
  if (op.rotulos) {
    const r = rotulo(medir, it.rotulo, pxR, f, maxW, op.destaque === "verde" ? "destaque" : "suave");
    pecas.push({ ...r.peca, y: pxR } as Peca);
    w = Math.max(w, r.w);
    topo = pxR + Math.round(14 * s);
  }
  pecas.push({ ...v.peca, y: topo + Math.round(pxV * fv.base) } as Peca);
  return { w: Math.min(maxW, Math.ceil(w)), h: topo + Math.round(pxV * (fv.base + 0.08)), pecas };
}

// Métricas lado a lado, quebrando linha quando não cabem.
function fluir(blocos: { w: number; h: number; pecas: Peca[] }[], maxW: number, gap: number, gapLinha: number): Linha[] {
  const linhas: Linha[] = [];
  let atual: Linha | null = null;
  for (const b of blocos) {
    if (atual && atual.w + gap + b.w > maxW) {
      linhas.push(atual);
      atual = null;
    }
    const dx: number = atual ? atual.w + gap : 0;
    const pecas = b.pecas.map((p) => ({ ...p, x: p.x + dx }) as Peca);
    if (!atual) atual = { w: b.w, h: b.h, pecas, gapDepois: gapLinha };
    else {
      atual.w = dx + b.w;
      atual.h = Math.max(atual.h, b.h);
      atual.pecas.push(...pecas);
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

export function layoutEstilo(
  todos: ItemCompartilhar[],
  selos: string[],
  medir: Medir,
  f: FontesCompartilhar,
  logo: { w: number; h: number } | null,
  op: Opcoes,
  modo: FormatoImagem,
  escala?: number, // interno: o story encolhe sozinho se não couber na zona segura
): LayoutEstilo {
  const s = escala ?? ESCALA[op.tamanho];
  const story = modo === "story";
  const margem = story ? 80 : 48;
  const pad = op.cartao ? Math.round(44 * s) : 0;
  const maxW = LARGURA - margem * 2 - pad * 2;
  const fv = fonteValor(op, f);
  const rodape = story && op.fundo !== "foto";

  const itens = itensComDestaque(todos, op.heroi);
  const heroi = itens.find((i) => i.heroi) ?? null;
  const nome = itens.find((i) => i.id === "nome");
  const treino = itens.find((i) => i.id === "treino");
  const data = itens.find((i) => i.id === "data");
  const categoria = itens.find((i) => i.id === "categoria");
  const metricas = itens.filter((i) => !i.heroi && !["nome", "treino", "data", "categoria"].includes(i.id));
  const contexto = [treino?.valor, data?.valor].filter(Boolean).join("  ·  ");

  const L: Linha[] = [];
  const corR: Cor = op.destaque === "verde" ? "destaque" : "suave";

  // assinatura no topo (logo); "texto" vai no pé
  const usarLogo = logo && op.assinatura !== "texto";
  if (usarLogo) {
    const w = Math.min(maxW, Math.round((op.assinatura === "logo" ? (story ? 360 : 300) : story ? 200 : 170) * s));
    const h = Math.round((w * logo.h) / logo.w);
    L.push({ w, h, pecas: [{ tipo: "logo", x: 0, y: 0, w, h }], gapDepois: Math.round(30 * s) });
  }

  const linhaContexto = (px: number, gap: number) => {
    if (!contexto) return;
    const r = rotulo(medir, contexto, Math.round(px * s), f, maxW, corR);
    L.push(linhaTexto(r, r.peca.tipo === "txt" ? r.peca.px : 0, Math.round(gap * s)));
  };
  const linhaNome = (px0: number) => {
    if (!nome) return;
    const px = encaixarPx(medir, nome.valor, Math.round(px0 * s), f.titulo, maxW, 22, 600);
    L.push(linhaTexto(txt(medir, nome.valor, px, f.titulo, 600, "texto"), px, Math.round(14 * s)));
  };
  const linhaCategoria = () => {
    if (!categoria) return;
    const px = encaixarPx(medir, categoria.valor, Math.round(32 * s), f.texto, maxW, 18, 500);
    L.push(linhaTexto(txt(medir, categoria.valor, px, f.texto, 500, "suave"), px, Math.round(24 * s)));
  };
  const linhasSelos = () => {
    for (const t of selos) {
      const px = Math.round(24 * s);
      const tt = t.toUpperCase();
      const w = Math.min(maxW, Math.ceil(larguraTxt(medir, tt, px, f.texto, 700, 3) + 40 * s));
      const h = Math.round(44 * s);
      L.push({ w, h, pecas: [{ tipo: "selo", texto: tt, x: 0, y: 0, px, w, h }], gapDepois: Math.round(16 * s) });
    }
  };
  const linhasHeroi = (pxGrande: number) => {
    if (!heroi) return;
    if (op.rotulos) {
      const r = rotulo(medir, heroi.rotulo, Math.round(26 * s), f, maxW, corR);
      L.push(linhaTexto(r, r.peca.tipo === "txt" ? r.peca.px : 0, Math.round(10 * s)));
    }
    const partes = heroi.valor.length > 12 ? quebrarPlacar(heroi.valor) : [heroi.valor];
    const base = partes.length > 1 || heroi.valor.length > 9 ? pxGrande * 0.68 : pxGrande;
    partes.forEach((l, i) => {
      const px = encaixarPx(medir, l, Math.round((i === 0 ? base : base * 0.6) * s), fv.familia, maxW, 40, fv.peso);
      const t = txt(medir, l, px, fv.familia, fv.peso, "texto");
      L.push({ w: t.w, h: Math.round(px * (fv.base + 0.06)), pecas: [{ ...t.peca, y: Math.round(px * fv.base) } as Peca], gapDepois: Math.round((i === partes.length - 1 ? 34 : 8) * s) });
    });
  };

  if (op.arranjo === "pilha") {
    linhaContexto(34, 20);
    linhaCategoria();
    linhasSelos();
    linhasHeroi(story ? 280 : 300);
    if (metricas.length) {
      const blocos = metricas.map((m) => blocoMetrica(medir, m, Math.round(90 * s), Math.round(24 * s), fv, f, op, maxW, s));
      L.push(...fluir(blocos, maxW, Math.round(56 * s), Math.round(30 * s)));
    }
    linhaNome(52);
  } else if (op.arranjo === "linha") {
    // tudo numa faixa só (estilo app de relógio): destaque é só o primeiro
    linhasSelos();
    linhaContexto(26, 22);
    const todosM = [heroi, ...metricas].filter(Boolean) as ItemCompartilhar[];
    if (todosM.length) {
      const blocos = todosM.map((m) => blocoMetrica(medir, m, Math.round(96 * s), Math.round(24 * s), fv, f, op, maxW, s));
      L.push(...fluir(blocos, maxW, Math.round(64 * s), Math.round(28 * s)));
    }
    linhaNome(40);
  } else if (op.arranjo === "numero") {
    linhasSelos();
    linhasHeroi(story ? 340 : 360);
    if (metricas.length) {
      const frase = metricas.map((m) => m.valor).join("  ·  ");
      const px = encaixarPx(medir, frase, Math.round(36 * s), f.texto, maxW, 18, 600);
      L.push(linhaTexto(txt(medir, frase, px, f.texto, 600, "texto"), px, Math.round(20 * s)));
    }
    linhaContexto(26, 14);
    linhaNome(40);
  } else {
    // coluna: um número por linha
    linhaContexto(26, 24);
    linhasSelos();
    const todosM = [heroi, ...metricas].filter(Boolean) as ItemCompartilhar[];
    for (const m of todosM) {
      const b = blocoMetrica(medir, m, Math.round((m.heroi ? 150 : 84) * s), Math.round(22 * s), fv, f, op, maxW, s);
      L.push({ ...b, gapDepois: Math.round(26 * s) });
    }
    linhaNome(40);
  }

  if (op.assinatura === "texto" || !logo) {
    if (!rodape) {
      const px = Math.round(34 * s);
      L.push(linhaTexto(txt(medir, "@evivawellness", px, f.titulo, 600, "texto"), px, 0));
    }
  }
  if (!L.length) {
    const px = Math.round(40 * s);
    L.push(linhaTexto(txt(medir, "@evivawellness", px, f.titulo, 600, "texto"), px, 0));
  }

  // empilha
  const ultimo = L.length - 1;
  const alturaConteudo = L.reduce((a, l, i) => a + l.h + (i === ultimo ? 0 : l.gapDepois), 0);
  const larguraConteudo = Math.max(...L.map((l) => l.w));
  const boxW = larguraConteudo + pad * 2;
  const boxH = alturaConteudo + pad * 2;

  let y0: number;
  let altura: number;
  if (story) {
    altura = STORY_ALTURA;
    const topo = STORY_MARGEM_SEGURA + 20;
    const pe = STORY_ALTURA - STORY_MARGEM_SEGURA - (rodape ? 80 : 10);
    if (boxH > pe - topo && s > 0.35) return layoutEstilo(todos, selos, medir, f, logo, op, modo, s * 0.9);
    const livre = Math.max(0, pe - topo - boxH);
    y0 = topo + (op.posicao === "topo" ? 0 : op.posicao === "base" ? livre : Math.round(livre / 2));
  } else {
    y0 = margem;
    altura = Math.round(boxH + margem * 2);
  }

  const centro = op.alinhar === "centro";
  const boxX = centro ? Math.round((LARGURA - boxW) / 2) : margem;
  const pecas: Peca[] = [];
  let y = y0 + pad;
  L.forEach((l, i) => {
    const x = centro ? Math.round((LARGURA - l.w) / 2) : boxX + pad;
    for (const p of l.pecas) pecas.push({ ...p, x: p.x + x, y: p.y + y } as Peca);
    y += l.h + (i === ultimo ? 0 : l.gapDepois);
  });

  return {
    largura: LARGURA,
    altura,
    pecas,
    painel: op.cartao ? { x: boxX, y: y0, w: boxW, h: boxH, r: Math.round(36 * s) } : null,
    conteudo: { y: y0, h: boxH },
    rodape,
  };
}

// ---------------------------------------------------------------------
// Desenho
// ---------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;
type Imagem = CanvasImageSource & { width: number; height: number };

const VERDE = "#dcb3c0";
const VERDE_ESCURO = "#845b69";

function paleta(op: Opcoes, modo: FormatoImagem) {
  // imagem pronta com fundo da marca/preto é sempre texto claro
  const escuro = op.tinta === "escuro" && !(modo === "story" && op.fundo !== "foto");
  return escuro
    ? { texto: "#111111", suave: "rgba(17,17,17,0.78)", destaque: VERDE_ESCURO, sombra: "rgba(255,255,255,0.55)", contorno: "rgba(255,255,255,0.35)", painel: "rgba(255,255,255,0.72)", escuro }
    : { texto: "#FFFFFF", suave: "rgba(255,255,255,0.86)", destaque: VERDE, sombra: "rgba(0,0,0,0.55)", contorno: "rgba(0,0,0,0.35)", painel: "rgba(0,0,0,0.5)", escuro };
}

function arredondado(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function semSombra(ctx: Ctx) {
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

// Logo em uma cor só (texto escuro: o branco da logo sumiria na foto clara).
function logoTingida(logo: Imagem, cor: string): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = logo.width;
  c.height = logo.height;
  const x = c.getContext("2d");
  if (!x) return null;
  x.drawImage(logo, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = cor;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// Foto no formato "cover" + véu para o texto ler em cima dela.
function fundoFoto(ctx: Ctx, foto: Imagem, faixa: { y: number; h: number }, escuro: boolean) {
  const k = Math.max(LARGURA / foto.width, STORY_ALTURA / foto.height);
  const w = foto.width * k;
  const h = foto.height * k;
  ctx.drawImage(foto, (LARGURA - w) / 2, (STORY_ALTURA - h) / 2, w, h);
  const cor = escuro ? "255,255,255" : "0,0,0";
  const meio = faixa.y + faixa.h / 2;
  const g = ctx.createLinearGradient(0, meio - faixa.h, 0, meio + faixa.h);
  g.addColorStop(0, `rgba(${cor},0)`);
  g.addColorStop(0.5, `rgba(${cor},0.42)`);
  g.addColorStop(1, `rgba(${cor},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LARGURA, STORY_ALTURA);
}

export function desenharEstilo(
  ctx: Ctx,
  d: DadosCompartilhar,
  ligados: Set<string>,
  modo: FormatoImagem,
  op: Opcoes,
  f: FontesCompartilhar,
  logo: Imagem | null,
  foto: Imagem | null,
): LayoutEstilo {
  const itens = itensLigados(itensDisponiveis(d), ligados);
  const selos = (d.selos ?? []).filter((x) => x.trim());
  const opEf: Opcoes = modo === "story" && op.fundo === "foto" && !foto ? { ...op, fundo: "marca" } : op;
  const layout = layoutEstilo(itens, selos, medirComCtx(ctx), f, logo ? { w: logo.width, h: logo.height } : null, opEf, modo);
  ctx.canvas.width = layout.largura;
  ctx.canvas.height = layout.altura;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, layout.largura, layout.altura);
  const p = paleta(opEf, modo);
  const sobreFoto = modo === "adesivo" || opEf.fundo === "foto";

  if (modo === "story") {
    if (opEf.fundo === "foto" && foto) fundoFoto(ctx, foto, layout.conteudo, p.escuro);
    else if (opEf.fundo === "preto") {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, LARGURA, STORY_ALTURA);
    } else fundoStory(ctx);
  }

  if (layout.painel) {
    const b = layout.painel;
    if (modo === "adesivo") {
      ctx.shadowColor = "rgba(0,0,0,0.25)";
      ctx.shadowBlur = 24;
    }
    arredondado(ctx, b.x, b.y, b.w, b.h, b.r);
    ctx.fillStyle = p.painel;
    ctx.fill();
    semSombra(ctx);
  }

  // sombra/contorno só onde há foto por trás e sem cartão
  const legivel = (px: number) => {
    if (!sobreFoto || layout.painel) {
      ctx.shadowColor = modo === "story" && !sobreFoto ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0)";
      ctx.shadowBlur = modo === "story" && !sobreFoto ? 6 : 0;
      ctx.shadowOffsetY = modo === "story" && !sobreFoto ? 2 : 0;
      return false;
    }
    ctx.shadowColor = p.sombra;
    ctx.shadowBlur = Math.max(8, Math.round(px * 0.12));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = p.escuro ? 0 : Math.max(2, Math.round(px * 0.03));
    ctx.strokeStyle = p.contorno;
    ctx.lineWidth = Math.max(2, Math.round(px * 0.04));
    ctx.lineJoin = "round";
    return !p.escuro;
  };

  const logoDesenho = logo && p.escuro ? (logoTingida(logo, p.texto) ?? logo) : logo;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  for (const pc of layout.pecas) {
    semSombra(ctx);
    if (pc.tipo === "logo") {
      if (!logoDesenho) continue;
      if (sobreFoto && !layout.painel) {
        ctx.shadowColor = p.sombra;
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = p.escuro ? 0 : 3;
      }
      ctx.drawImage(logoDesenho, pc.x, pc.y, pc.w, pc.h);
    } else if (pc.tipo === "selo") {
      ctx.font = `700 ${pc.px}px ${f.texto}`;
      arredondado(ctx, pc.x, pc.y, pc.w, pc.h, Math.round(pc.h * 0.18));
      ctx.fillStyle = p.escuro ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)";
      ctx.fill();
      ctx.strokeStyle = op.destaque === "verde" ? p.destaque : p.suave;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = op.destaque === "verde" ? p.destaque : p.texto;
      ctx.textBaseline = "middle";
      escrever(ctx, pc.texto, pc.x + (pc.w - larguraEsp(ctx, pc.texto, 3)) / 2, pc.y + pc.h / 2 + 1, 3, false);
      ctx.textBaseline = "alphabetic";
    } else {
      ctx.font = `${pc.peso} ${pc.px}px ${pc.familia}`;
      const contorno = legivel(pc.px);
      ctx.fillStyle = pc.cor === "destaque" ? p.destaque : pc.cor === "suave" ? p.suave : p.texto;
      escrever(ctx, pc.texto, pc.x, pc.y, pc.tracking, contorno);
    }
  }
  semSombra(ctx);

  if (layout.rodape) {
    const y = STORY_ALTURA - STORY_MARGEM_SEGURA - 10;
    ctx.font = `600 26px ${f.titulo}`;
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left";
    ctx.fillText("@evivawellness", 80, y);
    ctx.font = `500 24px ${f.texto}`;
    ctx.fillStyle = "#C9C9C9";
    ctx.textAlign = "right";
    ctx.fillText("evivawellness.com.br", LARGURA - 80, y);
    ctx.textAlign = "left";
  }
  return layout;
}

function larguraEsp(ctx: Ctx, texto: string, tracking: number) {
  return [...texto].reduce((a, c) => a + ctx.measureText(c).width, 0) + tracking * Math.max(0, texto.length - 1);
}

function escrever(ctx: Ctx, texto: string, x: number, y: number, tracking: number, contorno: boolean) {
  if (!tracking) {
    if (contorno) ctx.strokeText(texto, x, y);
    ctx.fillText(texto, x, y);
    return;
  }
  let cx = x;
  for (const c of texto) {
    if (contorno) ctx.strokeText(c, cx, y);
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + tracking;
  }
}
