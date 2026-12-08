import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { EscolherInvestimento } from "@/components/clube/EscolherInvestimento";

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
          Escolha o plano que cabe no seu momento. Depois de aceitar, você chama a Lu no WhatsApp para combinar o pagamento.
        </p>
      </div>
      <EscolherInvestimento nome={user.nome} escolhido={user.plano_escolhido ?? null} />
    </div>
  );
}
