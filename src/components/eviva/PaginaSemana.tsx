// Cópia da EVIVA da página do módulo tvbox (academia-modulos): sem TV Box,
// sem turma e sem linguagem de box. O módulo segue intacto em src/modulos/.
// Rota do site: src/app/clube/app/treinar/semana/page.tsx → PaginaSemana
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ehCoach, moduloLigado, ROTAS, usuarioAtual } from "@/modulos/ponte";
import { hojeBrt } from "@/modulos/tvbox/grade";
import { diasPostados, segundaDa, somarDias, temMigracao28 } from "@/modulos/tvbox/db";
import { PostarSemana } from "@/modulos/tvbox/PostarSemana";


const fmt = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

// Coach posta a semana inteira (migração 28): cola o texto, confere a
// prévia dia a dia e salva. ?semana=AAAA-MM-DD reabre os dias já salvos
// daquela semana para editar.
export async function PaginaSemana({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  if (!moduloLigado("tvbox")) notFound();
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar?volta=/clube/app/treinar/semana");
  if (!ehCoach(user)) redirect(ROTAS.voltar.href);
  const { semana } = await searchParams;
  const hoje = hojeBrt();
  const esta = segundaDa(hoje);
  const [migracao, postados] = await Promise.all([temMigracao28(), diasPostados(somarDias(esta, -7), somarDias(esta, 20))]);
  const alvo = semana && /^\d{4}-\d{2}-\d{2}$/.test(semana) ? segundaDa(semana) : null;
  const inicial = alvo ? postados.filter((d) => d.completo && d.aula && d.data >= alvo && d.data <= somarDias(alvo, 6)).map((d) => ({ data: d.data, aula: d.aula! })) : [];
  // semanas com algo postado, para reabrir
  const semanas = [...new Set(postados.map((d) => segundaDa(d.data)))].sort();

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
        <Link href={ROTAS.voltar.href} className="hover:text-neutral-300">
          {ROTAS.voltar.rotulo}
        </Link>{" "}
        · Equipe EVIVA
      </p>
      <h1 className="display mt-1 text-3xl text-white">Treino da comunidade</h1>
      <p className="mt-2 mb-5 text-sm text-neutral-400">
        O treino que vale para todas as alunas. Cole o texto da semana como vocês mandam no grupo, com cada dia começando pela data (dd/mm/aaaa). Cada aluna vê o treino do dia no Clube. O treino individual de cada uma é em Admin → Alunas.
      </p>

      {!migracao && (
        <p className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Falta rodar o SQL do treino da comunidade no Supabase (src/modulos/tvbox/sql/001-tvbox.sql). Dá para ler e conferir a semana, mas ainda não dá para salvar.
        </p>
      )}

      {semanas.length > 0 && (
        <div className="mb-5">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-500">Semanas já postadas (editar)</p>
          <div className="flex flex-wrap gap-2">
            {semanas.map((s) => {
              const n = postados.filter((d) => segundaDa(d.data) === s).length;
              return (
                <Link key={s} href={`/clube/app/treinar/semana?semana=${s}`} className={`rounded-lg border px-3 py-1.5 text-xs ${s === alvo ? "border-brand bg-brand/10 text-brand" : "border-mod-linha bg-mod-painel text-neutral-300"}`}>
                  {fmt(s)} a {fmt(somarDias(s, 6))} · {n} {n === 1 ? "dia" : "dias"}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <PostarSemana key={alvo ?? "nova"} inicial={inicial} hoje={hoje} />

    </div>
  );
}
