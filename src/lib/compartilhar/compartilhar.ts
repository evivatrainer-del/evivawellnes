// "Compartilhar no Instagram": adesivo transparente (overlay para colar na
// foto do Stories) e imagem pronta 1080x1920. Tudo aqui é puro: monta a
// lista de itens que a pessoa pode ligar/desligar, o texto que acompanha,
// o layout e o desenho em canvas. O componente (components/prova/
// Compartilhar.tsx) só junta dados, fontes e logo, e cuida de copiar /
// compartilhar / salvar.
//
// Quem chama (página do atleta, fim do treino no Clube, análise) monta um
// DadosCompartilhar — ver o tipo abaixo. Campo que não existe vai null e o
// item some da folha; não precisa tratar nada do lado de quem chama.

import { fmtPace, fmtTempo } from "./formato";

export type FormatoCompartilhar = "hyrox" | "fortime" | "amrap";

export type DadosCompartilhar = {
  nome: string; // nome do atleta (dupla: "Ana & Bia")
  treino: string; // nome da prova/treino ("Simulado HYROX", "Murph", "HYROX AMRAP 40'")
  data: string; // "AAAA-MM-DD" (ou já formatada "dd/mm/aaaa"; as duas valem)
  formato: FormatoCompartilhar;
  tempo_ms: number | null; // tempo final (HYROX e For Time que chegou); null no AMRAP
  placar: string | null; // AMRAP ou For Time no time cap: "4 rounds + 3 blocos + 25 m"
  posicao: number | null; // posição geral entre os que terminaram
  total: number | null; // quantos terminaram (denominador da posição)
  categoria: string; // "Masculino · Open", "Dupla mista"...
  pace: number | null; // ms por km (pace médio da prova, HYROX)
  kcal: number | null; // calorias do relógio (atividade), quando houver
  fc_max: number | null; // bpm máximo do relógio, quando houver
  // Treino do dia e registro livre (opcionais; a prova não usa):
  fc_media?: number | null; // bpm médio do relógio
  duracao_s?: number | null; // duração do treino (some quando é igual ao tempo final)
  nivel?: string | null; // "RX" | "AM" | "SC"
  rotulo_heroi?: string | null; // troca o rótulo do número grande ("MELHOR CARGA", "DISTÂNCIA")
  // outros números que valem a pena oferecer (roxzone, blocos feitos, média
  // por bloco...). Entram como chips desligados por padrão.
  extras?: { rotulo: string; valor: string }[];
  // selos ("Melhor tempo do dia", "100 Wall Balls unbroken"): sempre entram
  // quando existem, como faixa pequena acima do herói
  selos?: string[];
  peito?: number | null; // número de peito (só para o nome do arquivo)
};

export type FormatoImagem = "adesivo" | "story";

// Um item que a pessoa pode ligar/desligar na folha.
export type ItemCompartilhar = {
  id: string; // "tempo" | "posicao" | "treino" | "data" | "categoria" | "pace" | "kcal" | "fc_max" | "nome" | "extra-N"
  chip: string; // rótulo do chip na folha ("Tempo", "Posição"...)
  rotulo: string; // rótulo desenhado na imagem, maiúsculo ("TEMPO FINAL", "POSIÇÃO")
  valor: string; // valor desenhado ("58:12", "3º de 42")
  padrao: boolean; // começa ligado?
  heroi?: boolean; // é o número grande (tempo ou placar)
};

export const FONTES_PADRAO = { display: "Georgia, serif", titulo: "sans-serif", texto: "sans-serif" };

export type FontesCompartilhar = { display: string; titulo: string; texto: string };

// "2026-10-17" → "17/10/2026"; já formatada passa direto.
export function fmtDataCompartilhar(data: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : data;
}

export function ordinal(p: number): string {
  return `${p}º`;
}

