import Link from "next/link";
import type { Atleta } from "@/lib/db";
import { dataBR, diasParaVencer, situacaoPlano, type Situacao } from "@/lib/acesso";
import { mensagemAtraso, mensagemCobranca, planoPorId, whatsappDaAluna } from "@/lib/investimento";

// Gestão dos planos no topo do admin: quem está em atraso (sempre visível),
// quem vence em 7 dias, quem pediu e espera liberar, e quem está pausada.
// Tudo manual por enquanto: o botão abre o WhatsApp da aluna com a mensagem.

const GRUPOS: { sit: Situacao; titulo: string; vazio?: string; cor: string }[] = [
  { sit: "vencido", titulo: "Em atraso", vazio: "Nenhuma aluna em atraso.", cor: "border-red-500/50" },
  { sit: "vence_logo", titulo: "Vencem em até 7 dias", cor: "border-amber-500/40" },
  { sit: "aguardando", titulo: "Escolheram o plano e esperam liberar", cor: "border-indigo-400/50" },
  { sit: "pausado", titulo: "Acesso pausado", cor: "border-gray-700" },
];

export function PainelPlanos({ alunas, hoje }: { alunas: Atleta[]; hoje: string }) {
  const comSit = alunas.map((a) => ({ a, sit: situacaoPlano(a, hoje) }));
  return (
    <section id="planos" className="mt-8 scroll-mt-6">
      <h2 className="mb-3 font-nacelle text-lg font-semibold text-indigo-400">
        Planos das alunas
        <span className="ml-2 text-sm font-normal text-gray-500">
          {comSit.filter((x) => x.sit === "ativo" || x.sit === "vence_logo").length} com plano ativo · {comSit.filter((x) => x.sit === "gratuito").length} no gratuito
        </span>
      </h2>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {GRUPOS.map((g) => {
          const lista = comSit.filter((x) => x.sit === g.sit);
          if (!lista.length && !g.vazio) return null;
          return (
            <div key={g.sit} className={`rounded-2xl border ${g.cor} p-4`}>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
                {g.titulo} <span className="text-gray-600">· {lista.length}</span>
              </p>
              {!lista.length ? (
                <p className="mt-2 text-sm text-gray-500">{g.vazio}</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {lista.map(({ a }) => {
                    const ativo = planoPorId(a.plano_ativo);
                    const pedido = planoPorId(a.plano_escolhido);
                    const d = a.plano_validade ? diasParaVencer(a.plano_validade, hoje) : null;
                    const zap =
                      ativo && g.sit === "vencido"
                        ? whatsappDaAluna(a.whatsapp, mensagemAtraso(a.nome, ativo, a.plano_validade))
                        : ativo && g.sit === "vence_logo"
                          ? whatsappDaAluna(a.whatsapp, mensagemCobranca(a.nome, ativo, a.plano_validade))
                          : null;
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-900/60 px-3 py-2">
                        <Link href={`/clube/app/admin/alunas/${a.id}#plano`} className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-gray-100">{a.nome}</span>
                          <span className="block truncate text-[11px] text-gray-500">
                            {g.sit === "aguardando"
                              ? `Pediu: ${pedido?.nome}`
                              : `${ativo?.nome ?? ""}${a.plano_validade ? ` · ${d! < 0 ? `venceu ${dataBR(a.plano_validade)}` : `até ${dataBR(a.plano_validade)}`}` : ""}`}
                          </span>
                        </Link>
                        {zap ? (
                          <a href={zap} target="_blank" rel="noopener noreferrer" className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-semibold ${g.sit === "vencido" ? "border-red-500/50 text-red-300" : "border-amber-500/40 text-amber-200"}`}>
                            {g.sit === "vencido" ? "Avisar atraso" : "Cobrar"}
                          </a>
                        ) : (
                          <Link href={`/clube/app/admin/alunas/${a.id}#plano`} className="shrink-0 rounded-lg border border-gray-700 px-2 py-1 text-[11px] font-semibold text-gray-300">
                            {g.sit === "aguardando" ? "Liberar" : "Abrir"}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
