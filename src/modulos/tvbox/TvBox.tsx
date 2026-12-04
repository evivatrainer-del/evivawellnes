"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// TV Box (/tvbox): tela fixa da TV da academia. Esquerda (fixa): o treino
// INTEIRO do dia, parte por parte, com a atual acesa e as que já passaram
// apagadas. Direita: turma, cronômetro (menor, no topo) e o bloco que está
// rolando (WOD com duas versões = cartões lado a lado). Pedido do Bruno em
// 10/11/2026: o aluno vê a aula toda o tempo todo; o relógio anda com a parte. A TV não clica em nada: lê o estado gravado pelo coach (Realtime,
// chave pública) e calcula o relógio a partir do início gravado com a hora
// do servidor — recarregou, volta no ponto exato.

import { useEffect, useState } from "react";
import { fmtRelogio, type EstadoTv, type Leitura } from "./timer";
import { vistaDaTv } from "./tela";
import type { SemanaTurmas } from "./grade";
import type { Aula, BlocoAula } from "./aula";
import { estacaoDaSerie } from "./aula";
import { hojeBrt } from "./grade";
import { useAgora, useEstadoTv } from "./useEstadoTv";
import { ativarSom, gravarPrefSom, lerPrefSom, somLiberado, useSonsTv, type PrefSom } from "./som";
import { AutoAjuste } from "./AutoAjuste";
import { Letreiro, useLetreiro } from "./LetreiroTv";
import type { ConfigLetreiro, EventoLetreiro } from "./letreiro";

// cor de destaque da academia (prop `cor`, vira a variável --tv-cor no topo da TV)
const VERDE = "var(--tv-cor)";
const CINZA = "#B7B7B7";

function rotuloEstado(l: Leitura, temParte: boolean, estacao: string | null = null): { texto: string; cor: string; pisca?: boolean } {
  if (l.fase === "aguardando") return { texto: temParte ? "AGUARDANDO O COACH" : "SEM TREINO NA TELA", cor: CINZA };
  if (l.fase === "contagem") return { texto: "PREPARA", cor: VERDE };
  if (l.fase === "pausado") return { texto: "PAUSADO", cor: CINZA, pisca: true };
  if (l.fase === "fim") return { texto: "TEMPO!", cor: VERDE };
  if (l.descanso) return { texto: "DESCANSO", cor: "#FFFFFF" };
  if (l.series && estacao) return { texto: `MIN ${l.serie} DE ${l.series} · ESTAÇÃO ${estacao}`, cor: VERDE };
  if (l.series) return { texto: `SÉRIE ${l.serie} DE ${l.series}`, cor: VERDE };
  return { texto: "VALENDO", cor: VERDE };
}

