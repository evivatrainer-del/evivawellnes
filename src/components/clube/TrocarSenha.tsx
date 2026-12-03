"use client";

import { useActionState, useState } from "react";
import { trocarMinhaSenha, type TrocaSenhaResult } from "@/lib/actions";

// Troca de senha do próprio atleta — é aqui que quem recebeu uma senha
// temporária do admin coloca uma senha dele.
export function TrocarSenha() {
  const [aberto, setAberto] = useState(false);
  const [state, action, pending] = useActionState<TrocaSenhaResult, FormData>(
    trocarMinhaSenha,
    undefined
  );

  return (
    <div className="mt-6 rounded-2xl bg-gray-800 p-px">
      <div className="rounded-[inherit] bg-gray-950 p-5">
        <button
          onClick={() => setAberto((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between text-left"
        >
          <span className="text-xs font-medium uppercase tracking-widest text-gray-500">
            Trocar minha senha
          </span>
          <span className="text-sm text-gray-600">{aberto ? "−" : "+"}</span>
        </button>

        {aberto && (
          <form action={action} className="mt-4 flex flex-col gap-2">
            <input
              name="atual"
              type="password"
              placeholder="Senha atual"
              autoComplete="current-password"
              className="field"
              required
            />
            <input
              name="nova"
              type="password"
              placeholder="Senha nova (mínimo 6 caracteres)"
              autoComplete="new-password"
              minLength={6}
              className="field"
              required
            />
            <button disabled={pending} className="btn-brand mt-1 disabled:opacity-60">
              {pending ? "Salvando..." : "Salvar senha nova"}
            </button>
            {state?.erro && <p className="text-sm text-red-400">{state.erro}</p>}
            {state?.ok && (
              <p className="text-sm text-indigo-400">
                Senha trocada. Da próxima vez entra com ela.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
