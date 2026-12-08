import Link from "next/link";
import { planoPorId } from "@/lib/investimento";
import { ROTULO_SITUACAO, hojeSP, situacaoPlano } from "@/lib/acesso";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { listarAtletas } from "@/lib/db";
import { anamnesesPorAluna, hojeBrt, somarDias, ultimoHabitoPorAluna } from "@/lib/jornada";
import { FASES, NIVEIS } from "@/lib/anamnese";
import { ehEquipe } from "@/lib/equipe";
import { ADMIN_EMAILS } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function AlunasPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ehEquipe(user)) redirect("/clube/app");
  const [todas, anam, ultimo] = await Promise.all([listarAtletas(), anamnesesPorAluna(), ultimoHabitoPorAluna()]);
  // a equipe (admins) não é aluna
  const alunas = todas.filter((a) => !ADMIN_EMAILS.includes(a.email));
  const hoje = hojeBrt();
  const sumida = (d?: string) => !d || d < somarDias(hoje, -3);

  return (
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/clube/app/admin" className="text-sm text-gray-500 hover:text-gray-300">&larr; Voltar para o admin</Link>
        <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100">Alunas</h1>
        <p className="mt-1 mb-5 text-sm text-gray-500">
          {alunas.length} no Clube · {alunas.filter((a) => anam[a.id]?.concluida).length} com anamnese. Toque numa aluna para ver o perfil e mandar treino.
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          <Link href="/clube/app/admin/videos" className="btn-ghost btn-sm">Repertório de vídeos</Link>
          <Link href="/clube/app/admin/planos" className="btn-ghost btn-sm">Planos individuais</Link>
        </div>
        <ul className="grid gap-2 md:grid-cols-2">
          {alunas.map((a) => {
            const p = anam[a.id]?.perfil;
            return (
              <li key={a.id}>
                <Link href={`/clube/app/admin/alunas/${a.id}`} className="block rounded-xl border border-gray-800 px-4 py-3 transition hover:border-indigo-400/60">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-semibold text-gray-100">{a.nome}</p>
                    {p ? (
                      <span className="shrink-0 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">{NIVEIS[p.nivel].nome}</span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-gray-800 px-2 py-0.5 text-[11px] text-gray-400">{anam[a.id] ? "anamnese pela metade" : "sem anamnese"}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {p ? `${FASES[p.fase]} · ${p.objetivo || "—"}` : a.email}
                    {p?.alertas.length ? ` · ${p.alertas.length} alerta${p.alertas.length > 1 ? "s" : ""}` : ""}
                  </p>
                  <p className={`mt-0.5 text-[11px] ${situacaoPlano(a, hojeSP()) === "vencido" ? "font-semibold text-red-300" : "text-indigo-200/70"}`}>
                    {ROTULO_SITUACAO[situacaoPlano(a, hojeSP())]}
                    {planoPorId(a.plano_ativo ?? a.plano_escolhido) ? ` · ${planoPorId(a.plano_ativo ?? a.plano_escolhido)!.nome}` : ""}
                  </p>
                  <p className={`mt-0.5 text-[11px] ${sumida(ultimo[a.id]) ? "text-amber-300/80" : "text-verde"}`}>
                    {ultimo[a.id] ? `Cuidou do jardim em ${ultimo[a.id].split("-").reverse().slice(0, 2).join("/")}` : "Ainda não cuidou do jardim"}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
