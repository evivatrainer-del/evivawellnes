"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Faixa do letreiro na TV Box: texto correndo da direita para esquerda numa
// barra fina embaixo da aula. Os avisos do admin vêm da linha "letreiro" de
// tvbox_estado (chave pública, de novo a cada minuto); os eventos vêm do
// servidor quando a TV abre (ela recarrega sozinha na virada do dia).

import { useEffect, useMemo, useState } from "react";
import { clienteProva } from "./cliente";
import { itensDoLetreiro, lerConfigLetreiro, TELA_LETREIRO, type ConfigLetreiro, type EventoLetreiro } from "./letreiro";

// cor da academia (variável --tv-cor, definida no topo da TV)
const VERDE = "var(--tv-cor)";

export function useLetreiro(url: string, anon: string, inicial: ConfigLetreiro): ConfigLetreiro {
  const [cfg, setCfg] = useState(inicial);
  const sb = useMemo(() => (url && anon ? clienteProva(url, anon) : null), [url, anon]);
  useEffect(() => {
    if (!sb) return;
    const buscar = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      try {
        const { data, error } = await sb.from("tvbox_estado").select("aula").eq("tela", TELA_LETREIRO).maybeSingle();
        if (!error) setCfg(lerConfigLetreiro((data as { aula?: unknown } | null)?.aula));
      } catch {
        // rede caiu: mantém o que está passando
      }
    };
    const id = setInterval(buscar, 60_000);
    return () => clearInterval(id);
  }, [sb]);
  return cfg;
}

export function Letreiro({ cfg, eventos, hoje }: { cfg: ConfigLetreiro; eventos: EventoLetreiro[]; hoje: string }) {
  const itens = itensDoLetreiro(cfg, eventos, hoje);
  if (itens.length === 0) return null;
  const chave = itens.join("|");
  // velocidade constante (~ 9 letras por segundo), não importa o tamanho
  const dur = Math.max(20, Math.round(chave.length / 9));
  const volta = (
    <span className="flex shrink-0 items-center">
      {itens.map((t, i) => (
        <span key={i} className="flex items-center whitespace-nowrap">
          <span>{t}</span>
          <span className="mx-[1.2em] inline-block h-[0.35em] w-[0.35em] rounded-full" style={{ background: VERDE }} aria-hidden />
        </span>
      ))}
    </span>
  );
  return (
    <div className="col-span-2 flex h-[calc(var(--u)*3.4)] min-w-0 items-center overflow-hidden rounded-[calc(var(--u)*0.8)] border border-[#222] bg-[#0b0b0b]" data-tvbox="letreiro">
      <span className="font-anton flex h-full shrink-0 items-center px-[calc(var(--u)*1.2)] text-[calc(var(--u)*1.5)] leading-none tracking-widest text-black uppercase" style={{ background: VERDE }}>
        Avisos
      </span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div key={chave} className="flex w-max text-[calc(var(--u)*1.7)] font-semibold text-[#E6E6E6]" style={{ animation: `tvbox-letreiro ${dur}s linear infinite` }}>
          {volta}
          {volta}
        </div>
      </div>
    </div>
  );
}
