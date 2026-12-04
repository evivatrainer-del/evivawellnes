"use client";

import { useActionState, useState } from "react";
import { criarSelecao, entrarSelecao, definirPremio, sair, type FormResult } from "@/lib/actions";

function Erro({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {msg}
    </p>
  );
}

export function CriarSelecaoForm() {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    criarSelecao,
    undefined
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <Erro msg={state?.erro} />
      <input
        name="nome"
        placeholder="Nome da sua equipe (ex: Bora Meninas)"
        className="field"
        required
      />
      <input
        name="premio"
        placeholder="Prêmio da equipe (ex: um café da manhã juntas)"
        className="field"
      />
      <p className="-mt-1 text-xs text-gray-600">
        O prêmio quem define é o grupo: um café, um passeio, o que vocês
        combinarem. Dá para editar depois.
      </p>
      <button type="submit" disabled={pending} className="btn-brand disabled:opacity-60">
        {pending ? "Criando..." : "Criar equipe e virar capitã"}
      </button>
    </form>
  );
}

export function EntrarSelecaoForm() {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    entrarSelecao,
    undefined
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <Erro msg={state?.erro} />
      <input
        name="convite"
        placeholder="Código de convite (ex: X7K2MP)"
        className="field uppercase"
        required
      />
      <button type="submit" disabled={pending} className="btn-ghost disabled:opacity-60">
        {pending ? "Entrando..." : "Entrar com código"}
      </button>
    </form>
  );
}

// Comandante define/edita o prêmio da seleção
export function PremioForm({ premioAtual }: { premioAtual: string }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    definirPremio,
    undefined
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      {state?.erro && <p className="text-sm text-red-400">{state.erro}</p>}
      <div className="flex gap-2">
        <input
          name="premio"
          defaultValue={premioAtual}
          placeholder="Ex: R$ 20 de cada — campeão leva tudo"
          className="field"
          maxLength={200}
        />
        <button disabled={pending} className="btn-brand shrink-0 disabled:opacity-60">
          {pending ? "..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

export function CopiarLink({ url }: { url: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }}
      className="btn-ghost text-xs"
    >
      {copiado ? "Link copiado" : "Copiar link de convite"}
    </button>
  );
}

export function SairButton() {
  return (
    <form action={sair}>
      <button className="text-xs font-semibold uppercase tracking-widest text-neutral-600 transition hover:text-red-400">
        Sair da conta
      </button>
    </form>
  );
}
