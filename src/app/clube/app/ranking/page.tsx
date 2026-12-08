import { desafioAtivo, rankingAtletas, rankingSelecoes } from "@/lib/db";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";
import { usuarioAtual } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function Posicao({ n }: { n: number }) {
  return (
    <span
      className={`display w-8 shrink-0 text-2xl ${
        n === 1 ? "text-brand" : n <= 3 ? "text-white" : "text-neutral-600"
      }`}
    >
      {n}
    </span>
  );
}

export default async function RankingPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Ranking" />;
  const desafio = await desafioAtivo();
  const selecoes = desafio ? await rankingSelecoes(desafio.id) : [];
  const atletas = desafio ? await rankingAtletas(desafio.id) : [];

  return (
    <div>
      <h1 className="display text-3xl text-white">Ranking</h1>
      <p className="mt-2 mb-6 text-neutral-400">
        {desafio ? desafio.nome : "Nenhum desafio ativo agora."}
      </p>

      <h2 className="display mb-3 text-xl text-brand">Equipes</h2>
      {selecoes.length === 0 ? (
        <p className="rounded border border-line bg-panel p-4 text-sm text-neutral-400">
          Nenhuma equipe formada ainda. Seja a primeira capitã.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {selecoes.map((s, i) => (
            <li
              key={s.id}
              className="flex items-center gap-3 rounded border border-line bg-panel px-4 py-3"
            >
              <Posicao n={i + 1} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{s.nome}</p>
                <p className="text-xs text-neutral-500">
                  {s.atletas} {s.atletas === 1 ? "aluna" : "alunas"} · {s.checkins}{" "}
                  treinos
                </p>
              </div>
              <span className="display text-xl text-white">{s.pontos}</span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="display mb-3 mt-10 text-xl text-brand">Alunas</h2>
      {atletas.length === 0 ? (
        <p className="rounded border border-line bg-panel p-4 text-sm text-neutral-400">
          Ninguém pontuou ainda. O primeiro check-in do desafio pode ser o seu.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {atletas.map((a, i) => (
            <li
              key={a.id}
              className="flex items-center gap-3 rounded border border-line bg-panel px-4 py-3"
            >
              <Posicao n={i + 1} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{a.nome}</p>
                <p className="text-xs text-neutral-500">
                  {a.selecao ?? "Sem equipe"} · {a.checkins} treinos
                </p>
              </div>
              <span className="display text-xl text-white">{a.pontos}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
