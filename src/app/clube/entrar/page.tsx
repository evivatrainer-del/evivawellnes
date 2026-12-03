import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { instagramLink, temWhatsapp, whatsappLink } from "@/lib/config";
import { LoginForm } from "@/components/clube/AuthForms";

export default async function EntrarPage() {
  const user = await usuarioAtual();
  if (user) redirect("/clube/app");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <Link href="/clube" className="mb-8 flex items-center gap-3">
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
      {/* Sem recuperação por email ainda — quem esquece destrava com a
          equipe, que gera uma senha temporária pelo admin */}
      <p className="mt-2 text-center text-sm text-neutral-500">
        Esqueceu a senha?{" "}
        <a
          href={
            temWhatsapp()
              ? whatsappLink("Oi, EVIVA! Esqueci minha senha do Clube, pode me ajudar a entrar?")
              : instagramLink
          }
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand hover:underline"
        >
          {temWhatsapp() ? "Chame a gente no WhatsApp" : "Chame a gente no Instagram"}
        </a>
      </p>
    </main>
  );
}
