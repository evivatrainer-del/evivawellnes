// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  blocoComTexto,
  cargasDaAula,
  formatoDoBloco,
  legadoDaAula,
  notasDeObs,
  parsearSemana,
  partesDaAula,
  sanitizarAula,
  textoDoBloco,
  timerDoTexto,
  type Aula,
  type BlocoAula,
} from "./aula";
import { estacoesDoBloco, estacaoDaSerie } from "./aula";

// pasta deste arquivo (ESM: import.meta.dirname; rodando como CJS no site: __dirname)
const AQUI = (import.meta as { dirname?: string }).dirname ?? __dirname;
const TEXTO = fs.readFileSync(path.join(AQUI, "fixtures", "semana-46-2026.txt"), "utf8");
const dias = parsearSemana(TEXTO);
const dia = (data: string): Aula => {
  const d = dias.find((x) => x.data === data);
  assert.ok(d, `dia ${data} não achado`);
  return d.aula;
};
const resumo = (a: Aula) => a.blocos.map((b) => `${b.tipo}:${b.titulo}`);
const bloco = (a: Aula, titulo: string): BlocoAula => {
  const b = a.blocos.find((x) => x.titulo === titulo);
  assert.ok(b, `bloco ${titulo} não achado`);
  return b;
};
const partes = (a: Aula) => partesDaAula(a).map((p) => p.rotulo);

