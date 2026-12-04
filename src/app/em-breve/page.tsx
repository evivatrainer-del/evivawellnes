import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageIllustration } from "@/components/tpl/PageIllustration";
import { H1Grad, Pill } from "@/components/tpl/Bits";
import { QueroComecar } from "@/components/tpl/QueroComecar";

export const metadata: Metadata = {
  title: "Clube EVIVA — em breve",
  robots: { index: false, follow: true },
};

// Para onde o proxy manda quem tenta abrir o Clube enquanto CLUBE_ATIVO != 1.
export default function EmBrevePage() {
  return (
    <>
      <Header />
      <main className="relative grow">
        <PageIllustration />
        <section>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="py-20 text-center md:py-32">
              <div className="pb-4">
                <Pill>Está quase</Pill>
              </div>
              <H1Grad>O Clube EVIVA abre junto com a plataforma</H1Grad>
              <p className="mx-auto mb-8 max-w-2xl text-xl text-indigo-200/65">
                Treino do dia, plano individual, registro de treinos e uma
                comunidade de mulheres evoluindo juntas. Deixe seu contato e a
                gente te chama na abertura.
              </p>
              <QueroComecar className="btn-brand" origem="em-breve">
                Quero ser avisada -&gt;
              </QueroComecar>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
