import { test } from "node:test";
import assert from "node:assert/strict";

const MARCA = { nome: "Academia Teste", de: "da Academia Teste" };
import { chaveTelefone, contaPresentes, distribuirPresentes, lerConfigIndicacao, linkWhats, mensagemParaAmigo, nomeDoPresente, observacaoDaIndicacao, interesseDaIndicacao, CONFIG_INDICACAO_PADRAO, telefoneBr, validarAmigos } from "./logica";

test("telefone: aceita com e sem 55, recusa curto", () => {
  assert.equal(telefoneBr("(62) 98119-3700"), "62981193700");
  assert.equal(telefoneBr("+55 62 98119-3700"), "62981193700");
  assert.equal(telefoneBr("98119-3700"), null);
});

test("chave do telefone ignora o 9 e o 55", () => {
  assert.equal(chaveTelefone("5562981193700"), chaveTelefone("6281193700"));
});

test("validação: ignora linha vazia, exige nome e WhatsApp, barra repetido e o próprio", () => {
  const r = validarAmigos([{ nome: "Ana", telefone: "62 99999-0001", sobre: "corre" }, { nome: "", telefone: "", sobre: "" }], "62981193700");
  assert.ok(r.ok && r.amigos.length === 1);
  assert.equal(validarAmigos([{ nome: "", telefone: "62999990001", sobre: "" }], "").ok, false);
  assert.equal(validarAmigos([{ nome: "Ana", telefone: "123", sobre: "" }], "").ok, false);
  const rep = validarAmigos([{ nome: "Ana", telefone: "62999990001", sobre: "" }, { nome: "Bia", telefone: "5562999990001", sobre: "" }], "");
  assert.ok(!rep.ok && /repetido/.test(rep.erro));
  const eu = validarAmigos([{ nome: "Eu", telefone: "62981193700", sobre: "" }], "5562981193700");
  assert.ok(!eu.ok && /seu/.test(eu.erro));
  assert.equal(validarAmigos([], "").ok, false);
});

test("mensagem para a amiga (texto da EVIVA)", () => {
  const m = mensagemParaAmigo("Joana Silva", "Ana Paula", MARCA);
  assert.match(m, /Te indiquei para a Academia Teste,/);
  assert.match(m, /^Oi, Joana!/);
  assert.match(m, /indicação da Ana/);
  assert.match(linkWhats("62999990001", m), /^https:\/\/wa\.me\/5562999990001\?text=/);
});

test("presentes: só válidos e avisados contam", () => {
  const l = [
    { valida: true, avisado_em: "x" },
    { valida: true, avisado_em: "x" },
    { valida: false, avisado_em: "x" },
    { valida: true, avisado_em: null },
  ];
  assert.deepEqual(contaPresentes(l, 1, 0), { contam: 2, ganhos: 2, entregues: 0, aRetirar: 2, faltamProProximo: 1, semEstoque: 0 });
  assert.deepEqual(contaPresentes(l, 3, 0), { contam: 2, ganhos: 0, entregues: 0, aRetirar: 0, faltamProProximo: 1, semEstoque: 0 });
  assert.equal(contaPresentes(l, 1, 1).aRetirar, 1);
});

test("config: lixo vira padrão", () => {
  assert.equal(lerConfigIndicacao(null).a_cada, 1);
  assert.equal(lerConfigIndicacao({ a_cada: 50 }).a_cada, 1);
  assert.equal(lerConfigIndicacao({ a_cada: 3, presente: " Camiseta " }).presente, "Camiseta");
});

test("estoque: só os primeiros a avisar levam", () => {
  const ind = (u: string, quando: string, valida = true) => ({ indicador_id: u, valida, avisado_em: quando });
  const todas = [ind("ana", "2026-11-11T10:00"), ind("bia", "2026-11-11T09:00"), ind("caio", "2026-11-11T11:00"), ind("dani", "2026-11-11T08:00", false), ind("ana", "2026-11-11T12:00")];
  const d = distribuirPresentes(todas, 1, 2);
  assert.equal(d.liberados, 2);
  assert.equal(d.restantes, 0);
  assert.equal(d.porUsuario.get("bia"), 1);
  assert.equal(d.porUsuario.get("ana"), 1);
  assert.equal(d.porUsuario.get("caio"), undefined);
  const c = contaPresentes([{ valida: true, avisado_em: "x" }, { valida: true, avisado_em: "y" }], 1, 0, d.porUsuario.get("ana") ?? 0);
  assert.equal(c.ganhos, 1);
  assert.equal(c.semEstoque, 1);
  assert.equal(distribuirPresentes(todas, 1, null).restantes, null);
  assert.equal(distribuirPresentes(todas, 2, 5).liberados, 1);
});

test("estoque vazio = sem limite; zero = esgotado", () => {
  assert.equal(lerConfigIndicacao({ estoque: "" }).estoque, null);
  assert.equal(lerConfigIndicacao({ estoque: 5 }).estoque, 5);
  assert.equal(lerConfigIndicacao({ estoque: 0 }).estoque, 0);
});

test("presente sem nome usa a marca da academia, com o artigo dela", () => {
  assert.equal(nomeDoPresente({ ...CONFIG_INDICACAO_PADRAO }, { nome: "Box Teste", de: "do Box Teste" }), "Presente surpresa do Box Teste");
  assert.equal(nomeDoPresente({ ...CONFIG_INDICACAO_PADRAO, presente: "Camiseta" }, MARCA), "Camiseta");
});

// Contrato com o CorePV (modules/leads_site/sync.py → dados_da_indicacao).
// Se este teste mudar, a régua de indicação do CorePV muda junto.
test("contrato CorePV: formato da observação e do interesse do lead indicado", () => {
  assert.equal(observacaoDaIndicacao("BRUNO HADLEY GUEDES", "quer voltar a treinar"), "Indicado por BRUNO HADLEY GUEDES: quer voltar a treinar");
  assert.equal(observacaoDaIndicacao("Ana Souza", ""), "Indicado por Ana Souza");
  assert.equal(interesseDaIndicacao("Ana Souza"), "Indicação de Ana");
});