// Monta a lista de itens disponíveis, na ordem em que aparecem na folha e na
// imagem. Só entra o que existe nos dados.
export function itensDisponiveis(d: DadosCompartilhar): ItemCompartilhar[] {
  const itens: ItemCompartilhar[] = [];
  const fortime = d.formato === "fortime";
  if (d.tempo_ms != null) {
    itens.push({ id: "tempo", chip: "Tempo", rotulo: "TEMPO FINAL", valor: fmtTempo(d.tempo_ms), padrao: true, heroi: true });
  } else if (d.placar && d.placar.trim()) {
    itens.push({ id: "tempo", chip: d.rotulo_heroi ? "Resultado" : "Placar", rotulo: d.rotulo_heroi?.trim() || (fortime ? "PLACAR · TIME CAP" : "PLACAR FINAL"), valor: d.placar.trim(), padrao: true, heroi: true });
  }
  if (d.nivel && d.nivel.trim()) itens.push({ id: "nivel", chip: "Nível", rotulo: "NÍVEL", valor: d.nivel.trim().toUpperCase(), padrao: true });
  if (d.posicao != null && d.posicao > 0) {
    itens.push({ id: "posicao", chip: "Posição", rotulo: "POSIÇÃO", valor: d.total != null && d.total > 0 ? `${ordinal(d.posicao)} de ${d.total}` : ordinal(d.posicao), padrao: true });
  }
  if (d.treino.trim()) itens.push({ id: "treino", chip: "Treino", rotulo: "TREINO", valor: d.treino.trim(), padrao: true });
  if (d.data.trim()) itens.push({ id: "data", chip: "Data", rotulo: "DATA", valor: fmtDataCompartilhar(d.data.trim()), padrao: true });
  if (d.categoria.trim()) itens.push({ id: "categoria", chip: "Categoria", rotulo: "CATEGORIA", valor: d.categoria.trim(), padrao: false });
  if (d.pace != null && Number.isFinite(d.pace) && d.pace > 0) itens.push({ id: "pace", chip: "Pace", rotulo: "PACE MÉDIO", valor: fmtPace(d.pace), padrao: true });
  if (d.kcal != null && d.kcal > 0) itens.push({ id: "kcal", chip: "Calorias", rotulo: "CALORIAS", valor: `${Math.round(d.kcal)} kcal`, padrao: true });
  if (d.fc_media != null && d.fc_media > 0) itens.push({ id: "fc_media", chip: "FC média", rotulo: "FC MÉDIA", valor: `${Math.round(d.fc_media)} bpm`, padrao: true });
  if (d.fc_max != null && d.fc_max > 0) itens.push({ id: "fc_max", chip: "FC máx", rotulo: "FC MÁX", valor: `${Math.round(d.fc_max)} bpm`, padrao: true });
  // duração: só quando acrescenta (no For Time terminado ela é o próprio tempo final)
  if (d.duracao_s != null && d.duracao_s > 0 && !(d.tempo_ms != null && Math.abs(d.tempo_ms / 1000 - d.duracao_s) < 60)) {
    itens.push({ id: "duracao", chip: "Duração", rotulo: "DURAÇÃO", valor: fmtDuracao(d.duracao_s), padrao: true });
  }
  if (d.nome.trim()) itens.push({ id: "nome", chip: "Nome", rotulo: "ATLETA", valor: d.nome.trim(), padrao: true });
  (d.extras ?? []).forEach((e, i) => {
    if (e.rotulo.trim() && e.valor.trim()) itens.push({ id: `extra-${i}`, chip: e.rotulo.trim(), rotulo: e.rotulo.trim().toUpperCase(), valor: e.valor.trim(), padrao: false });
  });
  return itens;
}

export function selecaoPadrao(itens: ItemCompartilhar[]): Set<string> {
  return new Set(itens.filter((i) => i.padrao).map((i) => i.id));
}

// Itens ligados, na ordem da lista (a ordem de desenho não depende da ordem
// em que a pessoa clicou).
export function itensLigados(itens: ItemCompartilhar[], ligados: Set<string>): ItemCompartilhar[] {
  return itens.filter((i) => ligados.has(i.id));
}

