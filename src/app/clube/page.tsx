import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { desafioAtivo } from "@/lib/db";
import { PONTOS } from "@/lib/config";

export const dynamic = "force-dynamic";

const PASSOS = [
  {
    titulo: "Comece pela anamnese",
    texto:
      "Ao entrar, você responde sobre você, sua fase da vida, sua saúde, seu corpo e seus objetivos. É assim que a Lu e a Karla sabem de onde você parte.",
  },
  {
    titulo: "Treinos feitos para você",
    texto:
      "Seus treinos chegam no app no dia certo, com as aulas em vídeo. Corrida para quem quer correr, força para quem quer força. Terminou, marca como feito.",
  },
  {
    titulo: "Cultive a sua árvore",
    texto:
      "Treinou, comeu bem, bebeu água, meditou, fez o flow: cada hábito do dia faz brotar folhas. Com constância, sua árvore cresce, floresce e atrai borboletas.",
  },
  {
    titulo: "Evolua com outras mulheres",
    texto: `Poste a foto do treino, aplauda as amigas, monte sua equipe e acompanhe o ranking de constância. Foto de treino da plataforma vale ${PONTOS.treinoNoStudio} pontos; movimento livre, ${PONTOS.treinoFora}.`,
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
                Seus treinos, a sua árvore de constância e uma comunidade de
                mulheres que se inspiram e evoluem juntas. Tudo no celular.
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
