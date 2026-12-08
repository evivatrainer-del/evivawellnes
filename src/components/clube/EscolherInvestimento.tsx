"use client";

// Escolha do plano: toca no cartão → "Aceitar este plano" grava a escolha →
// aparece o botão do WhatsApp da Lu com a mensagem pronta. O botão é um <a>
// de verdade (gesto direto), senão o navegador do Instagram bloqueia.

import { useState, useTransition } from "react";
import { escolherPlanoInvestimento } from "@/lib/actions-jornada";
import { PLANOS_INVESTIMENTO, linkPagamento, planoPorId, reais } from "@/lib/investimento";

export function EscolherInvestimento({ nome, escolhido }: { nome: string; escolhido: string | null }) {
  const [selecionado, setSelecionado] = useState<string | null>(escolhido);
  const [aceito, setAceito] = useState<string | null>(escolhido);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  const plano = planoPorId(selecionado);
  const planoAceito = planoPorId(aceito);
  const confirmado = !!planoAceito && aceito === selecionado;

  const aceitar = () => {
    if (!plano) return;
    setErro("");
    iniciar(async () => {
      const r = await escolherPlanoInvestimento(plano.id);
      if (r.erro) setErro(r.erro);
      else setAceito(plano.id);
    });
  };

  return (
    <div className="flex flex-col gap-3 pb-4">
      <ul className="flex flex-col gap-2.5" role="radiogroup" aria-label="Planos EVIVA">
        {PLANOS_INVESTIMENTO.map((p) => {
          const sel = selecionado === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                role="radio"
                aria-checked={sel}
                onClick={() => setSelecionado(p.id)}
                className={`relative flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  sel ? "border-indigo-400 bg-indigo-500/15" : p.destaque ? "border-indigo-400/40 bg-panel" : "border-line bg-panel hover:border-gray-600"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${sel ? "border-indigo-300" : "border-gray-600"}`}
                  aria-hidden="true"
                >
                  {sel && <span className="h-2.5 w-2.5 rounded-full bg-indigo-300" />}
                </span>
                <span className="min-w-0 flex-1">
                  {p.destaque && (
                    <span className="mb-1 inline-block rounded-full bg-verde/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-verde-claro">
                      Metade do preço
                    </span>
                  )}
                  <span className="block font-semibold text-gray-100">{p.nome}</span>
                  <span className="block text-xs text-neutral-400">{p.frequencia}</span>
                  {p.inclui && <span className="mt-0.5 block text-xs text-indigo-200/75">{p.inclui}</span>}
                </span>
                <span className="shrink-0 text-right">
                  {p.de && <span className="block text-xs text-neutral-500 line-through">{reais(p.de)}</span>}
                  <span className="block font-semibold tabular-nums text-gray-100">{reais(p.preco)}</span>
                  <span className="block text-[10px] text-neutral-500">por mês</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {erro && <p className="text-sm text-red-300">{erro}</p>}

      {plano && !confirmado && (
        <div className="rounded-2xl border border-line bg-panel p-4">
          <p className="text-sm text-neutral-300">
            Você escolheu o <span className="font-semibold text-gray-100">{plano.nome}</span> por{" "}
            <span className="font-semibold text-gray-100">{reais(plano.preco)} por mês</span>.
          </p>
          <button type="button" onClick={aceitar} disabled={salvando} className="btn-brand mt-3 w-full disabled:opacity-60">
            {salvando ? "Salvando…" : "Aceitar este plano"}
          </button>
        </div>
      )}

      {confirmado && planoAceito && (
        <div className="rounded-2xl border border-verde/50 bg-verde/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-verde-claro">Plano escolhido</p>
          <p className="mt-1 font-semibold text-gray-100">
            {planoAceito.nome} · {reais(planoAceito.preco)} por mês
          </p>
          <p className="mt-1 text-sm text-neutral-300">Agora é só chamar a Lu no WhatsApp para fazer o pagamento.</p>
          <a href={linkPagamento(nome, planoAceito)} target="_blank" rel="noopener noreferrer" className="btn-brand mt-3 w-full">
            Chamar a Lu no WhatsApp
          </a>
          <p className="mt-2 text-center text-[11px] text-neutral-500">Quer trocar? Toque em outro plano acima.</p>
        </div>
      )}
    </div>
  );
}
