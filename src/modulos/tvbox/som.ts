"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Bips da TV Box com Web Audio (sem arquivo externo). O navegador só libera
// som depois de um toque na página: `ativarSom()` tem de rodar dentro de um
// clique. A escolha (com/sem som) fica guardada no aparelho.

import { useEffect, useRef } from "react";
import type { Leitura } from "./timer";

let ctx: AudioContext | null = null;

function contexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  return ctx;
}

export async function ativarSom(): Promise<boolean> {
  const c = contexto();
  if (!c) return false;
  try {
    if (c.state !== "running") await c.resume();
  } catch {
    return false;
  }
  return c.state === "running";
}

export const somLiberado = (): boolean => contexto()?.state === "running";

// Um bip: frequência (Hz), duração (ms), atraso (ms)
export function bip(freq: number, dur = 180, atraso = 0, volume = 0.35) {
  const c = contexto();
  if (!c || c.state !== "running") return;
  const t = c.currentTime + atraso / 1000;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "square";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  g.gain.setValueAtTime(volume, t + dur / 1000 - 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur / 1000);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur / 1000 + 0.02);
}

export const SONS = {
  contagem: () => bip(880, 160),
  largada: () => bip(1320, 700),
  ultimoMinuto: () => {
    bip(1046, 150);
    bip(1046, 150, 220);
  },
  dezSegundos: () => {
    bip(1175, 120);
    bip(1175, 120, 180);
    bip(1175, 120, 360);
  },
  finalSegundo: () => bip(880, 110),
  serie: () => {
    bip(1320, 220);
    bip(1568, 320, 260);
  },
  fim: () => {
    bip(660, 450);
    bip(523, 450, 480);
    bip(392, 900, 960);
  },
};

const PREF = "tvbox-som";
export type PrefSom = "1" | "0" | null;
export function lerPrefSom(): PrefSom {
  try {
    const v = window.localStorage.getItem(PREF);
    return v === "1" || v === "0" ? v : null;
  } catch {
    return null;
  }
}
export function gravarPrefSom(v: "1" | "0") {
  try {
    window.localStorage.setItem(PREF, v);
  } catch {
    /* sem storage: pergunta de novo na próxima */
  }
}

// Toca o som certo nas TRANSIÇÕES da leitura (nunca na primeira: recarregar a
// TV não repete bip). `chave` muda quando troca o bloco (aí também não toca).
export function useSonsTv(l: Leitura, ligado: boolean, chave: string) {
  const ant = useRef<{ l: Leitura; chave: string } | null>(null);
  useEffect(() => {
    const a = ant.current;
    ant.current = { l, chave };
    if (!ligado || !a || a.chave !== chave) return;
    const p = a.l;
    if (l.fase === "contagem" && l.contagem !== p.contagem && l.contagem) return SONS.contagem();
    if (l.fase === "valendo" && p.fase === "contagem") return SONS.largada();
    if (l.fase === "fim" && p.fase !== "fim" && p.fase !== "aguardando") return SONS.fim();
    if (l.fase !== "valendo") return;
    if (l.serie && p.serie && l.serie !== p.serie) return SONS.serie();
    if (l.alerta === "ultimo_minuto" && p.alerta !== "ultimo_minuto" && p.alerta !== "dez_segundos") return SONS.ultimoMinuto();
    if (l.alerta === "dez_segundos" && p.alerta !== "dez_segundos") return SONS.dezSegundos();
    // 3-2-1 final do bloco regressivo (e da volta do EMOM)
    const resta = l.series ? l.volta_restante_ms : l.restante_ms;
    const restaAntes = p.series ? p.volta_restante_ms : p.restante_ms;
    if (resta != null && restaAntes != null && resta <= 3000 && resta > 0 && Math.ceil(resta / 1000) !== Math.ceil(restaAntes / 1000)) SONS.finalSegundo();
  }, [l, ligado, chave]);
}
