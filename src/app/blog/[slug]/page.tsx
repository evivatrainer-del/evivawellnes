import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Comments } from "@/components/Comments";
import { EtiquetaCartao } from "@/components/tpl/Bits";
import { QueroComecar } from "@/components/tpl/QueroComecar";
import { listarPosts, lerPost, dataBonita } from "@/lib/blog";
import { STUDIO } from "@/lib/config";

export function generateStaticParams() {
  return listarPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = lerPost(slug);
  if (!post) return {};
  return {
    title: `${post.titulo} | Blog ${STUDIO.nome}`,
    description: post.descricao,
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = lerPost(slug);
  if (!post) notFound();

  return (
    <>
      <Header />
      <main className="relative grow">
        <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 md:py-20">
          <Link href="/blog" className="text-sm text-indigo-400 hover:text-indigo-300">
            &larr; Todos os artigos
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <EtiquetaCartao>{post.categoria}</EtiquetaCartao>
            <span className="text-xs uppercase tracking-widest text-gray-500">
              {dataBonita(post.data)} · {post.minutosLeitura} min de leitura
            </span>
          </div>
          <h1 className="mt-2 font-nacelle text-3xl font-semibold text-gray-100 md:text-4xl">
            {post.titulo}
          </h1>

          {post.headings.length >= 2 && (
            <nav
              aria-label="Sumário do artigo"
              className="mt-8 rounded-2xl border border-gray-800 bg-gray-900/60 p-5"
            >
              <p className="text-xs font-medium tracking-widest text-indigo-400 uppercase">
                Neste artigo
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {post.headings.map((h) => (
                  <li key={h.slug}>
                    <a href={`#${h.slug}`} className="text-gray-400 transition-colors hover:text-indigo-300">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div
            className="prose-vc mt-8"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />

          <div className="mt-12 text-center">
            <p className="font-nacelle text-lg font-semibold text-gray-200">O que você achou?</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-indigo-200/65">
              Comenta aqui embaixo — dúvida, experiência ou o que você achou do treino. A gente responde.
            </p>
          </div>

          <div className="mt-8">
            <Comments
              pageId={post.slug}
              pageUrl={`${STUDIO.url}/blog/${post.slug}`}
              pageTitle={post.titulo}
            />
          </div>

          <div className="mt-12 rounded-2xl bg-gray-800 p-px">
            <div className="rounded-[inherit] bg-gray-950 p-8 text-center">
              <p className="font-nacelle text-2xl font-semibold text-gray-200">
                Quer viver isso na prática?
              </p>
              <p className="mx-auto mt-2 max-w-md text-indigo-200/65">
                Na {STUDIO.nome}, o seu treino respeita o seu momento de vida,
                e você evolui junto com uma comunidade de mulheres.
              </p>
              <div className="mt-6">
                <QueroComecar className="btn-brand" origem="blog">
                  Quero fazer parte -&gt;
                </QueroComecar>
              </div>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
