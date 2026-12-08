import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { hojeBrt, registroDoTreino, treinoPorId, videosPorYoutubeId } from "@/lib/jornada";
import { planoEmHtml } from "@/lib/planos";
import { dataCurta, rotuloModalidade } from "@/lib/treinos-ui";
import { embed, idsNoTexto, semLinksYoutube } from "@/lib/youtube";
import { RegistrarTreino } from "@/components/clube/RegistrarTreino";
import { tipoDaModalidade } from "@/lib/registro";
import { ADMIN_EMAILS } from "@/lib/config";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";

export const dynamic = "force-dynamic";

export default async function TreinoPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Treinos" />;
  const { id } = await params;
  const t = await treinoPorId(id);
  const equipe = ADMIN_EMAILS.includes(user.email) || (user as { coach?: boolean }).coach === true;
  if (!t || (t.user_id !== user.id && !equipe)) notFound();

  // vídeos escolhidos do repertório + links do YouTube colados no texto
  const ids = [...new Set([...t.videos, ...idsNoTexto(t.conteudo)])];
  const info = await videosPorYoutubeId(ids);
  const texto = semLinksYoutube(t.conteudo);
  const registro = t.concluido_em ? await registroDoTreino(t.id) : null;

  return (
    <div>
      <Link href="/clube/app/treinos" className="text-sm text-neutral-500">&larr; Meus treinos</Link>
      <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-indigo-300">
        {dataCurta(t.data)} · {rotuloModalidade(t.modalidade)}
      </p>
      <h1 className="display mt-1 text-4xl text-white">{t.titulo}</h1>

      {texto && (
        <article
          className="prose-vc mt-5 rounded-2xl border border-line bg-panel p-5 [&>:first-child]:mt-0"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: planoEmHtml(texto) }}
        />
      )}

      {ids.length > 0 && (
        <section className="mt-6 flex flex-col gap-4">
          {ids.map((v, i) => (
            <figure key={v}>
              <div className="aspect-video overflow-hidden rounded-2xl border border-line bg-black">
                <iframe
                  src={embed(v)}
                  title={info[v]?.titulo ?? `Vídeo ${i + 1}`}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
              <figcaption className="mt-1.5 text-sm text-neutral-400">{info[v]?.titulo ?? `Vídeo ${i + 1}`}</figcaption>
            </figure>
          ))}
        </section>
      )}

      <div className="mt-8">
        {t.concluido_em ? (
          <div className="rounded-2xl border border-verde/50 bg-verde/10 p-4">
            <p className="font-semibold text-gray-100">Treino feito ✓</p>
            <p className="text-sm text-neutral-400">
              {t.esforco ? `Esforço ${t.esforco}/10. ` : ""}
              {t.comentario ?? ""}
            </p>
            {registro && (
              <Link href={`/clube/app/registrar/${registro.id}`} className="btn-brand mt-3 w-full">
                Ver resultado e compartilhar
              </Link>
            )}
          </div>
        ) : t.user_id === user.id ? (
          <div className="rounded-2xl border border-line bg-panel p-4">
            <p className="mb-3 font-nacelle text-2xl font-semibold text-gray-100">Terminou? Registre</p>
            <RegistrarTreino hoje={hojeBrt()} treinoId={t.id} tipoInicial={tipoDaModalidade(t.modalidade)} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
