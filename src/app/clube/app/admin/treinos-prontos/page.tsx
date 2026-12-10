import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { listarVideos } from "@/lib/jornada";
import { ehEquipe } from "@/lib/equipe";
import { listarTreinosProntos } from "@/lib/treinos-prontos-db";
import { TreinosProntos } from "@/components/clube/TreinosProntos";

export const dynamic = "force-dynamic";

export default async function TreinosProntosPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ehEquipe(user)) redirect("/clube/app");
  const [modelos, videos] = await Promise.all([listarTreinosProntos(), listarVideos()]);
  return (
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/clube/app/admin" className="text-sm text-gray-500 hover:text-gray-300">&larr; Admin</Link>
        <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100">Treinos prontos</h1>
        <p className="mt-1 mb-5 text-sm text-gray-500">
          O planejamento por modalidade, nível e semana. Fica salvo aqui e, na ficha de cada aluna, em &ldquo;Mandar treino&rdquo;, um toque
          em &ldquo;Usar um treino pronto&rdquo; preenche tudo para enviar.
        </p>
        <TreinosProntos modelos={modelos} videos={videos} />
      </div>
    </div>
  );
}
