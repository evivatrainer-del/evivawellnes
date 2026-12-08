import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { registroPorId } from "@/lib/jornada";
import { dadosCompartilharRegistro, fmtDuracao, fmtKm, rotuloRegistro } from "@/lib/registro";
import { dataCurta } from "@/lib/treinos-ui";
import { CompartilharResultado } from "@/components/clube/Compartilhar";
import { ehEquipe } from "@/lib/equipe";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";

export const dynamic = "force-dynamic";

export default async function ResultadoRegistroPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Registrar treino" />;
  const { id } = await params;
  const r = await registroPorId(id);
  if (!r || (r.user_id !== user.id && !ehEquipe(user))) notFound();
  const minha = r.user_id === user.id;
  const numeros = [
    r.distancia_m ? ["Distância", fmtKm(r.distancia_m)] : null,
    r.duracao_s ? ["Duração", fmtDuracao(r.duracao_s)] : null,
    r.distancia_m && r.duracao_s && r.tipo !== "bike" ? ["Pace", (() => { const s = Math.round(r.duracao_s! / (r.distancia_m! / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}/km`; })()] : null,
    r.kcal ? ["Calorias", `${r.kcal} kcal`] : null,
    r.fc_media ? ["FC média", `${r.fc_media} bpm`] : null,
    r.fc_max ? ["FC máx", `${r.fc_max} bpm`] : null,
    r.esforco ? ["Esforço", `${r.esforco}/10`] : null,
  ].filter(Boolean) as [string, string][];

  return (
    <div>
      <Link href="/clube/app/treinos" className="text-sm text-neutral-500">&larr; Meus treinos</Link>
      <div className="mt-3 rounded-3xl border border-indigo-400/40 bg-gradient-to-b from-indigo-500/15 to-transparent p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
          {minha ? "Treino registrado ✓" : "Registro da aluna"} · {dataCurta(r.data)}
        </p>
        <h1 className="display mt-1 text-4xl text-white">{r.titulo || rotuloRegistro(r.tipo)}</h1>
        <p className="text-sm text-neutral-400">{rotuloRegistro(r.tipo)}</p>
        {numeros.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {numeros.map(([k, val]) => (
              <div key={k} className="rounded-xl border border-line bg-panel px-3 py-2">
                <dt className="text-[10px] uppercase tracking-widest text-neutral-500">{k}</dt>
                <dd className="font-nacelle text-2xl font-semibold text-gray-100 tabular-nums">{val}</dd>
              </div>
            ))}
          </dl>
        )}
        {r.obs && <p className="mt-3 text-sm text-indigo-100/80">“{r.obs}”</p>}
      </div>

      {minha && (
        <div className="mt-5 flex flex-col gap-3">
          <CompartilharResultado dados={dadosCompartilharRegistro(r, user.nome.split(" ")[0])} comLegenda />
          <Link href="/clube/app/checkin" className="btn-ghost w-full">Postar foto na comunidade</Link>
          <Link href="/clube/app/jardim" className="btn-ghost w-full">Ver minha árvore</Link>
        </div>
      )}
    </div>
  );
}
