"use server";

// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Ações do "Indique uma amiga e ganhe".

import { revalidatePath } from "next/cache";
import { ehAdmin, usuarioAtual } from "@/modulos/ponte";
import { lerConfigIndicacao, validarAmigos, type AmigoEntrada } from "./logica";
import { ajustarEntregues, gravarConfigIndicacao, lerConfigIndicacaoDb, marcarAvisado, registrarIndicacoes, type Indicacao } from "./db";
import { ERRO_SEM_PLANO, temPlano } from "@/lib/acesso";

export async function indicarAmigosAction(lista: AmigoEntrada[]): Promise<{ erro?: string; novas?: Indicacao[]; repetidos?: number }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre no Clube para indicar." };
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };
  const cfg = await lerConfigIndicacaoDb();
  if (!cfg.ligado) return { erro: "As indicações estão pausadas no momento." };
  const v = validarAmigos(Array.isArray(lista) ? lista : [], user.whatsapp);
  if (!v.ok) return { erro: v.erro };
  const r = await registrarIndicacoes({ id: user.id, nome: user.nome }, v.amigos);
  if (r.erro) return { erro: r.erro };
  revalidatePath("/clube/app/indicar");
  revalidatePath("/clube/app/admin");
  return { novas: r.novas, repetidos: v.amigos.length - (r.novas?.length ?? 0) };
}

export async function avisadoAction(id: string): Promise<void> {
  const user = await usuarioAtual();
  if (!user) return;
  await marcarAvisado(user.id, String(id ?? ""));
  revalidatePath("/clube/app/indicar");
  revalidatePath("/clube/app/admin");
}

export async function salvarConfigIndicacaoAction(dados: { ligado: boolean; presente: string; como_retirar: string; a_cada: number; estoque: string }): Promise<{ erro?: string }> {
  const user = await usuarioAtual();
  if (!user || !ehAdmin(user)) return { erro: "Só admins mudam o presente." };
  const n = Math.round(Number(dados?.a_cada));
  if (!Number.isFinite(n) || n < 1 || n > 10) return { erro: "Amigos por presente: de 1 a 10." };
  const est = String(dados?.estoque ?? "").trim();
  if (est && !/^\d{1,5}$/.test(est)) return { erro: "Limite de brindes: um número inteiro, ou vazio para sem limite." };
  const r = await gravarConfigIndicacao(lerConfigIndicacao({ ...dados, a_cada: n }));
  if (!r.erro) {
    revalidatePath("/clube/app/admin");
    revalidatePath("/clube/app/indicar");
  }
  return r;
}

export async function entregaPresenteAction(userId: string, delta: 1 | -1): Promise<{ erro?: string }> {
  const user = await usuarioAtual();
  if (!user || !ehAdmin(user)) return { erro: "Só admins marcam entrega." };
  if (!/^[0-9a-f-]{36}$/i.test(String(userId))) return { erro: "Aluno inválido." };
  const r = await ajustarEntregues(userId, delta === -1 ? -1 : 1);
  if (!r.erro) {
    revalidatePath("/clube/app/admin");
    revalidatePath("/clube/app/indicar");
  }
  return r;
}
