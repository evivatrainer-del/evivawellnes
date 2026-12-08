"use server";

// Gestão manual do plano pela admin (ficha da aluna). Cada action confere
// no SERVIDOR que quem chama é admin; esconder botão não protege nada.

import { revalidatePath } from "next/cache";
import { usuarioAtual } from "./auth";
import { ADMIN_EMAILS } from "./config";
import { liberarPlano, pausarAcesso, renovarPlano, voltarAoGratuito } from "./assinatura";

async function admin() {
  const u = await usuarioAtual();
  return u && ADMIN_EMAILS.includes(u.email) ? u : null;
}

const pronto = (alunaId: string) => {
  revalidatePath("/clube/app/admin", "layout");
  revalidatePath(`/clube/app/admin/alunas/${alunaId}`);
};

export async function liberarPlanoAction(alunaId: string, planoId: string, validade: string): Promise<{ erro?: string }> {
  const a = await admin();
  if (!a) return { erro: "Só admins mexem no plano." };
  const r = await liberarPlano(alunaId, planoId, validade, { origem: "manual", por: a.email });
  if (!r.erro) pronto(alunaId);
  return r;
}

export async function renovarPlanoAction(alunaId: string, dias: number): Promise<{ erro?: string; validade?: string }> {
  const a = await admin();
  if (!a) return { erro: "Só admins mexem no plano." };
  if (![30, 90, 180, 365].includes(dias)) return { erro: "Período inválido." };
  const r = await renovarPlano(alunaId, dias, { origem: "manual", por: a.email });
  if (!r.erro) pronto(alunaId);
  return r;
}

export async function pausarAcessoAction(alunaId: string, pausar: boolean): Promise<{ erro?: string }> {
  const a = await admin();
  if (!a) return { erro: "Só admins mexem no plano." };
  const r = await pausarAcesso(alunaId, pausar, { origem: "manual", por: a.email });
  if (!r.erro) pronto(alunaId);
  return r;
}

export async function voltarAoGratuitoAction(alunaId: string): Promise<{ erro?: string }> {
  const a = await admin();
  if (!a) return { erro: "Só admins mexem no plano." };
  const r = await voltarAoGratuito(alunaId, { origem: "manual", por: a.email });
  if (!r.erro) pronto(alunaId);
  return r;
}
