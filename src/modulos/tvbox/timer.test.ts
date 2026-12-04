// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { aplicarAcao, estadoVazio, fmtRelogio, lerAcao, lerTimer, estadoDaLinha, telaValida, type Corrida, type EstadoTv } from "./timer";
import { parsearSemana } from "./aula";
import { SEMANA_EXEMPLO } from "./semana-exemplo";

const T0 = Date.parse("2026-11-09T12:00:00.000Z");
const s = (seg: number) => T0 + seg * 1000;
const iso = (t: number) => new Date(t).toISOString();
const corrida = (extra: Partial<Corrida> = {}): Corrida => ({ inicio_em: iso(T0), pausado_em: null, pausa_ms: 0, ajuste_s: 0, ...extra });

describe("lerTimer", () => {
  it("sem corrida: aguardando, mostrador com a duração (regressivo) ou zero", () => {
    const a = lerTimer({ tipo: "amrap", duracao_s: 600 }, null, s(0));
    assert.equal(a.fase, "aguardando");
    assert.equal(a.mostrador_ms, 600_000);
    assert.equal(lerTimer({ tipo: "fortime", duracao_s: 840 }, null, s(0)).mostrador_ms, 0);
  });
  it("contagem 3-2-1 antes do zero", () => {
    assert.equal(lerTimer({ tipo: "amrap", duracao_s: 600 }, corrida(), s(-2.5)).contagem, 3);
    assert.equal(lerTimer({ tipo: "amrap", duracao_s: 600 }, corrida(), s(-1.5)).contagem, 2);
    const u = lerTimer({ tipo: "amrap", duracao_s: 600 }, corrida(), s(-0.2));
    assert.equal(u.fase, "contagem");
    assert.equal(u.contagem, 1);
  });
  it("AMRAP regressivo, último minuto, 10 s e TEMPO", () => {
    const t = { tipo: "amrap" as const, duracao_s: 600 };
    const r = lerTimer(t, corrida(), s(125));
    assert.equal(r.fase, "valendo");
    assert.equal(fmtRelogio(r.mostrador_ms, true), "07:55");
    assert.equal(lerTimer(t, corrida(), s(545)).alerta, "ultimo_minuto");
    assert.equal(lerTimer(t, corrida(), s(595)).alerta, "dez_segundos");
    const fim = lerTimer(t, corrida(), s(601));
    assert.equal(fim.fase, "fim");
    assert.equal(fim.mostrador_ms, 0);
  });
  it("For Time progressivo até o cap", () => {
    const t = { tipo: "fortime" as const, duracao_s: 840 };
    assert.equal(fmtRelogio(lerTimer(t, corrida(), s(61.9)).mostrador_ms, false), "01:01");
    const fim = lerTimer(t, corrida(), s(900));
    assert.equal(fim.fase, "fim");
    assert.equal(fmtRelogio(fim.mostrador_ms, false), "14:00");
    // sem cap nunca acaba
    assert.equal(lerTimer({ tipo: "fortime", duracao_s: null }, corrida(), s(99_999)).fase, "valendo");
  });
  it("EMOM: série n de N e tempo da volta", () => {
    const t = { tipo: "emom" as const, duracao_s: 315, intervalo_s: 105, series: 3 };
    const a = lerTimer(t, corrida(), s(10));
    assert.equal(a.serie, 1);
    assert.equal(a.series, 3);
    assert.equal(fmtRelogio(a.mostrador_ms, true), "01:35");
    const b = lerTimer(t, corrida(), s(106));
    assert.equal(b.serie, 2);
    assert.equal(fmtRelogio(b.mostrador_ms, true), "01:44");
    assert.equal(lerTimer(t, corrida(), s(250)).serie, 3);
    assert.equal(lerTimer(t, corrida(), s(316)).fase, "fim");
  });
  it("Rest: regressivo marcado como descanso, sem alerta de último minuto", () => {
    const r = lerTimer({ tipo: "rest", duracao_s: 180 }, corrida(), s(150));
    assert.equal(r.descanso, true);
    assert.equal(r.alerta, null);
    assert.equal(fmtRelogio(r.mostrador_ms, true), "00:30");
  });
  it("pausa congela e retomar desconta o tempo parado", () => {
    const t = { tipo: "amrap" as const, duracao_s: 600 };
    const pausado = corrida({ pausado_em: iso(s(100)) });
    const p = lerTimer(t, pausado, s(400));
    assert.equal(p.fase, "pausado");
    assert.equal(fmtRelogio(p.mostrador_ms, true), "08:20");
    const voltou = corrida({ pausa_ms: 300_000 });
    assert.equal(fmtRelogio(lerTimer(t, voltou, s(410)).mostrador_ms, true), "08:10");
  });
  it("+/- 1 min: duração no AMRAP, decorrido no livre", () => {
    assert.equal(fmtRelogio(lerTimer({ tipo: "amrap", duracao_s: 600 }, corrida({ ajuste_s: 60 }), s(0)).mostrador_ms, true), "11:00");
    assert.equal(fmtRelogio(lerTimer({ tipo: "livre", duracao_s: null }, corrida({ ajuste_s: 60 }), s(5)).mostrador_ms, false), "01:05");
    assert.equal(lerTimer({ tipo: "fortime", duracao_s: 600 }, corrida({ ajuste_s: -60 }), s(541)).fase, "fim");
  });
  it("sem timer: cronômetro livre", () => {
    const r = lerTimer(null, corrida(), s(3725));
    assert.equal(fmtRelogio(r.mostrador_ms, false), "1:02:05");
  });
});

