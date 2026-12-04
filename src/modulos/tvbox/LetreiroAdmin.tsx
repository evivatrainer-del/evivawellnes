"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

import { useState, useTransition } from "react";
import { salvarLetreiroAction } from "./actions";
import { AVISO_MAX, AVISOS_MAX, CREDITO, itensDoLetreiro, type ConfigLetreiro, type EventoLetreiro } from "./letreiro";

// Admin → Letreiro da TV: avisos que passam na faixa de baixo da TV Box.
// Eventos cadastrados entram sozinhos; o crédito da Core Solution é fixo.
export function LetreiroAdmin({ cfg, eventos, hoje }: { cfg: ConfigLetreiro; eventos: EventoLetreiro[]; hoje: string }) {
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [texto, setTexto] = useState(cfg.avisos.join("\n"));
  const [ligado, setLigado] = useState(cfg.ligado);
  const [salvo, setSalvo] = useState(false);
  const previa = itensDoLetreiro({ ligado, avisos: texto.split("\n").map((l) => l.trim()).filter(Boolean) }, eventos, hoje);
  return (
    <form
      action={(fd) =>
        start(async () => {
          setSalvo(false);
          const r = await salvarLetreiroAction(undefined, fd);
          setErro(r?.erro ?? null);
          setSalvo(!r?.erro);
        })
      }
    >
      <p className="text-sm text-neutral-500">
        Faixa que passa embaixo da TV Box, sem cobrir a aula. Um aviso por linha (até {AVISOS_MAX}, {AVISO_MAX} letras cada). Os eventos
        cadastrados com data daqui para frente entram sozinhos no começo. A TV pega a mudança em até 1 minuto.
      </p>
      <label className="mt-3 flex min-h-11 items-center gap-2 text-sm text-neutral-300">
        <input type="checkbox" name="ligado" checked={ligado} onChange={(e) => setLigado(e.target.checked)} className="h-5 w-5 accent-brand" />
        Letreiro ligado na TV
      </label>
      <label className="mt-2 flex flex-col gap-1 text-xs text-neutral-500">
        Avisos
        <textarea
          name="avisos"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setSalvo(false);
          }}
          rows={6}
          placeholder={"Ex.: Sábado 22/11 · Simulado · inscrições no Clube\nTraga um amigo: aula experimental grátis"}
          className="field w-full font-mono text-sm"
        />
      </label>
      <p className="mt-2 text-xs text-neutral-500">
        Sempre no fim de cada volta: <span className="text-neutral-400">{CREDITO}</span>
      </p>
      <div className="mt-3 rounded-lg border border-mod-linha bg-black px-3 py-2 text-xs text-neutral-300" data-previa-letreiro>
        <span className="mr-2 font-semibold uppercase tracking-widest text-brand">Prévia</span>
        {previa.length ? previa.join("   •   ") : "letreiro desligado: a faixa some da TV"}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button disabled={pending} className="btn btn-brand min-h-11 disabled:opacity-60">
          {pending ? "Salvando..." : "Salvar letreiro"}
        </button>
        <a href="/tvbox" target="_blank" rel="noreferrer" className="text-xs text-neutral-500 underline hover:text-neutral-300">
          ver a TV
        </a>
        {salvo && !pending && <span className="text-xs text-brand">Salvo.</span>}
      </div>
      {erro && <p className="mt-2 text-sm text-red-400">{erro}</p>}
    </form>
  );
}
