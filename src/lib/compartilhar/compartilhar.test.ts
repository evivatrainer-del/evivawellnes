// Testes do "Compartilhar no Instagram" (itens, texto e layout). Rodar:
//   npx tsx --test src/lib/prova/compartilhar.test.ts

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  ADESIVO_MARGEM,
  FONTES_PADRAO,
  LARGURA,
  STORY_ALTURA,
  STORY_MARGEM_SEGURA,
  fluirMetricas,
  fmtDataCompartilhar,
  itensDisponiveis,
  itensLigados,
  layoutAdesivo,
  layoutStory,
  nomeArquivoCompartilhar,
  quebrarPlacar,
  selecaoPadrao,
  textoCompartilhar,
  type DadosCompartilhar,
  type Medir,
} from "./compartilhar";

// medida sintética: ~0,55 em por caractere (Anton é condensada, mas serve)
const medir: Medir = (texto, px) => texto.length * px * 0.55;

const hyrox: DadosCompartilhar = {
  nome: "Ana Souza",
  treino: "Simulado HYROX",
  data: "2026-10-17",
  formato: "hyrox",
  tempo_ms: 58 * 60_000 + 12_000,
  placar: null,
  posicao: 3,
  total: 42,
  categoria: "Feminino · Open",
  pace: 312_000,
  kcal: 612,
  fc_max: 182,
  extras: [{ rotulo: "Roxzone est.", valor: "3:12" }],
  selos: ["Melhor tempo do dia"],
  peito: 12,
};

const amrap: DadosCompartilhar = {
  nome: "João & Pedro",
  treino: "HYROX AMRAP 40'",
  data: "2026-10-20",
  formato: "amrap",
  tempo_ms: null,
  placar: "4 rounds + 3 blocos + 25 m",
  posicao: 1,
  total: 6,
  categoria: "Dupla masculina",
  pace: null,
  kcal: null,
  fc_max: null,
};

describe("itensDisponiveis", () => {
  it("HYROX: tempo é o herói; só entra o que existe, na ordem da folha", () => {
    const itens = itensDisponiveis(hyrox);
    assert.deepEqual(
      itens.map((i) => i.id),
      ["tempo", "posicao", "treino", "data", "categoria", "pace", "kcal", "fc_max", "nome", "extra-0"],
    );
    assert.equal(itens[0].heroi, true);
    assert.equal(itens[0].valor, "58:12");
    assert.equal(itens[1].valor, "3º de 42");
    assert.equal(itens[3].valor, "17/10/2026");
    assert.equal(itens[5].valor, "5:12/km");
    assert.equal(itens[6].valor, "612 kcal");
    assert.equal(itens[7].valor, "182 bpm");
    assert.equal(itens[9].rotulo, "ROXZONE EST.");
  });

  it("AMRAP: placar vira o herói; pace/kcal/FC somem", () => {
    const itens = itensDisponiveis(amrap);
    assert.deepEqual(
      itens.map((i) => i.id),
      ["tempo", "posicao", "treino", "data", "categoria", "nome"],
    );
    assert.equal(itens[0].chip, "Placar");
    assert.equal(itens[0].rotulo, "PLACAR FINAL");
    assert.equal(itens[0].valor, "4 rounds + 3 blocos + 25 m");
  });

  it("For Time no time cap rotula como placar no cap", () => {
    const itens = itensDisponiveis({ ...amrap, formato: "fortime", placar: "3 de 5 blocos + 60 reps" });
    assert.equal(itens[0].rotulo, "PLACAR · TIME CAP");
  });

  it("sem tempo nem placar não há herói; posição sem total vira só o ordinal", () => {
    const itens = itensDisponiveis({ ...amrap, placar: null, total: null });
    assert.equal(itens.find((i) => i.heroi), undefined);
    assert.equal(itens.find((i) => i.id === "posicao")?.valor, "1º");
  });

  it("padrão: categoria e extras começam desligados, o resto ligado", () => {
    const sel = selecaoPadrao(itensDisponiveis(hyrox));
    assert.equal(sel.has("tempo"), true);
    assert.equal(sel.has("nome"), true);
    assert.equal(sel.has("categoria"), false);
    assert.equal(sel.has("extra-0"), false);
  });

  it("itensLigados respeita a ordem da lista, não a da seleção", () => {
    const itens = itensDisponiveis(hyrox);
    const ligados = itensLigados(itens, new Set(["nome", "tempo"]));
    assert.deepEqual(ligados.map((i) => i.id), ["tempo", "nome"]);
  });
});

