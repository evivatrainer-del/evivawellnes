"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Texto que tem de caber numa caixa da TV: acha o maior tamanho de fonte (em
// "u", unidade da tela 16:9) entre `max` e `min` que cabe na altura. Se nem
// no mínimo couber, rola devagar sozinho (vai e volta, com pausa nas pontas).

import { useLayoutEffect, useRef, useState } from "react";

export function AutoAjuste({ max, min, chave, children, className = "" }: { max: number; min: number; chave: string; children: React.ReactNode; className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const miolo = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState(max);
  const [sobra, setSobra] = useState(0);

  useLayoutEffect(() => {
    const c = caixa.current;
    const m = miolo.current;
    if (!c || !m) return;
    const medir = () => {
      const unidade = Math.min(window.innerWidth / 100, (window.innerHeight * 16) / 9 / 100);
      const cabe = (t: number) => {
        m.style.fontSize = `${t * unidade}px`;
        return m.scrollHeight <= c.clientHeight + 1;
      };
      let lo = min;
      let hi = max;
      if (cabe(max)) lo = max;
      else {
        for (let i = 0; i < 12; i++) {
          const mid = (lo + hi) / 2;
          if (cabe(mid)) lo = mid;
          else hi = mid;
        }
      }
      cabe(lo);
      setTam(lo);
      setSobra(Math.max(0, m.scrollHeight - c.clientHeight));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);
    return () => ro.disconnect();
  }, [max, min, chave]);

  const rola = sobra > 4;
  const dur = Math.max(8, sobra / 18);
  return (
    <div ref={caixa} className={`relative h-full min-h-0 overflow-hidden ${className}`}>
      <div
        ref={miolo}
        style={{
          fontSize: `calc(var(--u) * ${tam})`,
          ...(rola ? ({ "--desloc": `-${sobra}px`, animation: `tvbox-rolar ${dur}s ease-in-out infinite alternate` } as React.CSSProperties) : {}),
        }}
      >
        {children}
      </div>
    </div>
  );
}
