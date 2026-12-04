import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AOSInit } from "@/components/tpl/AOSInit";
import { PageIllustration } from "@/components/tpl/PageIllustration";
import { H1Grad, H2Grad, Pill, BotaoSecundario } from "@/components/tpl/Bits";
import { QueroComecar } from "@/components/tpl/QueroComecar";
import { STUDIO } from "@/lib/config";

// Textos de missão, "quem somos" e valores: das próprias fundadoras
// (briefing de 03/12/2026). Encurtar pode; mudar o sentido, não.

const PLATAFORMA = [
  {
    titulo: "Treino pensado para você",
    texto:
      "Antes do primeiro treino, uma anamnese completa: sua fase da vida, sua saúde, o que seu corpo faz hoje, sua rotina e seus objetivos. É dali que sai o seu treino.",
  },
  {
    titulo: "O seu treino na palma da mão",
    texto:
      "A Lu e a Karla mandam os seus treinos pela plataforma, com as aulas em vídeo. Você abre no celular, vê o que é para fazer hoje e conta como foi.",
  },
  {
    titulo: "Uma árvore que cresce com você",
    texto:
      "Treinou, comeu bem, meditou, se movimentou: cada hábito faz brotar folhas. Com constância, sua árvore cresce e floresce, e a gente acompanha cada passo de perto.",
  },
  {
    titulo: "Uma comunidade que fortalece",
    texto:
      "Mulheres que treinam juntas, se inspiram e se apoiam. Equipes, desafios de constância e um feed onde cada conquista é comemorada.",
  },
];

const VALORES = [
  { titulo: "Movimento como estilo de vida", texto: "Ferramenta de transformação física, mental e emocional, em todas as fases da vida." },
  { titulo: "Individualidade", texto: "Respeitamos a história, as necessidades, os objetivos e o momento de cada mulher." },
  { titulo: "Constância acima da perfeição", texto: "A verdadeira evolução acontece nas pequenas escolhas diárias." },
  { titulo: "Conhecimento e excelência", texto: "Treinamento consciente, eficiente e fundamentado na ciência." },
  { titulo: "Saúde e longevidade", texto: "Força, mobilidade e condicionamento são investimento em autonomia e liberdade." },
  { titulo: "Conexão e pertencimento", texto: "Um ambiente onde mulheres se inspiram, se apoiam e evoluem juntas." },
  { titulo: "Protagonismo feminino", texto: "Cada mulher no comando da própria saúde e da própria história." },
];