describe("ações do coach", () => {
  const aula = parsearSemana("09/11/2026\nWarm Up: 2 Rounds\n10 Burpees\n\nA - Every 1:45 min x 3 Sets\n5 Clean\n\nWOD - AMRAP: 10 min\n10 Thrusters")[0].aula;
  const base: EstadoTv = { ...estadoVazio("teste"), data: "2026-11-09", aula };

  it("play com 3-2-1, pausar, retomar e zerar", () => {
    const tocou = aplicarAcao(base, { tipo: "play" }, s(0));
    assert.equal(tocou.corrida?.inicio_em, iso(s(3)));
    const p = aplicarAcao(tocou, { tipo: "pausar" }, s(13));
    assert.equal(p.corrida?.pausado_em, iso(s(13)));
    assert.equal(aplicarAcao(p, { tipo: "pausar" }, s(20)), p); // já pausado: nada muda
    const r = aplicarAcao(p, { tipo: "retomar" }, s(43));
    assert.equal(r.corrida?.pausa_ms, 30_000);
    assert.equal(r.corrida?.pausado_em, null);
    assert.equal(aplicarAcao(r, { tipo: "zerar" }, s(50)).corrida, null);
  });
  it("coach edita a aula do dia na TV: troca o conteúdo e mantém parte e relógio", () => {
    const naParte = aplicarAcao(aplicarAcao(base, { tipo: "parte", parte: 2 }, s(0)), { tipo: "play" }, s(1));
    const nova = parsearSemana("09/11/2026\nWarm Up: 2 Rounds\n10 Burpees\n\nA - Every 1:45 min x 3 Sets\n5 Clean\n\nWOD - AMRAP: 12 min\n12 Thrusters")[0].aula;
    const e = aplicarAcao(naParte, { tipo: "atualizar_aula", data: "2026-11-09", aula: nova }, s(30));
    assert.equal(e.parte, 2);
    assert.deepEqual(e.corrida, naParte.corrida);
    assert.equal(e.aula, nova);
    // outro dia na TV: não mexe
    assert.equal(aplicarAcao(naParte, { tipo: "atualizar_aula", data: "2026-11-10", aula: nova }, s(30)), naParte);
    // aula nova menor: a parte cai para última que existe
    const curta = parsearSemana("09/11/2026\nWOD - AMRAP: 12 min\n12 Thrusters")[0].aula;
    assert.equal(aplicarAcao(naParte, { tipo: "atualizar_aula", data: "2026-11-09", aula: curta }, s(30)).parte, 0);
  });
  it("próximo/anterior respeitam os limites e zeram o relógio", () => {
    const tocou = aplicarAcao(base, { tipo: "play" }, s(0));
    const prox = aplicarAcao(tocou, { tipo: "proximo" }, s(1));
    assert.equal(prox.parte, 1);
    assert.equal(prox.corrida, null);
    const fim = aplicarAcao(aplicarAcao(prox, { tipo: "proximo" }, s(2)), { tipo: "proximo" }, s(3));
    assert.equal(fim.parte, 2);
    assert.equal(aplicarAcao(base, { tipo: "anterior" }, s(1)).parte, 0);
    assert.equal(aplicarAcao(base, { tipo: "parte", parte: 9 }, s(1)).parte, 2);
  });
  it("+1 min só com relógio disparado; duração nunca negativa", () => {
    assert.equal(aplicarAcao(base, { tipo: "ajustar", segundos: 60 }, s(0)), base);
    const wod = aplicarAcao(aplicarAcao(base, { tipo: "parte", parte: 2 }, s(0)), { tipo: "play" }, s(0));
    const mais = aplicarAcao(wod, { tipo: "ajustar", segundos: 60 }, s(10));
    assert.equal(mais.corrida?.ajuste_s, 60);
    let menos = wod;
    for (let i = 0; i < 15; i++) menos = aplicarAcao(menos, { tipo: "ajustar", segundos: -60 }, s(10));
    assert.equal(menos.corrida?.ajuste_s, -600);
  });
  it("cronômetro livre e turma", () => {
    const l = aplicarAcao(base, { tipo: "livre" }, s(0));
    assert.equal(l.livre, true);
    assert.ok(l.corrida);
    const t = aplicarAcao(base, { tipo: "turma", modalidade: "Cross", horario: "09:00" }, s(0));
    assert.deepEqual([t.modalidade, t.horario], ["Cross", "09:00"]);
    assert.equal(aplicarAcao(base, { tipo: "turma", modalidade: "Cross", horario: "9h" }, s(0)).horario, null);
  });
  it("ação crua do celular e linha do banco", () => {
    assert.deepEqual(lerAcao({ tipo: "ajustar", segundos: "60" }), { tipo: "ajustar", segundos: 60 });
    assert.equal(lerAcao({ tipo: "apagar-tudo" }), null);
    assert.equal(lerAcao(null), null);
    const e = estadoDaLinha({ tela: "principal", parte: 2, corrida: { inicio_em: iso(T0) } }, "principal");
    assert.equal(e.corrida?.pausa_ms, 0);
    assert.equal(estadoDaLinha(null, "x").parte, 0);
    assert.equal(telaValida("Teste-123"), "teste-123");
    assert.equal(telaValida("../x"), null);
  });
});

