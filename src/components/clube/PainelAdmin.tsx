"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Botão no cabeçalho do admin que abre um painel por cima da tela. Serve para o
// que é ajuste pontual (coaches, senha de atleta): fica à mão, mas não ocupa
// espaço permanente na tela — o kanban é que tem que respirar.
export function PainelAdmin({
  rotulo,
  contagem,
  titulo,
  descricao,
  children,
  largo,
}: {
  rotulo: string;
  // sem contagem = botão sem o numerozinho
  contagem?: number;
  titulo: string;
  descricao: string;
  children: ReactNode;
  // painel largo (ex.: Funil do site)
  largo?: boolean;
}) {
  const [aberto, setAberto] = useState(false);

  // Esc fecha, e a página atrás não rola junto com o painel aberto
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", aoTeclar);
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAntes;
    };
  }, [aberto]);

  return (
    <>
      <button
        onClick={() => setAberto(true)}
        className="flex cursor-pointer items-center gap-2 rounded-full border border-gray-700/60 px-3 py-1.5 text-xs font-medium text-gray-300 transition hover:border-indigo-500 hover:text-indigo-300"
      >
        {rotulo}
        {contagem !== undefined && (
          <span className="rounded-full bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-400">
            {contagem}
          </span>
        )}
      </button>

      {aberto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm"
            onClick={() => setAberto(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full ${largo ? "max-w-5xl" : "max-w-xl"} rounded-2xl border border-gray-800 bg-gray-950 p-5`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-nacelle text-lg font-semibold text-indigo-400">{titulo}</p>
                  <p className="mt-0.5 text-sm text-gray-500">{descricao}</p>
                </div>
                <button
                  onClick={() => setAberto(false)}
                  className="shrink-0 cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
                >
                  Fechar
                </button>
              </div>
              <div className="mt-4">{children}</div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
