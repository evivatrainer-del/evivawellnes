"use client";

// Desenho do jardim (SVG puro, sem imagem): um bosque no alto (1 árvore por
// semana bem cuidada) e um canteiro por dia, semana por linha. A regra de
// crescimento mora em lib/jardim.ts; aqui é só o pincel.
//
// "Veja como pode ficar" troca o desenho pelo jardim completo (todos os
// hábitos, todos os dias) — os dias que ainda não chegaram aparecem em
// transparência, como promessa.

import { useState } from "react";
import type { Canteiro, Jardim as TJardim } from "@/lib/jardim";

const ROSE = "#c992a4";
const ROSE_FORTE = "#946272";
const CREME = "#f4eaee";
const SALVIA = "#9cc5ae";
const SALVIA_ESC = "#6f9a83";
const TERRA = "#4a3640";
const OURO = "#e7c98a";

const CEL = 48; // largura de um canteiro
const ALT = 62; // altura de uma linha de semana
const TOPO = 96; // faixa do bosque

function Planta({ c, x, y, previa }: { c: Canteiro; x: number; y: number; previa: boolean }) {
  const fantasma = c.futuro && !previa;
  const op = c.futuro ? (previa ? 0.5 : 0.28) : 1;
  const e = fantasma ? "terra" : c.estagio;
  const flor = c.treinou ? ROSE : CREME;
  return (
    <g transform={`translate(${x},${y})`} opacity={op}>
      {c.hoje && <ellipse cx={0} cy={2} rx={20} ry={6} fill="none" stroke={ROSE} strokeWidth={1.5} strokeDasharray="3 2" />}
      <ellipse cx={0} cy={2} rx={15} ry={4.5} fill={TERRA} />
      {e === "semente" && <ellipse cx={0} cy={-1} rx={3.2} ry={2.3} fill={OURO} />}
      {(e === "broto" || e === "folhas" || e === "flor") && (
        <path d={`M0 0 C 1 ${-8} -1 ${-14} 0 ${e === "broto" ? -14 : e === "folhas" ? -24 : -30}`} stroke={SALVIA_ESC} strokeWidth={2} fill="none" strokeLinecap="round" />
      )}
      {e === "broto" && (
        <>
          <ellipse cx={-4} cy={-11} rx={4.5} ry={2.4} fill={SALVIA} transform="rotate(-30 -4 -11)" />
          <ellipse cx={4} cy={-13} rx={4.5} ry={2.4} fill={SALVIA} transform="rotate(30 4 -13)" />
        </>
      )}
      {(e === "folhas" || e === "flor") && (
        <>
          <ellipse cx={-5.5} cy={-9} rx={6} ry={3} fill={SALVIA} transform="rotate(-28 -5.5 -9)" />
          <ellipse cx={5.5} cy={-13} rx={6} ry={3} fill={SALVIA} transform="rotate(28 5.5 -13)" />
          <ellipse cx={-5} cy={-19} rx={5} ry={2.6} fill={SALVIA} transform="rotate(-28 -5 -19)" />
          <ellipse cx={5} cy={-22} rx={4.5} ry={2.4} fill={SALVIA} transform="rotate(28 5 -22)" />
        </>
      )}
      {e === "flor" && (
        <g transform="translate(0,-32)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-5} rx={3.6} ry={5.4} fill={flor} transform={`rotate(${a})`} />
          ))}
          <circle r={2.8} fill={OURO} />
        </g>
      )}
    </g>
  );
}

