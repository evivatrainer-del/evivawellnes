"use client";

// Checklist do dia. Hábito simples: um toque marca/desmarca. Hábito com
// opções (Treino, Água, Meditação, Sono): o toque abre as 3 opções e ela diz
// COMO foi; tocar de novo na opção escolhida limpa. Otimista (mostra na hora)
// e desfaz se o servidor recusar.

import { useState, useTransition } from "react";
import { alternarHabito, marcarNivelHabito } from "@/lib/actions-jornada";
import { HABITOS, estagioDoDia, pesoDoHabito } from "@/lib/jardim";

const FRASE: Record<string, string> = {
  terra: "Sua árvore está esperando o cuidado de hoje.",
  semente: "Primeiras folhas do dia. Continue!",
  broto: "Sua árvore está ganhando folhas hoje.",
  folhas: "Dia bem cuidado. Sua árvore agradece.",
  flor: "Que dia! Sua árvore está mais forte.",
};

// cor de cada nível: 3 sálvia (ótimo) · 2 rosé (no meio) · 1 neutro (não foi)
const ESTILO_NIVEL: Record<number, { card: string; bolinha: string; chip: string; marca: string }> = {
  3: { card: "border-verde/60 bg-verde/10", bolinha: "border-verde bg-verde text-gray-950", chip: "border-verde bg-verde/20 text-gray-100", marca: "✓" },
  2: { card: "border-indigo-400/60 bg-indigo-400/10", bolinha: "border-indigo-400 bg-indigo-400 text-gray-950", chip: "border-indigo-400 bg-indigo-400/20 text-gray-100", marca: "½" },
  1: { card: "border-gray-600 bg-panel", bolinha: "border-gray-500 bg-gray-700 text-gray-300", chip: "border-gray-500 bg-gray-700/60 text-gray-100", marca: "–" },
};

type Marca = { tipo: string; nivel: number | null };

export function HabitosHoje({ marcados }: { marcados: Marca[] }) {
  const [niveis, setNiveis] = useState<Map<string, number | null>>(() => new Map(marcados.map((m) => [m.tipo, m.nivel])));
  const [aberto, setAberto] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [, iniciar] = useTransition();
  const total = [...niveis.values()].reduce<number>((s, n) => s + pesoDoHabito(n), 0);
  const estagio = estagioDoDia(total);

  const aplicar = (tipo: string, novo: number | null | undefined, chamada: () => Promise<{ erro?: string }>) => {
    const antes = new Map(niveis);
    const depois = new Map(niveis);
    if (novo === undefined) depois.delete(tipo);
    else depois.set(tipo, novo);
    setNiveis(depois);
    setErro("");
    iniciar(async () => {
      const r = await chamada();
      if (r.erro) {
        setNiveis(antes);
        setErro(r.erro);
      }
    });
  };

  const alternar = (tipo: string) => aplicar(tipo, niveis.has(tipo) ? undefined : null, () => alternarHabito(tipo));

  const escolher = (tipo: string, nivel: number) => {
    const limpar = niveis.get(tipo) === nivel;
    aplicar(tipo, limpar ? undefined : nivel, () => marcarNivelHabito(tipo, limpar ? null : nivel));
    setAberto(null);
  };

  return (
    <div>
      <p className="mb-3 text-sm text-indigo-200/75">{FRASE[estagio]}</p>
      {erro && <p className="mb-2 text-xs text-red-300">{erro}</p>}
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {HABITOS.map((h) => {
          const marcado = niveis.has(h.tipo);
          const nivel = niveis.get(h.tipo) ?? 3; // simples marcado = 3
          const est = marcado ? ESTILO_NIVEL[nivel] : null;
          const escolhida = h.opcoes?.find((o) => o.nivel === niveis.get(h.tipo));
          const estaAberto = aberto === h.tipo;
          return (
            <li key={h.tipo} className={estaAberto ? "sm:col-span-2" : ""}>
              <div className={`rounded-xl border transition ${est ? est.card : "border-line bg-panel hover:border-gray-600"}`}>
                <button
                  type="button"
                  onClick={() => (h.opcoes ? setAberto(estaAberto ? null : h.tipo) : alternar(h.tipo))}
                  aria-pressed={h.opcoes ? undefined : marcado}
                  aria-expanded={h.opcoes ? estaAberto : undefined}
                  className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      est ? est.bolinha : "border-gray-600 text-transparent"
                    }`}
                    aria-hidden="true"
                  >
                    {est ? est.marca : "✓"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-semibold ${marcado ? "text-gray-100" : "text-gray-300"}`}>{h.rotulo}</span>
                    <span className={`block truncate text-[11px] ${escolhida ? "font-semibold text-indigo-200" : "text-neutral-500"}`}>
                      {escolhida ? escolhida.rotulo : h.dica}
                    </span>
                  </span>
                  {h.opcoes && (
                    <span className={`shrink-0 text-xs text-neutral-500 transition ${estaAberto ? "rotate-180" : ""}`} aria-hidden="true">
                      ▾
                    </span>
                  )}
                </button>
                {h.opcoes && estaAberto && (
                  <div className="grid grid-cols-3 gap-2 px-3 pb-3" role="group" aria-label={`Como foi: ${h.rotulo}`}>
                    {h.opcoes.map((o) => {
                      const sel = niveis.get(h.tipo) === o.nivel;
                      return (
                        <button
                          key={o.nivel}
                          type="button"
                          onClick={() => escolher(h.tipo, o.nivel)}
                          aria-pressed={sel}
                          className={`min-h-11 cursor-pointer rounded-lg border px-2 py-2 text-center text-xs font-semibold leading-tight transition ${
                            sel ? ESTILO_NIVEL[o.nivel].chip : "border-line bg-gray-900/40 text-gray-300 hover:border-gray-500"
                          }`}
                        >
                          {o.rotulo}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
