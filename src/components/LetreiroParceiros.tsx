"use client";

// Letreiro de logos dos parceiros, em tom neutro e pequeno. Recebe a lista
// pronta (páginas do Clube) ou busca em /api/parceiros (site público estático).

import { useEffect, useState } from "react";
import { FILTRO_NEUTRO, repetirParaLetreiro, type Parceiro } from "@/lib/parceiros";

type Item = Pick<Parceiro, "id" | "nome" | "logo_url" | "link" | "silhueta">;

export function LetreiroParceiros({ iniciais, titulo = "Parceiros", className = "" }: { iniciais?: Item[]; titulo?: string; className?: string }) {
  const [buscados, setItens] = useState<Item[]>([]);
  // lista vinda da página manda (atualiza quando a admin mexe); senão, a buscada
  const itens = iniciais ?? buscados;

  useEffect(() => {
    if (iniciais) return;
    let vivo = true;
    fetch("/api/parceiros")
      .then((r) => (r.ok ? r.json() : []))
      .then((d: Item[]) => vivo && setItens(d))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [iniciais]);

  if (itens.length === 0) return null;
  const faixa = repetirParaLetreiro(itens);

  const logo = (p: Item, i: number, oculto: boolean) => {
    const img = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.logo_url} alt={oculto ? "" : p.nome} loading="lazy" className="h-6 w-auto max-w-[120px] object-contain opacity-55 transition hover:opacity-90 sm:h-7" style={{ filter: FILTRO_NEUTRO(p) }} />
    );
    return (
      <li key={`${oculto ? "b" : "a"}-${i}`} className="flex shrink-0 items-center px-6 sm:px-8" aria-hidden={oculto || undefined}>
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener noreferrer" tabIndex={oculto ? -1 : undefined} title={p.nome}>
            {img}
          </a>
        ) : (
          img
        )}
      </li>
    );
  };

  return (
    <div className={className} data-letreiro-parceiros>
      {titulo && <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-gray-500">{titulo}</p>}
      <div className="letreiro overflow-hidden">
        <ul className="letreiro-faixa flex w-max items-center">
          {faixa.map((p, i) => logo(p, i, false))}
          {faixa.map((p, i) => logo(p, i, true))}
        </ul>
      </div>
    </div>
  );
}