describe("semana 46/2026 (fixture real)", () => {
  it("acha os 5 dias, na ordem, com o rótulo", () => {
    assert.deepEqual(
      dias.map((d) => d.data),
      ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13"],
    );
    assert.deepEqual(
      dias.map((d) => d.aula.rotulo),
      ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira da MALDADE"],
    );
  });

  it("segunda: alongamento, warm up 2 rounds, força A/B em intervalos, WOD AMRAP 10 e cargas", () => {
    const a = dia("2026-11-09");
    assert.deepEqual(resumo(a), ["mobilidade:Alongamento e mobilidade de quadril", "warmup:Warm Up", "forca:Força A", "forca:Força B", "wod:WOD", "cargas:Sugestão de Cargas"]);
    const w = bloco(a, "Warm Up");
    assert.equal(w.subtitulo, "2 Rounds");
    assert.equal(w.rounds, 2);
    assert.equal(w.timer, null);
    assert.equal(w.linhas.length, 5);
    const fa = bloco(a, "Força A");
    assert.equal(fa.grupo, "Trabalho de Força - Ginástica");
    assert.deepEqual(fa.timer, { tipo: "emom", duracao_s: 315, intervalo_s: 105, series: 3 });
    assert.equal(fa.linhas.length, 4);
    assert.deepEqual(fa.notas, ["Ao final de cada série executar 5 Stiff + 5 Front Squat com Barra."]);
    const fb = bloco(a, "Força B");
    assert.deepEqual(fb.timer, { tipo: "emom", duracao_s: 660, intervalo_s: 110, series: 6 });
    assert.deepEqual(fb.linhas, ["2RM Clean - Unbroken"]);
    assert.deepEqual(fb.notas, ["Preparação Big Inter", "(Comece com 50% e ache a melhor carga do dia)"]);
    const wod = bloco(a, "WOD");
    assert.deepEqual(wod.timer, { tipo: "amrap", duracao_s: 600 });
    assert.equal(formatoDoBloco(wod), "AMRAP 10'");
    // escada 1..5 com respiro entre os degraus e "…" no fim
    assert.equal(wod.linhas[0], "1 Power Cleans + 1 Front Squats");
    assert.equal(wod.linhas[2], "");
    assert.equal(wod.linhas[wod.linhas.length - 1], "…");
    assert.deepEqual(cargasDaAula(a), [
      { nivel: "RX", carga: "135/95lbs" },
      { nivel: "AM", carga: "115/85lbs" },
      { nivel: "SC", carga: "95/65lbs" },
    ]);
    assert.deepEqual(partes(a), ["ALONGAMENTO", "WARM-UP", "FORÇA A", "FORÇA B", "WOD"]);
  });

  it("terça: warm up com time cap na linha seguinte, força A every 3:00 x 5, WOD 3 rounds for time cap 14", () => {
    const a = dia("2026-11-10");
    assert.deepEqual(resumo(a), ["mobilidade:Alongamento", "warmup:Warm Up", "forca:Força A", "wod:WOD"]);
    const w = bloco(a, "Warm Up");
    assert.deepEqual(w.timer, { tipo: "fortime", duracao_s: 360 });
    assert.equal(formatoDoBloco(w), "2 ROUNDS - TC 6'");
    assert.equal(w.linhas.length, 4);
    assert.deepEqual(bloco(a, "Força A").timer, { tipo: "emom", duracao_s: 900, intervalo_s: 180, series: 5 });
    const wod = bloco(a, "WOD");
    assert.deepEqual(wod.timer, { tipo: "fortime", duracao_s: 840 });
    assert.equal(wod.rounds, 3);
    assert.equal(formatoDoBloco(wod), "3 ROUNDS - FOR TIME - TC 14'");
    assert.equal(wod.linhas.length, 5);
    // legado: For Time em 3 rounds vira os 5 movimentos × 3
    const lg = legadoDaAula(a);
    assert.equal(lg.formato, "fortime");
    assert.equal(lg.time_cap_s, 840);
    assert.equal(lg.blocos.length, 15);
    assert.deepEqual(lg.blocos[0], { nome: "200m Run", unidade: "m", qtd: 200 });
  });

  it("quarta: warm up em texto corrido, Complex A/B/C, WOD for time cap 10 com nota", () => {
    const a = dia("2026-11-11");
    assert.deepEqual(resumo(a), ["mobilidade:Alongamento", "warmup:Warm Up", "forca:Complex A", "forca:Complex B", "forca:Complex C", "wod:WOD", "cargas:Sugestão de Cargas"]);
    const w = bloco(a, "Warm Up");
    assert.equal(w.timer, null);
    assert.equal(w.linhas.length, 4);
    assert.equal(w.linhas[0], "Trabalho de mobilidade.");
    for (const t of ["Complex A", "Complex B", "Complex C"]) assert.equal(bloco(a, t).grupo, "Complex - Unbroken");
    assert.deepEqual(bloco(a, "Complex A").timer, { tipo: "emom", duracao_s: 300, intervalo_s: 100, series: 3 });
    assert.deepEqual(bloco(a, "Complex A").linhas, ["2 Toes to Bar +", "2 Pull Ups +", "2 B.M.U"]);
    assert.deepEqual(bloco(a, "Complex A").notas, ["Cuidado com as mãos."]);
    assert.deepEqual(bloco(a, "Complex B").timer, { tipo: "emom", duracao_s: 300, intervalo_s: 100, series: 3 });
    assert.deepEqual(bloco(a, "Complex C").timer, { tipo: "emom", duracao_s: 450, intervalo_s: 90, series: 5 });
    assert.deepEqual(bloco(a, "Complex C").linhas, ["1 Squat Snatch Unbroken"]);
    assert.equal(bloco(a, "Complex C").notas.length, 2);
    const wod = bloco(a, "WOD");
    assert.deepEqual(wod.timer, { tipo: "fortime", duracao_s: 600 });
    assert.equal(wod.notas.length, 1);
    assert.match(wod.notas[0], /^O desafio aqui/);
    assert.equal(wod.linhas.filter((l) => l).length, 6);
    assert.deepEqual(partes(a), ["ALONGAMENTO", "WARM-UP", "COMPLEX A", "COMPLEX B", "COMPLEX C", "WOD"]);
  });

  it("quinta: warm up cap 7, força every 3:00 x 5, WOD 1 AMRAP 6, rest 3, WOD 2 AMRAP 6 (partes separadas)", () => {
    const a = dia("2026-11-12");
    assert.deepEqual(resumo(a), ["mobilidade:Mobilidade de Quadril", "warmup:Warm Up", "forca:Força A", "wod:WOD 1", "rest:Rest", "wod:WOD 2"]);
    assert.deepEqual(bloco(a, "Warm Up").timer, { tipo: "fortime", duracao_s: 420 });
    assert.equal(bloco(a, "Força A").grupo, "Trabalho de Força - MMII");
    assert.deepEqual(bloco(a, "WOD 1").timer, { tipo: "amrap", duracao_s: 360 });
    assert.deepEqual(bloco(a, "WOD 1").linhas, ["Máx de Metros Row ou Skierg"]);
    assert.deepEqual(bloco(a, "WOD 1").notas, ["Preparação Big Inter - The Test"]);
    assert.deepEqual(bloco(a, "Rest").timer, { tipo: "rest", duracao_s: 180 });
    const w2 = bloco(a, "WOD 2");
    assert.deepEqual(w2.timer, { tipo: "amrap", duracao_s: 360 });
    assert.deepEqual(w2.linhas, ['10 Box jump Over 20"', "10 Heavy Wall Balls 30/20lbs"]);
    assert.equal(w2.notas.length, 2);
    assert.deepEqual(partes(a), ["MOBILIDADE", "WARM-UP", "FORÇA A", "WOD 1", "REST", "WOD 2"]);
  });

  it("sexta: warm up 10 min, as duas versões do WOD (duplas AMRAP 35) numa parte só, obs do dia", () => {
    const a = dia("2026-11-13");
    assert.deepEqual(resumo(a), ["mobilidade:Alongamento", "warmup:Warm Up", "wod:WOD Duplas", "wod:WOD RX", "obs:Obs"]);
    const w = bloco(a, "Warm Up");
    assert.deepEqual(w.timer, { tipo: "fortime", duracao_s: 600 });
    assert.deepEqual(w.linhas, ["Preparar a turma para o Workout."]);
    for (const t of ["WOD Duplas", "WOD RX"]) {
      const b = bloco(a, t);
      assert.deepEqual(b.timer, { tipo: "amrap", duracao_s: 2100 });
      assert.equal(b.duplas, true);
      assert.equal(b.linhas.length, 8);
      assert.equal(formatoDoBloco(b), "DUPLAS - AMRAP 35'");
    }
    const ps = partesDaAula(a);
    assert.deepEqual(ps.map((p) => p.rotulo), ["ALONGAMENTO", "WARM-UP", "WOD"]);
    assert.deepEqual(ps[2].blocos, [2, 3]);
    assert.equal(notasDeObs(a).length, 1);
    assert.match(notasDeObs(a)[0], /ordem aleatória/);
    const lg = legadoDaAula(a);
    assert.equal(lg.titulo, "WOD Duplas · AMRAP 35'");
    assert.equal(lg.formato, "amrap");
    assert.equal(lg.time_cap_s, 2100);
    assert.equal(lg.blocos.length, 8);
  });
});

