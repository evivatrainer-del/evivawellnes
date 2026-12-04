// O JARDIM da aluna — regra de quanto cada dia faz o jardim crescer.
// Função pura (sem banco, sem relógio), usada pela tela da aluna, pelo admin
// e pela prévia "veja como pode ficar".
//
// Regra (03/12/2026):
//   - Cada dia da jornada é um canteiro.
//   - Cada hábito marcado no dia é uma semente: o canteiro cresce
//       0 → terra · 1 → semente · 2 → broto · 3-4 → folhas · 5+ → flor
//   - Dia em que ela TREINOU e chegou na flor: flor rosé (a flor da EVIVA);
//     flor sem treino: flor clara.
//   - Cada SEMANA da jornada com 5+ dias cuidados (≥1 hábito) ganha uma
//     árvore no fundo do jardim.
//   - Cada sequência de 7 dias seguidos cuidados traz uma borboleta.
// Constância vale mais que dia perfeito: 5 dias de 2 hábitos rendem mais
// jardim (árvore!) que 2 dias perfeitos.

export type TipoHabito = "treino" | "alimentacao" | "agua" | "movimento" | "mobilidade" | "mente" | "sono";

export const HABITOS: { tipo: TipoHabito; rotulo: string; dica: string }[] = [
  { tipo: "treino", rotulo: "Treinei", dica: "O treino do dia ou o do seu plano" },
  { tipo: "alimentacao", rotulo: "Comi bem", dica: "Comida de verdade e proteína nas refeições" },
  { tipo: "agua", rotulo: "Bebi água", dica: "Uns 2 litros ao longo do dia" },
  { tipo: "movimento", rotulo: "Me movimentei", dica: "Caminhada, bike, escada, brincar com os filhos" },
  { tipo: "mobilidade", rotulo: "Mobilidade ou flow", dica: "Pelo menos 10 minutos" },
  { tipo: "mente", rotulo: "Meditei ou respirei", dica: "5 minutos já contam" },
  { tipo: "sono", rotulo: "Dormi bem", dica: "7 horas ou mais" },
];

export const TIPOS_HABITO = new Set<string>(HABITOS.map((h) => h.tipo));

export type Estagio = "terra" | "semente" | "broto" | "folhas" | "flor";

export function estagioDoDia(qtd: number): Estagio {
  if (qtd <= 0) return "terra";
  if (qtd === 1) return "semente";
  if (qtd === 2) return "broto";
  if (qtd <= 4) return "folhas";
  return "flor";
}

export type Canteiro = {
  data: string; // yyyy-mm-dd
  qtd: number;
  treinou: boolean;
  estagio: Estagio;
  futuro: boolean;
  hoje: boolean;
};

export type Jardim = {
  canteiros: Canteiro[];
  arvores: number; // semanas com 5+ dias cuidados
  semanas: number;
  borboletas: number;
  sementes: number; // total de hábitos marcados
  flores: number;
  diasCuidados: number;
  sequencia: number; // dias seguidos até hoje
};

const somar = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

export function diasEntre(inicio: string, fim: string): string[] {
  const out: string[] = [];
  for (let d = inicio; d <= fim && out.length < 120; d = somar(d, 1)) out.push(d);
  return out;
}

// habitos: lista de {data, tipo} da aluna dentro da janela
export function montarJardim(dias: string[], habitos: { data: string; tipo: string }[], hoje: string): Jardim {
  const porDia = new Map<string, Set<string>>();
  for (const h of habitos) {
    if (!porDia.has(h.data)) porDia.set(h.data, new Set());
    porDia.get(h.data)!.add(h.tipo);
  }
  const canteiros: Canteiro[] = dias.map((data) => {
    const tipos = porDia.get(data) ?? new Set<string>();
    const qtd = tipos.size;
    return { data, qtd, treinou: tipos.has("treino"), estagio: estagioDoDia(qtd), futuro: data > hoje, hoje: data === hoje };
  });

  let arvores = 0;
  // semana com menos de 5 dias na jornada (a sobra do fim) não tem como dar
  // árvore: nem entra no bosque
  const semanas = Math.floor(canteiros.length / 7) + (canteiros.length % 7 >= 5 ? 1 : 0);
  for (let s = 0; s < semanas; s++) {
    const cuidados = canteiros.slice(s * 7, s * 7 + 7).filter((c) => c.qtd > 0).length;
    if (cuidados >= 5) arvores++;
  }

  let borboletas = 0;
  let corrida = 0;
  for (const c of canteiros) {
    if (c.futuro) break;
    corrida = c.qtd > 0 ? corrida + 1 : 0;
    if (corrida > 0 && corrida % 7 === 0) borboletas++;
  }

  // sequência atual: conta pra trás a partir de hoje (hoje ainda vazio não quebra)
  let sequencia = 0;
  const passados = canteiros.filter((c) => !c.futuro);
  for (let i = passados.length - 1; i >= 0; i--) {
    if (passados[i].qtd > 0) sequencia++;
    else if (passados[i].hoje) continue;
    else break;
  }

  return {
    canteiros,
    arvores,
    semanas,
    borboletas,
    sementes: canteiros.reduce((s, c) => s + c.qtd, 0),
    flores: canteiros.filter((c) => c.estagio === "flor").length,
    diasCuidados: canteiros.filter((c) => c.qtd > 0).length,
    sequencia,
  };
}

// O jardim se ela cuidar de TUDO, todos os dias: a prévia que motiva.
export function jardimCompleto(dias: string[], hoje: string): Jardim {
  const todos = dias.flatMap((data) => HABITOS.map((h) => ({ data, tipo: h.tipo })));
  const j = montarJardim(dias, todos, "9999-12-31");
  return { ...j, canteiros: j.canteiros.map((c) => ({ ...c, futuro: c.data > hoje, hoje: c.data === hoje })) };
}
