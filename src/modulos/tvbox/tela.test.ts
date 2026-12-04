// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parsearSemana } from "./aula";
import { estadoVazio, type EstadoTv } from "./timer";
import { estadoVigente, turmaVirou, vistaDaTv } from "./tela";
import { SEMANA_EXEMPLO } from "./semana-exemplo";

// segunda 09/11/2026 (grade: 06:00, 07:00, 08:00, 09:00, 12:15...), horário de Brasília
const brt = (hhmm: string) => Date.parse(`2026-11-09T${hhmm}:00-03:00`);
const iso = (t: number) => new Date(t).toISOString();
const aula = parsearSemana("09/11/2026\nWarm Up: 2 Rounds\n10 Burpees\n\nA - Every 1:45 min x 3 Sets\n5 Clean\n\nWOD - AMRAP: 10 min\n10 Thrusters")[0].aula;
const daAula06 = (extra: Partial<EstadoTv> = {}): EstadoTv => ({ ...estadoVazio("principal"), data: "2026-11-09", aula, parte: 2, modalidade: "Cross", horario: "06:00", atualizado_em: iso(brt("06:40")), ...extra });

describe("TV Box: o estado do coach vale só para turma em que ele mexeu", () => {
  it("passou para turma das 07:00 com o relógio parado: volta para o começo, turma automática", () => {
    const e = daAula06({ corrida: { inicio_em: iso(brt("06:30")), pausado_em: null, pausa_ms: 0, ajuste_s: 0 } }); // AMRAP 10 acabou 06:40
    assert.equal(turmaVirou(e, brt("07:05"), SEMANA_EXEMPLO), true);
    const v = vistaDaTv(e, null, brt("07:05"), SEMANA_EXEMPLO);
    assert.equal(v.parte, 0);
    assert.equal(v.leitura.fase, "aguardando");
    assert.equal(v.horario, "07:00");
    assert.equal(v.aula, aula); // o treino do dia continua
  });
  it("mesma turma: fica como o coach deixou", () => {
    const e = daAula06();
    assert.equal(turmaVirou(e, brt("06:45"), SEMANA_EXEMPLO), false);
    assert.equal(vistaDaTv(e, null, brt("06:45"), SEMANA_EXEMPLO).parte, 2);
    assert.equal(vistaDaTv(e, null, brt("06:45"), SEMANA_EXEMPLO).horario, "06:00");
  });
  it("aula que passou do horário com o WOD rodando não perde o relógio", () => {
    const e = daAula06({ corrida: { inicio_em: iso(brt("06:58")), pausado_em: null, pausa_ms: 0, ajuste_s: 0 } });
    assert.equal(turmaVirou(e, brt("07:03"), SEMANA_EXEMPLO), false);
    assert.equal(vistaDaTv(e, null, brt("07:03"), SEMANA_EXEMPLO).parte, 2);
  });
  it("pausado também segura; estadoVigente zera parte, relógio e turma fixa", () => {
    const pausado = daAula06({ corrida: { inicio_em: iso(brt("06:30")), pausado_em: iso(brt("06:35")), pausa_ms: 0, ajuste_s: 0 } });
    assert.equal(turmaVirou(pausado, brt("07:10"), SEMANA_EXEMPLO), false);
    const z = estadoVigente(daAula06(), brt("07:10"), SEMANA_EXEMPLO);
    assert.deepEqual([z.parte, z.corrida, z.modalidade, z.horario, z.livre], [0, null, null, null, false]);
    assert.equal(z.aula, aula);
  });
  it("estado de outro dia não é tratado aqui (a TV já abre no treino de hoje)", () => {
    const ontem = daAula06({ atualizado_em: iso(Date.parse("2026-11-08T21:00:00-03:00")) });
    assert.equal(turmaVirou(ontem, brt("07:05"), SEMANA_EXEMPLO), false);
  });
});
