// Testes dos estilos do "Compartilhar no Instagram". Rodar:
//   npx tsx --test src/lib/prova/compartilhar-estilo.test.ts

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FONTES_PADRAO, LARGURA, STORY_ALTURA, STORY_MARGEM_SEGURA, itensDisponiveis, itensLigados, selecaoPadrao, type DadosCompartilhar, type Medir } from "./compartilhar";
import { MODELOS, OPCOES_PADRAO, aplicarModelo, itensComDestaque, layoutEstilo, modeloDe, normalizarOpcoes, type Opcoes, type Peca } from "./estilo";

const medir: Medir = (texto, px) => texto.length * px * 0.55;
const logo = { w: 900, h: 472 };

// registro do relógio (o caso do print do Bruno): duração, kcal, FC média
const treino: DadosCompartilhar = {
  nome: "Bruno Hadley",
  treino: "WOD do dia",
  data: "2026-11-18",
  formato: "fortime",
  tempo_ms: null,
  placar: "1h09",
  rotulo_heroi: "DURAÇÃO",
  posicao: null,
  total: null,
  categoria: "",
  pace: null,
  kcal: 871,
  fc_max: 176,
  fc_media: 140,
};

const itens = () => {
  const todos = itensDisponiveis(treino);
  return itensLigados(todos, selecaoPadrao(todos));
};

const dentro = (p: Peca, larg: number, alt: number) => {
  const w = p.tipo === "txt" ? medir(p.texto, p.px, p.familia) + p.tracking * (p.texto.length - 1) : p.w;
  return p.x >= 0 && p.x + w <= larg + 1 && p.y >= 0 && p.y <= alt;
};

describe("modelos", () => {
  it("o padrão é o Clássico e cada modelo é reconhecido de volta", () => {
    assert.equal(modeloDe(OPCOES_PADRAO), 0);
    MODELOS.forEach((_, i) => assert.equal(modeloDe(aplicarModelo(OPCOES_PADRAO, i)), i));
  });
  it("setas dão a volta e o modelo não mexe em fundo/posição/destaque", () => {
    const op: Opcoes = { ...OPCOES_PADRAO, fundo: "preto", posicao: "base", heroi: "kcal" };
    const antes = aplicarModelo(op, -1);
    assert.equal(modeloDe(antes), MODELOS.length - 1);
    assert.equal(antes.fundo, "preto");
    assert.equal(antes.posicao, "base");
    assert.equal(antes.heroi, "kcal");
  });
  it("mexer num ajuste vira personalizado", () => {
    assert.equal(modeloDe({ ...OPCOES_PADRAO, tamanho: "G" }), -1);
  });
});

describe("normalizarOpcoes (favorito guardado no aparelho)", () => {
  it("lixo cai no padrão campo a campo; foto não volta", () => {
    const o = normalizarOpcoes({ tamanho: "G", fonte: "xx", fundo: "foto", rotulos: false, heroi: "kcal" });
    assert.equal(o.tamanho, "G");
    assert.equal(o.fonte, OPCOES_PADRAO.fonte);
    assert.equal(o.fundo, "marca");
    assert.equal(o.rotulos, false);
    assert.equal(o.heroi, "kcal");
    assert.deepEqual(normalizarOpcoes(null), OPCOES_PADRAO);
  });
});

describe("destaque", () => {
  it("automático usa o herói natural; escolhido troca", () => {
    assert.equal(itensComDestaque(itens(), null).find((i) => i.heroi)?.id, "tempo");
    const k = itensComDestaque(itens(), "kcal");
    assert.deepEqual(k.filter((i) => i.heroi).map((i) => i.id), ["kcal"]);
  });
  it("destaque desligado ou inexistente volta para o automático", () => {
    assert.equal(itensComDestaque(itens(), "pace").find((i) => i.heroi)?.id, "tempo");
  });
});

