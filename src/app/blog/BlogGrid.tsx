"use client";

import { useState } from "react";
import Link from "next/link";
import { EtiquetaCartao } from "@/components/tpl/Bits";
import { dataBonita, BLOG_CATEGORIAS, type Post } from "@/lib/blogShared";

export function BlogGrid({ posts, temComentarios }: { posts: Post[]; temComentarios: boolean }) {
  const [filtro, setFiltro] = useState<string>("*");
  const visiveis = filtro === "*" ? posts : posts.filter((p) => p.categoria === filtro);

  return (
    <>
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setFiltro("*")}
          className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
            filtro === "*"
              ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-400"
              : "border-gray-700 text-gray-400 hover:border-gray-600"
          }`}
        >
          Todos
        </button>
        {BLOG_CATEGORIAS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFiltro(cat)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              filtro === cat
                ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-400"
                : "border-gray-700 text-gray-400 hover:border-gray-600"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-6 pb-20 md:grid-cols-2 lg:grid-cols-3">
        {visiveis.map((p) => (
          <Link
            key={p.slug}
            href={`/blog/${p.slug}`}
            className="group rounded-2xl bg-gray-800 p-px transition hover:bg-indigo-500/40"
          >
            <article className="flex h-full flex-col rounded-[inherit] bg-gray-950 p-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <EtiquetaCartao>{p.categoria}</EtiquetaCartao>
              </div>
              <time className="text-xs uppercase tracking-widest text-gray-500">
                {dataBonita(p.data)} · {p.minutosLeitura} min de leitura
              </time>
              <h2 className="mt-2 font-nacelle text-xl font-semibold text-gray-200 transition group-hover:text-indigo-300">
                {p.titulo}
              </h2>
              <p className="mt-2 text-sm text-indigo-200/65">{p.descricao}</p>
              <span className="mt-4 text-sm font-medium text-indigo-400">Ler artigo -&gt;</span>
              {temComentarios && (
                <p className="mt-3 text-xs text-gray-500">
                  <span data-cusdis-count-page-id={p.slug}>0</span> comentários
                </p>
              )}
            </article>
          </Link>
        ))}
      </div>
    </>
  );
}
