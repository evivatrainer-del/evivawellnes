import Link from "next/link";
import Image from "next/image";
import { FormularioParq } from "@/components/tpl/FormularioParq";
import { usuarioAtual } from "@/lib/auth";

// Link enviado pela régua "parq_pendente" do CorePV via WhatsApp, ex:
// /parq?matricula=002301&nome=Vinicius&telefone=5562982220455
//
// Quem chega logado no Clube assina com a conta (nivel_prova "clube", prova de
// identidade mais forte); quem chega pelo link direto assina declarando CPF.
export default async function ParqPage({
  searchParams,
}: {
  searchParams: Promise<{ matricula?: string; nome?: string; telefone?: string }>;
}) {
  const { matricula = "", nome = "", telefone = "" } = await searchParams;
  const user = await usuarioAtual();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      {/* logada no Clube, o logo volta para o Clube dela; sem conta, para o site */}
      <Link href={user ? "/clube/app" : "/"} className="mb-8 flex items-center gap-3">
        <Image src="/logo.png" alt="EVIVA" width={600} height={212} className="h-10 w-auto" />
      </Link>
      <h1 className="display text-3xl text-white">Sua ficha de saúde (PARQ)</h1>
      <p className="mt-2 mb-8 text-neutral-400">
        7 perguntas rápidas de prontidão para treino, e no fim sua assinatura —
        é rapidinho e é importante para sua segurança.
      </p>
      <FormularioParq
        matricula={matricula}
        nomeInicial={nome || user?.nome || ""}
        telefoneInicial={telefone || user?.whatsapp || ""}
        logado={!!user}
      />
    </main>
  );
}
