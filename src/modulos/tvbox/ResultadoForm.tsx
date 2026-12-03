"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Formulário do resultado do aluno, no formato do bloco: AMRAP = rounds +
// reps; For Time = tempo, ou reps se ficou no cap; força = carga; livre =
// texto. Nível RX/AM/SC opcional e a turma. Grava como atividade do dia (com
// check-in automático) e aparece nos resultados do dia.
// Campos controlados de propósito: o React 19 limpa o formulário depois da
// ação, e um erro de validação apagava tudo que o aluno tinha digitado.

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { postarResultadoAction, apagarResultadoAction, type RespostaResultado } from "./actions";
import { NIVEIS, mascaraTempo, type Resultado, type TipoResultado } from "./resultado";
import { duracaoParaTexto, mascaraHoraMin } from "./atividade";

type Props = {
  data: string;
  bloco: { id: string; titulo: string; formato: string };
  tipo: TipoResultado;
  turmas: string[];
  turmaPadrao: string | null;
  // registro do dia (resultado já postado ou o pós-treino do "Fazer sozinho" sem resultado)
  atual: { id: string; resultado: Resultado | null; duracao_s?: number | null; kcal?: number | null; fc_max?: number | null; fc_media?: number | null } | null;
};

const txt = (n: number | null | undefined) => (n == null ? "" : String(n));

const fmtTempo = (s?: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "");

