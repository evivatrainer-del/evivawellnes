"use client";

import { useActionState } from "react";
import { adicionarCoach, removerCoach, type FormResult } from "@/lib/actions";
import type { Coach } from "@/lib/db";

// Cadastro dos coaches no admin: nome + WhatsApp. Cada lead ganha um botão
// por coach que abre a mensagem pronta com os dados do atleta.
export function CoachesAdmin({ coaches }: { coaches: Coach[] }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    adicionarCoach,
    undefined
  );
  // sem casca própria: já vem dentro do painel do admin
  return (
    <div>
      <div>
        <p className="text-sm text-gray-500">
          Cadastra o WhatsApp de cada coach: em cada lead aparece um botão
          que abre a mensagem pronta com os dados da aluna para coach dela.
        </p>
        <form action={action} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input name="nome" placeholder="Nome do coach" className="field" required />
          <input
            name="whatsapp"
            type="tel"
            placeholder="WhatsApp com DDD"
            className="field"
            required
          />
          <button disabled={pending} className="btn-brand shrink-0 disabled:opacity-60">
            {pending ? "..." : "Adicionar"}
          </button>
        </form>
        {state?.erro && <p className="mt-2 text-sm text-red-400">{state.erro}</p>}
        {coaches.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {coaches.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-2 rounded-full border border-gray-700/60 bg-gray-800/60 px-3 py-1 text-sm text-gray-300"
              >
                {c.nome}
                <span className="text-xs text-gray-600">{c.whatsapp}</span>
                <form action={removerCoach.bind(null, c.id)}>
                  <button
                    className="cursor-pointer text-gray-600 transition hover:text-red-400"
                    aria-label={`Remover ${c.nome}`}
                  >
                    ×
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
