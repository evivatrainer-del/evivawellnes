import { test } from "node:test";
import assert from "node:assert/strict";
import { diasParaVencer, planoAtivo, planoVencido, situacaoPlano, somarDiasISO } from "./acesso";
import { mensagemAtraso, mensagemCobranca, planoPorId, whatsappDaAluna } from "./investimento";

const H = "2026-12-08";
const base = { plano_escolhido: null, plano_ativo: null, plano_validade: null, plano_pausado: false };

test("conta nova é gratuito; escolheu sem liberar é aguardando", () => {
  assert.equal(situacaoPlano(base, H), "gratuito");
  assert.equal(planoAtivo(base, H), null);
  assert.equal(situacaoPlano({ ...base, plano_escolhido: "completo" }, H), "aguardando");
  assert.equal(planoAtivo({ ...base, plano_escolhido: "completo" }, H), null);
});

test("plano liberado vale até o último dia da validade, inclusive", () => {
  const u = { ...base, plano_ativo: "forca", plano_validade: H };
  assert.equal(planoAtivo(u, H)?.id, "forca");
  assert.equal(situacaoPlano(u, H), "vence_logo");
  assert.equal(planoAtivo(u, somarDiasISO(H, 1)), null);
  assert.equal(situacaoPlano(u, somarDiasISO(H, 1)), "vencido");
  assert.equal(planoVencido(u, somarDiasISO(H, 1)), true);
});

test("vence em 7 dias = vence_logo; 8+ = ativo", () => {
  assert.equal(situacaoPlano({ ...base, plano_ativo: "corrida", plano_validade: somarDiasISO(H, 7) }, H), "vence_logo");
  assert.equal(situacaoPlano({ ...base, plano_ativo: "corrida", plano_validade: somarDiasISO(H, 8) }, H), "ativo");
});

test("pausado tira o acesso sem mexer no plano", () => {
  const u = { ...base, plano_ativo: "completo", plano_validade: somarDiasISO(H, 20), plano_pausado: true };
  assert.equal(planoAtivo(u, H), null);
  assert.equal(situacaoPlano(u, H), "pausado");
});

test("plano desconhecido no banco não libera nada", () => {
  assert.equal(planoAtivo({ ...base, plano_ativo: "inventado", plano_validade: somarDiasISO(H, 30) }, H), null);
});

test("datas", () => {
  assert.equal(somarDiasISO("2026-12-31", 1), "2027-01-01");
  assert.equal(diasParaVencer("2026-12-10", H), 2);
  assert.equal(diasParaVencer("2026-12-01", H), -7);
});

test("mensagens e WhatsApp da aluna", () => {
  const p = planoPorId("completo")!;
  assert.match(mensagemCobranca("Ana Paula", p, "2026-12-31"), /^Oi, Ana! .*Plano completo .*vence em 31\/12\/2026/);
  assert.match(mensagemAtraso("Ana", p, "2026-12-01"), /venceu em 01\/12\/2026/);
  assert.match(whatsappDaAluna("(62) 99999-0001", "x")!, /^https:\/\/wa\.me\/5562999990001\?text=x$/);
  assert.match(whatsappDaAluna("5562999990001", "x")!, /wa\.me\/5562999990001/);
  assert.equal(whatsappDaAluna("", "x"), null);
});
