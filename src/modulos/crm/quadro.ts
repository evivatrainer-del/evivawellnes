// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// Regras do QUADRO (puras): filtros, ordem e corte de 6 cards por coluna.
// O kanban de cada site continua com o seu visual; usa estas funções.

import { diasParado, nivelParado, passaFiltro, type FiltroCrm, type Prazos } from "./parado";

// Cards por coluna antes da setinha "ver mais": o quadro inteiro cabe numa
// tela, sem rolagem infinita (pedido do Bruno, 11/11/2026).
export const LIMITE_COLUNA = 6;

// Status em que o card ainda pode ter a aula remarcada.
export const PODE_REAGENDAR = ["novo", "em_contato", "confirmado", "faltou"];

export const filtrosDe = (p: Prazos): { id: FiltroCrm; rotulo: string }[] => [
  { id: "todos", rotulo: "Todos" },
  { id: "n0", rotulo: `Parados +${p[0]} dias` },
  { id: "n1", rotulo: `+${p[1]} dias` },
  { id: "n2", rotulo: `+${p[2]} dias` },
  { id: "semobs", rotulo: "Sem observação" },
  { id: "indicacao", rotulo: "Indicações" },
];

type L = Parameters<typeof diasParado>[0];

export const filtrar = <T extends L>(leads: T[], f: FiltroCrm, agora: number, p: Prazos) => leads.filter((l) => passaFiltro(l, f, agora, p));

export const paradosDa = (lista: L[], agora: number, p: Prazos) => lista.filter((l) => nivelParado(l, agora, p) !== null).length;

// Com filtro ligado, os mais parados sobem. Fechada mostra só LIMITE_COLUNA.
export function cortarColuna<T extends L>(lista: T[], f: FiltroCrm, aberta: boolean, agora: number): T[] {
  const ord = f === "todos" ? lista : [...lista].sort((a, b) => diasParado(b, agora) - diasParado(a, agora));
  return aberta ? ord : ord.slice(0, LIMITE_COLUNA);
}

// Tira o "(2ª tentativa)" do texto exibido no card (o selo já diz).
export const interesseSemTentativa = (t: string | null | undefined) => (t ?? "").replace(/\s*\(\d+ª tentativa\)/, "");
