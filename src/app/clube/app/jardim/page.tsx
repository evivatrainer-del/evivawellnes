import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { habitosNoPeriodo, hojeBrt, janelaDoJardim } from "@/lib/jornada";
import { jardimCompleto, montarJardim } from "@/lib/jardim";
import { Jardim } from "@/components/clube/Jardim";
import { CardDesafio } from "@/components/clube/CardDesafio";
import { desafioAtual } from "@/lib/desafios";

export const dynamic = "force-dynamic";

const REGRAS = [
  ["Folhas", "Cada hábito que você marca no dia faz brotar folhas novas. Quanto mais constância, mais cheia fica a copa."],
  ["Crescimento", "A árvore cresce com a jornada inteira: de semente a muda, de árvore jovem a árvore florida."],
  ["Flores", "Cada dia em que você treina abre uma flor rosé."],
  ["Borboletas", "Cuidou da árvore em 5 dias ou mais da semana? Chega uma borboleta."],
  ["Constância", "Um dia perfeito vale menos que uma semana inteira de pequenos cuidados."],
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
      <h1 className="display mt-1 text-4xl text-white">Minha árvore</h1>
      <p className="mt-1 mb-5 text-sm text-neutral-400">
        Constância acima da perfeição: ela cresce com o que você faz todo dia, não com o dia perfeito.
      </p>
      <Jardim atual={atual} completo={completo} hoje={hoje} />
      <div className="mt-5">
        <CardDesafio desafio={await desafioAtual()} userId={user.id} hoje={hoje} />
      </div>
      <h2 className="display mt-8 mb-3 text-2xl text-white">Como a árvore cresce</h2>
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
