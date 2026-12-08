// Link do email: cria a senha nova e já entra no Clube (lib/recuperar-senha.ts).
import Link from "next/link";
import { SenhaNova } from "@/components/clube/RecuperarSenha";
import { TopoClube } from "@/components/clube/TopoClube";
import { tokenValido } from "@/lib/recuperar-senha-actions";

export const dynamic = "force-dynamic";

export default async function RedefinirPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const valido = t ? await tokenValido(t) : false;
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <TopoClube />
      <h1 className="display text-3xl text-white">Senha nova</h1>
      {valido ? (
        <>
          <p className="mt-2 mb-8 text-neutral-400">Escolha a senha nova do seu acesso ao Clube.</p>
          <SenhaNova token={t} />
        </>
      ) : (
        <div className="mt-6 rounded-xl border border-line bg-panel p-4 text-sm text-neutral-300">
          <p>Esse link venceu ou já foi usado. Os links valem por 1 hora e servem uma vez só.</p>
          <Link href="/clube/esqueci" className="btn-brand mt-4 flex justify-center">
            Pedir um link novo
          </Link>
        </div>
      )}
    </main>
  );
}
