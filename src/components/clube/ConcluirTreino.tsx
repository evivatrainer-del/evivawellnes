"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { concluirTreino } from "@/lib/actions-jornada";

const ROTULOS: Record<number, string> = { 1: "Bem leve", 3: "Leve", 5: "Moderado", 7: "Puxado", 9: "Muito difícil", 10: "Máximo" };

export function ConcluirTreino({ id }: { id: string }) {
  const [esforco, setEsforco] = useState(6);
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();
  const router = useRouter();
  const rotulo = ROTULOS[esforco] ?? ROTULOS[esforco - 1] ?? "";

  return (
    <div className="rounded-2xl border border-line bg-panel p-4">
      <p className="font-nacelle text-2xl font-semibold text-gray-100">Terminou? Conta pra gente</p>
      <label className="mt-3 block text-sm text-neutral-300">
        Quanto pesou, de 1 a 10: <span className="font-semibold text-indigo-200">{esforco} {rotulo && `· ${rotulo}`}</span>
        <input type="range" min={1} max={10} value={esforco} onChange={(e) => setEsforco(Number(e.target.value))} className="mt-2 w-full accent-[#c992a4]" />
      </label>
      <textarea
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        placeholder="Como você se sentiu? Algo doeu, ficou fácil, adaptou algum exercício?"
        rows={3}
        className="field mt-3"
      />
      {erro && <p className="mt-2 text-sm text-red-400">{erro}</p>}
      <button
        type="button"
        disabled={enviando}
        onClick={() =>
          iniciar(async () => {
            const r = await concluirTreino(id, esforco, comentario);
            if (r.erro) setErro(r.erro);
            else router.refresh();
          })
        }
        className="btn-brand mt-3 w-full disabled:opacity-60"
      >
        {enviando ? "Registrando..." : "Concluí este treino"}
      </button>
      <p className="mt-2 text-center text-xs text-neutral-500">Concluir já planta a semente “Treinei” no seu jardim.</p>
    </div>
  );
}
