"use client";

// Admin → Treinos prontos. Filtra por modalidade e nível, mostra as semanas
// com os treinos de cada uma e abre o editor (título, texto, vídeos).

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { apagarTreinoProntoAction, salvarTreinoProntoAction } from "@/lib/actions-treinos-prontos";
import { MODALIDADES } from "@/lib/treinos-ui";
import { NIVEIS_TREINO, proximaOrdem, rotuloNivel, semanasDe, treinosDaSemana, type TreinoModelo } from "@/lib/treinos-prontos";
import { idsNoTexto } from "@/lib/youtube";
import type { Video } from "@/lib/jornada";
import { EscolherVideos } from "./EscolherVideos";

type Rascunho = { id?: string; semana: number; ordem: number; titulo: string; conteudo: string; videos: string[] };

function Editor({
  inicial,
  modalidade,
  nivel,
  videos,
  onFechar,
}: {
  inicial: Rascunho;
  modalidade: string;
  nivel: string;
  videos: Video[];
  onFechar: () => void;
}) {
  const [r, setR] = useState(inicial);
  const [erro, setErro] = useState("");
  const [pend, iniciar] = useTransition();
  const router = useRouter();
  const noTexto = useMemo(() => idsNoTexto(r.conteudo), [r.conteudo]);

  const salvar = () =>
    iniciar(async () => {
      setErro("");
      const res = await salvarTreinoProntoAction({ ...r, modalidade, nivel });
      if (res.erro) return setErro(res.erro);
      router.refresh();
      onFechar();
    });

  const apagar = () => {
    if (!r.id || !window.confirm(`Apagar "${r.titulo}" dos treinos prontos? Os treinos já enviados para as alunas continuam.`)) return;
    iniciar(async () => {
      const res = await apagarTreinoProntoAction(r.id!);
      if (res.erro) return setErro(res.erro);
      router.refresh();
      onFechar();
    });
  };

  return (
    <div className="mt-2 flex flex-col gap-2 rounded-xl border border-indigo-400/40 p-3" data-editor-pronto>
      <div className="grid grid-cols-[auto_auto_1fr] gap-2">
        <label className="text-xs text-gray-500">
          Semana
          <input type="number" min={1} max={52} value={r.semana} onChange={(e) => setR({ ...r, semana: Number(e.target.value) })} className="field mt-1 w-20" />
        </label>
        <label className="text-xs text-gray-500">
          Treino nº
          <input type="number" min={1} max={20} value={r.ordem} onChange={(e) => setR({ ...r, ordem: Number(e.target.value) })} className="field mt-1 w-20" />
        </label>
        <label className="text-xs text-gray-500">
          Título
          <input value={r.titulo} onChange={(e) => setR({ ...r, titulo: e.target.value })} placeholder="Ex.: Treino A · inferiores" className="field mt-1" />
        </label>
      </div>
      <textarea
        value={r.conteudo}
        onChange={(e) => setR({ ...r, conteudo: e.target.value })}
        rows={10}
        placeholder="O treino escrito. Link do YouTube colado aqui vira vídeo na tela da aluna."
        className="field font-mono text-sm leading-relaxed"
      />
      {noTexto.length > 0 && <p className="text-xs text-verde">{noTexto.length} vídeo(s) reconhecido(s) no texto</p>}
      <EscolherVideos videos={videos} escolhidos={r.videos} onMudar={(v) => setR({ ...r, videos: v })} />
      {erro && <p className="text-sm text-red-400">{erro}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={salvar} disabled={pend} className="btn-brand btn-sm disabled:opacity-60">
          {pend ? "Salvando..." : "Salvar treino pronto"}
        </button>
        <button type="button" onClick={onFechar} className="btn-ghost btn-sm">
          Cancelar
        </button>
        {r.id && (
          <button type="button" onClick={apagar} disabled={pend} className="ml-auto cursor-pointer text-xs text-gray-500 hover:text-red-400">
            Apagar
          </button>
        )}
      </div>
    </div>
  );
}

export function TreinosProntos({ modelos, videos }: { modelos: TreinoModelo[]; videos: Video[] }) {
  const [modalidade, setModalidade] = useState("forca");
  const [nivel, setNivel] = useState<string>("iniciante");
  const [aberto, setAberto] = useState<string | null>(null); // id, "novo-<semana>" ou "novo"

  const semanas = semanasDe(modelos, modalidade, nivel);
  const proximaSemana = (semanas[semanas.length - 1] ?? 0) + 1;
  const contagem = (m: string, n: string) => modelos.filter((x) => x.modalidade === m && x.nivel === n).length;
  const trocar = (f: () => void) => {
    f();
    setAberto(null);
  };
  const editorProps = { modalidade, nivel, videos, onFechar: () => setAberto(null) };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {MODALIDADES.map((m) => {
          const n = modelos.filter((x) => x.modalidade === m.v).length;
          return (
            <button
              key={m.v}
              type="button"
              onClick={() => trocar(() => setModalidade(m.v))}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs transition ${modalidade === m.v ? "border-indigo-400 bg-indigo-500/15 text-indigo-200" : "border-gray-800 text-gray-400 hover:border-gray-600"}`}
            >
              {m.r}
              {n > 0 && <span className="ml-1 text-gray-500">{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {NIVEIS_TREINO.map((n) => (
          <button
            key={n.v}
            type="button"
            onClick={() => trocar(() => setNivel(n.v))}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition ${nivel === n.v ? "border-indigo-400 text-indigo-200" : "border-gray-800 text-gray-500 hover:border-gray-600"}`}
          >
            {n.r}
            <span className="ml-1 text-xs text-gray-600">{contagem(modalidade, n.v)}</span>
          </button>
        ))}
      </div>

      {semanas.length === 0 && aberto !== "novo" && (
        <p className="rounded-xl border border-dashed border-gray-800 p-4 text-sm text-gray-500">
          Nenhum treino pronto de {MODALIDADES.find((m) => m.v === modalidade)?.r} · {rotuloNivel(nivel)} ainda.
        </p>
      )}

      {semanas.map((s) => {
        const treinos = treinosDaSemana(modelos, modalidade, nivel, s);
        return (
          <section key={s} className="rounded-2xl border border-gray-800 p-4" data-semana={s}>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Semana {s}</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {treinos.map((m) => (
                <li key={m.id}>
                  {aberto === m.id ? (
                    <Editor inicial={{ id: m.id, semana: m.semana, ordem: m.ordem, titulo: m.titulo, conteudo: m.conteudo, videos: m.videos }} {...editorProps} />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAberto(m.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-gray-800 px-3 py-2 text-left text-sm text-gray-200 transition hover:border-indigo-400/60"
                    >
                      <span className="min-w-0 truncate">
                        <span className="text-gray-500">{m.ordem}.</span> {m.titulo}
                      </span>
                      <span className="shrink-0 text-xs text-gray-500">
                        {m.videos.length + idsNoTexto(m.conteudo).length > 0 ? `${m.videos.length + idsNoTexto(m.conteudo).length} vídeo(s) · ` : ""}editar
                      </span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {aberto === `novo-${s}` ? (
              <Editor inicial={{ semana: s, ordem: proximaOrdem(modelos, modalidade, nivel, s), titulo: "", conteudo: "", videos: [] }} {...editorProps} />
            ) : (
              <button type="button" onClick={() => setAberto(`novo-${s}`)} className="mt-2 cursor-pointer text-xs text-indigo-300 hover:underline">
                + Treino na semana {s}
              </button>
            )}
          </section>
        );
      })}

      {aberto === "novo" ? (
        <Editor inicial={{ semana: proximaSemana, ordem: 1, titulo: "", conteudo: "", videos: [] }} {...editorProps} />
      ) : (
        <button type="button" onClick={() => setAberto("novo")} className="btn-ghost self-start text-sm">
          + Semana {proximaSemana} de {MODALIDADES.find((m) => m.v === modalidade)?.r} · {rotuloNivel(nivel)}
        </button>
      )}
    </div>
  );
}
