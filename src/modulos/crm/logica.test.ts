// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { diasParado, lerPrazos, nivelParado, passaFiltro, pedeObservacao, validarPrazos } from "./parado";
import {
  diasParaReagendar,
  horasParaReagendar,
  interesseReagendado,
  mensagemWhatsReagendada,
  modalidadeDoInteresse,
  observacaoComReagendamento,
  resumoDoInteresse,
  taxaDeFalta,
  tentativaDo,
  validarReagendamento,
  type GradeExperimental,
} from "./reagendar";

const DIA = 86_400_000;
const agora = Date.parse("2026-11-12T15:00:00Z");
const lead = (dias: number, extra: Record<string, unknown> = {}) => ({ status: "novo", criado_em: new Date(agora - dias * DIA).toISOString(), observacao: "ok", ...extra });

test("selo de parado: amarelo, laranja, vermelho e sem selo no fim de linha", () => {
  assert.equal(nivelParado(lead(5), agora), null);
  assert.equal(nivelParado(lead(10), agora), 0);
  assert.equal(nivelParado(lead(25), agora), 1);
  assert.equal(nivelParado(lead(40), agora), 2);
  assert.equal(nivelParado(lead(40, { status: "matriculou" }), agora), null);
  assert.equal(nivelParado(lead(40, { status: "perdido" }), agora), null);
  // mexido_em manda quando existe
  assert.equal(diasParado(lead(40, { mexido_em: new Date(agora - 2 * DIA).toISOString() }), agora), 2);
});

test("prazos: config ruim volta para o padrão; validação explica o erro", () => {
  assert.deepEqual(lerPrazos([7, 14, 21]), [7, 14, 21]);
  assert.deepEqual(lerPrazos([30, 20, 10]), [10, 20, 30]);
  assert.deepEqual(lerPrazos("x"), [10, 20, 30]);
  assert.equal(validarPrazos(["5", "5", "9"]).ok, false);
  assert.equal(validarPrazos(["5", "9", "12"]).ok, true);
});

test("filtros e sem observação", () => {
  assert.equal(pedeObservacao(lead(1, { observacao: " " })), true);
  assert.equal(pedeObservacao(lead(1, { observacao: " ", status: "perdido" })), false);
  assert.equal(passaFiltro(lead(25), "n0", agora), true);
  assert.equal(passaFiltro(lead(25), "n2", agora), false);
  assert.equal(passaFiltro(lead(1, { origem: "indicacao" }), "indicacao", agora), true);
});

// Grade de exemplo, sem marca: seg/qua Funcional, ter/qui/sáb Força, Kids ter.
const G: GradeExperimental = {
  modalidades: [
    { nome: "Funcional Kids", apelidos: ["kids"], dias: { "2": ["16:00"] } },
    { nome: "Funcional", dias: { "1": ["06:00", "19:00"], "3": ["06:00", "19:00"] } },
    { nome: "Força", apelidos: ["forca"], dias: { "2": ["07:00"], "4": ["07:00"], "6": ["09:00"] } },
    { nome: "Livre", dias: { "1": [], "2": [], "3": [], "4": [], "5": [] } },
  ],
  especiais: [{ modalidade: "Força", dia: 6, aviso: "Sábado pago.", sufixo: "sábado pago", whats: "No sábado a experimental é paga." }],
};
const hoje = "2026-11-12"; // quinta

test("modalidade do interesse: a primeira da lista que aparece, sem acento", () => {
  assert.equal(modalidadeDoInteresse(G, "Funcional Kids — Ter, 17/11 — 16:00"), "Funcional Kids");
  assert.equal(modalidadeDoInteresse(G, "Funcional — Seg, 16/11 — 06:00"), "Funcional");
  assert.equal(modalidadeDoInteresse(G, "FORCA às 07:00"), "Força");
  assert.equal(modalidadeDoInteresse(G, "Sem preferência"), null);
});

test("dias e horas da grade, datas fechadas riscadas", () => {
  const dias = diasParaReagendar(G, "Força", hoje, [{ data: "2026-11-14", motivo: "Evento" }], 3);
  assert.deepEqual(dias.map((d) => d.data), ["2026-11-12", "2026-11-14", "2026-11-17"]);
  assert.equal(dias[0].rotulo, "Hoje · Qui, 12/11");
  assert.equal(dias[1].fechada, "Evento");
  assert.deepEqual(horasParaReagendar(G, "Funcional", "2026-11-16"), ["06:00", "19:00"]);
  assert.deepEqual(horasParaReagendar(G, "Livre", "2026-11-16"), []);
});

