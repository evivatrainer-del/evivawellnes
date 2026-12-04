import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { hojeBrt, treinosDaAluna, type Treino } from "@/lib/jornada";
import { planoDaAluna } from "@/lib/planos";
import { dataCurta, rotuloModalidade } from "@/lib/treinos-ui";

export const dynamic = "force-dynamic";

function Item({ t }: { t: Treino }) {
  return (
    <li>
      <Link href={`/clube/app/treinos/${t.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3 transition hover:border-indigo-400/60">
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-widest text-neutral-500">
            {dataCurta(t.data)} · {rotuloModalidade(t.modalidade)}
            {t.videos.length ? ` · ${t.videos.length} vídeo${t.videos.length > 1 ? "s" : ""}` : ""}
          </span>
          <span className="block truncate font-semibold text-gray-100">{t.titulo}</span>
        </span>
        <span className={`shrink-0 text-xs font-semibold ${t.concluido_em ? "text-verde" : "text-indigo-300"}`}>{t.concluido_em ? "Feito ✓" : "Abrir →"}</span>
      </Link>
    </li>
  );
}

export default async function TreinosPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  const hoje = hojeBrt();
  const [treinos, plano] = await Promise.all([treinosDaAluna(user.id, 80), planoDaAluna(user.id)]);
  const deHoje = treinos.filter((t) => t.data === hoje);
  const proximos = treinos.filter((t) => t.data > hoje).sort((a, b) => a.data.localeCompare(b.data));
  const anteriores = treinos.filter((t) => t.data < hoje);
  const secoes: [string, Treino[], string][] = [
    ["Hoje", deHoje, "Nada pra hoje. Aproveite pra cuidar da mobilidade ou de uma caminhada."],
    ["Próximos", proximos, "Os próximos treinos aparecem aqui assim que a Lu e a Karla mandarem."],
    ["Anteriores", anteriores, "Seu histórico de treinos vai aparecer aqui."],
  ];

  return (
    <div>
      <h1 className="display text-4xl text-white">Meus treinos</h1>
      <p className="mt-1 mb-5 text-sm text-neutral-400">Montados pra você, a partir da sua anamnese.</p>

      <Link href="/clube/app/plano" className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-indigo-400/50 bg-indigo-500/10 px-4 py-3">
        <span>
          <span className="block text-xs font-semibold uppercase tracking-widest text-indigo-300">Meu plano</span>
          <span className="block text-sm text-gray-200">{plano?.conteudo.trim() ? "Seu plano da temporada" : "Seu plano está sendo preparado"}</span>
        </span>
        <span className="text-xs font-semibold text-indigo-300">Ver →</span>
      </Link>

      {secoes.map(([titulo, lista, vazio]) => (
        <section key={titulo} className="mb-6">
          <h2 className="display mb-2 text-2xl text-white">{titulo}</h2>
          {lista.length === 0 ? (
            <p className="rounded-xl border border-line px-4 py-3 text-sm text-neutral-500">{vazio}</p>
          ) : (
            <ul className="flex flex-col gap-2">{lista.map((t) => <Item key={t.id} t={t} />)}</ul>
          )}
        </section>
      ))}

      <Link href="/clube/app/treinar/aula" className="btn-ghost w-full">Treino da comunidade (pra todas)</Link>
    </div>
  );
}
