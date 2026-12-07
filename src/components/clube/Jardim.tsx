"use client";

// O jardim na tela: a árvore (components/clube/Arvore.tsx), a semana atual
// em 7 bolinhas e os números. "Veja como pode ficar" mostra a árvore do fim
// da jornada se ela cuidar de tudo, todos os dias.

import { useState } from "react";
import { Arvore } from "./Arvore";
import { HABITOS, estadoDaArvore, semanaAtual, type Jardim as TJardim } from "@/lib/jardim";

const DIAS = ["S", "T", "Q", "Q", "S", "S", "D"];

function Semana({ j, hoje }: { j: TJardim; hoje: string }) {
  const semana = semanaAtual(j, hoje);
  const total = HABITOS.length;
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {semana.map((c, i) => {
        const frac = Math.min(1, c.qtd / total);
        const r = 15;
        const circ = 2 * Math.PI * r;
        return (
          <div key={c.data} className="flex flex-col items-center gap-1">
            <svg viewBox="0 0 40 40" className={`h-10 w-10 ${c.futuro ? "opacity-40" : ""}`} aria-label={`${Math.floor(c.qtd)} folhas`}>
              <circle cx="20" cy="20" r={r} fill="none" stroke="#3a3037" strokeWidth="4" />
              {c.qtd > 0 && (
                <circle cx="20" cy="20" r={r} fill="none" stroke={c.treinou ? "#c992a4" : "#7caa8b"} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${circ * frac} ${circ}`} transform="rotate(-90 20 20)" />
              )}
              <text x="20" y="24.5" textAnchor="middle" fontSize="12" fontWeight="600" fill={c.qtd ? "#f3efe8" : "#877980"} fontFamily="var(--font-montserrat), sans-serif">
                {Math.floor(c.qtd) || ""}
              </text>
            </svg>
            <span className={`text-[10px] font-semibold ${c.hoje ? "text-indigo-300" : "text-neutral-500"}`}>{c.hoje ? "Hoje" : DIAS[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Jardim({ atual, completo, hoje, compacto = false }: { atual: TJardim; completo: TJardim; hoje: string; compacto?: boolean }) {
  const [previa, setPrevia] = useState(false);
  const est = estadoDaArvore(atual);
  const estCompleto = estadoDaArvore(completo);
  const mostra = previa ? estCompleto : est;

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl border border-line">
        <Arvore estado={mostra} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-200/80">{previa ? "No fim da jornada" : "Sua árvore hoje"}</p>
            <p className="font-nacelle text-2xl font-semibold text-gray-50">{mostra.estagio}</p>
          </div>
          {!previa && (
            <p className="rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-gray-100 backdrop-blur-sm">
              {Math.round(est.progresso * 100)}% da jornada
            </p>
          )}
        </div>
        {previa && (
          <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-4 pb-3 pt-8 text-center text-xs text-gray-100">
            Assim fica a sua árvore se você cuidar de tudo, todos os dias.
          </p>
        )}
      </div>

      {!previa && (
        <div className="mt-3 rounded-2xl border border-line bg-panel px-3 py-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-300">Esta semana</p>
            <p className="text-[11px] text-neutral-500">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#c992a4]" />treinou
              <span className="ml-3 mr-2 inline-block h-2 w-2 rounded-full bg-[#7caa8b]" />outros hábitos
            </p>
          </div>
          <Semana j={atual} hoje={hoje} />
        </div>
      )}

      {!compacto && (
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[
            ["Folhas", Math.floor(previa ? completo.sementes : atual.sementes)],
            ["Flores", previa ? estCompleto.diasTreino : est.diasTreino],
            ["Borboletas", previa ? completo.arvores : atual.arvores],
            ["Sequência", previa ? completo.canteiros.length : atual.sequencia],
          ].map(([r, v]) => (
            <div key={r} className="rounded-xl border border-line bg-panel py-2">
              <p className="font-nacelle text-2xl font-semibold text-indigo-300 tabular-nums">{v}</p>
              <p className="text-[9px] uppercase tracking-widest text-neutral-500 sm:text-[10px]">{r}</p>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setPrevia((p) => !p)}
        className="mt-3 w-full cursor-pointer rounded-xl border border-indigo-400/50 bg-indigo-500/10 py-3 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
      >
        {previa ? "Voltar para minha árvore de hoje" : "Veja como sua árvore pode ficar"}
      </button>
    </div>
  );
}
