import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { ADMIN_EMAILS } from "@/lib/config";
import { listarParq } from "@/lib/db";
import { ParqPainel } from "@/components/clube/ParqPainel";

// Página própria (não inline no admin principal) -- com a régua mandando
// para base toda, isso pode chegar a centenas de respostas; separado
// mantém o dashboard principal leve.
export const dynamic = "force-dynamic";

export default async function ParqAdminPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ADMIN_EMAILS.includes(user.email)) redirect("/clube/app");

  const parqs = await listarParq(1000);

  return (
    <div>
      <Link href="/clube/app/admin" className="text-sm text-gray-500 transition hover:text-gray-300">
        &larr; Voltar para o admin
      </Link>
      <h1 className="mt-2 font-nacelle text-2xl font-semibold text-gray-100">PARQ</h1>
      <p className="mt-1 text-sm text-gray-500">
        {parqs.length} resposta{parqs.length === 1 ? "" : "s"} no total.
      </p>

      <div className="mt-5">
        {parqs.length === 0 ? (
          <p className="rounded-2xl border border-gray-800 p-5 text-sm text-gray-500">
            Ninguém respondeu ainda. Aparece aqui assim que alguém preencher o link
            que a régua manda pelo WhatsApp.
          </p>
        ) : (
          <ParqPainel parqs={parqs} />
        )}
      </div>
    </div>
  );
}
