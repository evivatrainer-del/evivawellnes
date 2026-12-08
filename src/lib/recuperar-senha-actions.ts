"use server";

// Esqueci minha senha: pedir o link por email e criar a senha nova.

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { criarSessao } from "@/lib/auth";
import { supa, usuarioPorEmail, usuarioPorId } from "@/lib/db";
import { emailLigado, enviarEmailRecuperacao, gerarToken, lerToken, podeEnviar } from "@/lib/recuperar-senha";

export type RespostaPedido = { ok?: boolean; erro?: string; email?: string } | undefined;
export type RespostaNova = { ok?: boolean; erro?: string } | undefined;

export async function pedirLinkSenha(_prev: RespostaPedido, fd: FormData): Promise<RespostaPedido> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Digite o email da sua conta.", email };
  if (!emailLigado()) return { erro: "Recuperação por email indisponível agora. Chame a Lu no WhatsApp.", email };
  if (podeEnviar(email)) {
    const user = await usuarioPorEmail(email);
    if (user) await enviarEmailRecuperacao(user.email, user.nome, await gerarToken(user.id, user.senha_hash));
  }
  // mesma resposta exista ou não a conta
  return { ok: true, email };
}

const hashAtual = async (id: string) => (await usuarioPorId(id))?.senha_hash ?? null;

export async function tokenValido(token: string): Promise<boolean> {
  return !!(await lerToken(String(token ?? ""), hashAtual));
}

export async function criarSenhaNova(_prev: RespostaNova, fd: FormData): Promise<RespostaNova> {
  const token = String(fd.get("t") ?? "");
  const nova = String(fd.get("senha") ?? "");
  const conf = String(fd.get("confirmar") ?? "");
  if (nova.length < 6) return { erro: "A senha precisa de pelo menos 6 caracteres." };
  if (nova !== conf) return { erro: "As duas senhas não estão iguais." };
  const id = await lerToken(token, hashAtual);
  if (!id) return { erro: "Esse link venceu ou já foi usado. Peça um novo." };
  const { error } = await supa().from("users").update({ senha_hash: bcrypt.hashSync(nova, 10) }).eq("id", id);
  if (error) return { erro: "Não consegui salvar. Tenta de novo." };
  await criarSessao(id);
  // vai direto para o Clube: se ficasse na página, ela reconfere o link (que
  // acabou de morrer com a troca) e mostraria "link venceu"
  redirect("/clube/app");
}
