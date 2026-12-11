"use client";

// Ficha da aluna → Plano e acesso. Tudo manual por enquanto: liberar plano
// com validade, renovar, pausar/retomar, voltar ao gratuito, cobrar e avisar
// atraso pelo WhatsApp da aluna (o botão abre a conversa com a mensagem pronta).

import { useState, useTransition } from "react";
import { liberarPlanoAction, pausarAcessoAction, renovarPlanoAction, voltarAoGratuitoAction } from "@/lib/actions-plano";
import { MODALIDADES_AVULSAS, idDoPacote, mensagemAtraso, mensagemCobranca, modalidadesDoPlano, planoPorId, reais, whatsappDaAluna } from "@/lib/investimento";
import { ROTULO_SITUACAO, dataBR, diasParaVencer, situacaoPlano, somarDiasISO, type Situacao } from "@/lib/acesso";
import type { EventoPlano } from "@/lib/assinatura";

type Aluna = {
  id: string;
  nome: string;
  whatsapp: string;
  plano_escolhido: string | null;
  plano_ativo: string | null;
  plano_validade: string | null;
  plano_pausado: boolean;
};

const COR: Record<Situacao, string> = {
  gratuito: "bg-gray-800 text-gray-300",
  aguardando: "bg-amber-500/15 text-amber-200",
  ativo: "bg-verde/20 text-verde-claro",
  vence_logo: "bg-amber-500/15 text-amber-200",
  vencido: "bg-red-500/15 text-red-300",
  pausado: "bg-gray-700 text-gray-200",
};

const ACAO: Record<string, string> = { liberar: "Plano liberado", renovar: "Renovado", pausar: "Acesso pausado", retomar: "Acesso retomado", gratuito: "Voltou ao gratuito" };