test("interesse novo no formato do site (o CorePV lê a data daí)", () => {
  const t = interesseReagendado(G, "Funcional", "2026-11-16", "19:00", 2);
  assert.equal(t, "Funcional — Seg, 16/11 — 19:00 (2ª tentativa)");
  assert.match(t, /^[^—]+ — [A-Z][a-zá]{2}, \d{2}\/\d{2} — \d{2}:\d{2}/);
  assert.equal(interesseReagendado(G, "Força", "2026-11-14", "09:00", 3), "Força — Sáb, 14/11 — 09:00 (sábado pago) (3ª tentativa)");
  assert.equal(tentativaDo(t), 2);
  // formato do site (ex.: "Força — Segunda 16/11 às 07:00")
  const longo = (m: string, d: string, h: string | null) => `${m} — Segunda ${d.slice(8, 10)}/${d.slice(5, 7)}${h ? ` às ${h}` : ""}`;
  assert.equal(interesseReagendado(G, "Força", "2026-11-17", "07:00", 2, longo), "Força — Segunda 17/11 às 07:00 (2ª tentativa)");
  assert.equal(tentativaDo("Funcional — Seg, 16/11 — 19:00"), 1);
  assert.equal(resumoDoInteresse("Força — Sáb, 14/11 — 09:00 (sábado pago) (3ª tentativa)"), "14/11 09:00");
});

test("hoje só oferece horário com 1h de folga", () => {
  // quinta 12/11, Força às 07:00: às 06:30 não dá mais; às 05:00 dá
  assert.deepEqual(horasParaReagendar(G, "Força", hoje, hoje, 6 * 60 + 30), []);
  assert.deepEqual(horasParaReagendar(G, "Força", hoje, hoje, 5 * 60), ["07:00"]);
  assert.equal(diasParaReagendar(G, "Força", hoje, [], 2, 6 * 60 + 30)[0].data, "2026-11-14");
  assert.equal(diasParaReagendar(G, "Força", hoje, [], 2, 5 * 60)[0].data, hoje);
  // dia de horário livre continua oferecendo hoje
  assert.equal(diasParaReagendar(G, "Livre", "2026-11-16", [], 1, 23 * 60)[0].data, "2026-11-16");
  assert.match(validarReagendamento(G, { modalidade: "Força", data: hoje, hora: "07:00" }, hoje, [], 6 * 60 + 30) ?? "", /passou/);
});

test("validação do pedido", () => {
  assert.equal(validarReagendamento(G, { modalidade: "Funcional", data: "2026-11-16", hora: "19:00" }, hoje, []), null);
  assert.match(validarReagendamento(G, { modalidade: "Funcional", data: "2026-11-17", hora: "19:00" }, hoje, []) ?? "", /Não tem/);
  assert.match(validarReagendamento(G, { modalidade: "Funcional", data: "2026-11-16", hora: null }, hoje, []) ?? "", /horário/);
  assert.equal(validarReagendamento(G, { modalidade: "Livre", data: "2026-11-16", hora: null }, hoje, []), null);
  assert.match(validarReagendamento(G, { modalidade: "Funcional", data: "2026-11-16", hora: "19:00" }, hoje, [{ data: "2026-11-16", motivo: "Feriado" }]) ?? "", /Feriado/);
  assert.match(validarReagendamento(G, { modalidade: "Funcional", data: "2026-11-09", hora: "19:00" }, hoje, []) ?? "", /passou/);
});

test("observação guarda o histórico no fim, teto 300", () => {
  assert.equal(observacaoComReagendamento("", "05/11 19:00", "Seg, 16/11 19:00", hoje, true), "Reagendado 12/11: de 05/11 19:00 para Seg, 16/11 19:00 (faltou)");
  const longa = observacaoComReagendamento("x".repeat(299), "a", "b", hoje, false);
  assert.equal(longa.length, 300);
  assert.match(longa, /para b$/);
});

test("mensagem de WhatsApp com a marca e a regra especial", () => {
  const m = mensagemWhatsReagendada(G, "a Academia X", "Maria Souza", "Força", "2026-11-14", "09:00");
  assert.match(m, /^Fala, Maria! Aqui é a Academia X\. Remarquei tua aula experimental de Força para sáb, 14\/11 às 09:00\. No sábado a experimental é paga\./);
});

test("taxa de falta", () => {
  assert.deepEqual(taxaDeFalta(["faltou", "veio", "matriculou", "novo"]), { faltou: 1, base: 3, pct: 33 });
  assert.equal(taxaDeFalta(["novo"]).pct, null);
});