describe("vista da TV", async () => {
  const { vistaDaTv } = await import("./tela");
  const aulaHoje = parsearSemana("09/11/2026\nWarm Up: 2 Rounds\n10 Burpees\n\nWOD Duplas - AMRAP: 35'\n50 K2C\n\n————\n\nWOD RX - Duplas - AMRAP: 35'\n50 T2B\n\nSugestão de Cargas:\nRX - 135/95lbs")[0].aula;
  const segunda9h19 = Date.parse("2026-11-09T09:19:00-03:00");

  it("sem estado de hoje: aula de hoje, primeiro bloco, turma pela grade", () => {
    const v = vistaDaTv(null, aulaHoje, segunda9h19, SEMANA_EXEMPLO);
    assert.equal(v.doCoach, false);
    assert.equal(v.parte, 0);
    assert.equal(v.leitura.fase, "aguardando");
    assert.deepEqual([v.modalidade, v.horario], ["Cross", "09:00"]);
    // estado de ontem também não vale
    const ontem: EstadoTv = { ...estadoVazio("principal"), data: "2026-11-08", aula: aulaHoje, parte: 1, atualizado_em: "2026-11-08T20:00:00.000Z" };
    assert.equal(vistaDaTv(ontem, aulaHoje, segunda9h19, SEMANA_EXEMPLO).parte, 0);
  });
  it("estado do coach: parte com as duas versões lado a lado, cargas, turma escolhida e relógio", () => {
    const e: EstadoTv = {
      ...estadoVazio("principal"),
      data: "2026-11-09",
      aula: aulaHoje,
      parte: 1,
      modalidade: "HYROX",
      horario: "08:00",
      corrida: { inicio_em: new Date(segunda9h19 - 60_000).toISOString(), pausado_em: null, pausa_ms: 0, ajuste_s: 0 },
      atualizado_em: new Date(segunda9h19 - 63_000).toISOString(),
    };
    const v = vistaDaTv(e, null, segunda9h19, SEMANA_EXEMPLO);
    assert.equal(v.doCoach, true);
    assert.deepEqual(v.blocos.map((b) => b.titulo), ["WOD Duplas", "WOD RX"]);
    assert.deepEqual(v.formatos, ["DUPLAS - AMRAP 35'", "DUPLAS - AMRAP 35'"]);
    assert.equal(v.cargas.length, 1);
    assert.deepEqual([v.modalidade, v.horario], ["HYROX", "08:00"]);
    assert.equal(fmtRelogio(v.leitura.mostrador_ms, true), "34:00");
  });
});

