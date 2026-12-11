import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { EscolherInvestimento } from "@/components/clube/EscolherInvestimento";
import { dataBR, planoAtivo, planoVencido } from "@/lib/acesso";
import { planoPorId } from "@/lib/investimento";

export const dynamic = "force-dynamic";

export default async function InvestimentoPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Investimento</p>
        <h1 className="display mt-1 text-4xl text-white">Planos EVIVA</h1>
        <p className="mt-2 text-sm text-indigo-200/75">
          Escolha um ou mais treinos, do jeito que cabe no seu momento. Depois de aceitar, você chama a Lu no WhatsApp para combinar o pagamento.
        </p>
      </div>
      {planoAtivo(user) ? (
        <div className="rounded-2xl border border-verde/50 bg-verde/10 p-4 text-sm text-neutral-200">
          <p className="text-xs font-semibold uppercase tracking-widest text-verde-claro">Seu plano está ativo</p>
          <p className="mt-1 font-semibold text-gray-100">{planoAtivo(user)!.nome}</p>
          {user.plano_validade && <p className="mt-0.5 text-neutral-400">Válido até {dataBR(user.plano_validade)}.</p>}
        </div>
      ) : planoVencido(user) ? (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-neutral-200">
          <p className="font-semibold text-gray-100">Seu {planoPorId(user.plano_ativo)?.nome} venceu em {dataBR(user.plano_validade!)}.</p>
          <p className="mt-1 text-neutral-400">Escolha o plano abaixo e chame a Lu para renovar.</p>
        </div>
      ) : user.plano_pausado && planoPorId(user.plano_ativo) ? (
        <div className="rounded-2xl border border-line bg-panel p-4 text-sm text-neutral-300">Seu acesso está pausado. Fale com a Lu no WhatsApp para retomar.</div>
      ) : null}
      <EscolherInvestimento nome={user.nome} escolhido={user.plano_escolhido ?? null} />
    </div>
  );
}