export function AcessoAluna({ aluna, hoje, historico }: { aluna: Aluna; hoje: string; historico: EventoPlano[] }) {
  const sit = situacaoPlano(aluna, hoje);
  const ativo = planoPorId(aluna.plano_ativo);
  const pedido = planoPorId(aluna.plano_escolhido);
  const [marcadas, setMarcadas] = useState<string[]>(modalidadesDoPlano(aluna.plano_ativo ?? aluna.plano_escolhido));
  const plano = idDoPacote(marcadas);
  const alternar = (id: string) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const [validade, setValidade] = useState(aluna.plano_validade && aluna.plano_validade >= hoje ? aluna.plano_validade : somarDiasISO(hoje, 30));
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const [pend, iniciar] = useTransition();

  const rodar = (f: () => Promise<{ erro?: string }>, ok: string) => {
    setErro("");
    setMsg("");
    iniciar(async () => {
      const r = await f();
      if (r.erro) setErro(r.erro);
      else setMsg(ok);
    });
  };

  const dias = aluna.plano_validade ? diasParaVencer(aluna.plano_validade, hoje) : null;
  const zapCobrar = ativo ? whatsappDaAluna(aluna.whatsapp, mensagemCobranca(aluna.nome, ativo, aluna.plano_validade)) : null;
  const zapAtraso = ativo ? whatsappDaAluna(aluna.whatsapp, mensagemAtraso(aluna.nome, ativo, aluna.plano_validade)) : null;

  return (
    <section className="@container rounded-2xl border border-gray-800 p-5" id="plano">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-nacelle text-lg font-semibold text-indigo-400">Plano e acesso</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COR[sit]}`}>{ROTULO_SITUACAO[sit]}</span>
      </div>

      <p className="mt-2 text-sm text-gray-300">
        {ativo ? (
          <>
            <span className="font-semibold text-gray-100">{ativo.nome}</span> · {reais(ativo.preco)}/mês
            {aluna.plano_validade && (
              <>
                {" · "}
                {dias! < 0 ? `venceu em ${dataBR(aluna.plano_validade)} (${-dias!} ${-dias! === 1 ? "dia" : "dias"} em atraso)` : dias === 0 ? "vence hoje" : `vale até ${dataBR(aluna.plano_validade)} (${dias} ${dias === 1 ? "dia" : "dias"})`}
              </>
            )}
          </>
        ) : (
          <>Gratuito: só "Cuide da sua árvore".{pedido && <> Ela escolheu o <span className="font-semibold text-gray-100">{pedido.nome}</span> ({reais(pedido.preco)}/mês).</>}</>
        )}
      </p>

      {/* liberar / trocar plano */}
      <div className="mt-4 grid gap-2 @lg:grid-cols-[1fr_auto_auto] @lg:items-end">
        <div className="text-xs text-gray-500" data-escolha-plano>
          Treinos do plano
          <div className="mt-1 flex flex-wrap gap-1.5">
            {MODALIDADES_AVULSAS.map((p) => {
              const sel = marcadas.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => alternar(p.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${sel ? "border-indigo-400 bg-indigo-500/20 text-indigo-100" : "border-gray-700 text-gray-400 hover:border-gray-500"}`}
                >
                  {p.nome}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-gray-400">
            {planoPorId(plano) ? `${planoPorId(plano)!.nome} · ${reais(planoPorId(plano)!.preco)}/mês` : "Marque um ou mais treinos."}
          </p>
        </div>
        <label className="text-xs text-gray-500">
          Válido até
          <input type="date" value={validade} min={hoje} onChange={(e) => setValidade(e.target.value)} className="field mt-1 w-full" />
        </label>
        <button
          type="button"
          disabled={pend || !plano || !validade}
          onClick={() => rodar(() => liberarPlanoAction(aluna.id, plano, validade), "Plano liberado. Ela já tem acesso.")}
          className="btn btn-brand btn-sm h-11 disabled:opacity-50"
        >
          {ativo ? "Salvar plano" : "Liberar acesso"}
        </button>
      </div>

      {ativo && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={pend} onClick={() => rodar(() => renovarPlanoAction(aluna.id, 30), "Renovado por mais 30 dias.")} className="btn btn-ghost btn-sm">
            Renovar +30 dias
          </button>
          <button
            type="button"
            disabled={pend}
            onClick={() => rodar(() => pausarAcessoAction(aluna.id, !aluna.plano_pausado), aluna.plano_pausado ? "Acesso retomado." : "Acesso pausado.")}
            className="btn btn-ghost btn-sm"
          >
            {aluna.plano_pausado ? "Retomar acesso" : "Pausar acesso"}
          </button>
          <button
            type="button"
            disabled={pend}
            onClick={() => {
              if (window.confirm(`Voltar ${aluna.nome.split(" ")[0]} para o gratuito? O plano e a validade saem.`)) rodar(() => voltarAoGratuitoAction(aluna.id), "Voltou ao gratuito.");
            }}
            className="btn btn-ghost btn-sm"
          >
            Voltar ao gratuito
          </button>
        </div>
      )}

      {ativo && (
        <div className="mt-3 flex flex-wrap gap-2">
          {zapCobrar && (
            <a href={zapCobrar} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              Cobrar no WhatsApp
            </a>
          )}
          {zapAtraso && sit === "vencido" && (
            <a href={zapAtraso} target="_blank" rel="noopener noreferrer" className="btn btn-sm border border-red-500/50 text-red-300">
              Avisar atraso no WhatsApp
            </a>
          )}
          {!zapCobrar && <p className="text-xs text-gray-500">Sem WhatsApp no cadastro dela.</p>}
        </div>
      )}

      {erro && <p className="mt-3 text-sm text-red-300">{erro}</p>}
      {msg && <p className="mt-3 text-sm text-verde">{msg}</p>}

      {historico.length > 0 && (
        <div className="mt-4 border-t border-gray-800 pt-3">
          <p className="text-[11px] uppercase tracking-widest text-gray-500">Histórico</p>
          <ul className="mt-1 space-y-0.5 text-xs text-gray-400">
            {historico.map((h, i) => (
              <li key={i}>
                {new Date(h.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {ACAO[h.acao] ?? h.acao}
                {h.plano ? ` · ${planoPorId(h.plano)?.nome ?? h.plano}` : ""}
                {h.validade ? ` até ${dataBR(h.validade)}` : ""}
                {h.origem === "pagamento" ? " · pagamento automático" : h.por ? ` · ${h.por.split("@")[0]}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
