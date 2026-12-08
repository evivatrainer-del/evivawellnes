import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { LoginForm } from "@/components/clube/AuthForms";

export default async function EntrarPage() {
  const user = await usuarioAtual();
  if (user) redirect("/clube/app");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <Image src="/logo.png" alt="EVIVA" width={600} height={212} className="h-9 w-auto" />
        <span className="display text-xl text-white">
          Clube <span className="text-brand">EVIVA</span>
        </span>
      </Link>
      <h1 className="display text-3xl text-white">Que bom te ver</h1>
      <p className="mt-2 mb-8 text-neutral-400">Entre e veja o treino de hoje.</p>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-neutral-500">
        Ainda não é do Clube?{" "}
        <Link href="/clube/cadastro" className="text-brand hover:underline">
          Criar conta
        </Link>
      </p>
      {/* esqueci a senha: link por email (lib/recuperar-senha.ts); sem o
          Gmail configurado, a própria página oferece o WhatsApp da Lu */}
      <p className="mt-2 text-center text-sm text-neutral-500">
        Esqueceu a senha?{" "}
        <Link href="/clube/esqueci" className="text-brand hover:underline">
          Criar uma nova
        </Link>
      </p>
    </main>
  );
}
