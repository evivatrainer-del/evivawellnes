import { test } from "node:test";
import assert from "node:assert/strict";
import { contasDosLeads } from "./contas-crm";

const contas = [
  { id: "a", email: "Ana@X.com", whatsapp: "(62) 99999-1111" },
  { id: "b", email: "bia@x.com", whatsapp: "5562988882222" },
];

test("casa por e-mail sem diferenciar maiúscula", () => {
  assert.equal(contasDosLeads([{ id: "1", email: " ana@x.com ", telefone: "" }], contas)["1"]?.id, "a");
});

test("casa pelo WhatsApp com ou sem 55 e máscara", () => {
  const r = contasDosLeads(
    [
      { id: "1", email: null, telefone: "62988882222" },
      { id: "2", email: "", telefone: "+55 62 99999-1111" },
    ],
    contas,
  );
  assert.equal(r["1"]?.id, "b");
  assert.equal(r["2"]?.id, "a");
});

test("sem conta não inventa vínculo", () => {
  assert.deepEqual(contasDosLeads([{ id: "1", email: "zz@x.com", telefone: "62911112222" }], contas), {});
});
