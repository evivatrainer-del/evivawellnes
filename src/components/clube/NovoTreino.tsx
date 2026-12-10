"use client";

// Coach monta o treino de UMA aluna (e, se quiser, manda o mesmo para outras).
// Texto livre (dá para colar do WhatsApp/Notas): link do YouTube colado no
// texto é reconhecido e vira player na tela da aluna. Vídeos do repertório
// entram com um toque.

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { criarTreino } from "@/lib/actions-jornada";
import { MODALIDADES } from "@/lib/treinos-ui";
import { idsNoTexto } from "@/lib/youtube";
import { EscolherVideos } from "./EscolherVideos";
import { NIVEIS_TREINO, rotuloNivel, semanasDe, treinosDaSemana, type TreinoModelo } from "@/lib/treinos-prontos";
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
  modelos = [],
  hoje,
}: {
  alunaId: string;
  alunas: { id: string; nome: string }[];
  videos: Video[];
  modelos?: TreinoModelo[];
  hoje: string;
}) {
  const [data, setData] = useState(hoje);
  const [modalidade, setModalidade] = useState("forca");
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [nivel, setNivel] = useState<string>("iniciante");
  const [semana, setSemana] = useState<number | null>(null);
  const [usado, setUsado] = useState<string | null>(null);
  const [outras, setOutras] = useState<string[]>([]);
  const [verOutras, setVerOutras] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; erro?: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const router = useRouter();

  const noTexto = useMemo(() => idsNoTexto(conteudo), [conteudo]);
  const semanas = semanasDe(modelos, modalidade, nivel);
  const semanaAtual = semana !== null && semanas.includes(semana) ? semana : (semanas[0] ?? null);
  const daSemana = semanaAtual === null ? [] : treinosDaSemana(modelos, modalidade, nivel, semanaAtual);
  const usarPronto = (m: TreinoModelo) => {
    setTitulo(m.titulo);
    setConteudo(m.conteudo);
    setEscolhidos(m.videos);
    setUsado(m.id);
    setMsg(null);
  };

  const enviar = () =>
    iniciar(async () => {
      const r = await criarTreino({ alunas: [alunaId, ...outras], data, modalidade, titulo, conteudo, videos: escolhidos });
      if (r.erro) return setMsg({ erro: r.erro });
      setMsg({ ok: r.criados && r.criados > 1 ? `Treino enviado para ${r.criados} alunas.` : "Treino enviado. Ela já vê no app." });
      setTitulo("");
      setConteudo("");
      setEscolhidos([]);
      setOutras([]);
      setUsado(null);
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
      {/* treinos prontos: nível + semana, um toque preenche o treino */}
      <div className="rounded-xl border border-gray-800 p-3" data-treinos-prontos>
        <p className="text-sm font-semibold text-gray-200">Usar um treino pronto</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {NIVEIS_TREINO.map((n) => (
            <button
              key={n.v}
              type="button"
              onClick={() => {
                setNivel(n.v);
                setSemana(null);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${nivel === n.v ? "border-indigo-400 bg-indigo-500/15 text-indigo-200" : "border-gray-700 text-gray-400 hover:border-gray-500"}`}
            >
              {n.r}
            </button>
          ))}
        </div>
        {semanas.length === 0 ? (
          <p className="mt-2 text-xs text-gray-500">
            Ainda não há treino pronto de {MODALIDADES.find((m) => m.v === modalidade)?.r ?? modalidade} · {rotuloNivel(nivel)}. Cadastre em Admin → Treinos prontos.
          </p>
        ) : (
          <>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {semanas.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSemana(s)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition ${semanaAtual === s ? "border-indigo-400 text-indigo-200" : "border-gray-800 text-gray-500 hover:border-gray-600"}`}
                >
                  Semana {s}
                </button>
              ))}
            </div>
            <ul className="mt-2 flex flex-col gap-1.5">
              {daSemana.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => usarPronto(m)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${usado === m.id ? "border-verde/60 text-gray-100" : "border-gray-800 text-gray-300 hover:border-indigo-400/60"}`}
                  >
                    <span className="min-w-0 truncate">{m.titulo}</span>
                    <span className="shrink-0 text-xs text-indigo-300">{usado === m.id ? "✓ no treino abaixo" : "Usar"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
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

      <EscolherVideos videos={videos} escolhidos={escolhidos} onMudar={setEscolhidos} />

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
