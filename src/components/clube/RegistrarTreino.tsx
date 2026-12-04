"use client";

// Formulário de registro de treino (mobile primeiro). Serve para os dois casos:
// concluir um treino que a Lu e a Karla mandaram (treinoId) e registrar um
// treino livre. Campos controlados: erro de validação não apaga o que ela
// digitou. Depois de salvar, vai para tela do resultado com o adesivo.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { registrarTreino } from "@/lib/actions-jornada";
import { COM_DISTANCIA, TIPOS_REGISTRO } from "@/lib/registro";

const ESFORCO: Record<number, string> = { 1: "Bem leve", 2: "Leve", 3: "Leve", 4: "Moderado", 5: "Moderado", 6: "Firme", 7: "Puxado", 8: "Muito puxado", 9: "Quase no limite", 10: "Máximo" };

export function RegistrarTreino({ hoje, treinoId = null, tipoInicial = "forca", tituloInicial = "" }: { hoje: string; treinoId?: string | null; tipoInicial?: string; tituloInicial?: string }) {
  const [v, setV] = useState({ tipo: tipoInicial, data: hoje, titulo: tituloInicial, duracao: "", km: "", kcal: "", fc_media: "", fc_max: "", obs: "", esforco: "6" });
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  const router = useRouter();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((a) => ({ ...a, [k]: e.target.value }));
  const comKm = COM_DISTANCIA.has(v.tipo);
  const minData = new Date(Date.parse(`${hoje}T12:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10);

  const num = (k: "kcal" | "fc_media" | "fc_max", rotulo: string, ph: string) => (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">{rotulo}</span>
      <input className="field !px-2 text-center tabular-nums" inputMode="numeric" pattern="[0-9]*" maxLength={5} value={v[k]} placeholder={ph} onChange={set(k)} />
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      {!treinoId && (
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">O que você treinou?</p>
          <div className="grid grid-cols-2 gap-2">
            {TIPOS_REGISTRO.map((t) => (
              <button
                type="button"
                key={t.v}
                onClick={() => setV((a) => ({ ...a, tipo: t.v }))}
                className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-sm transition ${v.tipo === t.v ? "border-indigo-400 bg-indigo-500/20 text-gray-100" : "border-line bg-panel text-gray-300"}`}
              >
                {t.r}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Dia</span>
          <input type="date" className="field" min={minData} max={hoje} value={v.data} onChange={set("data")} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Duração</span>
          <input className="field tabular-nums" inputMode="numeric" placeholder="45 ou 1:20" value={v.duracao} onChange={set("duracao")} />
        </label>
      </div>

      {comKm && (
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Distância (km)</span>
          <input className="field tabular-nums" inputMode="decimal" placeholder="5,2" value={v.km} onChange={set("km")} />
        </label>
      )}

      <div>
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Do relógio (se tiver)</p>
        <div className="grid grid-cols-3 gap-2">
          {num("kcal", "Calorias", "kcal")}
          {num("fc_media", "FC média", "bpm")}
          {num("fc_max", "FC máx", "bpm")}
        </div>
      </div>

      <label className="block">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Esforço</span>
        <span className="ml-2 text-sm font-semibold text-indigo-200">
          {v.esforco}/10 · {ESFORCO[Number(v.esforco)]}
        </span>
        <input type="range" min={1} max={10} value={v.esforco} onChange={set("esforco")} className="mt-2 w-full accent-[#c992a4]" />
      </label>

      <textarea value={v.obs} onChange={set("obs")} rows={3} className="field" placeholder="Como foi? Algo doeu, ficou fácil, adaptou algum exercício?" />

      {erro && <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p>}
      <button
        type="button"
        disabled={salvando}
        onClick={() =>
          iniciar(async () => {
            const r = await registrarTreino(v, treinoId);
            if (r.erro) return setErro(r.erro);
            router.push(`/clube/app/registrar/${r.id}`);
          })
        }
        className="btn-brand w-full !py-3.5 text-base disabled:opacity-60"
      >
        {salvando ? "Salvando..." : treinoId ? "Concluí este treino" : "Registrar treino"}
      </button>
      <p className="-mt-2 text-center text-xs text-neutral-500">Registrar treino de hoje já marca “Treinei” e abre uma flor na sua árvore.</p>
    </div>
  );
}