// Texto que vai junto no compartilhamento nativo (legenda sugerida).
export function textoCompartilhar(d: DadosCompartilhar, ligados: Set<string>): string {
  const partes: string[] = [];
  const nome = ligados.has("nome") && d.nome.trim() ? d.nome.trim() : null;
  const treino = ligados.has("treino") && d.treino.trim() ? d.treino.trim() : null;
  const resultado = ligados.has("tempo") ? (d.tempo_ms != null ? fmtTempo(d.tempo_ms) : d.placar?.trim() || null) : null;
  if (nome) partes.push(nome);
  if (treino) partes.push(nome ? `no ${treino}` : treino);
  if (resultado) partes.push(d.tempo_ms != null ? `em ${resultado}` : `· ${resultado}`);
  if (ligados.has("posicao") && d.posicao != null && d.posicao > 0) partes.push(`· ${ordinal(d.posicao)}${d.total ? ` de ${d.total}` : ""}`);
  const corpo = partes.join(" ").replace(/\s+·\s+·/g, " ·").trim();
  return `${corpo || "Meu resultado"} @evivawellness #EVIVA #EvivaWellness`;
}

// "45 min" | "1h05"
export function fmtDuracao(s: number): string {
  const min = Math.max(1, Math.round(s / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
}

// Legenda pronta para copiar (botão "Copiar legenda" da folha): a frase do
// resultado, uma linha com os números do relógio que estão ligados e a marca.
// Sem emoji, tom de atleta.
export function legendaCompartilhar(d: DadosCompartilhar, ligados: Set<string>): string {
  const itens = itensLigados(itensDisponiveis(d), ligados);
  const val = (id: string) => itens.find((i) => i.id === id)?.valor ?? null;
  const treino = val("treino");
  const resultado = val("tempo");
  const heroi = itens.find((i) => i.heroi);
  const l1: string[] = [];
  const data = val("data");
  if (treino) l1.push(`${treino} na EVIVA${data ? `, ${data}` : ""}.`);
  if (resultado && heroi) l1.push(`${heroi.rotulo === "TEMPO FINAL" ? "Tempo" : capitalizar(heroi.rotulo)}: ${resultado}${val("nivel") ? ` (${val("nivel")})` : ""}.`);
  const nums = (["duracao", "kcal", "fc_media", "fc_max"] as const)
    .map((id) => {
      const v = val(id);
      if (!v) return null;
      return id === "duracao" ? `${v} de treino` : id === "fc_media" ? `FC média ${v}` : id === "fc_max" ? `FC máx ${v}` : v;
    })
    .filter(Boolean);
  const linhas = [l1.join(" ") || "Treino feito na EVIVA.", nums.length ? nums.join(" · ") : null, "@evivawellness #EVIVA #EvivaWellness"];
  return linhas.filter(Boolean).join("\n");
}

const capitalizar = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

// Nome do arquivo PNG: eviva-<peito>-<nome>.png
export function nomeArquivoCompartilhar(d: DadosCompartilhar, formato: FormatoImagem): string {
  const slug = d.nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  const peito = d.peito != null ? `${d.peito}-` : "";
  return `eviva-${formato}-${peito}${slug || "atleta"}.png`;
}

// ---------------------------------------------------------------------
// Layout. Medidas em px do canvas (largura fixa 1080 nos dois formatos).
// Tudo que precisa de ctx.measureText recebe um `medir` injetável, para
// rodar em teste sem canvas.
// ---------------------------------------------------------------------

export const LARGURA = 1080;
export const STORY_ALTURA = 1920;
export const STORY_MARGEM_SEGURA = 250;

export type Medir = (texto: string, px: number, familia: string, peso?: number | string) => number;

export type Bloco =
  | { tipo: "logo"; x: number; y: number; w: number; h: number }
  | { tipo: "selo"; texto: string; x: number; y: number; px: number }
  | { tipo: "rotulo"; texto: string; x: number; y: number; px: number }
  | { tipo: "heroi"; texto: string; x: number; y: number; px: number }
  | { tipo: "metrica"; rotulo: string; valor: string; x: number; y: number; pxValor: number; pxRotulo: number; w: number }
  | { tipo: "texto"; texto: string; x: number; y: number; px: number; peso: number; cor: "branco" | "cinza" | "verde" };

export type Layout = { largura: number; altura: number; blocos: Bloco[] };

// Reduz o tamanho até caber na largura (mínimo minPx).
export function encaixarPx(medir: Medir, texto: string, px: number, familia: string, maxW: number, minPx: number, peso?: number | string): number {
  let t = px;
  while (t > minPx && medir(texto, t, familia, peso) > maxW) t -= 4;
  return Math.max(minPx, t);
}

// Placar longo ("4 rounds + 3 blocos + 25 m") quebra no " + " em até 2 linhas.
export function quebrarPlacar(placar: string): string[] {
  const partes = placar.split(/\s\+\s/);
  if (partes.length <= 1) return [placar];
  const primeira = partes[0];
  const resto = partes.slice(1).join(" + ");
  return [primeira, `+ ${resto}`];
}

// Métricas em linhas: cada uma ocupa a largura do maior entre rótulo e
// valor, mais um respiro; quebra de linha quando não cabe.
export function fluirMetricas(
  itens: { rotulo: string; valor: string }[],
  medir: Medir,
  f: FontesCompartilhar,
  opts: { maxW: number; pxValor: number; pxRotulo: number; gap: number; alturaLinha: number },
): { linhas: { rotulo: string; valor: string; x: number; w: number; pxValor: number }[][]; altura: number } {
  const linhas: { rotulo: string; valor: string; x: number; w: number; pxValor: number }[][] = [];
  let atual: { rotulo: string; valor: string; x: number; w: number; pxValor: number }[] = [];
  let x = 0;
  for (const it of itens) {
    const pxValor = encaixarPx(medir, it.valor, opts.pxValor, f.display, opts.maxW, Math.round(opts.pxValor * 0.5));
    // valor absurdo (não acontece com os dados reais) não passa da largura
    const w = Math.min(opts.maxW, Math.ceil(Math.max(medir(it.valor, pxValor, f.display), medir(it.rotulo, opts.pxRotulo, f.texto, 600) * 1.12)));
    if (atual.length && x + w > opts.maxW) {
      linhas.push(atual);
      atual = [];
      x = 0;
    }
    atual.push({ ...it, x, w, pxValor });
    x += w + opts.gap;
  }
  if (atual.length) linhas.push(atual);
  return { linhas, altura: linhas.length * opts.alturaLinha };
}

// ---- Adesivo (transparente) ------------------------------------------
// Largura fixa 1080; a altura é o que o conteúdo pedir (+ margem para sombra).
// Coluna alinhada à esquerda, estilo overlay de app de corrida: logo em cima,
// rótulo pequeno, número grande, linha(s) de métricas, nome embaixo.
export const ADESIVO_MARGEM = 48;

export function layoutAdesivo(itens: ItemCompartilhar[], selos: string[], medir: Medir, f: FontesCompartilhar, logo: { w: number; h: number } | null): Layout {
  const blocos: Bloco[] = [];
  const X0 = ADESIVO_MARGEM;
  const maxW = LARGURA - ADESIVO_MARGEM * 2;
  let y = ADESIVO_MARGEM;

  if (logo) {
    const w = 300;
    const h = Math.round((w * logo.h) / logo.w);
    blocos.push({ tipo: "logo", x: X0, y, w, h });
    y += h + 28;
  }

  const heroi = itens.find((i) => i.heroi);
  const nome = itens.find((i) => i.id === "nome");
  const treino = itens.find((i) => i.id === "treino");
  const data = itens.find((i) => i.id === "data");
  const categoria = itens.find((i) => i.id === "categoria");
  const metricas = itens.filter((i) => !i.heroi && !["nome", "treino", "data", "categoria"].includes(i.id));

  // linha de contexto: "SIMULADO HYROX · 17/10/2026"
  const contexto = [treino?.valor, data?.valor].filter(Boolean).join("  ·  ");
  if (contexto) {
    const px = encaixarPx(medir, contexto.toUpperCase(), 34, f.texto, maxW, 22, 600);
    blocos.push({ tipo: "rotulo", texto: contexto.toUpperCase(), x: X0, y: y + px, px });
    y += px + 26;
  }
  // categoria é linha de texto (como no story), não número grande
  if (categoria) {
    const px = encaixarPx(medir, categoria.valor, 34, f.texto, maxW, 24, 500);
    blocos.push({ tipo: "texto", texto: categoria.valor, x: X0, y: y + px, px, peso: 500, cor: "branco" });
    y += px + 26;
  }

  for (const s of selos) {
    blocos.push({ tipo: "selo", texto: s.toUpperCase(), x: X0, y, px: 24 });
    y += 52;
  }
  if (selos.length) y += 6;

  if (heroi) {
    blocos.push({ tipo: "rotulo", texto: heroi.rotulo, x: X0, y: y + 26, px: 26 });
    y += 26 + 18;
    const linhas = heroi.valor.length > 12 ? quebrarPlacar(heroi.valor) : [heroi.valor];
    const pxBase = linhas.length > 1 || heroi.valor.length > 9 ? 200 : 300;
    for (const [i, l] of linhas.entries()) {
      const px = encaixarPx(medir, l, i === 0 ? pxBase : Math.round(pxBase * 0.6), f.display, maxW, 72);
      blocos.push({ tipo: "heroi", texto: l, x: X0 - 4, y: y + px * 0.92, px });
      y += Math.round(px * 1.0) + (i === linhas.length - 1 ? 0 : 8);
    }
    y += 34;
  }

  if (metricas.length) {
    const fl = fluirMetricas(metricas, medir, f, { maxW, pxValor: 92, pxRotulo: 24, gap: 56, alturaLinha: 150 });
    fl.linhas.forEach((linha, li) => {
      for (const m of linha) {
        blocos.push({ tipo: "metrica", rotulo: m.rotulo, valor: m.valor, x: X0 + m.x, y: y + li * 150, pxValor: m.pxValor, pxRotulo: 24, w: m.w });
      }
    });
    y += fl.altura + 10;
  }

  if (nome) {
    const px = encaixarPx(medir, nome.valor, 52, f.titulo, maxW, 30, 600);
    blocos.push({ tipo: "texto", texto: nome.valor, x: X0, y: y + px, px, peso: 600, cor: "branco" });
    y += px + 12;
  }

  // nada ligado e sem logo: ainda assim sai um adesivo mínimo com a marca
  if (!blocos.length) {
    blocos.push({ tipo: "texto", texto: "@evivawellness", x: X0, y: y + 40, px: 40, peso: 600, cor: "branco" });
    y += 52;
  }

  return { largura: LARGURA, altura: Math.round(y + ADESIVO_MARGEM), blocos };
}

// ---- Story 1080x1920 (fundo da marca) ---------------------------------
// Conteúdo centrado na vertical dentro da zona segura; logo no topo,
// rodapé fixo no pé da zona segura.
export function layoutStory(itens: ItemCompartilhar[], selos: string[], medir: Medir, f: FontesCompartilhar, logo: { w: number; h: number } | null): Layout {
  const blocos: Bloco[] = [];
  const X0 = 80;
  const maxW = LARGURA - X0 * 2;
  const topo = STORY_MARGEM_SEGURA + 20;
  const pe = STORY_ALTURA - STORY_MARGEM_SEGURA - 70; // acima do rodapé

  let y = topo;
  if (logo) {
    const w = 360;
    const h = Math.round((w * logo.h) / logo.w);
    blocos.push({ tipo: "logo", x: Math.round((LARGURA - w) / 2), y, w, h });
    y += h + 40;
  }
  const inicioConteudo = y;

  // mede o conteúdo numa passada "virtual" para centralizar o que sobra
  const heroi = itens.find((i) => i.heroi);
  const nome = itens.find((i) => i.id === "nome");
  const treino = itens.find((i) => i.id === "treino");
  const data = itens.find((i) => i.id === "data");
  const categoria = itens.find((i) => i.id === "categoria");
  const metricas = itens.filter((i) => !i.heroi && !["nome", "treino", "data", "categoria"].includes(i.id));

  const conteudo: Bloco[] = [];
  let cy = 0;
  const contexto = [treino?.valor, data?.valor].filter(Boolean).join("  ·  ");
  if (contexto) {
    const px = encaixarPx(medir, contexto.toUpperCase(), 32, f.texto, maxW, 20, 600);
    conteudo.push({ tipo: "rotulo", texto: contexto.toUpperCase(), x: X0, y: cy + px, px });
    cy += px + 30;
  }
  if (nome) {
    const px = encaixarPx(medir, nome.valor, 64, f.titulo, maxW, 36, 600);
    conteudo.push({ tipo: "texto", texto: nome.valor, x: X0, y: cy + px, px, peso: 600, cor: "branco" });
    cy += px + 10;
  }
  if (categoria) {
    conteudo.push({ tipo: "texto", texto: categoria.valor, x: X0, y: cy + 30, px: 30, peso: 500, cor: "cinza" });
    cy += 30 + 14;
  }
  if (nome || categoria) cy += 24;
  for (const s of selos) {
    conteudo.push({ tipo: "selo", texto: s.toUpperCase(), x: X0, y: cy, px: 24 });
    cy += 52;
  }
  if (selos.length) cy += 10;
  if (heroi) {
    conteudo.push({ tipo: "rotulo", texto: heroi.rotulo, x: X0, y: cy + 26, px: 26 });
    cy += 26 + 20;
    const linhas = heroi.valor.length > 12 ? quebrarPlacar(heroi.valor) : [heroi.valor];
    const pxBase = linhas.length > 1 || heroi.valor.length > 9 ? 190 : 280;
    for (const [i, l] of linhas.entries()) {
      const px = encaixarPx(medir, l, i === 0 ? pxBase : Math.round(pxBase * 0.6), f.display, maxW, 64);
      conteudo.push({ tipo: "heroi", texto: l, x: X0 - 4, y: cy + px * 0.92, px });
      cy += px + (i === linhas.length - 1 ? 0 : 8);
    }
    cy += 44;
  }
  if (metricas.length) {
    const fl = fluirMetricas(metricas, medir, f, { maxW, pxValor: 84, pxRotulo: 22, gap: 64, alturaLinha: 140 });
    fl.linhas.forEach((linha, li) => {
      for (const m of linha) conteudo.push({ tipo: "metrica", rotulo: m.rotulo, valor: m.valor, x: X0 + m.x, y: cy + li * 140, pxValor: m.pxValor, pxRotulo: 22, w: m.w });
    });
    cy += fl.altura;
  }

  // centraliza na área que sobra (sem subir acima do logo nem descer no rodapé)
  const disponivel = pe - inicioConteudo;
  const deslocamento = inicioConteudo + Math.max(0, Math.round((disponivel - cy) / 2));
  for (const b of conteudo) blocos.push({ ...b, y: b.y + deslocamento });

  // rodapé
  const rodapeY = STORY_ALTURA - STORY_MARGEM_SEGURA - 10;
  blocos.push({ tipo: "texto", texto: "@evivawellness", x: X0, y: rodapeY, px: 26, peso: 600, cor: "branco" });
  blocos.push({ tipo: "texto", texto: "evivawellness.com.br", x: LARGURA - X0, y: rodapeY, px: 24, peso: 500, cor: "cinza" });

  return { largura: LARGURA, altura: STORY_ALTURA, blocos };
}

// ---------------------------------------------------------------------
// Desenho em canvas
// ---------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;

const BRANCO = "#FFFFFF";
const CINZA = "#C9C9C9";
const VERDE = "#dcb3c0";
const VERDE_KIT = "#c992a4";

const fonte = (peso: number | string, px: number, familia: string) => `${peso} ${px}px ${familia}`;

export function medirComCtx(ctx: Ctx): Medir {
  return (texto, px, familia, peso = 400) => {
    ctx.font = fonte(peso, px, familia);
    return ctx.measureText(texto).width;
  };
}

// Texto com tracking manual (letterSpacing do canvas ainda não é universal).
function textoEspacado(ctx: Ctx, texto: string, x: number, y: number, tracking: number, contorno: boolean) {
  const larguras = [...texto].map((c) => ctx.measureText(c).width);
  let cx = x;
  ctx.textAlign = "left";
  [...texto].forEach((c, i) => {
    if (contorno) ctx.strokeText(c, cx, y);
    ctx.fillText(c, cx, y);
    cx += larguras[i] + tracking;
  });
  return larguras.reduce((a, b) => a + b, 0) + tracking * Math.max(0, texto.length - 1);
}

function retanguloArredondado(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Sombra + contorno escuro suave: o que deixa o branco legível em cima de
// qualquer foto (céu claro, parede branca). No story o fundo já é preto, a
// sombra fica leve e sem contorno.
function estiloLegivel(ctx: Ctx, modo: FormatoImagem, px: number) {
  if (modo === "adesivo") {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = Math.max(10, Math.round(px * 0.12));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(2, Math.round(px * 0.03));
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = Math.max(2, Math.round(px * 0.045));
    ctx.lineJoin = "round";
  } else {
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = "rgba(0,0,0,0)";
    ctx.lineWidth = 0;
  }
}

function semSombra(ctx: Ctx) {
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

// Fundo do story na cara da EVIVA: ameixa profundo em degradê, brilho rosé
// no alto e duas curvas finas (a fita do símbolo do logo) cruzando a tela.
export function fundoStory(ctx: Ctx) {
  const fundo = ctx.createLinearGradient(0, 0, 0, STORY_ALTURA);
  fundo.addColorStop(0, "#2a1d27");
  fundo.addColorStop(0.55, "#1b1419");
  fundo.addColorStop(1, "#140f13");
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, LARGURA, STORY_ALTURA);
  const brilho = ctx.createRadialGradient(LARGURA * 0.8, 160, 0, LARGURA * 0.8, 160, 900);
  brilho.addColorStop(0, "rgba(201,146,164,0.28)");
  brilho.addColorStop(1, "rgba(201,146,164,0)");
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, LARGURA, STORY_ALTURA);
  ctx.save();
  ctx.lineCap = "round";
  for (const [y0, alfa, larg] of [[STORY_ALTURA - 420, 0.5, 3], [STORY_ALTURA - 360, 0.22, 1.5]] as const) {
    ctx.strokeStyle = `rgba(220,179,192,${alfa})`;
    ctx.lineWidth = larg;
    ctx.beginPath();
    ctx.moveTo(-40, y0 + 160);
    ctx.bezierCurveTo(LARGURA * 0.3, y0 - 60, LARGURA * 0.65, y0 + 220, LARGURA + 40, y0 - 40);
    ctx.stroke();
  }
  ctx.restore();
}

// Desenha um layout (adesivo ou story) no ctx. O canvas tem que ter o
// tamanho do layout; no adesivo, nada é pintado por baixo (canal alfa).
export function desenharLayout(ctx: Ctx, layout: Layout, modo: FormatoImagem, f: FontesCompartilhar, logo: CanvasImageSource | null) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, layout.largura, layout.altura);
  if (modo === "story") fundoStory(ctx);
  ctx.textBaseline = "alphabetic";
  const adesivo = modo === "adesivo";

  for (const b of layout.blocos) {
    semSombra(ctx);
    ctx.textAlign = "left";
    switch (b.tipo) {
      case "logo": {
        if (!logo) break;
        if (adesivo) {
          ctx.shadowColor = "rgba(0,0,0,0.45)";
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 3;
        }
        ctx.drawImage(logo, b.x, b.y, b.w, b.h);
        break;
      }
      case "selo": {
        ctx.font = fonte(700, b.px, f.texto);
        const tracking = 3;
        const w = [...b.texto].reduce((a, c) => a + ctx.measureText(c).width, 0) + tracking * (b.texto.length - 1) + 40;
        const h = 44;
        if (adesivo) {
          ctx.shadowColor = "rgba(0,0,0,0.4)";
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 2;
        }
        retanguloArredondado(ctx, b.x, b.y, w, h, 8);
        ctx.fillStyle = adesivo ? "rgba(0,0,0,0.55)" : "rgba(136,184,0,0.14)";
        ctx.fill();
        semSombra(ctx);
        ctx.strokeStyle = VERDE;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = VERDE;
        ctx.textBaseline = "middle";
        textoEspacado(ctx, b.texto, b.x + 20, b.y + h / 2 + 1, tracking, false);
        ctx.textBaseline = "alphabetic";
        break;
      }
      case "rotulo": {
        ctx.font = fonte(700, b.px, f.texto);
        estiloLegivel(ctx, modo, b.px);
        ctx.fillStyle = VERDE;
        textoEspacado(ctx, b.texto, b.x, b.y, Math.round(b.px * 0.18), adesivo);
        break;
      }
      case "heroi": {
        ctx.font = fonte(400, b.px, f.display);
        estiloLegivel(ctx, modo, b.px);
        ctx.fillStyle = BRANCO;
        if (adesivo) ctx.strokeText(b.texto, b.x, b.y);
        ctx.fillText(b.texto, b.x, b.y);
        break;
      }
      case "metrica": {
        ctx.font = fonte(700, b.pxRotulo, f.texto);
        estiloLegivel(ctx, modo, b.pxRotulo);
        ctx.fillStyle = adesivo ? "rgba(255,255,255,0.88)" : CINZA;
        textoEspacado(ctx, b.rotulo, b.x, b.y + b.pxRotulo, 3, adesivo);
        ctx.font = fonte(400, b.pxValor, f.display);
        estiloLegivel(ctx, modo, b.pxValor);
        ctx.fillStyle = BRANCO;
        const yv = b.y + b.pxRotulo + 14 + b.pxValor * 0.92;
        if (adesivo) ctx.strokeText(b.valor, b.x, yv);
        ctx.fillText(b.valor, b.x, yv);
        break;
      }
      case "texto": {
        ctx.font = fonte(b.peso, b.px, b.peso >= 600 ? f.titulo : f.texto);
        estiloLegivel(ctx, modo, b.px);
        ctx.fillStyle = b.cor === "verde" ? VERDE : b.cor === "cinza" ? CINZA : BRANCO;
        // rodapé do story: o endereço fica alinhado à direita
        if (modo === "story" && b.texto === "evivawellness.com.br") ctx.textAlign = "right";
        if (adesivo) ctx.strokeText(b.texto, b.x, b.y);
        ctx.fillText(b.texto, b.x, b.y);
        break;
      }
    }
  }
  semSombra(ctx);
}

// Tudo junto: itens ligados → layout → desenho. Devolve o layout (para quem
// precisar do tamanho).
export function desenharCompartilhar(
  ctx: Ctx,
  d: DadosCompartilhar,
  ligados: Set<string>,
  modo: FormatoImagem,
  f: FontesCompartilhar,
  logo: (CanvasImageSource & { width: number; height: number }) | null,
): Layout {
  const itens = itensLigados(itensDisponiveis(d), ligados);
  const selos = (d.selos ?? []).filter((s) => s.trim());
  const medir = medirComCtx(ctx);
  const dim = logo ? { w: logo.width, h: logo.height } : null;
  const layout = modo === "adesivo" ? layoutAdesivo(itens, selos, medir, f, dim) : layoutStory(itens, selos, medir, f, dim);
  ctx.canvas.width = layout.largura;
  ctx.canvas.height = layout.altura;
  desenharLayout(ctx, layout, modo, f, logo);
  return layout;
}