export default function Home() {
  return (
    <>
      <AOSInit />
      <Header />
      <main className="relative grow">
        <PageIllustration multiple />

        {/* HERO */}
        <section>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="py-14 md:py-24">
              <div className="text-center">
                <div className="pb-4" data-aos="fade-up">
                  <Pill>Treinamento híbrido para mulheres</Pill>
                </div>
                <H1Grad>
                  Corpo forte.
                  <br />
                  Mente preparada.
                </H1Grad>
                <div className="mx-auto max-w-2xl">
                  <p className="mb-8 text-lg text-indigo-200/70 md:text-xl" data-aos="fade-up" data-aos-delay={200}>
                    Treinos personalizados e uma comunidade que acolhe, conecta e
                    fortalece. Para você evoluir com saúde, autonomia e confiança,
                    respeitando o seu momento de vida.
                  </p>
                  <div className="mx-auto max-w-xs sm:flex sm:max-w-none sm:justify-center">
                    <div data-aos="fade-up" data-aos-delay={400}>
                      <QueroComecar className="btn-brand mb-4 w-full sm:mb-0 sm:w-auto" origem="hero">
                        Quero fazer parte -&gt;
                      </QueroComecar>
                    </div>
                    <div data-aos="fade-up" data-aos-delay={600}>
                      <BotaoSecundario href="/#quem-somos" className="w-full sm:ml-4 sm:w-auto">
                        Conhecer a {STUDIO.nome}
                      </BotaoSecundario>
                    </div>
                  </div>
                  <p className="mt-6 text-sm text-indigo-200/50" data-aos="fade-up" data-aos-delay={700}>
                    A plataforma está chegando. Entre na lista e seja uma das primeiras.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MISSÃO */}
        <section id="missao">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-t border-gray-800 py-14 md:py-20">
              <div className="mx-auto max-w-3xl text-center" data-aos="fade-up">
                <Pill>Nossa missão</Pill>
                <p className="font-nacelle text-3xl leading-snug text-gray-100 md:text-4xl">
                  Transformar a vida de mulheres através do movimento.
                </p>
                <p className="mt-6 text-lg text-indigo-200/65">
                  Desenvolver capacidades físicas e mentais para que você viva com
                  mais saúde, autonomia, confiança e vitalidade. Não é só fazer
                  mulheres treinarem: é despertar o desejo de evoluir, superar os
                  próprios limites e descobrir novas possibilidades.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* QUEM SOMOS */}
        <section id="quem-somos">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-t border-gray-800 py-14 md:py-20">
              <div className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16">
                <figure className="mx-auto w-full max-w-sm md:max-w-none" data-aos="fade-up">
                  <div className="overflow-hidden rounded-3xl border border-gray-800">
                    <Image
                      src="/images/fundadoras.jpg"
                      alt="Luciane Araujo e Karla Ramos, fundadoras da EVIVA"
                      width={900}
                      height={1600}
                      sizes="(min-width: 768px) 40vw, 90vw"
                      className="aspect-[4/5] h-auto w-full object-cover object-[50%_35%]"
                    />
                  </div>
                  <figcaption className="mt-3 text-center text-sm text-indigo-200/60">
                    Luciane Araujo e Karla Ramos
                  </figcaption>
                </figure>

                <div data-aos="fade-up" data-aos-delay={150}>
                  <Pill>Quem somos</Pill>
                  <H2Grad>Vivemos o que ensinamos</H2Grad>
                  <div className="space-y-4 text-indigo-200/70">
                    <p>
                      Somos Luciane Araujo e Karla Ramos, amigas de longa data,
                      unidas pelo esporte e pelo propósito de transformar vidas
                      através do movimento. Duas personal trainers com uma conexão
                      profunda com a saúde feminina.
                    </p>
                    <p>
                      <strong className="font-semibold text-gray-100">A Lu</strong> vive a
                      performance no treinamento híbrido: Cross Training, HYROX,
                      corrida e Flow.{" "}
                      <strong className="font-semibold text-gray-100">A Karla</strong> encontra
                      no mountain bike, no trail run e no treino de força o jeito
                      dela de explorar capacidades e superar desafios.
                    </p>
                    <p>
                      Vivências diferentes, a mesma filosofia: o movimento
                      transforma não só o corpo, mas a maneira como enxergamos e
                      conduzimos a vida. Foi dessa conexão que nasceu a {STUDIO.nome}.
                    </p>
                    <p className="font-nacelle text-2xl italic text-indigo-200">
                      Toda mulher, independentemente da idade ou do ponto de
                      partida, pode descobrir novas possibilidades.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PLATAFORMA */}
        <section id="plataforma" className="relative">
          <div className="pointer-events-none absolute left-1/2 top-0 -z-10 -mt-20 -translate-x-1/2" aria-hidden="true">
            <Image className="max-w-none" src="/images/blurred-shape-gray.svg" width={760} height={668} alt="" />
          </div>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-t border-gray-800 py-14 md:py-20">
              <div className="mx-auto max-w-3xl pb-12 text-center">
                <Pill>A plataforma</Pill>
                <H2Grad>Mais do que treinos: uma jornada</H2Grad>
                <p className="text-lg text-indigo-200/65">
                  Evolução contínua, respeitando a individualidade, os objetivos e
                  as diferentes fases da vida de cada mulher.
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2" data-aos="fade-up">
                {PLATAFORMA.map((p, i) => (
                  <div key={p.titulo} className="rounded-2xl bg-gray-800 p-px">
                    <div className="h-full rounded-[inherit] bg-gray-950 p-6 md:p-7">
                      <span className="font-nacelle text-3xl font-semibold text-indigo-300 tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="mt-2 font-nacelle text-2xl font-semibold text-gray-100">{p.titulo}</h3>
                      <p className="mt-2 text-indigo-200/65">{p.texto}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* VALORES */}
        <section id="valores">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-t border-gray-800 py-14 md:py-20">
              <div className="mx-auto max-w-3xl pb-12 text-center">
                <Pill>Nossos valores</Pill>
                <H2Grad>Constância acima da perfeição</H2Grad>
              </div>
              <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3" data-aos="fade-up">
                {VALORES.map((v, i) => (
                  <li key={v.titulo} className="border-l border-indigo-400/40 pl-5">
                    <p className="text-xs font-semibold tracking-[0.2em] text-indigo-300 tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 font-nacelle text-xl font-semibold text-gray-100">{v.titulo}</h3>
                    <p className="mt-1 text-sm text-indigo-200/65">{v.texto}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* CLUBE */}
        <section className="relative">
          <div className="pointer-events-none absolute bottom-0 left-1/2 -z-10 -mb-24 ml-20 -translate-x-1/2" aria-hidden="true">
            <Image className="max-w-none" src="/images/blurred-shape.svg" width={760} height={668} alt="" />
          </div>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-t border-gray-800 py-14 md:py-20">
              <div className="mx-auto max-w-3xl text-center">
                <Pill>Clube {STUDIO.nome}</Pill>
                <H2Grad>Ninguém evolui sozinha</H2Grad>
                <p className="mb-8 text-lg text-indigo-200/65">
                  No Clube, você cultiva a sua árvore, posta a foto do treino,
                  monta sua equipe com as amigas e acompanha o ranking de
                  constância. Aqui ganha quem aparece, não quem é heroína de um
                  dia só.
                </p>
                <BotaoSecundario href="/clube">Como funciona o Clube</BotaoSecundario>
              </div>
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-t border-gray-800 py-14 text-center md:py-20">
              <H2Grad>Seja uma das primeiras</H2Grad>
              <p className="mx-auto mb-8 max-w-xl text-lg text-indigo-200/65">
                Deixe seu contato e a Lu e a Karla falam com você antes da
                abertura da plataforma. Leva menos de um minuto.
              </p>
              <QueroComecar className="btn-brand" origem="cta-final">
                Quero fazer parte -&gt;
              </QueroComecar>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
