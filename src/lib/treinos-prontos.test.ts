import { test } from "node:test";
import assert from "node:assert/strict";
import { proximaOrdem, semanasDe, treinosDaSemana, type TreinoModelo } from "./treinos-prontos";

const m = (p: Partial<TreinoModelo>): TreinoModelo => ({ id: Math.random().toString(), modalidade: "forca", nivel: "iniciante", semana: 1, ordem: 1, titulo: "T", conteudo: "", videos: [], ...p });
const lista = [
  m({ semana: 2, ordem: 2, titulo: "B" }),
  m({ semana: 2, ordem: 1, titulo: "A" }),
  m({ semana: 1 }),
  m({ nivel: "avancado", semana: 5 }),
  m({ modalidade: "corrida", semana: 9 }),
];

test("semanas só do grupo, em ordem", () => {
  assert.deepEqual(semanasDe(lista, "forca", "iniciante"), [1, 2]);
  assert.deepEqual(semanasDe(lista, "forca", "avancado"), [5]);
  assert.deepEqual(semanasDe(lista, "forca", "intermediario"), []);
});

test("treinos da semana na ordem do planejamento", () => {
  assert.deepEqual(treinosDaSemana(lista, "forca", "iniciante", 2).map((t) => t.titulo), ["A", "B"]);
});

test("próxima ordem continua a semana", () => {
  assert.equal(proximaOrdem(lista, "forca", "iniciante", 2), 3);
  assert.equal(proximaOrdem(lista, "forca", "iniciante", 7), 1);
});