describe("textoCompartilhar", () => {
  it("HYROX completo", () => {
    const t = textoCompartilhar(hyrox, selecaoPadrao(itensDisponiveis(hyrox)));
    assert.equal(t, "Ana Souza no Simulado HYROX em 58:12 · 3º de 42 @evivawellness #EVIVA #EvivaWellness");
  });

  it("AMRAP usa o placar", () => {
    const t = textoCompartilhar(amrap, new Set(["nome", "tempo", "treino"]));
    assert.equal(t, "João & Pedro no HYROX AMRAP 40' · 4 rounds + 3 blocos + 25 m @evivawellness #EVIVA #EvivaWellness");
  });

  it("só o que está ligado entra; nada ligado ainda tem a marca", () => {
    assert.equal(textoCompartilhar(hyrox, new Set(["tempo"])), "em 58:12 @evivawellness #EVIVA #EvivaWellness");
    assert.equal(textoCompartilhar(hyrox, new Set()), "Meu resultado @evivawellness #EVIVA #EvivaWellness");
  });
});

describe("formatação e nome do arquivo", () => {
  it("data ISO vira dd/mm/aaaa; já formatada passa", () => {
    assert.equal(fmtDataCompartilhar("2026-10-17"), "17/10/2026");
    assert.equal(fmtDataCompartilhar("17/10/2026"), "17/10/2026");
  });

  it("nome do arquivo sem acento, com formato e peito", () => {
    assert.equal(nomeArquivoCompartilhar(hyrox, "adesivo"), "eviva-adesivo-12-ana-souza.png");
    assert.equal(nomeArquivoCompartilhar({ ...amrap, peito: null }, "story"), "eviva-story-joao-pedro.png");
  });

  it("quebrarPlacar divide no primeiro ' + '", () => {
    assert.deepEqual(quebrarPlacar("4 rounds + 3 blocos + 25 m"), ["4 rounds", "+ 3 blocos + 25 m"]);
    assert.deepEqual(quebrarPlacar("58:12"), ["58:12"]);
  });
});

describe("fluirMetricas", () => {
  it("quebra linha quando não cabe e nunca passa da largura", () => {
    const itens = Array.from({ length: 5 }, (_, i) => ({ rotulo: `MÉTRICA ${i}`, valor: `${100 + i}:00` }));
    const fl = fluirMetricas(itens, medir, FONTES_PADRAO, { maxW: 984, pxValor: 92, pxRotulo: 24, gap: 56, alturaLinha: 150 });
    assert.ok(fl.linhas.length >= 2);
    for (const linha of fl.linhas) {
      const ultimo = linha[linha.length - 1];
      assert.ok(ultimo.x + ultimo.w <= 984, `linha estoura: ${ultimo.x + ultimo.w}`);
    }
    assert.equal(fl.altura, fl.linhas.length * 150);
  });

  it("valor muito largo encolhe até caber", () => {
    const fl = fluirMetricas([{ rotulo: "X", valor: "a".repeat(60) }], medir, FONTES_PADRAO, { maxW: 984, pxValor: 92, pxRotulo: 24, gap: 56, alturaLinha: 150 });
    assert.ok(fl.linhas[0][0].pxValor < 92);
    assert.ok(fl.linhas[0][0].w <= 984);
  });
});