describe("layoutEstilo", () => {
  it("todo modelo, nos dois formatos e três tamanhos, cabe na imagem", () => {
    for (let i = 0; i < MODELOS.length; i++) {
      for (const tamanho of ["P", "M", "G"] as const) {
        for (const modo of ["adesivo", "story"] as const) {
          const op = { ...aplicarModelo(OPCOES_PADRAO, i), tamanho };
          const l = layoutEstilo(itens(), [], medir, FONTES_PADRAO, logo, op, modo);
          assert.equal(l.largura, LARGURA);
          for (const p of l.pecas) assert.ok(dentro(p, l.largura, l.altura), `${MODELOS[i].id}/${tamanho}/${modo}: ${JSON.stringify(p)}`);
        }
      }
    }
  });
  it("tamanho P ocupa menos que G (é o que chega menor no Stories)", () => {
    const larg = (t: "P" | "G") => {
      const l = layoutEstilo(itens(), [], medir, FONTES_PADRAO, logo, { ...OPCOES_PADRAO, tamanho: t }, "adesivo");
      return { alt: l.altura, dir: Math.max(...l.pecas.map((p) => p.x + (p.tipo === "txt" ? medir(p.texto, p.px, p.familia) : p.w))) };
    };
    assert.ok(larg("P").alt < larg("G").alt);
    assert.ok(larg("P").dir < larg("G").dir);
  });
  it("story respeita a zona segura em topo, meio e base", () => {
    for (const posicao of ["topo", "meio", "base"] as const) {
      const l = layoutEstilo(itens(), ["Melhor tempo do dia"], medir, FONTES_PADRAO, logo, { ...OPCOES_PADRAO, tamanho: "G", posicao }, "story");
      assert.equal(l.altura, STORY_ALTURA);
      assert.ok(l.conteudo.y >= STORY_MARGEM_SEGURA, posicao);
      assert.ok(l.conteudo.y + l.conteudo.h <= STORY_ALTURA - STORY_MARGEM_SEGURA, posicao);
    }
  });
  it("centralizado fica no meio; sem rótulos não desenha rótulo", () => {
    const op = { ...OPCOES_PADRAO, alinhar: "centro" as const, rotulos: false };
    const l = layoutEstilo(itens(), [], medir, FONTES_PADRAO, logo, op, "adesivo");
    const lg = l.pecas.find((p) => p.tipo === "logo")!;
    assert.ok(Math.abs(lg.x + (lg as { w: number }).w / 2 - LARGURA / 2) <= 1);
    assert.ok(!l.pecas.some((p) => p.tipo === "txt" && /DURAÇÃO|CALORIAS/.test(p.texto)));
  });
  it("cartão cria o painel por trás de todo o conteúdo", () => {
    const l = layoutEstilo(itens(), [], medir, FONTES_PADRAO, logo, aplicarModelo(OPCOES_PADRAO, MODELOS.findIndex((m) => m.id === "cartao")), "adesivo");
    assert.ok(l.painel);
    for (const p of l.pecas) assert.ok(p.y >= l.painel!.y && p.x >= l.painel!.x);
  });
  it("assinatura em texto troca a logo pelo @ (e sem logo carregada também)", () => {
    const t = layoutEstilo(itens(), [], medir, FONTES_PADRAO, logo, { ...OPCOES_PADRAO, assinatura: "texto" }, "adesivo");
    assert.ok(!t.pecas.some((p) => p.tipo === "logo"));
    assert.ok(t.pecas.some((p) => p.tipo === "txt" && p.texto === "@evivawellness"));
    const s = layoutEstilo(itens(), [], medir, FONTES_PADRAO, null, OPCOES_PADRAO, "adesivo");
    assert.ok(s.pecas.some((p) => p.tipo === "txt" && p.texto === "@evivawellness"));
  });
  it("nada ligado ainda sai a marca", () => {
    const l = layoutEstilo([], [], medir, FONTES_PADRAO, null, OPCOES_PADRAO, "adesivo");
    assert.ok(l.pecas.length >= 1);
  });
});
