// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Diferença entre o relógio do servidor e o do aparelho (ms), para telas ao
// vivo (prova, TV Box) mostrarem a mesma hora em qualquer celular/TV.
// Três amostras em /clube/api/tvbox (GET), vale a de menor ida-e-volta; para cedo
// se uma amostra vier rápida. Quem chama decide o que fazer com amostra lenta
// (cold start da função, ~11 s): `rtt` vem junto. Só navegador.

export const RTT_MAX_MS = 1_500; // amostra mais lenta que isso não é confiável

export async function medirOffsetServidor(): Promise<{ offset: number; rtt: number } | null> {
  let melhor: { rtt: number; offset: number } | null = null;
  for (let i = 0; i < 3; i++) {
    try {
      const t0 = Date.now();
      const r = await fetch("/clube/api/tvbox", { cache: "no-store", signal: AbortSignal.timeout(15_000) });
      const t1 = Date.now();
      const { agora } = (await r.json()) as { agora: number };
      const rtt = t1 - t0;
      const off = agora - (t0 + rtt / 2);
      if (!melhor || rtt < melhor.rtt) melhor = { rtt, offset: off };
      if (rtt < 150) break; // amostra ótima, não precisa de mais
    } catch {
      // sem servidor nessa tentativa
    }
  }
  return melhor;
}
