"use client";

// Escolha do plano: a aluna marca um ou mais treinos (caixas de marcar) →
// "Aceitar este plano" grava a escolha → aparece o botão do WhatsApp da Lu
// com a mensagem pronta. Marcar as quatro = Plano completo (metade do preço);
// quando a soma passa do completo, a tela mostra e oferece a troca.
// O botão do WhatsApp é um <a> de verdade (gesto direto), senão o navegador
// do Instagram bloqueia.

import { useState, useTransition } from "react";
import { escolherPlanoInvestimento } from "@/lib/actions-jornada";
import { MODALIDADES_AVULSAS, PLANOS_INVESTIMENTO, PRECO_COMPLETO, idDoPacote, linkPagamento, modalidadesDoPlano, planoPorId, reais, somaAvulsas } from "@/lib/investimento";

function Caixa({ marcada }: { marcada: boolean }) {
  return (
    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${marcada ? "border-indigo-300 bg-indigo-400/30" : "border-gray-600"}`} aria-hidden="true">
      {marcada && (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-indigo-100" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      )}
    </span>
  );
}

export function EscolherInvestimento({ nome, escolhido }: { nome: string; escolhido: string | null }) {
  const [marcadas, setMarcadas] = useState<string[]>(modalidadesDoPlano(escolhido));
  const [aceito, setAceito] = useState<string | null>(planoPorId(escolhido) ? escolhido : null);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();

  const id = idDoPacote(marcadas);
  const plano = planoPorId(id);
  const planoAceito = planoPorId(aceito);
  const confirmado = !!planoAceito && aceito === id;
  const todas = marcadas.length === MODALIDADES_AVULSAS.length;
  const soma = somaAvulsas(marcadas);
  const completoCompensa = !todas && marcadas.length > 1 && soma >= PRECO_COMPLETO;

  const alternar = (pid: string) => {
    if (pid === "completo") setMarcadas(todas ? [] : MODALIDADES_AVULSAS.map((p) => p.id));
    else setMarcadas((m) => (m.includes(pid) ? m.filter((x) => x !== pid) : [...m, pid]));
  };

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
      <p className="text-xs text-neutral-400">Pode marcar mais de um treino.</p>
      <ul className="flex flex-col gap-2.5" aria-label="Planos EVIVA">
        {PLANOS_INVESTIMENTO.map((p) => {
          const sel = p.id === "completo" ? todas : marcadas.includes(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={sel}
                data-plano={p.id}
                onClick={() => alternar(p.id)}
                className={`relative flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  sel ? "border-indigo-400 bg-indigo-500/15" : p.destaque ? "border-indigo-400/40 bg-panel" : "border-line bg-panel hover:border-gray-600"
                }`}
              >
                <Caixa marcada={sel} />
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
        <div className="rounded-2xl border border-line bg-panel p-4" data-resumo-plano>
          <p className="text-sm text-neutral-300">
            Você escolheu o <span className="font-semibold text-gray-100">{plano.nome}</span> por{" "}
            <span className="font-semibold text-gray-100">{reais(plano.preco)} por mês</span>.
          </p>
          {completoCompensa && (
            <div className="mt-3 rounded-xl border border-verde/40 bg-verde/10 p-3">
              <p className="text-sm text-neutral-200">
                Com o <span className="font-semibold">Plano completo</span> você leva os quatro treinos por {reais(PRECO_COMPLETO)} por mês
                {soma > PRECO_COMPLETO ? `, ${reais(soma - PRECO_COMPLETO)} a menos do que estes juntos` : ""}.
              </p>
              <button type="button" onClick={() => alternar("completo")} className="mt-2 text-sm font-semibold text-verde-claro underline underline-offset-4">
                Trocar para o Plano completo
              </button>
            </div>
          )}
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
          <p className="mt-2 text-center text-[11px] text-neutral-500">Quer mudar? Marque ou desmarque os treinos acima.</p>
        </div>
      )}
    </div>
  );
}
