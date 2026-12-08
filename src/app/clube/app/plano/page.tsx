import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { planoDaAluna, planoEmHtml } from "@/lib/planos";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";

export const dynamic = "force-dynamic";

const dataBr = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", timeZone: "America/Sao_Paulo" });

export default async function MeuPlanoPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Meu plano" />;
  const plano = await planoDaAluna(user.id);
  const temConteudo = !!plano?.conteudo.trim();

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Só seu</p>
      <h1 className="display mt-1 text-4xl text-white">Meu plano</h1>

      {temConteudo ? (
        <>
          <p className="mt-1 mb-6 text-sm text-neutral-500">
            Atualizado em {dataBr(plano!.atualizado_em)} pela equipe EVIVA.
          </p>
          <article
            className="prose-vc rounded-2xl border border-line bg-panel p-5 [&>:first-child]:mt-0"
            // HTML gerado do Markdown sem HTML cru (ver lib/planos.ts)
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{ __html: planoEmHtml(plano!.conteudo) }}
          />
        </>
      ) : (
        <div className="mt-6 rounded-2xl border border-line bg-panel p-6">
          <p className="font-nacelle text-2xl font-semibold text-gray-100">Seu plano está sendo preparado</p>
          <p className="mt-2 text-indigo-200/65">
            A Lu e a Karla montam o seu plano a partir da sua ficha de saúde e
            do seu objetivo. Assim que ele estiver pronto, aparece aqui.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/parq" className="btn-brand">Preencher minha ficha (PARQ)</Link>
            <Link href="/clube/app/treinar/aula" className="btn-ghost">Ver o treino do dia</Link>
          </div>
        </div>
      )}
    </div>
  );
}
