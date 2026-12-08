// Esqueci minha senha: pede o link por email (lib/recuperar-senha.ts).
import Link from "next/link";
import { PedirLink } from "@/components/clube/RecuperarSenha";
import { TopoClube } from "@/components/clube/TopoClube";
import { emailLigado } from "@/lib/recuperar-senha";
import { whatsappLu } from "@/lib/investimento";

export const dynamic = "force-dynamic";

export default function EsqueciPage() {
  const ligado = emailLigado();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <TopoClube />
      <h1 className="display text-3xl text-white">Esqueceu a senha?</h1>
      <p className="mt-2 mb-8 text-neutral-400">
        {ligado ? "Digite o email da sua conta e mandamos um link para criar uma senha nova." : "Chame a Lu no WhatsApp que ela libera uma senha nova para você."}
      </p>
      {ligado ? (
        <PedirLink />
      ) : (
        <a href={whatsappLu("Oi, Lu! Esqueci minha senha do Clube EVIVA, pode me ajudar a entrar?")} target="_blank" rel="noopener noreferrer" className="btn-brand flex justify-center">
          Chamar a Lu no WhatsApp
        </a>
      )}
      <p className="mt-6 text-center text-sm text-neutral-500">
        Lembrou?{" "}
        <Link href="/clube/entrar" className="text-brand hover:underline">
          Entrar
        </Link>
        {ligado && (
          <>
            {" · "}
            <a href={whatsappLu("Oi, Lu! Esqueci minha senha do Clube EVIVA e o email não chegou, pode me ajudar?")} target="_blank" rel="noopener noreferrer" className="text-neutral-400 hover:underline">
              Não tenho acesso ao email
            </a>
          </>
        )}
      </p>
    </main>
  );
}
