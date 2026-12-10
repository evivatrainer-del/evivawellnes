// Treinos prontos: o planejamento da Lu por modalidade, nível e semana.
// Ficam salvos e, na ficha da aluna, um toque preenche o "Mandar treino".
// Este arquivo é puro (sem banco): serve tanto ao servidor quanto à tela.

export const NIVEIS_TREINO = [
  { v: "iniciante", r: "Iniciante" },
  { v: "intermediario", r: "Intermediário" },
  { v: "avancado", r: "Avançado" },
] as const;

export type NivelTreino = (typeof NIVEIS_TREINO)[number]["v"];

export type TreinoModelo = {
  id: string;
  modalidade: string;
  nivel: NivelTreino;
  semana: number;
  ordem: number;
  titulo: string;
  conteudo: string;
  videos: string[];
};

export const nivelValidoTreino = (v: string): v is NivelTreino => NIVEIS_TREINO.some((n) => n.v === v);
export const rotuloNivel = (v: string) => NIVEIS_TREINO.find((n) => n.v === v)?.r ?? v;

const doGrupo = (modelos: TreinoModelo[], modalidade: string, nivel: string) =>
  modelos.filter((m) => m.modalidade === modalidade && m.nivel === nivel);

// Semanas que já têm treino, em ordem.
export const semanasDe = (modelos: TreinoModelo[], modalidade: string, nivel: string) =>
  [...new Set(doGrupo(modelos, modalidade, nivel).map((m) => m.semana))].sort((a, b) => a - b);

export const treinosDaSemana = (modelos: TreinoModelo[], modalidade: string, nivel: string, semana: number) =>
  doGrupo(modelos, modalidade, nivel)
    .filter((m) => m.semana === semana)
    .sort((a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo));

// Próximo número de treino dentro da semana (Treino 1, 2, 3...).
export const proximaOrdem = (modelos: TreinoModelo[], modalidade: string, nivel: string, semana: number) =>
  Math.max(0, ...treinosDaSemana(modelos, modalidade, nivel, semana).map((m) => m.ordem)) + 1;
