import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { listarVideos } from "@/lib/jornada";
import { ehEquipe } from "@/lib/equipe";
import { RepertorioVideos } from "@/components/clube/RepertorioVideos";

export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ehEquipe(user)) redirect("/clube/app");
  const videos = await listarVideos();
  return (
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/clube/app/admin/alunas" className="text-sm text-gray-500 hover:text-gray-300">&larr; Alunas</Link>
        <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100">Repertório de vídeos</h1>
        <p className="mt-1 mb-5 text-sm text-gray-500">
          Aulas e exercícios do YouTube que vocês usam nos treinos. Cadastre uma vez e escolha com um toque na hora de montar o treino de cada aluna.
        </p>
        <RepertorioVideos videos={videos} />
      </div>
    </div>
  );
}
