import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { habitosNoPeriodo, hojeBrt, janelaDoJardim } from "@/lib/jornada";
import { jardimCompleto, montarJardim } from "@/lib/jardim";
import { Jardim } from "@/components/clube/Jardim";

export const dynamic = "force-dynamic";

const REGRAS = [
  ["Semente", "Cada hábito marcado no dia planta uma semente no canteiro daquele dia."],
  ["Broto e folhas", "Com 2 hábitos o canteiro brota; com 3 ou 4, ganha folhas."],
  ["Flor", "5 hábitos ou mais e o dia vira flor. Se você treinou, a flor é rosé."],
  ["Árvore", "Cuidou do jardim em 5 dias ou mais da semana? Nasce uma árvore no bosque."],
  ["Borboleta", "7 dias seguidos cuidando do jardim trazem uma borboleta."],
];

export default async function JardimPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  const hoje = hojeBrt();
  const janela = await janelaDoJardim();
  const habitos = await habitosNoPeriodo(user.id, janela.dias[0], janela.dias[janela.dias.length - 1]);
  const atual = montarJardim(janela.dias, habitos, hoje);
  const completo = jardimCompleto(janela.dias, hoje);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">{janela.nome}</p>
      <h1 className="display mt-1 text-4xl text-white">Meu jardim</h1>
      <p className="mt-1 mb-5 text-sm text-neutral-400">
        Constância acima da perfeição: o jardim cresce com o que você faz todo dia, não com o dia perfeito.
      </p>
      <Jardim atual={atual} completo={completo} />
      <h2 className="display mt-8 mb-3 text-2xl text-white">Como o jardim cresce</h2>
      <ul className="flex flex-col gap-2">
        {REGRAS.map(([t, d]) => (
          <li key={t} className="rounded-xl border border-line bg-panel px-4 py-3">
            <p className="font-semibold text-gray-100">{t}</p>
            <p className="text-sm text-neutral-400">{d}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