describe("timerDoTexto", () => {
  it("formatos aceitos", () => {
    assert.deepEqual(timerDoTexto("AMRAP: 10 min"), { tipo: "amrap", duracao_s: 600 });
    assert.deepEqual(timerDoTexto("AMRAP: 35'"), { tipo: "amrap", duracao_s: 2100 });
    assert.deepEqual(timerDoTexto("For time - TC 30'"), { tipo: "fortime", duracao_s: 1800 });
    assert.deepEqual(timerDoTexto("For time"), { tipo: "fortime", duracao_s: null });
    assert.deepEqual(timerDoTexto("Every 2 min x 5 Sets"), { tipo: "emom", duracao_s: 600, intervalo_s: 120, series: 5 });
    assert.deepEqual(timerDoTexto("EMOM 12"), { tipo: "emom", duracao_s: 720, intervalo_s: 60, series: 12 });
    assert.deepEqual(timerDoTexto("E2MOM 10'"), { tipo: "emom", duracao_s: 600, intervalo_s: 120, series: 5 });
    assert.deepEqual(timerDoTexto("E3MOM x 4"), { tipo: "emom", duracao_s: 720, intervalo_s: 180, series: 4 });
    assert.equal(timerDoTexto("2 Rounds"), null);
  });
});

describe("edição e validação", () => {
  it("texto do bloco vai e volta (notas com *)", () => {
    const b = bloco(dia("2026-11-09"), "Força B");
    const t = textoDoBloco(b);
    assert.match(t, /\* Preparação Big Inter/);
    const volta = blocoComTexto(b, t);
    assert.deepEqual(volta.linhas, b.linhas);
    assert.deepEqual(volta.notas, b.notas);
  });
  it("sanitizarAula refaz ids, corta lixo e valida o timer", () => {
    const a = sanitizarAula({
      rotulo: "Segunda",
      blocos: [
        { tipo: "wod", titulo: "WOD", linhas: ["10 Burpees"], notas: [], timer: { tipo: "amrap", duracao_s: 600 } },
        { tipo: "xxx", titulo: "", linhas: [], notas: ["oi"], timer: { tipo: "emom", intervalo_s: 0, series: 3 } },
        "lixo",
      ],
    });
    assert.ok(a);
    assert.deepEqual(
      a.blocos.map((b) => [b.id, b.tipo, b.titulo, b.timer?.tipo ?? null]),
      [
        ["wod-0", "wod", "WOD", "amrap"],
        ["outro-1", "outro", "Bloco", null],
      ],
    );
    assert.equal(sanitizarAula({ blocos: [] }), null);
    // dia já salvo e editado (bloco removido): os ids ficam, o resultado postado continua no WOD
    const dia = dias[0].aula;
    const semPrimeiro = sanitizarAula({ ...dia, blocos: dia.blocos.slice(1) });
    assert.deepEqual(semPrimeiro?.blocos.map((b) => b.id), dia.blocos.slice(1).map((b) => b.id));
    // bloco novo sem id ganha um que não colide; id repetido ou de outro tipo é refeito
    const novo = sanitizarAula({ blocos: [{ id: "wod-1", tipo: "wod", titulo: "A" }, { tipo: "wod", titulo: "B" }] });
    assert.deepEqual(novo?.blocos.map((b) => b.id), ["wod-1", "wod-2"]);
    const rep = sanitizarAula({ blocos: [{ id: "wod-1", tipo: "wod" }, { id: "wod-1", tipo: "wod" }, { id: "wod-9", tipo: "forca" }] });
    assert.deepEqual(rep?.blocos.map((b) => b.id), ["wod-0", "wod-1", "forca-2"]);
    // a semana inteira passa intacta pela validação
    for (const d of dias) assert.deepEqual(sanitizarAula(JSON.parse(JSON.stringify(d.aula))), d.aula);
  });
  it("data inválida não abre dia; texto sem data dá semana vazia", () => {
    assert.equal(parsearSemana("31/02/2026\nWOD - AMRAP: 10 min\n10 Burpees").length, 0);
    assert.equal(parsearSemana("WOD - AMRAP 10").length, 0);
  });
});

