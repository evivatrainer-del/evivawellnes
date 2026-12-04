"use client";

import { useState, useTransition, useActionState } from "react";
import { fistbump, comentar, excluirCheckin, type FormResult } from "@/lib/actions";
import type { Comentario } from "@/lib/db";

// Curtir (fistbump) — coração da casa
export function Curtir({
  checkinId,
  bumps,
  euBumpei,
}: {
  checkinId: string;
  bumps: number;
  euBumpei: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      onClick={() => startTransition(() => fistbump(checkinId))}
      disabled={pending}
      className={`flex cursor-pointer items-center gap-1.5 text-sm font-medium transition ${
        euBumpei ? "text-indigo-400" : "text-gray-400 hover:text-indigo-300"
      } disabled:opacity-60`}
      aria-label="Fistbump"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill={euBumpei ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 7.65l8.42 8.42 8.42-8.42a5.4 5.4 0 0 0 0-7.65Z" />
      </svg>
      {bumps > 0 ? bumps : ""}
    </button>
  );
}

// Compartilhar: no celular abre a folha nativa (dá para mandar direto para o
// story do Instagram); no desktop copia o link.
export function Compartilhar({ foto, titulo }: { foto: string; titulo: string }) {
  const [feito, setFeito] = useState(false);

  const compartilhar = async () => {
    try {
      const resp = await fetch(foto);
      const blob = await resp.blob();
      const arquivo = new File([blob], "checkin-eviva.jpg", { type: blob.type });
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({
          files: [arquivo],
          text: `${titulo} — Clube EVIVA`,
        });
        return;
      }
    } catch {
      /* cai no fallback */
    }
    try {
      await navigator.clipboard.writeText(foto);
      setFeito(true);
      setTimeout(() => setFeito(false), 2000);
    } catch {
      /* sem clipboard, paciência */
    }
  };

  return (
    <button
      onClick={compartilhar}
      className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-gray-400 transition hover:text-indigo-300"
      aria-label="Compartilhar no story"
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M22 2 11 13" />
        <path d="M22 2 15 22l-4-9-9-4Z" />
      </svg>
      {feito ? "Link copiado" : ""}
    </button>
  );
}

// Excluir o próprio check-in (aí dá para marcar de novo no mesmo dia)
export function Excluir({ checkinId }: { checkinId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      onClick={() => {
        if (confirm("Excluir esse check-in? Você pode fazer outro hoje depois.")) {
          startTransition(() => excluirCheckin(checkinId));
        }
      }}
      disabled={pending}
      className="cursor-pointer text-xs text-gray-600 transition hover:text-red-400 disabled:opacity-50"
      aria-label="Excluir check-in"
    >
      Excluir
    </button>
  );
}

// Comentários: lista + campo de comentar
export function Comentarios({
  checkinId,
  comentarios,
}: {
  checkinId: string;
  comentarios: Comentario[];
}) {
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const acao = comentar.bind(null, checkinId);
  const [state, formAction, pending] = useActionState<FormResult, FormData>(
    async (prev, fd) => {
      const r = await acao(prev, fd);
      if (!r?.erro) (document.getElementById(`coment-${checkinId}`) as HTMLInputElement).value = "";
      return r;
    },
    undefined
  );

  const visiveis = mostrarTodos ? comentarios : comentarios.slice(-2);

  return (
    <div className="mt-3 border-t border-gray-800 pt-3">
      {comentarios.length > 2 && !mostrarTodos && (
        <button
          onClick={() => setMostrarTodos(true)}
          className="mb-2 cursor-pointer text-xs text-gray-500 transition hover:text-gray-300"
        >
          Ver todos os {comentarios.length} comentários
        </button>
      )}
      {visiveis.map((c) => (
        <p key={c.id} className="mb-1.5 text-sm text-gray-300">
          <span className="font-semibold text-gray-100">{c.autor.split(" ")[0]}</span>{" "}
          {c.texto}
        </p>
      ))}
      <form action={formAction} className="mt-2 flex items-center gap-2">
        <input
          id={`coment-${checkinId}`}
          name="texto"
          placeholder="Escreva um comentário..."
          maxLength={300}
          className="w-full bg-transparent text-sm text-gray-200 placeholder-gray-600 outline-none"
        />
        <button
          disabled={pending}
          className="cursor-pointer text-sm font-semibold text-indigo-400 transition hover:text-indigo-300 disabled:opacity-50"
        >
          Publicar
        </button>
      </form>
      {state?.erro && <p className="mt-1 text-xs text-red-400">{state.erro}</p>}
    </div>
  );
}
