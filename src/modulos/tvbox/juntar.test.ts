// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { registroParaResultado, registroParaSolo, resultadoDoSolo, soloPodePreencher, type RegistroDia } from "./juntar";
import type { Resultado } from "./resultado";

const res = (bloco: string, extra: Partial<Resultado> = {}): Resultado => ({ v: 1, bloco, bloco_titulo: "WOD 1", tipo: "amrap", rounds: 5, reps: 3, ...extra });
const reg = (id: string, x: Partial<RegistroDia> = {}): RegistroDia => ({ id, origem: "treino_do_dia", atleta_id: null, prova_id: null, resultado: null, ...x });

describe("um registro só por WOD", () => {
  const solo = reg("solo", { atleta_id: "a1", prova_id: "p1" });
  const postado = reg("post", { resultado: res("wod-4") });
  const forca = reg("forca", { resultado: res("forca-2", { tipo: "forca" }) });

  it("postar o WOD principal depois do solo atualiza o registro do solo", () => {
    assert.equal(registroParaResultado([solo], "wod-4", "wod-4")?.id, "solo");
  });
  it("postar de novo o mesmo bloco edita o que já existe", () => {
    assert.equal(registroParaResultado([solo, postado], "wod-4", "wod-4")?.id, "post");
  });
  it("força e outro bloco não juntam com o solo do WOD", () => {
    assert.equal(registroParaResultado([solo], "forca-2", "wod-4"), null);
    assert.equal(registroParaResultado([solo, forca], "forca-2", "wod-4")?.id, "forca");
  });
  it("sem WOD principal (treino antigo) não junta", () => {
    assert.equal(registroParaResultado([solo], "wod-4", null), null);
  });
  it("registro livre do dia (corrida) nunca entra na junção", () => {
    assert.equal(registroParaResultado([reg("corrida", { origem: "manual" })], "wod-4", "wod-4"), null);
  });
  it("solo depois do resultado postado liga a prova naquele registro", () => {
    assert.equal(registroParaSolo([forca, postado], "a1", "wod-4")?.id, "post");
  });
  it("solo já ligado acha pelo atleta; solo refeito (outro atleta) reaproveita o do WOD", () => {
    assert.equal(registroParaSolo([solo], "a1", "wod-4")?.id, "solo");
    assert.equal(registroParaSolo([solo], "a2", "wod-4")?.id, "solo");
  });
  it("solo de prova que não é o treino do dia não junta com nada", () => {
    assert.equal(registroParaSolo([postado], "a9", null), null);
  });
  it("resultado digitado à mão nunca é sobrescrito pelo solo", () => {
    assert.equal(soloPodePreencher(postado), false);
    assert.equal(soloPodePreencher(reg("x", { resultado: res("wod-4", { fonte: "solo" }) })), true);
    assert.equal(soloPodePreencher(solo), true);
    assert.equal(soloPodePreencher(null), true);
  });
});

describe("resultado do solo vira resultado do WOD", () => {
  const blocos = [
    { nome: "Burpee", unidade: "reps" as const, qtd: 10 },
    { nome: "Corrida", unidade: "m" as const, qtd: 200 },
    { nome: "Wall ball", unidade: "reps" as const, qtd: 15 },
  ];
  const wod = { id: "wod-4", titulo: "WOD 1" };
  const base = { feitos: 0, total: null, rounds: 0, feitosNoRound: [] as number[], indices: [] as number[], blocoAtual: null, extra: null, noRound: 0 };
  it("For Time terminado = tempo", () => {
    const r = resultadoDoSolo({ ...base, feitos: 3, total: 754_000, indices: [0, 1, 2] }, "fortime", blocos, wod, 1200);
    assert.equal(r?.tipo, "fortime");
    assert.equal(r?.tempo_s, 754);
    assert.equal(r?.fonte, "solo");
    assert.equal(r?.bloco, "wod-4");
  });
  it("For Time no cap = reps dos blocos de reps + o que ficou pela metade", () => {
    const r = resultadoDoSolo({ ...base, feitos: 2, indices: [0, 1], blocoAtual: 2, extra: 8 }, "fortime", blocos, wod, 1200);
    assert.equal(r?.no_cap, true);
    assert.equal(r?.reps, 18);
  });
  it("AMRAP = rounds + reps do round em andamento", () => {
    const r = resultadoDoSolo({ ...base, feitos: 7, rounds: 2, noRound: 1, feitosNoRound: [0], blocoAtual: 1, extra: 50 }, "amrap", blocos, wod, 1200);
    assert.equal(r?.tipo, "amrap");
    assert.equal(r?.rounds, 2);
    assert.equal(r?.reps, 10);
  });
  it("nada feito = sem resultado", () => {
    assert.equal(resultadoDoSolo(base, "amrap", blocos, wod, 600), null);
    assert.equal(resultadoDoSolo(base, "fortime", blocos, wod, 600), null);
  });
});
