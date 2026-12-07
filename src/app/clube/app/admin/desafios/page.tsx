import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { ADMIN_EMAILS } from "@/lib/config";
import { classificacao, listarDesafios, regraEmTexto } from "@/lib/desafios";
import { hojeBrt } from "@/lib/jornada";
import { ativarDesafio } from "@/lib/actions-jornada";
import { BotaoAtivar, DesafioForm } from "@/components/clube/DesafioForm";

export const dynamic = "force-dynamic";

const br = (iso: string) => iso.slice(0, 10).split("-").reverse().slice(0, 2).join("/");

export default async function DesafiosPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ADMIN_EMAILS.includes(user.email)) redirect("/clube/app");
  const desafios = await listarDesafios();
  const ativo = desafios.find((d) => d.ativo) ?? null;
  const tabela = ativo ? await classificacao(ativo) : [];

  return (
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/clube/app/admin" className="text-sm text-gray-500 hover:text-gray-300">&larr; Voltar para o admin</Link>
        <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100">Desafios e prêmios</h1>
        <p className="mt-1 mb-5 text-sm text-gray-500">Vocês escolhem se tem desafio, quanto tempo dura, quem ganha e qual é o prêmio. A árvore das alunas acompanha o desafio ativo.</p>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-gray-800 p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Desafio ativo</p>
            {!ativo ? (
              <p className="mt-2 text-sm text-gray-500">Nenhum desafio ativo. A árvore segue numa jornada de 4 semanas.</p>
            ) : (
              <>
                <p className="mt-1 font-nacelle text-2xl font-semibold text-gray-100">{ativo.nome}</p>
                <p className="text-sm text-gray-400">{br(ativo.inicio)} a {br(ativo.fim)} · {regraEmTexto(ativo)}</p>
                <p className="mt-4 mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">Classificação (dias cuidados)</p>
                {tabela.length === 0 ? (
                  <p className="text-sm text-gray-500">Ninguém pontuou ainda.</p>
                ) : (
                  <ol className="flex flex-col gap-1.5">
                    {tabela.map((c, i) => (
                      <li key={c.user_id} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${c.ganhou ? "border-verde/50 bg-verde/10" : "border-gray-800"}`}>
                        <span className="min-w-0 truncate text-gray-200">{i + 1}. {c.nome}</span>
                        <span className="shrink-0 tabular-nums text-gray-400">
                          {c.dias} {c.dias === 1 ? "dia" : "dias"} · {Math.floor(c.folhas)} {Math.floor(c.folhas) === 1 ? "folha" : "folhas"} {c.ganhou && <span className="ml-1 font-semibold text-verde">ganhou</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>
          <section className="rounded-2xl border border-indigo-400/40 p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-indigo-300">Novo desafio</p>
            <DesafioForm hoje={hojeBrt()} />
          </section>
        </div>

        <h2 className="mt-8 mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">Todos os desafios</h2>
        <ul className="flex flex-col gap-2">
          {desafios.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-800 px-4 py-3">
              <span className="min-w-0">
                <span className="block font-semibold text-gray-100">{d.nome} {d.ativo && <span className="ml-1 rounded-full bg-verde/20 px-2 py-0.5 text-[10px] text-verde">ativo</span>}</span>
                <span className="block text-xs text-gray-500">{br(d.inicio)} a {br(d.fim)} · {regraEmTexto(d)}</span>
              </span>
              <BotaoAtivar id={d.id} ativo={d.ativo} acao={ativarDesafio} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