describe("EMOM com estações (15/11/2026)", () => {
  const texto = [
    "18/11/2026",
    "TREINO - Quarta-feira",
    "A - EMOM: 06 Min",
    "",
    "A - 10 a 15 Strict HSPU",
    "B -  5 Split Jerk c/ pausa leve",
    "C - 40” Máx de D.U / S.U",
    "",
    "B - Every 1:30 min x 5 Sets",
    "2 a 3 Split Jerks",
  ].join("\n");
  const [d] = parsearSemana(texto);
  const [emom, every] = d.aula.blocos;
  it("as estações A, B, C ficam dentro do EMOM", () => {
    assert.equal(d.aula.blocos.length, 2);
    assert.deepEqual(emom.linhas, ["A - 10 a 15 Strict HSPU", "B - 5 Split Jerk c/ pausa leve", "C - 40” Máx de D.U / S.U"]);
    assert.deepEqual(estacoesDoBloco(emom).map((e) => e.letra), ["A", "B", "C"]);
  });
  it("rótulo EMOM 6 MIN; Every com tempo próprio abre bloco novo", () => {
    assert.equal(formatoDoBloco(emom), "EMOM 6 MIN");
    assert.equal(every.titulo, "Força B");
    assert.equal(formatoDoBloco(every), "EVERY 1:30 x 5");
    assert.deepEqual(estacoesDoBloco(every), []);
  });
  it("minuto 4 volta para estação A", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6].map((s) => estacaoDaSerie(emom, s)), [0, 1, 2, 0, 1, 2]);
  });
  it("letra fora da sequência depois do EMOM é bloco novo", () => {
    const [d2] = parsearSemana(["18/11/2026", "A - EMOM 6", "A - Burpee", "B - Wall ball", "B - Back Squat 5x5"].join("\n"));
    assert.equal(d2.aula.blocos.length, 2);
    assert.equal(d2.aula.blocos[1].titulo, "Força B");
  });
});

describe("intervalo ON / OFF (15/11/2026)", () => {
  it("'4 Sets - 3 min ON / 1min OFF' no começo do WOD vira o timer", () => {
    const [d] = parsearSemana(["18/11/2026", "WOD - Máx de Esforço", "4 Sets - 3 min ON / 1min OFF", "", "08 Devil Press 50/35lbs"].join("\n"));
    const w = d.aula.blocos[0];
    assert.deepEqual(w.timer, { tipo: "emom", duracao_s: 15 * 60, intervalo_s: 240, series: 4, descanso_s: 60 });
    assert.equal(formatoDoBloco(w), "MÁX DE ESFORÇO - 4 x 3' ON / 1' OFF");
    assert.equal(w.linhas[0], "4 Sets - 3 min ON / 1min OFF");
  });
  it("outras escritas: segundos e 'x N' no fim", () => {
    assert.deepEqual(timerDoTexto("40s on / 20s off x 8"), { tipo: "emom", duracao_s: 8 * 60 - 20, intervalo_s: 60, series: 8, descanso_s: 20 });
    assert.equal(timerDoTexto("5 rounds 2' on 1' off")?.series, 5);
    assert.equal(timerDoTexto("10 Kipping on box"), null);
  });
});
