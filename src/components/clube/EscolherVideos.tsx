"use client";

// Vídeos do treino: um toque no repertório ou um link do YouTube colado.
// Usado no "Mandar treino" e nos treinos prontos.

import { useState } from "react";
import { idDoYoutube, miniatura } from "@/lib/youtube";
import type { Video } from "@/lib/jornada";

export function EscolherVideos({ videos, escolhidos, onMudar }: { videos: Video[]; escolhidos: string[]; onMudar: (ids: string[]) => void }) {
  const [busca, setBusca] = useState("");
  const [link, setLink] = useState("");
  const filtrados = videos.filter((v) => `${v.titulo} ${v.categoria}`.toLowerCase().includes(busca.toLowerCase())).slice(0, 30);
  const alternar = (id: string) => onMudar(escolhidos.includes(id) ? escolhidos.filter((x) => x !== id) : [...escolhidos, id]);
  const porLink = escolhidos.filter((e) => !videos.some((v) => v.youtube_id === e));

  return (
    <div className="rounded-xl border border-gray-800 p-3">
      <p className="text-sm font-semibold text-gray-200">
        Vídeos do repertório {escolhidos.length > 0 && <span className="text-indigo-300">· {escolhidos.length} escolhido(s)</span>}
      </p>
      <div className="mt-2 flex gap-2">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="ou cole um link do YouTube" className="field !py-2 text-sm" />
        <button
          type="button"
          onClick={() => {
            const id = idDoYoutube(link);
            if (id) {
              if (!escolhidos.includes(id)) onMudar([...escolhidos, id]);
              setLink("");
            }
          }}
          className="btn-ghost !py-2 text-xs"
        >
          Adicionar
        </button>
      </div>
      {videos.length > 6 && <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no repertório" className="field mt-2 !py-2 text-sm" />}
      {videos.length === 0 ? (
        <p className="mt-2 text-xs text-gray-500">O repertório está vazio. Cadastre vídeos em Admin → Repertório de vídeos.</p>
      ) : (
        <ul className="mt-2 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto">
          {filtrados.map((v) => {
            const on = escolhidos.includes(v.youtube_id);
            return (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => alternar(v.youtube_id)}
                  className={`w-full cursor-pointer overflow-hidden rounded-lg border text-left transition ${on ? "border-indigo-400 ring-1 ring-indigo-400" : "border-gray-800 hover:border-gray-600"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={miniatura(v.youtube_id)} alt="" className="aspect-video w-full object-cover" loading="lazy" />
                  <span className="block truncate px-2 py-1 text-[11px] text-gray-300">
                    {on ? "✓ " : ""}
                    {v.titulo}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {porLink.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <span>+ {porLink.length} vídeo(s) por link</span>
          <button type="button" onClick={() => onMudar(escolhidos.filter((e) => !porLink.includes(e)))} className="cursor-pointer underline hover:text-gray-300">
            tirar
          </button>
        </div>
      )}
    </div>
  );
}
