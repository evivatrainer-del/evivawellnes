// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Formatação de tempo para o módulo /prova. Tudo em milissegundos.

const dois = (n: number) => String(n).padStart(2, "0");

// 1:02:33 ou 12:33 (sem décimos: ninguém lê décimo em telão)
export function fmtTempo(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "--:--";
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  return h > 0 ? `${h}:${dois(m)}:${dois(seg)}` : `${m}:${dois(seg)}`;
}

// Time cap compacto para os rótulos: minuto cheio vira "40'" (ou "40 min" com
// sufixo), fora disso "1:30" — nunca arredonda 90 s para "2'".
export function fmtCap(s: number, sufixoMinuto = "'"): string {
  const t = Math.max(0, Math.floor(s));
  if (t % 60 === 0) return `${t / 60}${sufixoMinuto}`;
  return fmtTempo(t * 1000);
}

// 5:12/km
export function fmtPace(msPorKm: number | null | undefined): string {
  if (msPorKm == null || !Number.isFinite(msPorKm)) return "--:--/km";
  const s = Math.round(msPorKm / 1000);
  return `${Math.floor(s / 60)}:${dois(s % 60)}/km`;
}

// "+0:42" (diferença para o líder)
export function fmtDelta(ms: number): string {
  return `+${fmtTempo(ms)}`;
}

// "mm:ss" ou "h:mm:ss" digitado no admin -> ms. Aceita décimos ("12:33.4").
export function lerTempo(texto: string): number | null {
  const t = texto.trim();
  if (!t) return null;
  const pedacos = t.split(":");
  // 1 a 3 partes, cada uma só dígitos (décimos só na última); sem sinal,
  // sem parte vazia — digitado errado tem que ser recusado, não virar tempo.
  if (pedacos.length < 1 || pedacos.length > 3) return null;
  if (!pedacos.every((p, i) => (i === pedacos.length - 1 ? /^\d+([.,]\d+)?$/ : /^\d+$/).test(p))) return null;
  const partes = pedacos.map((p) => Number(p.replace(",", ".")));
  let s = 0;
  for (const p of partes) s = s * 60 + p;
  return Math.round(s * 1000);
}