function Arvore({ x, y, viva, previa }: { x: number; y: number; viva: boolean; previa: boolean }) {
  if (!viva && !previa) {
    return (
      <g transform={`translate(${x},${y})`} opacity={0.35}>
        <ellipse cx={0} cy={0} rx={16} ry={4} fill={TERRA} />
        <path d="M0 0 V-14" stroke={SALVIA_ESC} strokeWidth={2} strokeLinecap="round" />
        <ellipse cx={0} cy={-18} rx={6} ry={5} fill="none" stroke={SALVIA} strokeDasharray="2 2" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y})`} opacity={viva ? 1 : 0.5}>
      <ellipse cx={0} cy={0} rx={20} ry={5} fill={TERRA} />
      <path d="M-3 0 L-2 -30 L2 -30 L3 0 Z" fill="#6b4d43" />
      <circle cx={0} cy={-46} r={19} fill={SALVIA_ESC} />
      <circle cx={-13} cy={-36} r={13} fill={SALVIA} />
      <circle cx={13} cy={-38} r={13} fill={SALVIA} />
      <circle cx={0} cy={-58} r={11} fill={SALVIA} />
      <circle cx={-6} cy={-44} r={2.4} fill={ROSE} />
      <circle cx={8} cy={-52} r={2.4} fill={ROSE} />
      <circle cx={9} cy={-36} r={2.4} fill={ROSE} />
    </g>
  );
}

function Borboleta({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse cx={-4} cy={-2} rx={4.5} ry={3.5} fill={ROSE} transform="rotate(-25 -4 -2)" />
      <ellipse cx={4} cy={-2} rx={4.5} ry={3.5} fill={ROSE} transform="rotate(25 4 -2)" />
      <ellipse cx={-3} cy={3} rx={3} ry={2.2} fill={ROSE_FORTE} />
      <ellipse cx={3} cy={3} rx={3} ry={2.2} fill={ROSE_FORTE} />
      <rect x={-0.6} y={-5} width={1.2} height={10} rx={0.6} fill="#2b2027" />
    </g>
  );
}

function Desenho({ j, previa }: { j: TJardim; previa: boolean }) {
  const linhas = Math.ceil(j.canteiros.length / 7);
  const semanas = j.semanas; // só as semanas que podem dar árvore
  const W = CEL * 7 + 16;
  const H = TOPO + linhas * ALT + 8;
  const passoArvore = (W - 40) / Math.max(1, semanas);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Seu jardim">
      <defs>
        <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1f27" />
          <stop offset="1" stopColor="#3a2a33" />
        </linearGradient>
        <linearGradient id="chao" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f3a31" />
          <stop offset="1" stopColor="#231c21" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={TOPO} rx={14} fill="url(#ceu)" />
      <rect x={0} y={TOPO - 14} width={W} height={H - TOPO + 14} rx={14} fill="url(#chao)" />
      {Array.from({ length: semanas }).map((_, s) => (
        <Arvore key={s} x={20 + passoArvore * (s + 0.5)} y={TOPO - 6} viva={s < j.arvores} previa={previa} />
      ))}
      {Array.from({ length: Math.min(j.borboletas, 8) }).map((_, i) => (
        <Borboleta key={i} x={30 + ((i * 97) % (W - 60))} y={18 + ((i * 37) % 30)} />
      ))}
      {j.canteiros.map((c, i) => {
        const s = Math.floor(i / 7);
        const d = i % 7;
        const x = 8 + CEL * d + CEL / 2;
        const y = TOPO + s * ALT + ALT - 14;
        return (
          <g key={c.data}>
            <Planta c={c} x={x} y={y} previa={previa} />
            <text x={x} y={y + 13} textAnchor="middle" fontSize={8} fill={c.hoje ? ROSE : "#877980"} fontFamily="var(--font-montserrat), sans-serif">
              {Number(c.data.slice(8, 10))}/{Number(c.data.slice(5, 7))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Jardim({ atual, completo, compacto = false }: { atual: TJardim; completo: TJardim; compacto?: boolean }) {
  const [previa, setPrevia] = useState(false);
  const j = previa ? completo : atual;
  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-line">
        <Desenho j={j} previa={previa} />
      </div>
      {!compacto && (
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[
            ["Sementes", j.sementes],
            ["Flores", j.flores],
            ["Árvores", j.arvores],
            ["Sequência", previa ? j.canteiros.length : atual.sequencia],
          ].map(([r, v]) => (
            <div key={r} className="rounded-xl border border-line bg-panel py-2">
              <p className="font-nacelle text-2xl font-semibold text-indigo-300 tabular-nums">{v}</p>
              <p className="text-[10px] uppercase tracking-widest text-neutral-500">{r}</p>
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setPrevia((p) => !p)}
        className="mt-3 w-full cursor-pointer rounded-xl border border-indigo-400/50 bg-indigo-500/10 py-2.5 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
      >
        {previa ? "Voltar pro meu jardim de hoje" : "Veja como seu jardim pode ficar"}
      </button>
      {previa && (
        <p className="mt-2 text-center text-xs text-indigo-200/70">
          Assim fica o seu jardim se você cuidar de tudo, todos os dias: {completo.flores} flores e {completo.arvores}{" "}
          árvores. Cada dia que você aparece, ele chega mais perto disso.
        </p>
      )}
    </div>
  );
}
