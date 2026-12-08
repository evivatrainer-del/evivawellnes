// Ponto ÚNICO que muda o plano de uma aluna. Hoje quem chama é a admin
// (actions-plano.ts); quando entrar o meio de pagamento, o webhook dele chama
// as MESMAS funções com origem "pagamento" — nada de regra duplicada.
// Fica fora do arquivo de server actions de propósito: recebe userId.

import { supa } from "./db";
import { planoPorId } from "./investimento";
import { hojeSP, somarDiasISO } from "./acesso";

export type Origem = "manual" | "pagamento";
type Quem = { origem: Origem; por: string };

const DATA = /^\d{4}-\d{2}-\d{2}$/;

async function registrar(userId: string, acao: string, plano: string | null, validade: string | null, q: Quem, obs?: string) {
  const { error } = await supa().from("plano_historico").insert({ user_id: userId, acao, plano, validade, origem: q.origem, por: q.por, obs: obs ?? null });
  if (error) console.error("[PLANO_HISTORICO_FALHOU]", error.message);
}

export async function liberarPlano(userId: string, planoId: string, validade: string, q: Quem): Promise<{ erro?: string }> {
  if (!planoPorId(planoId)) return { erro: "Plano desconhecido." };
  if (!DATA.test(validade)) return { erro: "Validade inválida." };
  const { error } = await supa()
    .from("users")
    .update({ plano_ativo: planoId, plano_validade: validade, plano_pausado: false, plano_ativo_em: new Date().toISOString(), plano_escolhido: planoId })
    .eq("id", userId);
  if (error) return { erro: "Não consegui salvar agora." };
  await registrar(userId, "liberar", planoId, validade, q);
  return {};
}

// Renova N dias a partir da validade atual (ou de hoje, se já venceu)
export async function renovarPlano(userId: string, dias: number, q: Quem): Promise<{ erro?: string; validade?: string }> {
  const { data: u } = await supa().from("users").select("plano_ativo, plano_validade").eq("id", userId).maybeSingle();
  if (!u || !planoPorId(u.plano_ativo as string)) return { erro: "Ela ainda não tem plano liberado." };
  const hoje = hojeSP();
  const base = u.plano_validade && (u.plano_validade as string) >= hoje ? (u.plano_validade as string) : hoje;
  const validade = somarDiasISO(base, dias);
  const { error } = await supa().from("users").update({ plano_validade: validade, plano_pausado: false }).eq("id", userId);
  if (error) return { erro: "Não consegui salvar agora." };
  await registrar(userId, "renovar", u.plano_ativo as string, validade, q);
  return { validade };
}

export async function pausarAcesso(userId: string, pausar: boolean, q: Quem): Promise<{ erro?: string }> {
  const { error } = await supa().from("users").update({ plano_pausado: pausar }).eq("id", userId);
  if (error) return { erro: "Não consegui salvar agora." };
  await registrar(userId, pausar ? "pausar" : "retomar", null, null, q);
  return {};
}

export async function voltarAoGratuito(userId: string, q: Quem): Promise<{ erro?: string }> {
  const { error } = await supa().from("users").update({ plano_ativo: null, plano_validade: null, plano_pausado: false, plano_escolhido: null }).eq("id", userId);
  if (error) return { erro: "Não consegui salvar agora." };
  await registrar(userId, "gratuito", null, null, q);
  return {};
}

export type EventoPlano = { acao: string; plano: string | null; validade: string | null; origem: string; por: string | null; criado_em: string };

export async function historicoDoPlano(userId: string, limite = 8): Promise<EventoPlano[]> {
  const { data } = await supa().from("plano_historico").select("acao, plano, validade, origem, por, criado_em").eq("user_id", userId).order("criado_em", { ascending: false }).limit(limite);
  return (data ?? []) as EventoPlano[];
}