describe("layoutAdesivo", () => {
  const logo = { w: 900, h: 472 };

  it("tem logo, contexto, herói, métricas e nome; altura cresce com os itens", () => {
    const itens = itensDisponiveis(hyrox);
    const tudo = layoutAdesivo(itensLigados(itens, new Set(itens.map((i) => i.id))), hyrox.selos ?? [], medir, FONTES_PADRAO, logo);
    const so = layoutAdesivo(itensLigados(itens, new Set(["tempo"])), [], medir, FONTES_PADRAO, logo);
    assert.equal(tudo.largura, LARGURA);
    assert.ok(tudo.altura > so.altura);
    const tipos = tudo.blocos.map((b) => b.tipo);
    assert.ok(tipos.includes("logo"));
    assert.ok(tipos.includes("heroi"));
    assert.ok(tipos.includes("selo"));
    assert.ok(tipos.filter((t) => t === "metrica").length >= 5);
    assert.ok(tudo.blocos.some((b) => b.tipo === "texto" && b.texto === "Ana Souza"));
    assert.ok(tudo.blocos.some((b) => b.tipo === "rotulo" && b.texto === "SIMULADO HYROX  ·  17/10/2026"));
  });

  it("nenhum bloco sai da largura nem da altura", () => {
    const itens = itensDisponiveis(hyrox);
    const l = layoutAdesivo(itensLigados(itens, new Set(itens.map((i) => i.id))), hyrox.selos ?? [], medir, FONTES_PADRAO, logo);
    for (const b of l.blocos) {
      assert.ok(b.x >= ADESIVO_MARGEM - 4, `${b.tipo} x=${b.x}`);
      assert.ok(b.y >= 0 && b.y <= l.altura, `${b.tipo} y=${b.y} altura=${l.altura}`);
      if (b.tipo === "metrica") assert.ok(b.x + b.w <= LARGURA - ADESIVO_MARGEM + 1);
      if (b.tipo === "logo") assert.ok(b.x + b.w <= LARGURA);
    }
  });

  it("placar longo quebra em duas linhas de herói", () => {
    const itens = itensDisponiveis(amrap);
    const l = layoutAdesivo(itensLigados(itens, new Set(["tempo"])), [], medir, FONTES_PADRAO, null);
    const herois = l.blocos.filter((b) => b.tipo === "heroi");
    assert.equal(herois.length, 2);
    assert.equal((herois[0] as { texto: string }).texto, "4 rounds");
    assert.ok(herois[1].y > herois[0].y);
  });

  it("sem nada ligado e sem logo ainda sai a marca", () => {
    const l = layoutAdesivo([], [], medir, FONTES_PADRAO, null);
    assert.ok(l.blocos.some((b) => b.tipo === "texto" && b.texto === "@evivawellness"));
    assert.ok(l.altura > 0);
  });

  it("métricas na mesma linha não se sobrepõem", () => {
    const itens = itensDisponiveis(hyrox);
    const l = layoutAdesivo(itensLigados(itens, new Set(["posicao", "pace", "kcal", "fc_max"])), [], medir, FONTES_PADRAO, logo);
    const ms = l.blocos.filter((b): b is Extract<typeof b, { tipo: "metrica" }> => b.tipo === "metrica");
    for (let i = 1; i < ms.length; i++) {
      if (ms[i].y === ms[i - 1].y) assert.ok(ms[i].x >= ms[i - 1].x + ms[i - 1].w, `sobrepõe: ${ms[i - 1].valor} / ${ms[i].valor}`);
    }
  });

  it("categoria é linha de texto, não métrica grande", () => {
    const itens = itensDisponiveis(hyrox);
    const l = layoutAdesivo(itensLigados(itens, new Set(["tempo", "categoria"])), [], medir, FONTES_PADRAO, null);
    assert.ok(l.blocos.some((b) => b.tipo === "texto" && b.texto === "Feminino · Open"));
    assert.ok(!l.blocos.some((b) => b.tipo === "metrica" && b.valor === "Feminino · Open"));
  });
});

describe("layoutStory", () => {
  const logo = { w: 900, h: 472 };

  it("1080x1920, conteúdo dentro da zona segura e rodapé no pé", () => {
    const itens = itensDisponiveis(hyrox);
    const l = layoutStory(itensLigados(itens, new Set(itens.map((i) => i.id))), hyrox.selos ?? [], medir, FONTES_PADRAO, logo);
    assert.equal(l.largura, LARGURA);
    assert.equal(l.altura, STORY_ALTURA);
    for (const b of l.blocos) {
      assert.ok(b.y >= STORY_MARGEM_SEGURA, `${b.tipo} acima da zona segura: y=${b.y}`);
      assert.ok(b.y <= STORY_ALTURA - STORY_MARGEM_SEGURA, `${b.tipo} abaixo da zona segura: y=${b.y}`);
    }
    const logoB = l.blocos.find((b) => b.tipo === "logo");
    assert.ok(logoB && logoB.x > 0 && logoB.x + (logoB as { w: number }).w < LARGURA, "logo centralizado");
    assert.ok(l.blocos.some((b) => b.tipo === "texto" && b.texto === "@evivawellness"));
  });

  it("com pouco conteúdo o herói fica mais para o meio do que colado no logo", () => {
    const itens = itensDisponiveis(hyrox);
    const l = layoutStory(itensLigados(itens, new Set(["tempo"])), [], medir, FONTES_PADRAO, logo);
    const heroi = l.blocos.find((b) => b.tipo === "heroi")!;
    assert.ok(heroi.y > 700 && heroi.y < 1300, `herói y=${heroi.y}`);
  });
});
