// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// O que a TV Box mostra, a partir do estado gravado e da aula de hoje.
// Estado de outro dia (o coach não mexeu hoje) não vale: a TV abre na aula
// de hoje, no primeiro bloco, "Aguardando o coach". Função pura.

import { cargasDaAula, formatoDoBloco, notasDeObs, partesDaAula, type Aula, type BlocoAula, type Parte } from "./aula";
import { estadoEncadeado, lerTimer, timerDaParte, type EstadoTv, type Leitura } from "./timer";
import { turmaDoMomento, type SemanaTurmas } from "./grade";

export type VistaTv = {
  aula: Aula | null;
  partes: Parte[];
  parte: number;
  blocos: BlocoAula[]; // os cartões da direita (2+ = versões lado a lado)
  formatos: string[]; // linha de formato de cada cartão
  cargas: { nivel: string; carga: string }[]; // só nos cartões de WOD
  obs: string[];
  leitura: Leitura;
  modalidade: string | null;
  horario: string | null;
  doCoach: boolean; // o estado é de hoje (o coach já mexeu)
};

const diaBrt = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(t));

// O que o coach deixou na TV vale só para TURMA em que ele mexeu (pedido do
// dono, 09/11/2026: "o coach dá play na aula, mas lá fica aparecendo o tempo
// todo"). Quando o relógio passa para próxima turma da grade, a TV volta para o
// começo da aula: primeiro bloco, sem cronômetro, turma automática no topo.
// O treino do dia (inclusive o editado pelo coach) continua. Relógio rodando,
// em contagem ou pausado NÃO vira: aula que passa do horário não perde o WOD.
// Usado pela TV, pelo controle e pelo servidor (antes de aplicar a próxima ação).
export function turmaVirou(estado: EstadoTv | null, agora: number, semana: SemanaTurmas): boolean {
  if (!estado?.atualizado_em) return false;
  const quando = Date.parse(estado.atualizado_em);
  if (!Number.isFinite(quando) || diaBrt(quando) !== diaBrt(agora)) return false;
  const antes = turmaDoMomento(semana, quando);
  const atual = turmaDoMomento(semana, agora);
  if (!antes || !atual || antes.horario === atual.horario) return false;
  const fase = lerTimer(timerDaParte(estado), estado.corrida, agora).fase;
  return fase !== "valendo" && fase !== "contagem" && fase !== "pausado";
}

// Estado que vale agora: se a turma virou, o mesmo dia e a mesma aula, do zero.
export function estadoVigente(estado: EstadoTv, agora: number, semana: SemanaTurmas): EstadoTv {
  // Rest encadeado: WOD → Rest → WOD andam sozinhos pelo relógio
  const e = estadoEncadeado(estado, agora);
  return turmaVirou(e, agora, semana) ? { ...e, parte: 0, livre: false, corrida: null, modalidade: null, horario: null } : e;
}

export function vistaDaTv(estado: EstadoTv | null, aulaHoje: Aula | null, agora: number, semana: SemanaTurmas): VistaTv {
  const hoje = diaBrt(agora);
  const doCoach = !!estado && !!estado.atualizado_em && diaBrt(Date.parse(estado.atualizado_em)) === hoje && !!estado.data;
  const e: Pick<EstadoTv, "aula" | "parte" | "livre" | "corrida" | "modalidade" | "horario"> = doCoach ? estadoVigente(estado!, agora, semana) : { aula: aulaHoje, parte: 0, livre: false, corrida: null, modalidade: null, horario: null };
  const aula = e.aula ?? null;
  const partes = aula ? partesDaAula(aula) : [];
  const parte = Math.max(0, Math.min(e.parte, Math.max(0, partes.length - 1)));
  const blocos = aula && partes[parte] ? partes[parte].blocos.map((i) => aula.blocos[i]) : [];
  const ehWod = blocos.some((b) => b.tipo === "wod");
  const turma = e.modalidade || e.horario ? null : turmaDoMomento(semana, agora);
  return {
    aula,
    partes,
    parte,
    blocos,
    formatos: blocos.map((b) => formatoDoBloco(b)),
    cargas: aula && ehWod ? cargasDaAula(aula) : [],
    obs: aula && ehWod ? notasDeObs(aula) : [],
    leitura: lerTimer(timerDaParte({ aula, parte, livre: e.livre }), e.corrida, agora),
    modalidade: e.modalidade ?? turma?.modalidade ?? null,
    horario: e.horario ?? turma?.horario ?? null,
    doCoach,
  };
}
