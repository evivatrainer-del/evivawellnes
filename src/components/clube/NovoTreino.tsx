"use client";

// Coach monta o treino de UMA aluna (e, se quiser, manda o mesmo para outras).
// Texto livre (dá para colar do WhatsApp/Notas): link do YouTube colado no
// texto é reconhecido e vira player na tela da aluna. Vídeos do repertório
// entram com um toque.

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { criarTreino } from "@/lib/actions-jornada";
import { MODALIDADES } from "@/lib/treinos-ui";
import { idDoYoutube, idsNoTexto, miniatura } from "@/lib/youtube";
import type { Video } from "@/lib/jornada";

const MODELO = `Aquecimento (8 min)
- 2 voltas: 10 agachamentos livres, 10 pontes de glúteo, 20 s de prancha

Principal: 4 voltas
- 12 agachamentos com halter
- 10 remadas curvadas
- 8 avanços alternados (cada perna)
- descanso de 1 min entre as voltas

Desaquecimento
- 5 min de mobilidade de quadril (vídeo abaixo)`;

export function NovoTreino({
  alunaId,
  alunas,
  videos,
  hoje,
}: {
  alunaId: string;
  alunas: { id: string; nome: string }[];
  videos: Video[];
  hoje: string;
}) {
  const [data, setData] = useState(hoje);
  const [modalidade, setModalidade] = useState("forca");
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [busca, setBusca] = useState("");
  const [link, setLink] = useState("");
  const [outras, setOutras] = useState<string[]>([]);
  const [verOutras, setVerOutras] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; erro?: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const router = useRouter();

  const noTexto = useMemo(() => idsNoTexto(conteudo), [conteudo]);
  const filtrados = videos.filter((v) => `${v.titulo} ${v.categoria}`.toLowerCase().includes(busca.toLowerCase())).slice(0, 30);
  const alternarVideo = (id: string) => setEscolhidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));

  const enviar = () =>
    iniciar(async () => {
      const r = await criarTreino({ alunas: [alunaId, ...outras], data, modalidade, titulo, conteudo, videos: escolhidos });
      if (r.erro) return setMsg({ erro: r.erro });
      setMsg({ ok: r.criados && r.criados > 1 ? `Treino enviado para ${r.criados} alunas.` : "Treino enviado. Ela já vê no app." });
      setTitulo("");
      setConteudo("");
      setEscolhidos([]);
      setOutras([]);
      router.refresh();
    });

  return (
    <div className="mt-3 flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-gray-500">
          Dia
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} className="field mt-1" />
        </label>
        <label className="text-xs text-gray-500">
          Modalidade
          <select value={modalidade} onChange={(e) => setModalidade(e.target.value)} className="field mt-1">
            {MODALIDADES.map((m) => (
              <option key={m.v} value={m.v}>
                {m.r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título (ex: Força A · inferiores)" className="field" />
      <textarea
        value={conteudo}
        onChange={(e) => setConteudo(e.target.value)}
        placeholder={MODELO}
        rows={10}
        className="field font-mono text-sm leading-relaxed"
      />
      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
        {!conteudo && (
          <button type="button" onClick={() => setConteudo(MODELO)} className="cursor-pointer text-indigo-300 underline-offset-2 hover:underline">
            Usar o modelo
          </button>
        )}
        <span>Cole links do YouTube no texto: eles viram vídeo na tela dela.</span>
        {noTexto.length > 0 && <span className="text-verde">{noTexto.length} vídeo(s) reconhecido(s) no texto</span>}
      </div>

      {/* vídeos */}
      <div className="rounded-xl border border-gray-800 p-3">
        <p className="text-sm font-semibold text-gray-200">Vídeos do repertório {escolhidos.length > 0 && <span className="text-indigo-300">· {escolhidos.length} escolhido(s)</span>}</p>
        <div className="mt-2 flex gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="ou cole um link do YouTube" className="field !py-2 text-sm" />
          <button
            type="button"
            onClick={() => {
              const id = idDoYoutube(link);
              if (id) {
                setEscolhidos((e) => (e.includes(id) ? e : [...e, id]));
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
                    onClick={() => alternarVideo(v.youtube_id)}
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
        {escolhidos.filter((e) => !videos.some((v) => v.youtube_id === e)).length > 0 && (
          <p className="mt-2 text-xs text-gray-500">+ {escolhidos.filter((e) => !videos.some((v) => v.youtube_id === e)).length} vídeo(s) por link</p>
        )}
      </div>

      {/* mesmo treino para outras */}
      <div>
        <button type="button" onClick={() => setVerOutras((v) => !v)} className="cursor-pointer text-sm text-indigo-300">
          {verOutras ? "−" : "+"} Mandar o mesmo treino para outras alunas {outras.length > 0 && `(${outras.length})`}
        </button>
        {verOutras && (
          <ul className="mt-2 grid max-h-48 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
            {alunas
              .filter((a) => a.id !== alunaId)
              .map((a) => (
                <li key={a.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-gray-300 hover:bg-gray-900">
                    <input
                      type="checkbox"
                      checked={outras.includes(a.id)}
                      onChange={() => setOutras((o) => (o.includes(a.id) ? o.filter((x) => x !== a.id) : [...o, a.id]))}
                      className="accent-[#c992a4]"
                    />
                    {a.nome}
                  </label>
                </li>
              ))}
          </ul>
        )}
      </div>

      {msg?.erro && <p className="text-sm text-red-400">{msg.erro}</p>}
      {msg?.ok && <p className="text-sm text-verde">{msg.ok}</p>}
      <button type="button" onClick={enviar} disabled={salvando} className="btn-brand disabled:opacity-60">
        {salvando ? "Enviando..." : "Enviar treino"}
      </button>
    </div>
  );
}
