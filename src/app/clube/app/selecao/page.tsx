import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { membrosDaSelecao, timePorId } from "@/lib/db";
import {
  CriarSelecaoForm,
  EntrarSelecaoForm,
  CopiarLink,
  PremioForm,
} from "@/components/clube/SelecaoForms";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";

export const dynamic = "force-dynamic";

export default async function SelecaoPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Equipe" />;

  const time = user.team_id ? await timePorId(user.team_id) : null;

  if (!time) {
    return (
      <div>
        <h1 className="display text-3xl text-white">Sua equipe</h1>
        <p className="mt-2 mb-8 text-neutral-400">
          Você ainda está sem equipe. Dois caminhos: crie a sua e vire
          capitã, ou entre numa com o código que uma amiga te mandou.
        </p>
        <div className="rounded border border-line bg-panel p-5">
          <h2 className="display mb-4 text-xl text-brand">Criar minha equipe</h2>
          <CriarSelecaoForm />
        </div>
        <div className="mt-5 rounded border border-line bg-panel p-5">
          <h2 className="display mb-4 text-xl text-white">Fui convidada</h2>
          <EntrarSelecaoForm />
        </div>
      </div>
    );
  }

  const membros = await membrosDaSelecao(time.id);
  const souComandante = time.capitao_id === user.id;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const linkConvite = `${baseUrl}/clube/cadastro?convite=${time.convite}`;
  const zapText = encodeURIComponent(
    `Vem para minha equipe "${time.nome}" no Clube EVIVA! A gente registra cada treino e sobe junto no ranking de constância. Entra por aqui: ${linkConvite}`
  );

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
        {souComandante ? "Você é a capitã" : "Sua equipe"}
      </p>
      <h1 className="display mt-1 text-3xl text-white">{time.nome}</h1>

      <div className="mt-6 rounded border border-brand/40 bg-brand/10 p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-brand">
          Código de convite
        </p>
        <p className="display mt-1 text-4xl tracking-widest text-white">{time.convite}</p>
        <p className="mt-2 text-sm text-neutral-300">
          Mande esse código (ou o link) para as amigas que você quer na equipe.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href={`https://wa.me/?text=${zapText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brand text-xs"
          >
            Convidar pelo WhatsApp
          </a>
          <CopiarLink url={linkConvite} />
        </div>
      </div>

      {/* prêmio da equipe */}
      <div className="mt-5 rounded-2xl bg-gray-800 p-px">
        <div className="rounded-[inherit] bg-gray-950 p-5">
          <p className="text-xs font-medium uppercase tracking-widest text-indigo-400">
            Prêmio da equipe
          </p>
          {time.premio ? (
            <p className="mt-2 font-nacelle text-xl font-semibold text-gray-100">
              {time.premio}
            </p>
          ) : (
            <p className="mt-2 text-sm text-gray-500">
              Ainda sem prêmio definido{souComandante ? " — defina aqui, capitã" : ""}.
            </p>
          )}
          {souComandante && (
            <div className="mt-3">
              <PremioForm premioAtual={time.premio ?? ""} />
            </div>
          )}
        </div>
      </div>

      <h2 className="display mb-3 mt-8 text-xl text-brand">Equipe</h2>
      <ul className="flex flex-col gap-2">
        {membros.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between rounded border border-line bg-panel px-4 py-3"
          >
            <div>
              <p className="font-bold text-white">
                {m.nome}
                {m.id === time.capitao_id && (
                  <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-brand">
                    Capitã
                  </span>
                )}
              </p>
              <p className="text-xs text-neutral-500">
                {m.ja_treina ? "Aluna EVIVA" : "Convidada"}
              </p>
            </div>
            <span className="display text-lg text-white">{m.pontos}</span>
          </li>
        ))}
      </ul>

    </div>
  );
}
