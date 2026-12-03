import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { CadastroForm } from "@/components/clube/AuthForms";

export default async function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ convite?: string }>;
}) {
  const user = await usuarioAtual();
  if (user) redirect("/clube/app");
  const { convite } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <Link href="/clube" className="mb-8 flex items-center gap-3">
        <Image src="/logo.png" alt="EVIVA" width={600} height={212} className="h-9 w-auto" />
        <span className="display text-xl text-white">
          Clube <span className="text-brand">EVIVA</span>
        </span>
      </Link>
      <h1 className="display text-3xl text-white">Bem-vinda ao Clube</h1>
      <p className="mt-2 mb-8 text-neutral-400">
        {convite
          ? "Uma amiga te convidou. Preencha aqui embaixo e você já entra direto na equipe dela."
          : "Crie sua conta, monte sua equipe ou entre numa com o código de convite."}
      </p>
      <CadastroForm convite={convite} />
      <p className="mt-6 text-center text-sm text-neutral-500">
        Já tem conta?{" "}
        <Link href="/clube/entrar" className="text-brand hover:underline">
          Entrar
        </Link>
      </p>
    </main>
  );
}
