"use client";

// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Admin → Indicações: o que é o presente, como retirar, quantos amigos valem
// um presente, liga/desliga; e quem indicou quem, com o presente a entregar.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { contaPresentes, type ConfigIndicacao } from "./logica";
import type { LinhaAdminIndicacao } from "./db";
import { entregaPresenteAction, salvarConfigIndicacaoAction } from "./actions";

export function IndicacoesAdmin({ cfg, linhas, migracao, ganhosPorUsuario, liberados, presentePadrao, statusLead, botao }: { botao: string; presentePadrao: string; statusLead: Record<string, string>; cfg: ConfigIndicacao; linhas: LinhaAdminIndicacao[]; migracao: boolean; ganhosPorUsuario: Record<string, number> | null; liberados: number }) {
  const router = useRouter();
  const [ligado, setLigado] = useState(cfg.ligado);
  const [presente, setPresente] = useState(cfg.presente);
  const [como, setComo] = useState(cfg.como_retirar);
  const [aCada, setACada] = useState(String(cfg.a_cada));
  const [estoque, setEstoque] = useState(cfg.estoque === null ? "" : String(cfg.estoque));
  const [msg, setMsg] = useState("");
  const tituloStatus = (st: string) => statusLead[st] ?? st;
  const [pend, start] = useTransition();
  const campo = "mt-1 w-full rounded-lg border border-mod-linha bg-black/40 p-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-brand focus:outline-none";

  return (
    <div>
      {!migracao && (
        <p className="mb-3 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
          Falta rodar o SQL do módulo no Supabase (src/modulos/indicacoes/sql/001-indicacoes.sql). Até lá a página de indicação avisa que não está no ar.
        </p>
      )}
      <div className="rounded-xl border border-mod-linha p-3">
        <label className="flex min-h-10 items-center gap-2 text-sm text-neutral-300">
          <input type="checkbox" checked={ligado} onChange={(e) => setLigado(e.target.checked)} className="h-5 w-5 accent-[var(--color-brand)]" />
          Indicações ligadas (botão “Indique uma amiga e ganhe” no Clube)
        </label>
        <label className="mt-2 block text-xs text-neutral-500">
          Presente (o que o aluno ganha)
          <input value={presente} onChange={(e) => setPresente(e.target.value)} maxLength={120} placeholder={`Vazio = aparece "${presentePadrao}"`} className={campo} />
        </label>
        <label className="mt-2 block text-xs text-neutral-500">
          Como retirar
          <input value={como} onChange={(e) => setComo(e.target.value)} maxLength={200} className={campo} />
        </label>
        <label className="mt-2 block text-xs text-neutral-500">
          Amigos por presente
          <input type="number" min={1} max={10} value={aCada} onChange={(e) => setACada(e.target.value)} className={`${campo} !w-24`} />
        </label>
        <label className="mt-2 block text-xs text-neutral-500">
          Limite de brindes (vazio = sem limite)
          <input type="number" min={0} value={estoque} onChange={(e) => setEstoque(e.target.value)} placeholder="sem limite" className={`${campo} !w-32`} data-estoque-admin />
        </label>
        {cfg.estoque !== null && (
          <p className="mt-1 text-xs text-neutral-400">
            {liberados} de {cfg.estoque} brinde(s) já liberado(s) · {Math.max(0, cfg.estoque - liberados) > 0 ? `restam ${Math.max(0, cfg.estoque - liberados)}` : "esgotado"}. Vale para os primeiros a indicar e avisar a amiga.
          </p>
        )}
        <p className="mt-2 text-xs text-neutral-600">Conta só amiga nova (que não estava no CRM nem é aluna) e que a aluna avisou pelo WhatsApp.</p>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            disabled={pend}
            onClick={() =>
              start(async () => {
                const r = await salvarConfigIndicacaoAction({ ligado, presente, como_retirar: como, a_cada: Number(aCada), estoque });
                setMsg(r.erro ?? "Salvo.");
                if (!r.erro) router.refresh();
              })
            }
            className={`${botao} min-h-10 text-sm disabled:opacity-60`}
          >
            {pend ? "Salvando..." : "Salvar"}
          </button>
          <a href="/clube/app/indicar" target="_blank" rel="noreferrer" className="text-xs text-neutral-500 underline hover:text-neutral-300">
            ver a página do aluno
          </a>
          {msg && <span className={`text-xs ${msg === "Salvo." ? "text-brand" : "text-red-400"}`}>{msg}</span>}
        </div>
      </div>

      <p className="mt-5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Quem indicou</p>
      {linhas.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-600">Nenhuma indicação ainda.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {linhas.map((l) => {
            const c = contaPresentes(l.indicacoes, cfg.a_cada, l.entregues, ganhosPorUsuario ? (ganhosPorUsuario[l.user_id] ?? 0) : undefined);
            return (
              <li key={l.user_id} className="rounded-xl border border-mod-linha p-3" data-indicador>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-white">{l.nome}</p>
                  <div className="flex items-center gap-2 text-xs">
                    {c.semEstoque > 0 && <span className="text-neutral-500" title="Liberou depois que o estoque acabou">{c.semEstoque} sem estoque</span>}
                    {c.aRetirar > 0 ? <span className="rounded-full bg-brand/15 px-2 py-0.5 font-semibold text-brand">{c.aRetirar} a entregar</span> : <span className="text-neutral-500">{c.ganhos} ganho(s)</span>}
                    {c.aRetirar > 0 && (
                      <button type="button" disabled={pend} onClick={() => start(async () => { await entregaPresenteAction(l.user_id, 1); router.refresh(); })} className="min-h-9 cursor-pointer rounded-full border border-mod-linha px-3 text-neutral-300 hover:border-brand">
                        Marcar entregue
                      </button>
                    )}
                    {c.entregues > 0 && (
                      <button type="button" disabled={pend} onClick={() => start(async () => { await entregaPresenteAction(l.user_id, -1); router.refresh(); })} className="min-h-9 cursor-pointer text-neutral-600 underline hover:text-neutral-400" title="Desfazer uma entrega">
                        desfazer ({c.entregues})
                      </button>
                    )}
                  </div>
                </div>
                <ul className="mt-2 flex flex-col gap-1 text-xs text-neutral-400">
                  {l.indicacoes.map((i) => (
                    <li key={i.id} className="flex flex-wrap justify-between gap-x-3">
                      <span className="min-w-0">
                        {i.nome} <span className="text-neutral-600">· {i.telefone}</span>
                        {i.sobre && <span className="block text-neutral-500">{i.sobre}</span>}
                      </span>
                      <span className="shrink-0">
                        {!i.valida ? <span className="text-neutral-600">já estava no CRM</span> : i.avisado_em ? <span className="text-brand">avisado</span> : <span className="text-amber-300">não avisou</span>}
                        {i.lead_id && l.leadStatus[i.lead_id] && <span className="ml-2 text-neutral-500">CRM: {tituloStatus(l.leadStatus[i.lead_id])}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
