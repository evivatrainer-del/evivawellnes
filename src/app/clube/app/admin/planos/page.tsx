import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { ADMIN_EMAILS } from "@/lib/config";
import { listarAtletas } from "@/lib/db";
import { datasDosPlanos, planoDaAluna } from "@/lib/planos";
import { EditorPlano } from "@/components/clube/EditorPlano";

// Planos individuais: a lista de alunas à esquerda (quem ainda está sem
// plano aparece primeiro) e o editor da aluna escolhida. Página própria, não
// painel no admin: plano é texto longo e precisa de tela inteira.
export const dynamic = "force-dynamic";

const dataBr = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

export default async function PlanosAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ aluna?: string }>;
}) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  const coach = (user as { coach?: boolean }).coach === true;
  if (!ADMIN_EMAILS.includes(user.email) && !coach) redirect("/clube/app");

  const { aluna: alunaId } = await searchParams;
  const [todas, datas] = await Promise.all([listarAtletas(), datasDosPlanos()]);
  const alunas = todas.filter((a) => !ADMIN_EMAILS.includes(a.email));
  const ordenadas = [...alunas].sort((a, b) => Number(!!datas[a.id]) - Number(!!datas[b.id]) || a.nome.localeCompare(b.nome));
  const aluna = alunaId ? alunas.find((a) => a.id === alunaId) : undefined;
  const plano = aluna ? await planoDaAluna(aluna.id) : null;
  const semPlano = alunas.filter((a) => !datas[a.id]).length;

  return (
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/clube/app/admin" className="text-sm text-gray-500 transition hover:text-gray-300">
          &larr; Voltar para o admin
        </Link>
        <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100">Planos individuais</h1>
        <p className="mt-1 text-sm text-gray-500">
          {alunas.length} aluna{alunas.length === 1 ? "" : "s"} no Clube
          {semPlano > 0 ? ` · ${semPlano} ainda sem plano` : ""}. Cada uma vê o
          dela em “Meu plano”.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
          <ul className="flex max-h-[70svh] flex-col gap-1.5 overflow-y-auto">
            {ordenadas.length === 0 && (
              <li className="rounded-xl border border-gray-800 p-4 text-sm text-gray-500">
                Nenhuma aluna cadastrada ainda. Elas aparecem aqui ao criar a conta no Clube.
              </li>
            )}
            {ordenadas.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/clube/app/admin/planos?aluna=${a.id}`}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${
                    a.id === alunaId
                      ? "border-indigo-400 bg-indigo-500/15 text-gray-100"
                      : "border-gray-800 text-gray-300 hover:border-gray-600"
                  }`}
                >
                  <span className="min-w-0 truncate">{a.nome}</span>
                  <span className={`shrink-0 text-[11px] ${datas[a.id] ? "text-gray-500" : "text-indigo-300"}`}>
                    {datas[a.id] ? dataBr(datas[a.id]) : "sem plano"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div>
            {aluna ? (
              <EditorPlano
                key={aluna.id}
                alunaId={aluna.id}
                alunaNome={aluna.nome}
                inicial={plano?.conteudo ?? ""}
              />
            ) : (
              <div className="rounded-2xl border border-gray-800 p-6 text-sm text-gray-500">
                Escolha uma aluna na lista para escrever ou atualizar o plano dela.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