describe("ON / OFF no relógio (15/11/2026)", () => {
  const t = { tipo: "emom" as const, duracao_s: 900, intervalo_s: 240, series: 4, descanso_s: 60 };
  const c = (dec_s: number) => ({ inicio_em: new Date(1_000_000_000_000 - dec_s * 1000).toISOString(), pausado_em: null, pausa_ms: 0, ajuste_s: 0 });
  const agora = 1_000_000_000_000;
  it("valendo: série 1, faltam 3 min menos o que passou", () => {
    const l = lerTimer(t, c(30), agora);
    assert.equal(l.serie, 1);
    assert.equal(l.descanso, false);
    assert.equal(l.mostrador_ms, 150_000);
  });
  it("descanso no 4º minuto, série 2 depois", () => {
    const l = lerTimer(t, c(200), agora);
    assert.equal(l.descanso, true);
    assert.equal(l.mostrador_ms, 40_000);
    assert.equal(lerTimer(t, c(250), agora).serie, 2);
  });
  it("termina no fim da 4ª parte valendo (15 min, sem o último descanso)", () => {
    assert.equal(lerTimer(t, c(899), agora).fase, "valendo");
    assert.equal(lerTimer(t, c(901), agora).fase, "fim");
  });
});

describe("Rest encadeado: WOD 1 → Rest → WOD 2 sozinhos (15/11/2026)", async () => {
  const { parsearSemana } = await import("./aula");
  const { estadoEncadeado, aplicarAcao, estadoVazio } = await import("./timer");
  const [d] = parsearSemana(["19/11/2026", "WOD 1 - For Time", "Time Cap: 18 min", "800m Run", "", "Rest 4 min", "", "WOD 2 - AMRAP: 18 min", "40 Cal Row"].join("\n"));
  const T0 = Date.parse("2026-11-19T10:00:00Z");
  const base = { ...estadoVazio("teste"), data: "2026-11-19", aula: d.aula, parte: 0, corrida: { inicio_em: new Date(T0).toISOString(), pausado_em: null, pausa_ms: 0, ajuste_s: 0 }, atualizado_em: new Date(T0).toISOString() };
  const min = 60_000;
  it("as partes são WOD 1, Rest e WOD 2", () => {
    assert.deepEqual(d.aula.blocos.map((b) => b.tipo), ["wod", "rest", "wod"]);
  });
  it("durante o WOD 1 nada muda", () => {
    assert.equal(estadoEncadeado(base, T0 + 17 * min).parte, 0);
  });
  it("acabou o cap de 18 min: Rest começa sozinho", () => {
    const e = estadoEncadeado(base, T0 + 19 * min);
    assert.equal(e.parte, 1);
    assert.equal(e.corrida?.inicio_em, new Date(T0 + 18 * min).toISOString());
  });
  it("acabou o Rest de 4 min: WOD 2 começa sozinho, valendo", () => {
    const e = estadoEncadeado(base, T0 + 23 * min);
    assert.equal(e.parte, 2);
    assert.equal(e.corrida?.inicio_em, new Date(T0 + 22 * min).toISOString());
    assert.equal(lerTimer(d.aula.blocos[2].timer, e.corrida, T0 + 23 * min).fase, "valendo");
  });
  it("pausado não anda", () => {
    const p = { ...base, corrida: { ...base.corrida, pausado_em: new Date(T0 + 5 * min).toISOString() } };
    assert.equal(estadoEncadeado(p, T0 + 30 * min).parte, 0);
  });
  it("coach pula para o Rest: o descanso já começa e emenda no WOD 2", () => {
    const r = aplicarAcao(base, { tipo: "proximo" }, T0 + 10 * min);
    assert.equal(r.parte, 1);
    assert.equal(r.corrida?.inicio_em, new Date(T0 + 10 * min).toISOString());
    assert.equal(estadoEncadeado(r, T0 + 15 * min).parte, 2);
  });
});
