// "Meu plano": o plano individual de cada aluna, escrito pela Lu e pela Karla
// no admin. É o que faz a plataforma ser de treino PERSONALIZADO, e não só o
// treino do dia igual para todas (esse vem do módulo tvbox, "Postar a semana").
//
// Texto livre com Markdown simples (títulos, listas, negrito). Só admin e
// coach escrevem; a aluna só lê o dela. Tabela `planos` (supabase/planos.sql),
// RLS ligada e sem policy: só o servidor (service_role) acessa.

import { Marked } from "marked";
import { supa } from "./db";

export type Plano = {
  user_id: string;
  conteudo: string;
  atualizado_em: string;
};

export async function planoDaAluna(userId: string): Promise<Plano | null> {
  const { data, error } = await supa()
    .from("planos")
    .select("user_id, conteudo, atualizado_em")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return null;
  return (data as Plano | null) ?? null;
}

// user_id -> quando o plano foi mexido pela última vez (lista do admin)
export async function datasDosPlanos(): Promise<Record<string, string>> {
  const { data, error } = await supa().from("planos").select("user_id, atualizado_em");
  if (error) return {};
  return Object.fromEntries((data ?? []).map((p) => [p.user_id as string, p.atualizado_em as string]));
}

// Markdown -> HTML sem HTML cru: quem escreve é admin, mas o plano é exibido
// para aluna, e tag colada sem querer não pode virar script na tela dela.
const md = new Marked({ gfm: true, breaks: true });
md.use({ renderer: { html: () => "" } });

export function planoEmHtml(conteudo: string): string {
  return md.parse(conteudo, { async: false }) as string;
}