function Cartao({ b, formato, cargas, obs, chave, estreito, estacao = null }: { b: BlocoAula; formato: string; cargas: { nivel: string; carga: string }[]; obs: string[]; chave: string; estreito: boolean; estacao?: number | null }) {
  const temRodape = cargas.length > 0 || obs.length > 0;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[calc(var(--u)*1.2)] border border-[#222] bg-[#111111]">
      {/* lado a lado (versões do WOD): formato embaixo do título, senão quebra no meio */}
      <div className={`flex border-b border-[#222] px-[calc(var(--u)*2)] py-[calc(var(--u)*1.2)] ${estreito ? "flex-col gap-[calc(var(--u)*0.6)]" : "items-baseline justify-between gap-[calc(var(--u)*1.5)]"}`}>
        <span className={`font-anton leading-none tracking-wide whitespace-nowrap text-white uppercase ${estreito ? "text-[calc(var(--u)*3)]" : "text-[calc(var(--u)*3.4)]"}`}>{b.titulo}</span>
        {formato && <span className={`font-anton text-[calc(var(--u)*2.2)] leading-none tracking-wide ${estreito ? "" : "text-right"}`} style={{ color: VERDE }}>{formato}</span>}
      </div>
      {b.grupo && <p className="px-[calc(var(--u)*2)] pt-[calc(var(--u)*0.8)] text-[calc(var(--u)*1.4)] font-semibold tracking-wider text-[#B7B7B7] uppercase">{b.grupo}</p>}
      <div className="min-h-0 flex-1 px-[calc(var(--u)*2)] py-[calc(var(--u)*1.2)]">
        <AutoAjuste max={4.2} min={1.5} chave={chave}>
          <ul className="font-barlow leading-[1.18] font-bold text-white">
            {b.linhas.map((l, i) =>
              l === "" ? (
                <li key={i} className="h-[0.45em]" aria-hidden />
              ) : (
                // EMOM com estações: a do minuto acende, as outras apagam
                <li key={i} style={estacao == null ? undefined : i === estacao ? { color: VERDE } : { opacity: 0.4 }} data-estacao={estacao != null && i === estacao ? "atual" : undefined}>
                  {l}
                </li>
              ),
            )}
          </ul>
          {b.notas.length > 0 && (
            <ul className="mt-[0.4em] text-[0.62em] leading-snug font-medium text-[#B7B7B7]">
              {b.notas.map((n, i) => (
                <li key={i}>* {n}</li>
              ))}
            </ul>
          )}
          {b.linhas.length === 0 && b.notas.length === 0 && b.subtitulo && <p className="font-barlow font-bold text-white">{b.subtitulo}</p>}
        </AutoAjuste>
      </div>
      {temRodape && (
        <div className="border-t border-[#222] px-[calc(var(--u)*2)] py-[calc(var(--u)*1)] text-[calc(var(--u)*1.5)] text-[#B7B7B7]">
          {cargas.length > 0 && (
            <p className="flex flex-wrap gap-x-[calc(var(--u)*2)]">
              {cargas.map((c, i) => (
                <span key={i}>
                  {c.nivel && <span className="font-bold" style={{ color: VERDE }}>{c.nivel} </span>}
                  <span className="text-white">{c.carga}</span>
                </span>
              ))}
            </p>
          )}
          {obs.map((o, i) => (
            <p key={i} className="mt-[0.3em] text-[0.85em] leading-snug">
              {o}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export type MarcaTv = { nome: string; cor: string; logo: string };

export function TvBox({ url, anon, tela, aulaHoje, dataHoje, letreiro, eventos, semana, marca }: { url: string; anon: string; tela: string; aulaHoje: Aula | null; dataHoje: string; letreiro: ConfigLetreiro; eventos: EventoLetreiro[]; semana: SemanaTurmas; marca: MarcaTv }) {
  const { estado, migracao, agora } = useEstadoTv(url, anon, tela);
  const cfgLetreiro = useLetreiro(url, anon, letreiro);
  const t = useAgora(agora, 200);
  const v = vistaDaTv(estado as EstadoTv | null, aulaHoje, t, semana);
  const l = v.leitura;
  // EMOM com estações (um cartão só): letra da estação do minuto no rótulo
  const iEst = v.blocos.length === 1 ? estacaoDaSerie(v.blocos[0], l.serie) : null;
  const est = rotuloEstado(l, v.blocos.length > 0, iEst == null ? null : String.fromCharCode(65 + iEst));

  // som: pergunta uma vez; depois tenta liberar sozinho (o navegador pode exigir um toque)
  const [pref, setPref] = useState<PrefSom | "carregando">("carregando");
  const [liberado, setLiberado] = useState(false);
  useEffect(() => {
    const p = lerPrefSom();
    const id = setTimeout(() => {
      setPref(p);
      if (p === "1") void ativarSom().then(setLiberado);
    }, 0);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (pref !== "1" || liberado) return;
    const toque = () => void ativarSom().then(setLiberado);
    window.addEventListener("pointerdown", toque);
    window.addEventListener("keydown", toque);
    return () => {
      window.removeEventListener("pointerdown", toque);
      window.removeEventListener("keydown", toque);
    };
  }, [pref, liberado]);
  useSonsTv(l, pref === "1" && liberado && somLiberado(), `${v.parte}|${estado?.corrida?.inicio_em ?? ""}|${estado?.livre ? 1 : 0}`);

  // virou o dia: recarrega para pegar a aula nova (só com rede)
  useEffect(() => {
    const id = setInterval(() => {
      if (hojeBrt(agora()) !== dataHoje && navigator.onLine) window.location.reload();
    }, 60_000);
    return () => clearInterval(id);
  }, [agora, dataHoje]);

  const contagem = l.fase === "contagem" && l.contagem;
  const corRelogio = l.fase === "aguardando" ? "#444" : l.fase === "fim" ? VERDE : l.alerta ? VERDE : l.descanso ? CINZA : "#FFFFFF";
  const tituloParte = v.partes[v.parte]?.rotulo ?? "";
  const chaveCartao = `${v.parte}|${v.aula?.blocos.length ?? 0}|${estado?.atualizado_em ?? ""}`;

  return (
    <div
      className="tvbox fixed inset-0 z-[200] overflow-hidden bg-black text-white select-none"
      style={{ ["--u" as string]: "min(1vw, 1.7778vh)", ["--tv-cor" as string]: marca.cor, fontFamily: "var(--font-barlow), system-ui, sans-serif" } as React.CSSProperties}
    >
      <style>{`
        .tvbox .font-anton { font-family: var(--font-anton), Impact, sans-serif; }
        .tvbox .font-barlow { font-family: var(--font-barlow), system-ui, sans-serif; }
        @keyframes tvbox-rolar { 0%, 12% { transform: translateY(0) } 88%, 100% { transform: translateY(var(--desloc)) } }
        @keyframes tvbox-pisca { 50% { opacity: .35 } }
        @keyframes tvbox-letreiro { from { transform: translateX(0) } to { transform: translateX(-50%) } }
      `}</style>

      <div className="grid h-full w-full grid-cols-[36fr_64fr] grid-rows-[minmax(0,1fr)_auto] gap-x-[calc(var(--u)*2)] gap-y-[calc(var(--u)*1.2)] p-[calc(var(--u)*2)]">
        {/* esquerda, fixa: o treino inteiro do dia */}
        <section className="flex min-h-0 min-w-0 flex-col rounded-[calc(var(--u)*1.2)] border border-[#222] bg-[#0b0b0b]" data-tvbox="partes">
          <div className="flex items-center justify-between gap-[calc(var(--u)*1)] border-b border-[#222] px-[calc(var(--u)*1.6)] py-[calc(var(--u)*1)]">
            <span className="font-anton text-[calc(var(--u)*2.2)] leading-none tracking-widest uppercase" style={{ color: VERDE }}>
              Treino do dia
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element -- logo de cada academia, proporção varia */}
            <img src={marca.logo} alt={marca.nome} className="h-auto max-h-[calc(var(--u)*5)] w-auto max-w-[calc(var(--u)*12)] object-contain" />
          </div>
          <div className="min-h-0 flex-1 px-[calc(var(--u)*1.2)] py-[calc(var(--u)*1)]">
            {v.aula && v.partes.length > 0 ? (
              <AutoAjuste max={2.1} min={0.95} chave={`lista|${v.parte}|${v.aula.blocos.length}|${estado?.atualizado_em ?? ""}`}>
                <ol className="flex flex-col gap-[0.45em]">
                  {v.partes.map((p, i) => {
                    const atual = i === v.parte;
                    const passou = i < v.parte;
                    const blocos = p.blocos.map((bi) => v.aula!.blocos[bi]);
                    return (
                      <li
                        key={i}
                        data-atual={atual ? "1" : undefined}
                        className="rounded-[0.35em] border-l-[0.22em] px-[0.6em] py-[0.35em]"
                        style={{ borderColor: atual ? VERDE : "transparent", background: atual ? "color-mix(in srgb, var(--tv-cor) 12%, #000)" : "transparent", opacity: passou ? 0.38 : 1 }}
                      >
                        {blocos.map((b, j) => (
                          <div key={b.id} className={j > 0 ? "mt-[0.35em]" : ""}>
                            <p className="flex items-baseline justify-between gap-[0.6em] leading-none">
                              <span className="font-anton tracking-wide uppercase" style={{ color: atual ? VERDE : "#FFFFFF", fontSize: "1.15em" }}>
                                {b.titulo}
                              </span>
                              {(b.subtitulo || b.timer) && (
                                <span className="truncate text-right text-[0.78em] font-semibold text-[#B7B7B7]">{b.subtitulo ?? ""}</span>
                              )}
                            </p>
                            {b.linhas.length > 0 && (
                              <ul className="mt-[0.2em] leading-[1.2] font-semibold text-[#E6E6E6]">
                                {b.linhas.filter((x) => x !== "").map((x, k) => (
                                  <li key={k}>{x}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </li>
                    );
                  })}
                </ol>
              </AutoAjuste>
            ) : (
              <p className="px-[calc(var(--u)*0.6)] pt-[calc(var(--u)*1)] text-[calc(var(--u)*1.8)] text-[#B7B7B7]">Treino do dia ainda não postado.</p>
            )}
          </div>
          {migracao === false && <p className="px-[calc(var(--u)*1.2)] pb-[calc(var(--u)*0.8)] text-[calc(var(--u)*1.1)] text-amber-300">Falta o SQL do módulo TV Box no Supabase: a TV ainda não recebe o controle do coach.</p>}
          {pref === "1" && !liberado && <p className="px-[calc(var(--u)*1.2)] pb-[calc(var(--u)*0.8)] text-[calc(var(--u)*1.1)] text-[#B7B7B7]">toque na tela para ligar o som</p>}
        </section>

        {/* direita: turma, cronômetro e o que está rolando agora */}
        <section className="flex min-h-0 min-w-0 flex-col gap-[calc(var(--u)*1.4)]">
          <div className="flex items-center justify-between gap-[calc(var(--u)*2)]">
            <div className="min-w-0">
              <p className="font-anton truncate text-[calc(var(--u)*3)] leading-none tracking-wide uppercase" data-tvbox="turma">
                {/* sem turma na grade (domingo): nunca redigitar o nome da academia em fonte comum */}
                {v.modalidade ?? "Treino do dia"}
                {v.horario && (
                  <>
                    <span className="mx-[0.35em]" style={{ color: VERDE }}>
                      |
                    </span>
                    {v.horario}
                  </>
                )}
              </p>
              <p className="font-anton mt-[calc(var(--u)*0.8)] truncate text-[calc(var(--u)*2.2)] leading-none tracking-widest text-[#B7B7B7] uppercase">
                {tituloParte}
                {v.partes.length > 1 && <span className="ml-[0.6em] text-[#555]">{v.parte + 1}/{v.partes.length}</span>}
              </p>
              <p
                data-tvbox="estado"
                className="font-anton mt-[calc(var(--u)*0.8)] text-[calc(var(--u)*2.6)] leading-none tracking-[0.12em]"
                style={{ color: est.cor, animation: est.pisca ? "tvbox-pisca 1.4s ease-in-out infinite" : undefined }}
              >
                {est.texto}
              </p>
              {l.series && l.fase !== "aguardando" && l.restante_ms != null && (
                <p className="mt-[calc(var(--u)*0.6)] text-[calc(var(--u)*1.5)] text-[#B7B7B7] tabular-nums">faltam {fmtRelogio(l.restante_ms, true)} no total</p>
              )}
            </div>
            <p
              data-tvbox="relogio"
              className="font-anton shrink-0 leading-none tabular-nums"
              style={{
                fontSize: contagem ? "calc(var(--u) * 11)" : "calc(var(--u) * 9.5)",
                color: contagem ? VERDE : corRelogio,
                animation: l.alerta === "dez_segundos" && l.fase === "valendo" ? "tvbox-pisca 1s steps(2) infinite" : undefined,
              }}
            >
              {contagem ? contagem : fmtRelogio(l.mostrador_ms, l.regressivo)}
            </p>
          </div>
          <div className="h-[calc(var(--u)*0.5)] w-full overflow-hidden rounded-full bg-[#1a1a1a]">
            {l.fase !== "aguardando" && l.restante_ms != null && (
              <div className="h-full rounded-full" style={{ background: VERDE, width: `${Math.max(0, Math.min(100, 100 - (l.restante_ms / Math.max(1, l.restante_ms + l.decorrido_ms)) * 100))}%` }} />
            )}
          </div>
          <div className="flex min-h-0 min-w-0 flex-1 gap-[calc(var(--u)*1.5)]" data-tvbox="bloco">
            {v.blocos.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-[calc(var(--u)*1.2)] border border-[#222] bg-[#111111] px-[calc(var(--u)*4)] text-center">
                <p className="font-anton text-[calc(var(--u)*4)] leading-tight">Treino do dia ainda não postado</p>
                <p className="mt-[calc(var(--u)*1.2)] text-[calc(var(--u)*1.8)] text-[#B7B7B7]">O coach posta a semana no Clube e controla a aula pelo celular.</p>
              </div>
            ) : (
              v.blocos.map((b, i) => <Cartao key={b.id} b={b} formato={v.formatos[i]} cargas={v.cargas} obs={i === v.blocos.length - 1 ? v.obs : []} chave={`${chaveCartao}|${i}`} estreito={v.blocos.length > 1} estacao={l.fase === "valendo" || l.fase === "pausado" ? estacaoDaSerie(b, l.serie) : null} />)
            )}
          </div>
        </section>

        {/* letreiro: avisos da academia passando embaixo, sem cobrir a aula */}
        <Letreiro cfg={cfgLetreiro} eventos={eventos} hoje={dataHoje} />
      </div>

      {pref === null && (
        <button
          type="button"
          onClick={() => {
            void ativarSom().then((ok) => {
              setLiberado(ok);
              gravarPrefSom("1");
              setPref("1");
            });
          }}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-[calc(var(--u)*2)] bg-black/85 text-center"
        >
          <span className="font-anton text-[calc(var(--u)*5)] leading-none">Toque para ativar o som</span>
          <span className="text-[calc(var(--u)*1.8)] text-[#B7B7B7]">Bips no 3-2-1, na largada, no último minuto, na troca de série e no fim.</span>
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              gravarPrefSom("0");
              setPref("0");
            }}
            className="mt-[calc(var(--u)*1)] rounded-full border border-[#333] px-[calc(var(--u)*2)] py-[calc(var(--u)*0.8)] text-[calc(var(--u)*1.5)] text-[#B7B7B7]"
          >
            Usar sem som
          </span>
        </button>
      )}
    </div>
  );
}
