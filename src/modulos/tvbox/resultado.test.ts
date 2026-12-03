// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compararResultados, fmtResultado, mascaraTempo, tempoDeTexto, tipoResultadoDoBloco, validarResultado, type Resultado } from "./resultado";
import { turmaDoMomento as tdm, turmasDoDia as tdd } from "./grade";
import { SEMANA_EXEMPLO } from "./semana-exemplo";
const turmaDoMomento = (a: number) => tdm(SEMANA_EXEMPLO, a);
const turmasDoDia = (d: number) => tdd(SEMANA_EXEMPLO, d);

const ok = (r: ReturnType<typeof validarResultado>): Resultado => {
  assert.ok(r.ok, r.ok ? "" : r.erro);
  return r.valor;
};

describe("resultado do treino do dia", () => {
  it("tipo segue o bloco", () => {
    assert.equal(tipoResultadoDoBloco({ tipo: "wod", timer: { tipo: "amrap", duracao_s: 600 } }), "amrap");
    assert.equal(tipoResultadoDoBloco({ tipo: "wod", timer: { tipo: "fortime", duracao_s: 840 } }), "fortime");
    assert.equal(tipoResultadoDoBloco({ tipo: "forca", timer: { tipo: "emom", duracao_s: 315, intervalo_s: 105, series: 3 } }), "forca");
    assert.equal(tipoResultadoDoBloco({ tipo: "warmup", timer: { tipo: "fortime", duracao_s: 360 } }), "livre");
  });
  it("AMRAP: rounds + reps", () => {
    const r = ok(validarResultado({ tipo: "amrap", bloco: "wod-4", rounds: "5", reps: "12", nivel: "rx", turma: "09:00" }));
    assert.equal(fmtResultado(r), "5 rounds + 12 reps");
    assert.equal(r.nivel, "RX");
    assert.equal(r.turma, "09:00");
    assert.equal(validarResultado({ tipo: "amrap", bloco: "wod-4" }).ok, false);
    assert.equal(validarResultado({ tipo: "amrap", bloco: "wod-4", rounds: "2,5" }).ok, false);
  });
  it("For Time: tempo, ou reps no cap; tempo acima do cap é recusado", () => {
    assert.equal(fmtResultado(ok(validarResultado({ tipo: "fortime", bloco: "wod-3", tempo: "12:34" }, 840))), "12:34");
    assert.equal(validarResultado({ tipo: "fortime", bloco: "wod-3", tempo: "15:00" }, 840).ok, false);
    assert.equal(fmtResultado(ok(validarResultado({ tipo: "fortime", bloco: "wod-3", no_cap: "1", reps: "87" }))), "Cap + 87 reps");
    assert.equal(validarResultado({ tipo: "fortime", bloco: "wod-3", tempo: "12:75" }).ok, false);
  });
  it("força: carga com unidade; livre: texto", () => {
    assert.equal(fmtResultado(ok(validarResultado({ tipo: "forca", bloco: "forca-3", carga: "82,5", unidade: "kg" }))), "82,5 kg");
    assert.equal(fmtResultado(ok(validarResultado({ tipo: "livre", bloco: "outro-1", texto: "Fiz tudo" }))), "Fiz tudo");
    assert.equal(validarResultado({ tipo: "livre", bloco: "outro-1" }).ok, false);
    assert.equal(validarResultado({ tipo: "forca", bloco: "../x", carga: "10" }).ok, false);
  });
  it("tempo em texto", () => {
    assert.equal(tempoDeTexto("12:34"), 754);
    assert.equal(tempoDeTexto("1:02:03"), 3723);
    assert.equal(tempoDeTexto("9'30"), 570);
    assert.ok(Number.isNaN(tempoDeTexto("abc")));
    assert.equal(tempoDeTexto(""), null);
  });
  it("tempo só com dígitos (teclado numérico do iPhone não tem dois-pontos)", () => {
    assert.equal(tempoDeTexto("1234"), 754);
    assert.equal(tempoDeTexto("934"), 574);
    assert.equal(tempoDeTexto("12"), 720);
    assert.equal(tempoDeTexto("10234"), 3754);
    assert.equal(tempoDeTexto("12,34"), 754);
    assert.ok(Number.isNaN(tempoDeTexto("1275")));
    assert.equal(mascaraTempo("1"), "1");
    assert.equal(mascaraTempo("123"), "1:23");
    assert.equal(mascaraTempo("1234"), "12:34");
    assert.equal(mascaraTempo("10234"), "1:02:34");
    assert.equal(mascaraTempo("12:3"), "1:23");
    assert.equal(mascaraTempo("1:234"), "12:34");
    // 12:34 com cap de 14 min passa (antes: 1234 s, "passou do time cap")
    assert.equal(validarResultado({ tipo: "fortime", bloco: "wod-3", tempo: "1234" }, 840).ok, true);
  });
  it("ordem do quadro: nível e depois o melhor", () => {
    const r = (x: Partial<Resultado>): Resultado => ({ v: 1, bloco: "wod-1", bloco_titulo: "WOD", tipo: "amrap", ...x });
    const lista = [r({ rounds: 5, reps: 3, nivel: "SC" }), r({ rounds: 4, reps: 10, nivel: "RX" }), r({ rounds: 6 }), r({ rounds: 4, reps: 12, nivel: "RX" })];
    assert.deepEqual(lista.sort(compararResultados).map((x) => `${x.nivel ?? "-"}${x.rounds}+${x.reps ?? 0}`), ["RX4+12", "RX4+10", "SC5+3", "-6+0"]);
    const ft = [r({ tipo: "fortime", no_cap: true, reps: 80 }), r({ tipo: "fortime", tempo_s: 700 }), r({ tipo: "fortime", tempo_s: 650 }), r({ tipo: "fortime", no_cap: true, reps: 95 })];
    assert.deepEqual(ft.sort(compararResultados).map(fmtResultado), ["10:50", "11:40", "Cap + 95 reps", "Cap + 80 reps"]);
    const fr = [r({ tipo: "forca", carga: 100, unidade: "lb" }), r({ tipo: "forca", carga: 50, unidade: "kg" })];
    assert.deepEqual(fr.sort(compararResultados).map(fmtResultado), ["50 kg", "100 lb"]);
  });
});

describe("grade de horários (turma do momento na TV Box)", () => {
  const brt = (d: string, h: string) => Date.parse(`${d}T${h}:00-03:00`);
  it("turmas do dia", () => {
    assert.equal(turmasDoDia(1)[0].modalidade, "Cross");
    assert.ok(turmasDoDia(2).some((t) => t.modalidade === "Kids" && t.horario === "16:00"));
    assert.deepEqual(turmasDoDia(6).map((t) => t.horario), ["08:00", "09:30"]);
    assert.equal(turmasDoDia(0).length, 0);
  });
  it("aula em curso, a próxima e dia sem aula", () => {
    // segunda 09/11/2026
    assert.deepEqual(turmaDoMomento(brt("2026-11-09", "09:19")), { modalidade: "Cross", horario: "09:00" });
    assert.deepEqual(turmaDoMomento(brt("2026-11-09", "11:55")), { modalidade: "Cross", horario: "12:15" });
    assert.deepEqual(turmaDoMomento(brt("2026-11-09", "05:00")), { modalidade: "Cross", horario: "06:00" });
    // terça 16:10: Kids
    assert.deepEqual(turmaDoMomento(brt("2026-11-10", "16:10")), { modalidade: "Kids", horario: "16:00" });
    assert.equal(turmaDoMomento(brt("2026-11-08", "10:00")), null);
  });
});
