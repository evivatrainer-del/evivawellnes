"use client";

// A ÁRVORE da aluna, desenhada em canvas: um galho de verdade (fractal com
// semente fixa, então a árvore dela tem sempre o mesmo formato), tronco que
// afina com casca em degradê, folhagem em tons de sálvia, flores rosé.
//
// Cresce com a constância (regra em lib/jardim.ts):
//   folhas    = hábitos marcados na jornada (cada hábito, folhas novas)
//   tamanho   = quanto da jornada ela já cuidou (galhos e altura)
//   flores    = dias em que ela treinou
//   borboletas = semanas bem cuidadas
// `completa` desenha a árvore do fim da jornada se ela cuidar de tudo.

import { useEffect, useRef } from "react";

export type EstadoArvore = {
  progresso: number; // 0..1 — sementes / sementes possíveis na jornada
  flores: number; // 0..1 — dias com treino / dias da jornada
  borboletas: number; // quantidade
};

// PRNG com semente (mulberry32): mesma árvore em todo render
function rnd(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Galho = { x1: number; y1: number; x2: number; y2: number; cx: number; cy: number; w1: number; w2: number; d: number };
type Folha = { x: number; y: number; a: number; s: number; cor: number; d: number; ponta: boolean };

const PROF_MAX = 8;
const FOLHAS_COR = ["#3f6a52", "#4b7a5f", "#5a8a6c", "#6a9a7b", "#7caa8b", "#94bfa3"];

// Estrutura completa da árvore (unidade: tela 1000x1000), gerada uma vez
function estrutura(seed: number) {
  const R = rnd(seed);
  const galhos: Galho[] = [];
  const folhas: Folha[] = [];
  function galho(x: number, y: number, ang: number, len: number, w: number, d: number) {
    const curva = (R() - 0.5) * 0.35;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const mx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * len * curva * 0.5;
    const my = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * len * curva * 0.5;
    const w2 = Math.max(1.4, w * 0.7);
    galhos.push({ x1: x, y1: y, x2, y2, cx: mx, cy: my, w1: w, w2, d });
    if (d >= 2) {
      const n = d >= 5 ? 4 : 2;
      for (let k = 0; k < n; k++) {
        const t = 0.35 + R() * 0.6;
        const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * mx + t * t * x2;
        const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * my + t * t * y2;
        folhas.push({ x: px + (R() - 0.5) * 26, y: py + (R() - 0.5) * 22, a: ang + (R() - 0.5) * 2.4, s: 0.75 + R() * 0.55, cor: Math.floor(R() * FOLHAS_COR.length), d, ponta: false });
      }
    }
    if (d >= PROF_MAX) {
      for (let j = 0; j < 7; j++)
        folhas.push({ x: x2 + (R() - 0.5) * 46, y: y2 + (R() - 0.5) * 40, a: R() * Math.PI * 2, s: 0.8 + R() * 0.6, cor: Math.floor(R() * FOLHAS_COR.length), d, ponta: true });
      return;
    }
    const filhos = d < 1 ? 2 : R() < 0.32 ? 3 : 2;
    const abertura = 0.3 + R() * 0.16;
    for (let i = 0; i < filhos; i++) {
      const base = filhos === 2 ? (i === 0 ? -abertura : abertura) : (i - 1) * abertura * 1.1;
      // galhos tendem para o alto: puxa o ângulo de volta para vertical
      const novo = ang + base + (R() - 0.5) * 0.25;
      const pra_cima = novo + (-Math.PI / 2 - novo) * 0.22;
      galho(x2, y2, pra_cima, len * (0.72 + R() * 0.1), w2, d + 1);
    }
  }
  galho(500, 880, -Math.PI / 2 + (R() - 0.5) * 0.08, 175, 42, 0);
  // embaralha com a semente: "as primeiras N folhas" ficam espalhadas pela copa
  for (let i = folhas.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [folhas[i], folhas[j]] = [folhas[j], folhas[i]];
  }
  return { galhos, folhas };
}

const CACHE = new Map<number, ReturnType<typeof estrutura>>();
const estruturaDe = (seed: number) => {
  if (!CACHE.has(seed)) CACHE.set(seed, estrutura(seed));
  return CACHE.get(seed)!;
};

export function desenhar(ctx: CanvasRenderingContext2D, W: number, H: number, e: EstadoArvore, seed: number) {
  const k = W / 1000;
  ctx.save();
  ctx.scale(k, H / 1000);

  // céu
  const ceu = ctx.createLinearGradient(0, 0, 0, 1000);
  ceu.addColorStop(0, "#241a22");
  ceu.addColorStop(0.62, "#3b2934");
  ceu.addColorStop(1, "#4a3340");
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, 1000, 1000);
  const sol = ctx.createRadialGradient(760, 230, 0, 760, 230, 420);
  sol.addColorStop(0, "rgba(231,201,166,0.32)");
  sol.addColorStop(0.4, "rgba(201,146,164,0.14)");
  sol.addColorStop(1, "rgba(201,146,164,0)");
  ctx.fillStyle = sol;
  ctx.fillRect(0, 0, 1000, 1000);

  // colina ao fundo e chão
  ctx.fillStyle = "#2e3a32";
  ctx.beginPath();
  ctx.moveTo(0, 840);
  ctx.bezierCurveTo(260, 790, 620, 820, 1000, 780);
  ctx.lineTo(1000, 1000);
  ctx.lineTo(0, 1000);
  ctx.fill();
  const chao = ctx.createLinearGradient(0, 850, 0, 1000);
  chao.addColorStop(0, "#3c5144");
  chao.addColorStop(1, "#1f2a23");
  ctx.fillStyle = chao;
  ctx.beginPath();
  ctx.moveTo(0, 900);
  ctx.bezierCurveTo(300, 860, 700, 860, 1000, 895);
  ctx.lineTo(1000, 1000);
  ctx.lineTo(0, 1000);
  ctx.fill();
  // grama
  const Rg = rnd(seed + 7);
  ctx.lineCap = "round";
  for (let i = 0; i < 140; i++) {
    const x = Rg() * 1000;
    const y = 885 + Rg() * 110;
    ctx.strokeStyle = `rgba(${120 + Rg() * 50},${160 + Rg() * 40},${130 + Rg() * 30},${0.25 + Rg() * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (Rg() - 0.5) * 10, y - 10, x + (Rg() - 0.5) * 14, y - 16 - Rg() * 14);
    ctx.stroke();
  }

  const p = Math.max(0, Math.min(1, e.progresso));
  const { galhos, folhas } = estruturaDe(seed);
  // profundidade e escala pelo progresso: muda pequena → árvore frondosa
  // muda já nasce com galhinhos (nunca um graveto): mínimo 3 níveis
  const prof = Math.min(PROF_MAX, Math.max(3, 2 + Math.round(Math.pow(p, 0.55) * (PROF_MAX - 2))));
  const escala = 0.6 + 0.35 * Math.pow(p, 0.5);
  ctx.save();
  ctx.translate(500, 880);
  ctx.scale(escala, escala);
  ctx.translate(-500, -880);

  // sombra no chão
  ctx.fillStyle = "rgba(10,8,10,0.35)";
  ctx.beginPath();
  ctx.ellipse(500, 888, 60 + 220 * p, 14 + 10 * p, 0, 0, Math.PI * 2);
  ctx.fill();

  // tronco e galhos (afinando, casca em degradê)
  for (const g of galhos) {
    if (g.d > prof) continue;
    const ang = Math.atan2(g.y2 - g.y1, g.x2 - g.x1) + Math.PI / 2;
    const ox = Math.cos(ang), oy = Math.sin(ang);
    const casca = ctx.createLinearGradient(g.x1 - ox * g.w1, g.y1 - oy * g.w1, g.x1 + ox * g.w1, g.y1 + oy * g.w1);
    casca.addColorStop(0, "#2f221d");
    casca.addColorStop(0.45, "#6b4d40");
    casca.addColorStop(1, "#3a2a23");
    ctx.fillStyle = casca;
    ctx.beginPath();
    ctx.moveTo(g.x1 + (ox * g.w1) / 2, g.y1 + (oy * g.w1) / 2);
    ctx.quadraticCurveTo(g.cx + (ox * (g.w1 + g.w2)) / 4, g.cy + (oy * (g.w1 + g.w2)) / 4, g.x2 + (ox * g.w2) / 2, g.y2 + (oy * g.w2) / 2);
    ctx.lineTo(g.x2 - (ox * g.w2) / 2, g.y2 - (oy * g.w2) / 2);
    ctx.quadraticCurveTo(g.cx - (ox * (g.w1 + g.w2)) / 4, g.cy - (oy * (g.w1 + g.w2)) / 4, g.x1 - (ox * g.w1) / 2, g.y1 - (oy * g.w1) / 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(g.x2, g.y2, g.w2 / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // raízes
  ctx.fillStyle = "#3a2a23";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(500 + s * 14, 872);
    ctx.quadraticCurveTo(500 + s * 40, 884, 500 + s * 70, 892);
    ctx.lineTo(500 + s * 20, 892);
    ctx.fill();
  }

  // folhas: só dos galhos já crescidos, na quantidade do progresso
  const visiveis = folhas.filter((f) => f.d <= prof);
  // árvore nova já nasce verdinha: a copa enche com a constância, mas nunca fica pelada
  const nFolhas = p === 0 ? 0 : Math.max(10, Math.round(visiveis.length * Math.min(1, 0.6 + p * 0.5)));
  const desenhaFolha = (f: Folha, escuro: boolean) => {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.a);
    const s = f.s * (1.25 / escala) * 0.8;
    ctx.fillStyle = escuro ? "#3d5f4c" : FOLHAS_COR[f.cor];
    ctx.globalAlpha = escuro ? 0.9 : 0.94;
    ctx.beginPath();
    ctx.moveTo(-15 * s, 0);
    ctx.quadraticCurveTo(0, -9 * s, 15 * s, 0);
    ctx.quadraticCurveTo(0, 9 * s, -15 * s, 0);
    ctx.fill();
    if (!escuro) {
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-13 * s, 0);
      ctx.lineTo(13 * s, 0);
      ctx.stroke();
    }
    ctx.restore();
  };
  const usadas = visiveis.slice(0, nFolhas);
  // volume da copa: manchas suaves atrás das folhas, onde já tem folha
  if (usadas.length > 20) {
    const R2 = rnd(seed + 3);
    for (const f of usadas) {
      if (R2() > 0.22) continue;
      const r = 26 / escala;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      g.addColorStop(0, "rgba(44,74,57,0.7)");
      g.addColorStop(0.7, "rgba(44,74,57,0.35)");
      g.addColorStop(1, "rgba(44,74,57,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // camada escura atrás dá volume à copa
  for (const f of usadas) if (f.cor < 2) desenhaFolha({ ...f, x: f.x + 4, y: f.y + 5 }, true);
  for (const f of usadas) desenhaFolha(f, false);

  // flores rosé nas pontas
  const pontas = usadas.filter((f) => f.ponta || f.d >= prof - 1);
  // flor é conquista: poucas e bem distribuídas (no máximo ~40 na árvore completa)
  const nFlores = Math.round(Math.min(40, pontas.length * 0.12) * Math.max(0, Math.min(1, e.flores)));
  for (let i = 0; i < nFlores; i++) {
    const f = pontas[(i * 7 + 3) % pontas.length];
    const s = (1.2 / escala) * 0.75;
    ctx.save();
    ctx.translate(f.x + 6, f.y - 4);
    ctx.rotate(f.a);
    for (let k2 = 0; k2 < 5; k2++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.fillStyle = k2 % 2 ? "#dcb3c0" : "#e8c6d0";
      ctx.beginPath();
      ctx.ellipse(0, -5 * s, 3.6 * s, 5.4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e7c98a";
    ctx.beginPath();
    ctx.arc(0, 0, 2.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // borboletas em volta da copa
  const Rb = rnd(seed + 99);
  for (let i = 0; i < Math.min(6, e.borboletas); i++) {
    const x = 200 + Rb() * 600;
    const y = 220 + Rb() * 320;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((Rb() - 0.5) * 0.8);
    for (const lado of [-1, 1]) {
      ctx.fillStyle = "#c992a4";
      ctx.beginPath();
      ctx.ellipse(lado * 9, -5, 10, 7, lado * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#946272";
      ctx.beginPath();
      ctx.ellipse(lado * 7, 6, 6, 4.5, lado * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#241a22";
    ctx.fillRect(-1.2, -9, 2.4, 18);
    ctx.restore();
  }
  ctx.restore();
}

export function Arvore({ estado, seed = 1031, className = "" }: { estado: EstadoArvore; seed?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const pintar = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = c.clientWidth;
      c.width = Math.round(w * dpr);
      c.height = Math.round(w * dpr);
      const ctx = c.getContext("2d");
      if (ctx) desenhar(ctx, c.width, c.height, estado, seed);
    };
    pintar();
    const ro = new ResizeObserver(pintar);
    ro.observe(c);
    return () => ro.disconnect();
  }, [estado, seed]);
  return <canvas ref={ref} className={`block aspect-square w-full ${className}`} role="img" aria-label="Sua árvore" />;
}
