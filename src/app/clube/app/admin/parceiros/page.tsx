import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { ADMIN_EMAILS } from "@/lib/config";
import { listarParceiros } from "@/lib/parceiros-db";
import { GerenciarParceiros } from "@/components/clube/GerenciarParceiros";
import { LetreiroParceiros } from "@/components/LetreiroParceiros";

export const dynamic = "force-dynamic";

export default async function ParceirosPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ADMIN_EMAILS.includes(user.email)) redirect("/clube/app");
  const parceiros = await listarParceiros(false);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/clube/app/admin" className="text-sm text-gray-500 hover:text-gray-300">&larr; Admin</Link>
      <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100">Parceiros</h1>
      <p className="mt-1 mb-5 text-sm text-gray-500">
        As logos passam como letreiro no Início do Clube (abaixo da árvore) e no rodapé do site. Toda logo aparece em tom neutro e pequena,
        para não poluir. Prefira PNG com fundo transparente.
      </p>
      <div className="mb-6 rounded-2xl border border-gray-800 py-4">
        <LetreiroParceiros iniciais={parceiros.filter((p) => p.ativo)} titulo="Como está aparecendo" />
      </div>
      <GerenciarParceiros parceiros={parceiros} />
    </div>
  );
}
