"use client";

// Checklist do dia: cada toque planta uma semente no jardim. Otimista (marca
// na hora) e desfaz se o servidor recusar.

import { useState, useTransition } from "react";
import { alternarHabito } from "@/lib/actions-jornada";
import { HABITOS, estagioDoDia } from "@/lib/jardim";

const FRASE: Record<string, string> = {
  terra: "Seu canteiro de hoje está esperando a primeira semente.",
  semente: "Uma semente plantada. Mais uma e ela brota.",
  broto: "Brotou! Mais um hábito e vêm as folhas.",
  folhas: "Folhas novas. Chegando em 5, hoje vira flor.",
  flor: "Hoje deu flor. Que dia!",
};

export function HabitosHoje({ marcados }: { marcados: string[] }) {
  const [feitos, setFeitos] = useState(new Set(marcados));
  const [, iniciar] = useTransition();
  const estagio = estagioDoDia(feitos.size);

  const alternar = (tipo: string) => {
    const antes = new Set(feitos);
    const depois = new Set(feitos);
    if (depois.has(tipo)) depois.delete(tipo);
    else depois.add(tipo);
    setFeitos(depois);
    iniciar(async () => {
      const r = await alternarHabito(tipo);
      if (r.erro) setFeitos(antes);
    });
  };

  return (
    <div>
      <p className="mb-3 text-sm text-indigo-200/75">{FRASE[estagio]}</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {HABITOS.map((h) => {
          const on = feitos.has(h.tipo);
          return (
            <li key={h.tipo}>
              <button
                type="button"
                onClick={() => alternar(h.tipo)}
                aria-pressed={on}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                  on ? "border-verde/60 bg-verde/10" : "border-line bg-panel hover:border-gray-600"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                    on ? "border-verde bg-verde text-gray-950" : "border-gray-600 text-transparent"
                  }`}
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm font-semibold ${on ? "text-gray-100" : "text-gray-300"}`}>{h.rotulo}</span>
                  <span className="block truncate text-[11px] text-neutral-500">{h.dica}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