export function ResultadoForm({ data, bloco, tipo, turmas, turmaPadrao, atual }: Props) {
  const router = useRouter();
  const [state, action, pending] = useActionState<RespostaResultado, FormData>(postarResultadoAction, undefined);
  const r = atual?.resultado;
  const [noCap, setNoCap] = useState(!!r?.no_cap);
  const [v, setV] = useState({
    rounds: r?.rounds != null ? String(r.rounds) : "",
    reps: r?.reps ? String(r.reps) : "",
    tempo: fmtTempo(r?.tempo_s),
    carga: r?.carga != null ? String(r.carga).replace(".", ",") : "",
    unidade: r?.unidade ?? "kg",
    texto: r?.texto ?? "",
    nivel: r?.nivel ?? "",
    turma: r?.turma ?? turmaPadrao ?? "",
    // For Time terminado: a duração é o próprio tempo, não precisa repetir
    duracao: r?.tempo_s && atual?.duracao_s === r.tempo_s ? "" : duracaoParaTexto(atual?.duracao_s),
    kcal: txt(atual?.kcal),
    fc_max: txt(atual?.fc_max),
    fc_media: txt(atual?.fc_media),
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((a) => ({ ...a, [k]: e.target.value }));
  const [apagando, startApagar] = useTransition();
  const [erroApagar, setErroApagar] = useState<string | null>(null);

  return (
    <form action={action} className="mt-3 flex flex-col gap-3 rounded-xl border border-mod-linha bg-black/40 p-3" data-resultado-form>
      <input type="hidden" name="data" value={data} />
      <input type="hidden" name="bloco" value={bloco.id} />
      <p className="text-sm font-semibold text-white">
        {r ? "Editar meu resultado" : "Meu resultado"} · <span className="text-brand">{bloco.titulo}</span>
      </p>
      {state?.erro && <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{state.erro}</p>}

      {tipo === "amrap" && (
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Rounds</span>
            <input className="field" name="rounds" inputMode="numeric" value={v.rounds} onChange={set("rounds")} placeholder="0" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Reps a mais</span>
            <input className="field" name="reps" inputMode="numeric" value={v.reps} onChange={set("reps")} placeholder="0" />
          </label>
        </div>
      )}

      {tipo === "fortime" && (
        <>
          <label className="flex items-center gap-2 text-sm text-neutral-300">
            <input type="checkbox" name="no_cap" value="1" className="accent-brand" checked={noCap} onChange={(e) => setNoCap(e.target.checked)} />
            Não terminei no time cap
          </label>
          {noCap ? (
            <label className="block">
              <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Reps feitas no cap</span>
              <input className="field" name="reps" inputMode="numeric" value={v.reps} onChange={set("reps")} />
            </label>
          ) : (
            <label className="block">
              <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Tempo (mm:ss)</span>
              <input className="field" name="tempo" inputMode="numeric" placeholder="12:34" value={v.tempo} onChange={(e) => setV((a) => ({ ...a, tempo: mascaraTempo(e.target.value) }))} />
            </label>
          )}
        </>
      )}

      {tipo === "forca" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Melhor carga</span>
            <input className="field" name="carga" inputMode="decimal" value={v.carga} onChange={set("carga")} placeholder="80" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Unidade</span>
            <select className="field" name="unidade" value={v.unidade} onChange={set("unidade")}>
              <option value="kg">kg</option>
              <option value="lb">lb</option>
            </select>
          </label>
        </div>
      )}

      <label className="block">
        <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">{tipo === "livre" ? "Resultado" : "Comentário (opcional)"}</span>
        <input className="field" name="texto" value={v.texto} onChange={set("texto")} maxLength={200} placeholder={tipo === "livre" ? "Ex.: fiz tudo com 20 kg" : ""} />
      </label>

      <fieldset>
        <legend className="mb-1 text-[11px] uppercase tracking-widest text-neutral-500">Nível (opcional)</legend>
        <div className="flex gap-2">
          {["", ...NIVEIS].map((n) => (
            // botão + hidden (não radio): o reset do formulário depois de um erro desmarcava o radio
            <button
              key={n || "nenhum"}
              type="button"
              aria-pressed={v.nivel === n}
              data-nivel={n}
              onClick={() => setV((a) => ({ ...a, nivel: n }))}
              className={`flex min-h-11 flex-1 items-center justify-center rounded-lg border text-sm ${v.nivel === n ? "border-brand bg-brand/10 text-brand" : "border-mod-linha text-neutral-300"}`}
            >
              {n || "—"}
            </button>
          ))}
        </div>
        <input type="hidden" name="nivel" value={v.nivel} />
      </fieldset>

      <div data-relogio>
        <p className="mb-1 text-[11px] uppercase tracking-widest text-neutral-500">
          Do relógio <span className="normal-case tracking-normal">(opcional)</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Duração (h:mm)</span>
            <input className="field tabular-nums" name="duracao" inputMode="numeric" maxLength={5} placeholder={tipo === "fortime" && !noCap ? "= tempo" : "0:45"} value={v.duracao} onChange={(e) => setV((a) => ({ ...a, duracao: mascaraHoraMin(e.target.value) }))} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Calorias</span>
            <input className="field tabular-nums" name="kcal" inputMode="numeric" pattern="[0-9]*" maxLength={5} placeholder="kcal" value={v.kcal} onChange={(e) => setV((a) => ({ ...a, kcal: e.target.value.replace(/\D/g, "") }))} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">FC média</span>
            <input className="field tabular-nums" name="fc_media" inputMode="numeric" pattern="[0-9]*" maxLength={3} placeholder="bpm" value={v.fc_media} onChange={(e) => setV((a) => ({ ...a, fc_media: e.target.value.replace(/\D/g, "") }))} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">FC máx</span>
            <input className="field tabular-nums" name="fc_max" inputMode="numeric" pattern="[0-9]*" maxLength={3} placeholder="bpm" value={v.fc_max} onChange={(e) => setV((a) => ({ ...a, fc_max: e.target.value.replace(/\D/g, "") }))} />
          </label>
        </div>
      </div>

      {turmas.length > 0 && (
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-widest text-neutral-500">Turma</span>
          <select className="field" name="turma" value={v.turma} onChange={set("turma")}>
            <option value="">Treinei fora da turma</option>
            {turmas.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}

      <button type="submit" disabled={pending} className="btn btn-brand w-full py-3">
        {pending ? "Salvando..." : r ? "Salvar alteração" : "Postar resultado"}
      </button>
      {atual && r && (
        <>
          <button
            type="button"
            disabled={apagando}
            onClick={() => {
              if (!confirm("Apagar este resultado?")) return;
              startApagar(async () => {
                const x = await apagarResultadoAction(atual.id);
                if (x.erro) setErroApagar(x.erro);
                else router.push(`/clube/app/treinar/aula?data=${data}`);
              });
            }}
            className="text-xs text-neutral-500 underline-offset-2 hover:text-red-300 hover:underline"
          >
            {apagando ? "Apagando..." : "Apagar meu resultado"}
          </button>
          {erroApagar && <p className="text-xs text-red-300">{erroApagar}</p>}
        </>
      )}
    </form>
  );
}
