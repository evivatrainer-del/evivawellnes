import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { desafioAtivo } from "@/lib/db";
import { PONTOS } from "@/lib/config";

export const dynamic = "force-dynamic";

const PASSOS = [
  {
    titulo: "O treino do dia te espera",
    texto:
      "A Lu e a Karla publicam os treinos da semana. Você abre o Clube no celular e já sabe o que fazer hoje. O seu plano individual também fica aqui.",
  },
  {
    titulo: "Registre cada treino com foto",
    texto: `Treinou, registrou: uma foto e uma frase. O treino da plataforma vale ${PONTOS.treinoNoStudio} pontos; movimento livre (corrida, bike, trilha, caminhada) vale ${PONTOS.treinoFora}. Um registro por dia, porque aqui ganha quem é constante.`,
  },
  {
    titulo: "Monte sua equipe",
    texto:
      "Crie uma equipe, receba um código de convite e chame as amigas. Cada treino registrado soma pra você e pra equipe, e o ranking mostra quem está aparecendo.",
  },
  {
    titulo: "Comemorem juntas",
    texto:
      "Cada conquista aparece no feed, com aplauso e comentário das outras alunas. No começo de cada desafio, a equipe combina o prêmio da temporada.",
  },
];

export default async function ClubePage() {
  const desafio = await desafioAtivo();
  const fim = desafio ? new Date(desafio.fim) : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-line">
          <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-brand/10 blur-3xl" />
          <div className="mx-auto max-w-6xl px-4 py-24 md:py-32">
            <Reveal>
              <p className="mb-4 inline-block rounded border border-brand/40 bg-brand/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand">
                A comunidade da EVIVA
              </p>
              <h1 className="display max-w-3xl text-5xl text-white md:text-7xl">
                Clube <span className="text-brand">EVIVA</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-neutral-300">
                O treino do dia, o seu plano, a sua evolução e uma comunidade
                de mulheres que se inspiram e evoluem juntas. Tudo no celular.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/clube/cadastro" className="btn-brand">
                  Criar minha conta
                </Link>
                <Link href="/clube/entrar" className="btn-ghost">
                  Já sou do Clube
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {desafio && (
          <section className="border-b border-line bg-panel/40">
            <div className="mx-auto max-w-6xl px-4 py-14">
              <Reveal>
                <div className="rounded-lg border border-brand/40 bg-black p-8">
                  <p className="text-xs font-bold uppercase tracking-widest text-brand">
                    Desafio aberto agora
                  </p>
                  <h2 className="display mt-2 text-3xl text-white md:text-4xl">
                    {desafio.nome}
                  </h2>
                  <p className="mt-3 max-w-2xl leading-relaxed text-neutral-300">
                    {desafio.descricao}
                  </p>
                  {fim && (
                    <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">
                      Vai até {fim.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}
                    </p>
                  )}
                </div>
              </Reveal>
            </div>
          </section>
        )}

        <section className="border-b border-line">
          <div className="mx-auto max-w-6xl px-4 py-20">
            <Reveal>
              <h2 className="display text-3xl text-white md:text-5xl">
                Como <span className="text-brand">funciona</span>
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {PASSOS.map((p, i) => (
                <Reveal key={p.titulo} delay={i * 0.08}>
                  <div className="h-full rounded border border-line bg-panel p-6">
                    <span className="display text-4xl text-brand">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="display mt-2 text-2xl text-white">{p.titulo}</h3>
                    <p className="mt-3 leading-relaxed text-neutral-300">{p.texto}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-4 py-20 text-center">
            <Reveal>
              <h2 className="display text-3xl text-white md:text-5xl">
                Uma amiga te <span className="text-brand">convidou</span>?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-neutral-300">
                Então a sua vaga na equipe dela já existe. Crie sua conta com o
                código que ela te mandou e entre direto.
              </p>
              <Link href="/clube/cadastro" className="btn-brand mt-8">
                Aceitar o convite
              </Link>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
