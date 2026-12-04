"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adicionarVideo, removerVideo } from "@/lib/actions-jornada";
import { MODALIDADES } from "@/lib/treinos-ui";
import { miniatura } from "@/lib/youtube";
import type { Video } from "@/lib/jornada";

const CATEGORIAS = [...MODALIDADES.map((m) => ({ v: m.v, r: m.r })), { v: "aquecimento", r: "Aquecimento" }, { v: "tecnica", r: "Técnica de exercício" }];
const rotulo = (v: string) => CATEGORIAS.find((c) => c.v === v)?.r ?? v;

export function RepertorioVideos({ videos }: { videos: Video[] }) {
  const [url, setUrl] = useState("");
  const [categoria, setCategoria] = useState("forca");
  const [titulo, setTitulo] = useState("");
  const [msg, setMsg] = useState<{ ok?: boolean; erro?: string } | null>(null);
  const [filtro, setFiltro] = useState("");
  const [salvando, iniciar] = useTransition();
  const router = useRouter();

  const grupos = CATEGORIAS.map((c) => ({ ...c, lista: videos.filter((v) => v.categoria === c.v && v.titulo.toLowerCase().includes(filtro.toLowerCase())) })).filter((g) => g.lista.length);

  return (
    <div>
      <div className="rounded-2xl border border-indigo-400/40 p-4">
        <p className="text-sm font-semibold text-gray-200">Adicionar vídeo</p>
        <div className="mt-2 grid gap-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Link do YouTube (vídeo, shorts ou youtu.be)" className="field" />
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="field">
            {CATEGORIAS.map((c) => (
              <option key={c.v} value={c.v}>{c.r}</option>
            ))}
          </select>
        </div>
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título (opcional: sem título, uso o do YouTube)" className="field mt-2" />
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            disabled={salvando || !url.trim()}
            onClick={() =>
              iniciar(async () => {
                const r = await adicionarVideo(url, categoria, titulo);
                setMsg(r);
                if (r.ok) {
                  setUrl("");
                  setTitulo("");
                  router.refresh();
                }
              })
            }
            className="btn-brand disabled:opacity-50"
          >
            {salvando ? "Salvando..." : "Adicionar ao repertório"}
          </button>
          {msg?.ok && <span className="text-sm text-verde">Vídeo salvo.</span>}
          {msg?.erro && <span className="text-sm text-red-400">{msg.erro}</span>}
        </div>
      </div>

      {videos.length > 8 && <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar" className="field mt-5" />}
      {videos.length === 0 ? (
        <p className="mt-5 rounded-xl border border-gray-800 px-4 py-3 text-sm text-gray-500">Nenhum vídeo ainda. Cole o primeiro link aí em cima.</p>
      ) : (
        grupos.map((g) => (
          <section key={g.v} className="mt-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-indigo-300">{rotulo(g.v)} · {g.lista.length}</h2>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {g.lista.map((v) => (
                <li key={v.id} className="overflow-hidden rounded-xl border border-gray-800">
                  <a href={`https://www.youtube.com/watch?v=${v.youtube_id}`} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={miniatura(v.youtube_id)} alt="" className="aspect-video w-full object-cover" loading="lazy" />
                  </a>
                  <div className="flex items-start justify-between gap-2 px-2 py-1.5">
                    <span className="line-clamp-2 text-xs text-gray-300">{v.titulo}</span>
                    <button type="button" onClick={() => iniciar(async () => { await removerVideo(v.id); router.refresh(); })} className="shrink-0 cursor-pointer text-[11px] text-gray-500 hover:text-red-400">
                      remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
