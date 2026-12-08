import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import {
  desafioAtivo,
  feedDoDesafio,
  rankingSelecoes,
  comentariosDosCheckins,
  checkinsDoUsuario,
} from "@/lib/db";
import { Curtir, Compartilhar, Comentarios, Excluir } from "@/components/clube/Social";
import { BotaoIndicar } from "@/modulos/indicacoes/BotaoIndicar";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";

export const dynamic = "force-dynamic";

function tempoAtras(iso: string) {
  const data = new Date(iso.includes("T") ? iso : iso.replace(" ", "T") + "Z");
  const min = Math.max(0, Math.floor((Date.now() - data.getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function Avatar({ nome, tamanho = "h-9 w-9 text-sm" }: { nome: string; tamanho?: string }) {
  const iniciais = nome
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={`flex ${tamanho} shrink-0 items-center justify-center rounded-full bg-gray-800 font-nacelle font-semibold text-indigo-300`}
    >
      {iniciais}
    </span>
  );
}

export default async function ComunidadePage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Comunidade" />;

  const desafio = await desafioAtivo();
  const feed = desafio ? await feedDoDesafio(desafio.id, user.id) : [];
  const selecoes = desafio ? await rankingSelecoes(desafio.id) : [];
  const comentarios = await comentariosDosCheckins(feed.map((c) => c.id));
  const meus = desafio ? await checkinsDoUsuario(user.id, desafio.id) : new Set<string>();

  return (
    <div>
      {/* equipes em bolinhas, estilo stories */}
      {selecoes.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-5 flex gap-4 overflow-x-auto border-b border-gray-800 px-4 pb-4">
          {selecoes.map((s, i) => (
            <Link
              key={s.id}
              href="/clube/app/ranking"
              className="flex w-16 shrink-0 flex-col items-center gap-1.5"
            >
              <span className="rounded-full bg-[conic-gradient(from_210deg,#c992a4,#dcb3c0,#9cc5ae,#c992a4)] p-[2.5px]">
                <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-gray-950 bg-gray-900 font-nacelle text-sm font-semibold text-indigo-300">
                  {i + 1}º
                </span>
              </span>
              <span className="w-full truncate text-center text-[11px] text-gray-400">
                {s.nome}
              </span>
            </Link>
          ))}
        </div>
      )}

      <h1 className="display text-4xl text-white">Comunidade</h1>
      <p className="mt-1 mb-4 text-sm text-neutral-400">Os treinos das alunas, com foto. Aplauda, comente, inspire.</p>
      <div className="mb-5 grid grid-cols-3 gap-2">
        <Link href="/clube/app/checkin" className="btn-brand !px-2 text-center !text-xs">Postar foto</Link>
        <Link href="/clube/app/ranking" className="btn-ghost !px-2 text-center !text-xs">Ranking</Link>
        <Link href="/clube/app/selecao" className="btn-ghost !px-2 text-center !text-xs">Minha equipe</Link>
      </div>
      <BotaoIndicar className="mb-5 flex min-h-11 w-full items-center justify-center rounded-xl border border-brand/50 bg-brand/10 text-sm font-semibold text-brand" />

      {desafio && (
        <div className="mb-5 rounded-2xl bg-gray-800 p-px">
          <div className="rounded-[inherit] bg-gray-950 p-4">
            <p className="text-xs font-medium uppercase tracking-widest text-indigo-400">
              Desafio em andamento
            </p>
            <p className="mt-1 font-nacelle text-lg font-semibold text-gray-100">
              {desafio.nome}
            </p>
            <p className="mt-0.5 text-xs text-gray-500">
              Até{" "}
              {new Date(desafio.fim).toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
              })}
            </p>
          </div>
        </div>
      )}

      {feed.length === 0 ? (
        <div className="rounded-2xl bg-gray-800 p-px">
          <div className="rounded-[inherit] bg-gray-950 p-8 text-center">
            <p className="font-nacelle text-2xl font-semibold text-gray-100">
              O feed começa com você
            </p>
            <p className="mt-2 text-indigo-200/65">
              Ninguém registrou treino ainda. Treinou hoje? Então mostra.
            </p>
            <Link href="/clube/app/checkin" className="btn-brand mt-6">
              Registrar meu primeiro treino
            </Link>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-6">
          {feed.map((c) => (
            <li key={c.id} className="overflow-hidden rounded-2xl bg-gray-800 p-px">
              <article className="rounded-[inherit] bg-gray-950">
                {/* cabeçalho estilo insta */}
                <div className="flex items-center gap-3 px-4 py-3">
                  <Avatar nome={c.atleta} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-100">{c.atleta}</p>
                    <p className="truncate text-xs text-gray-500">
                      {c.selecao ?? "Sem equipe"} · {tempoAtras(c.criado_em)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-0.5">
                    <span className="font-nacelle text-lg font-semibold text-indigo-400">
                      +{c.pontos}
                    </span>
                    {meus.has(c.id) && <Excluir checkinId={c.id} />}
                  </div>
                </div>

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.foto} alt={c.titulo} className="aspect-square w-full object-cover" />

                <div className="px-4 py-3">
                  <div className="flex items-center gap-5">
                    <Curtir checkinId={c.id} bumps={c.bumps} euBumpei={c.eu_bumpei} />
                    <Compartilhar foto={c.foto} titulo={c.titulo} />
                    <span
                      className={`ml-auto rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest ${
                        c.tipo === "studio"
                          ? "bg-indigo-500/15 text-indigo-300"
                          : "bg-gray-800 text-gray-400"
                      }`}
                    >
                      {c.tipo === "studio" ? "Treino EVIVA" : "Movimento livre"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-200">
                    <span className="font-semibold text-gray-100">{c.atleta.split(" ")[0]}</span>{" "}
                    {c.titulo}
                  </p>
                  <Comentarios checkinId={c.id} comentarios={comentarios[c.id] ?? []} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
