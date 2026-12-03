// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Relógio de Brasília e "turma do momento". A GRADE é de cada academia e
// chega como dado (`SemanaTurmas`, montada na ponte): dia da semana
// ("0" = domingo … "6" = sábado) → turmas do dia, em ordem de horário.

export type TurmaGrade = { modalidade: string; horario: string };
export type SemanaTurmas = Record<string, TurmaGrade[]>;

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

// "2026-10-22" no fuso da academia
export function hojeBrt(agora: number = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(agora));
}

// Relógio de parede e dia da semana em Brasília
export function relogioBrt(agora: number): { data: string; diaSemana: number; min: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" })
      .formatToParts(new Date(agora))
      .map((x) => [x.type, x.value]),
  );
  const dias = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return { data: `${p.year}-${p.month}-${p.day}`, diaSemana: dias.indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
}

export function turmasDoDia(semana: SemanaTurmas, diaSemana: number): TurmaGrade[] {
  return [...(semana[String(diaSemana)] ?? [])].sort((a, b) => a.horario.localeCompare(b.horario));
}

// Turma do momento: a que começou há menos de 50 min (aula em curso) ou, se
// nenhuma, a próxima do dia a começar em até 30 min; a mais recente que já
// começou fica como último recurso. null em dia sem aula.
export function turmaDoMomento(semana: SemanaTurmas, agora: number): TurmaGrade | null {
  const { diaSemana, min } = relogioBrt(agora);
  const lista = turmasDoDia(semana, diaSemana);
  if (!lista.length) return null;
  const emCurso = [...lista].reverse().find((t) => minutos(t.horario) <= min && min - minutos(t.horario) < 50);
  if (emCurso) return emCurso;
  const proxima = lista.find((t) => minutos(t.horario) > min && minutos(t.horario) - min <= 30);
  if (proxima) return proxima;
  return [...lista].reverse().find((t) => minutos(t.horario) <= min) ?? lista[0];
}
