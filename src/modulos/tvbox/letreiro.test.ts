// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { avisosDoTexto, CREDITO, itensDoLetreiro, lerConfigLetreiro } from "./letreiro";

test("avisos: um por linha, sem vazio nem repetido", () => {
  assert.deepEqual(avisosDoTexto(" A \n\nB\na\n  C  "), ["A", "B", "C"]);
});

test("config: lixo vira padrão ligado, sem avisos", () => {
  assert.deepEqual(lerConfigLetreiro(null), { ligado: true, avisos: [] });
  assert.deepEqual(lerConfigLetreiro({ letreiro: { ligado: false, avisos: ["x", 3] } }), { ligado: false, avisos: ["x", "3"] });
});

test("itens: eventos futuros primeiro, depois avisos, crédito sempre no fim", () => {
  const cfg = { ligado: true, avisos: ["Traga um amigo"] };
  const ev = [
    { nome: "Simulado", data: "2026-11-22" },
    { nome: "Passou", data: "2026-11-01" },
    { nome: "TESTE x", data: "2026-11-20" },
    { nome: "Wake", data: "2026-11-11" },
  ];
  assert.deepEqual(itensDoLetreiro(cfg, ev, "2026-11-11"), ["Hoje · Wake", "22/11 · Simulado", "Traga um amigo", CREDITO]);
});

test("desligado: nada passa (a faixa some)", () => {
  assert.deepEqual(itensDoLetreiro({ ligado: false, avisos: ["a"] }, [], "2026-11-11"), []);
});

test("crédito traz o telefone da Core", () => {
  assert.match(CREDITO, /Core Solution/);
  assert.match(CREDITO, /98119-3700/);
});
