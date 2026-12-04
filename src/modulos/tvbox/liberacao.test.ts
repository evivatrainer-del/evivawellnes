// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { diaLiberado, ultimoDiaLiberado } from "./liberacao";

// 08/11/2026 em Brasília (UTC−3)
const brt = (hhmm: string, dia = "2026-11-08") => Date.parse(`${dia}T${hhmm}:00-03:00`);

describe("liberação do treino para o aluno", () => {
  it("antes das 20:00 só até hoje; das 20:00 em diante, amanhã também", () => {
    assert.equal(ultimoDiaLiberado(brt("19:59")), "2026-11-08");
    assert.equal(ultimoDiaLiberado(brt("20:00")), "2026-11-09");
    assert.equal(ultimoDiaLiberado(brt("23:59")), "2026-11-09");
    assert.equal(ultimoDiaLiberado(brt("00:01", "2026-11-09")), "2026-11-09");
  });
  it("aluno não vê depois de amanhã; coach vê tudo; passado sempre aberto", () => {
    const noite = brt("21:00");
    assert.equal(diaLiberado("2026-11-09", noite, false), true);
    assert.equal(diaLiberado("2026-11-10", noite, false), false);
    assert.equal(diaLiberado("2026-11-10", noite, true), true);
    assert.equal(diaLiberado("2026-11-02", brt("08:00"), false), true);
    assert.equal(diaLiberado("2026-11-09", brt("08:00"), false), false);
  });
  it("virada de mês e de ano", () => {
    assert.equal(ultimoDiaLiberado(Date.parse("2026-11-30T20:30:00-03:00")), "2026-12-01");
    assert.equal(ultimoDiaLiberado(Date.parse("2026-12-31T20:00:00-03:00")), "2027-01-01");
  });
});
