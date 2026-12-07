// O JARDIM da aluna — regra de quanto a constância faz a árvore crescer.
//
// Desenho (03/12/2026, 2ª versão, pedido das fundadoras: "uma árvore de
// verdade, não um canteiro por dia poluindo a tela"):
//   - folhas e tamanho da árvore = hábitos marcados na jornada ÷ possíveis
//   - flores = dias em que ela treinou
//   - borboletas = semanas com 5+ dias cuidados
//   - na tela, só a SEMANA ATUAL em 7 bolinhas (não o mês inteiro)
// O canteiro por dia continua sendo calculado aqui (a semana e os números
// saem dele), mas não é mais desenhado um por um.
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

// Hábito COM opções (pedido das fundadoras, 07/12/2026): em vez de só "fiz",
// a aluna diz COMO foi. nivel 3 = o melhor, 2 = no meio, 1 = não fez / ruim.
// Peso na árvore: 3 → 1 folha · 2 → meia folha · 1 → nada (é registro honesto,
// não cuidado). Hábito sem opções grava nivel null, que vale como 3.
export type Opcao = { nivel: 1 | 2 | 3; rotulo: string };

export const HABITOS: { tipo: TipoHabito; rotulo: string; dica: string; opcoes?: Opcao[] }[] = [
  {
    tipo: "treino",
    rotulo: "Treino",
    dica: "O treino do dia ou o do seu plano",
    opcoes: [
      { nivel: 3, rotulo: "Completo" },
      { nivel: 2, rotulo: "Incompleto" },
      { nivel: 1, rotulo: "Não fiz" },
    ],
  },
  { tipo: "alimentacao", rotulo: "Comi bem", dica: "Comida de verdade e proteína nas refeições" },
  {
    tipo: "agua",
    rotulo: "Água",
    dica: "Uns 2 litros ao longo do dia",
    opcoes: [
      { nivel: 3, rotulo: "Suficiente" },
      { nivel: 2, rotulo: "Médio" },
      { nivel: 1, rotulo: "Insuficiente" },
    ],
  },
  { tipo: "movimento", rotulo: "Me movimentei", dica: "Caminhada, bike, escada, brincar com os filhos" },
  { tipo: "mobilidade", rotulo: "Mobilidade ou flow", dica: "Pelo menos 10 minutos" },
  {
    tipo: "mente",
    rotulo: "Meditação / conexão com você mesma",
    dica: "5 minutos já contam",
    opcoes: [
      { nivel: 3, rotulo: "Feito" },
      { nivel: 2, rotulo: "Feito com dificuldade" },
      { nivel: 1, rotulo: "Não fiz" },
    ],
  },
  {
    tipo: "sono",
    rotulo: "Sono",
    dica: "7 horas ou mais",
    opcoes: [
      { nivel: 3, rotulo: "Adequado" },
      { nivel: 2, rotulo: "Mediano" },
      { nivel: 1, rotulo: "Ruim" },
    ],
  },
];

export const TIPOS_HABITO = new Set<string>(HABITOS.map((h) => h.tipo));

export type MarcaHabito = { data: string; tipo: string; nivel?: number | null };

// Quanto a marcação faz a árvore crescer (0, 0.5 ou 1)
export function pesoDoHabito(nivel: number | null | undefined): number {
  if (nivel == null || nivel >= 3) return 1;
  if (nivel === 2) return 0.5;
  return 0;
}

// Conta como dia cuidado (desafio, sequência, perfil)? "Não fiz" não conta.
export const contaComoCuidado = (h: { nivel?: number | null }) => pesoDoHabito(h.nivel) > 0;

export function nivelValido(tipo: string, nivel: number): boolean {
  const h = HABITOS.find((x) => x.tipo === tipo);
  return !!h?.opcoes?.some((o) => o.nivel === nivel);
}

export type Estagio = "terra" | "semente" | "broto" | "folhas" | "flor";

export function estagioDoDia(qtd: number): Estagio {
  if (qtd <= 0) return "terra";
  if (qtd < 2) return "semente";
  if (qtd < 3) return "broto";
  if (qtd < 5) return "folhas";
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

// habitos: lista de {data, tipo, nivel} da aluna dentro da janela.
// qtd do dia = soma dos pesos (pode ser fracionada: "Médio" vale meia folha).
export function montarJardim(dias: string[], habitos: MarcaHabito[], hoje: string): Jardim {
  const porDia = new Map<string, Map<string, number>>();
  for (const h of habitos) {
    if (!porDia.has(h.data)) porDia.set(h.data, new Map());
    porDia.get(h.data)!.set(h.tipo, pesoDoHabito(h.nivel));
  }
  const canteiros: Canteiro[] = dias.map((data) => {
    const pesos = porDia.get(data) ?? new Map<string, number>();
    const qtd = [...pesos.values()].reduce((a, b) => a + b, 0);
    const treinou = (pesos.get("treino") ?? 0) > 0;
    return { data, qtd, treinou, estagio: estagioDoDia(qtd), futuro: data > hoje, hoje: data === hoje };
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

  // sequência atual: conta para trás a partir de hoje (hoje ainda vazio não quebra)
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

export const ESTAGIOS = [
  { min: 0, nome: "Semente" },
  { min: 0.04, nome: "Broto" },
  { min: 0.15, nome: "Muda" },
  { min: 0.35, nome: "Árvore jovem" },
  { min: 0.6, nome: "Árvore" },
  { min: 0.85, nome: "Árvore florida" },
] as const;

export function estadoDaArvore(j: Jardim) {
  const possiveis = Math.max(1, j.canteiros.length * HABITOS.length);
  const progresso = Math.min(1, j.sementes / possiveis);
  const diasTreino = j.canteiros.filter((c) => c.treinou).length;
  const estagio = [...ESTAGIOS].reverse().find((e) => progresso >= e.min)!.nome;
  return { progresso, flores: Math.min(1, diasTreino / Math.max(1, j.canteiros.length)), borboletas: j.arvores, estagio, diasTreino };
}

// A semana corrente (segunda a domingo) dentro da jornada
export function semanaAtual(j: Jardim, hoje: string): Canteiro[] {
  const t = new Date(`${hoje}T12:00:00Z`);
  const dow = (t.getUTCDay() + 6) % 7;
  const seg = new Date(t);
  seg.setUTCDate(t.getUTCDate() - dow);
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(seg);
    d.setUTCDate(seg.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const mapa = new Map(j.canteiros.map((c) => [c.data, c]));
  return dias.map((data) => mapa.get(data) ?? { data, qtd: 0, treinou: false, estagio: "terra", futuro: data > hoje, hoje: data === hoje });
}
