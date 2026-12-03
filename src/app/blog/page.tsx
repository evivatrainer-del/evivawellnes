import type { Metadata } from "next";
import Script from "next/script";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageIllustration } from "@/components/tpl/PageIllustration";
import { H1Grad, Pill } from "@/components/tpl/Bits";
import { listarPosts } from "@/lib/blog";
import { STUDIO } from "@/lib/config";
import { BlogGrid } from "./BlogGrid";

export const metadata: Metadata = {
  title: `Blog | ${STUDIO.nome}`,
  description:
    `Conteúdo da ${STUDIO.nome} sobre treino, metodologia, saúde e performance — escrito por quem vive isso todo dia.`,
};

export default function BlogPage() {
  const posts = listarPosts();
  const temComentarios = Boolean(process.env.NEXT_PUBLIC_CUSDIS_APP_ID);

  return (
    <>
      <Header />
      <main className="relative grow">
        <PageIllustration />
        <section>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="py-12 text-center md:py-20">
              <div className="pb-4">
                <Pill>Direto do treino</Pill>
              </div>
              <H1Grad>Blog EVIVA</H1Grad>
              <p className="mx-auto max-w-2xl text-xl text-indigo-200/65">
                Treino, metodologia, saúde e performance — escrito por quem
                vive isso todo dia.
              </p>
            </div>

            {posts.length === 0 ? (
              <p className="pb-20 text-center text-indigo-200/65">
                Os primeiros artigos estão chegando. Volte em breve.
              </p>
            ) : (
              <BlogGrid posts={posts} temComentarios={temComentarios} />
            )}
          </div>
        </section>
      </main>
      <Footer />
      {temComentarios && (
        <Script
          defer
          data-host="https://cusdis.com"
          data-app-id={process.env.NEXT_PUBLIC_CUSDIS_APP_ID}
          src="https://cusdis.com/js/cusdis-count.umd.js"
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
