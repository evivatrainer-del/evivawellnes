"use client";

// Telas do "esqueci minha senha": pedir o link e criar a senha nova.

import { useActionState } from "react";
import { criarSenhaNova, pedirLinkSenha, type RespostaNova, type RespostaPedido } from "@/lib/recuperar-senha-actions";

const Erro = ({ msg }: { msg?: string }) => (msg ? <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{msg}</p> : null);

export function PedirLink() {
  const [st, acao, pend] = useActionState<RespostaPedido, FormData>(pedirLinkSenha, undefined);
  if (st?.ok)
    return (
      <div className="rounded-xl border border-brand/50 bg-brand/10 p-4 text-sm text-neutral-200" data-link-enviado>
        <p className="font-semibold text-white">Confira seu email.</p>
        <p className="mt-1">
          Se <b>{st.email}</b> tem conta no Clube, mandamos agora um link para criar a senha nova. Ele vale por 1 hora.
        </p>
        <p className="mt-2 text-neutral-400">Não chegou em 2 minutos? Olhe no spam e em Promoções.</p>
      </div>
    );
  return (
    <form action={acao} className="flex flex-col gap-4">
      <Erro msg={st?.erro} />
      <input name="email" type="email" defaultValue={st?.email ?? ""} placeholder="Email da sua conta" className="field" required autoFocus />
      <button type="submit" disabled={pend} className="btn-brand disabled:opacity-60">
        {pend ? "Enviando..." : "Mandar link por email"}
      </button>
    </form>
  );
}

export function SenhaNova({ token }: { token: string }) {
  const [st, acao, pend] = useActionState<RespostaNova, FormData>(criarSenhaNova, undefined);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <Erro msg={st?.erro} />
      <input type="hidden" name="t" value={token} />
      <input name="senha" type="password" placeholder="Senha nova (mínimo 6)" className="field" required minLength={6} autoComplete="new-password" />
      <input name="confirmar" type="password" placeholder="Repita a senha nova" className="field" required minLength={6} autoComplete="new-password" />
      <button type="submit" disabled={pend} className="btn-brand disabled:opacity-60">
        {pend ? "Salvando..." : "Salvar senha nova"}
      </button>
    </form>
  );
}
