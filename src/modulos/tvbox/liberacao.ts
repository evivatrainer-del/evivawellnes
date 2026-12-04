// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Regra do dono (08/11/2026): o aluno vê o treino de hoje e dos dias que já
// passaram; o de AMANHÃ aparece às 20:00 (Brasília) da véspera, para ele se
// preparar. Dias depois de amanhã ficam escondidos. Coach e admin veem tudo
// (eles postam a semana inteira no fim de semana). Função pura: quem chama
// passa o relógio (servidor) e se a pessoa é coach.

import { relogioBrt } from "./grade";

export const HORA_LIBERA_AMANHA = 20; // 20:00 em Brasília

const somar = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

// Último dia que o aluno já pode ver (hoje, ou amanhã depois das 20:00).
export function ultimoDiaLiberado(agora: number): string {
  const r = relogioBrt(agora);
  return r.min >= HORA_LIBERA_AMANHA * 60 ? somar(r.data, 1) : r.data;
}

export function diaLiberado(data: string, agora: number, coach: boolean): boolean {
  return coach || data <= ultimoDiaLiberado(agora);
}
