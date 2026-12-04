"use client";

import { useActionState } from "react";
import { cadastrar, entrar, type FormResult } from "@/lib/actions";

function Erro({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {msg}
    </p>
  );
}

export function CadastroForm({ convite }: { convite?: string }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    cadastrar,
    undefined
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <Erro msg={state?.erro} />
      <input name="nome" placeholder="Seu nome" className="field" required />
      <input name="email" type="email" placeholder="Seu email" className="field" required />
      <input
        name="whatsapp"
        type="tel"
        placeholder="WhatsApp com DDD (ex: 62 99999-9999)"
        className="field"
        required
      />
      <input
        name="senha"
        type="password"
        placeholder="Crie uma senha (mínimo 6 caracteres)"
        className="field"
        required
        minLength={6}
      />
      <input
        name="convite"
        defaultValue={convite ?? ""}
        placeholder="Código de convite (se uma amiga te chamou para equipe dela)"
        className="field uppercase"
      />
      <fieldset className="rounded border border-line bg-panel p-4">
        <legend className="px-1 text-xs font-bold uppercase tracking-widest text-neutral-500">
          Você já é aluna da EVIVA?
        </legend>
        <div className="flex gap-6 pt-1 text-sm text-neutral-200">
          <label className="flex items-center gap-2">
            <input type="radio" name="ja_treina" value="sim" className="accent-brand" required />
            Já sou aluna
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="ja_treina" value="nao" className="accent-brand" />
            Ainda não, vim conhecer
          </label>
        </div>
      </fieldset>
      <button type="submit" disabled={pending} className="btn-brand disabled:opacity-60">
        {pending ? "Criando..." : "Criar conta e entrar"}
      </button>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    entrar,
    undefined
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <Erro msg={state?.erro} />
      <input name="email" type="email" placeholder="Seu email" className="field" required />
      <input name="senha" type="password" placeholder="Sua senha" className="field" required />
      <button type="submit" disabled={pending} className="btn-brand disabled:opacity-60">
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
