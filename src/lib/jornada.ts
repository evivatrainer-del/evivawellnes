// Acesso ao banco da jornada da aluna: anamnese, hábitos (jardim), repertório
// de vídeos e treinos individuais. Tabelas em supabase/jornada.sql.

import { supa, desafioAtivo } from "./db";
import { diasEntre } from "./jardim";
import type { Perfil, Respostas } from "./anamnese";

// Dia de hoje no fuso de Brasília (yyyy-mm-dd)
export function hojeBrt(agora: number = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(agora));
}

export const somarDias = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

// Janela do jardim: o desafio ativo (até 8 semanas); sem desafio, as 4
// semanas a partir da segunda-feira de 3 semanas atrás.
export async function janelaDoJardim(): Promise<{ nome: string; dias: string[] }> {
  const hoje = hojeBrt();
  const d = await desafioAtivo().catch(() => null);
  if (d) {
    const ini = d.inicio.slice(0, 10);
    const fim = d.fim.slice(0, 10) > somarDias(ini, 55) ? somarDias(ini, 55) : d.fim.slice(0, 10);
    return { nome: d.nome, dias: diasEntre(ini, fim) };
  }
  const dow = (new Date(`${hoje}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = segunda
  const ini = somarDias(hoje, -dow - 21);
  return { nome: "Sua jornada", dias: diasEntre(ini, somarDias(ini, 27)) };
}

// ---------------------------------------------------------------- anamnese --
export type Anamnese = { respostas: Respostas; perfil: Perfil | null; concluida: boolean; atualizado_em: string };

export async function anamneseDe(userId: string): Promise<Anamnese | null> {
  const { data, error } = await supa().from("anamneses").select("respostas, perfil, concluida, atualizado_em").eq("user_id", userId).maybeSingle();
  if (error) return null;
  return (data as Anamnese | null) ?? null;
}

export async function anamnesesPorAluna(): Promise<Record<string, { concluida: boolean; perfil: Perfil | null }>> {
  const { data, error } = await supa().from("anamneses").select("user_id, concluida, perfil");
  if (error) return {};
  return Object.fromEntries((data ?? []).map((a) => [a.user_id as string, { concluida: a.concluida as boolean, perfil: a.perfil as Perfil | null }]));
}

// ----------------------------------------------------------------- hábitos --
// Marca sem desmarcar (quando ela conclui um treino ou posta foto do treino).
// Fica FORA do arquivo de server actions de propósito: recebe userId, e uma
// action exportada assim poderia ser chamada do navegador para qualquer aluna.
// Registrar o treino de hoje vale como "Completo": se ela tinha marcado
// "Não fiz", sobe; se tinha marcado "Incompleto" de propósito, respeita.
export async function marcarHabitoInterno(userId: string, tipo: string) {
  const data = hojeBrt();
  const ja = await supa().from("habitos").select("nivel").eq("user_id", userId).eq("data", data).eq("tipo", tipo).maybeSingle();
  if (ja.data && (ja.data.nivel == null || ja.data.nivel >= 2)) return;
  await supa().from("habitos").upsert({ user_id: userId, data, tipo, nivel: null }, { onConflict: "user_id,data,tipo" });
}

export async function habitosNoPeriodo(userId: string, de: string, ate: string) {
  const { data, error } = await supa().from("habitos").select("data, tipo, nivel").eq("user_id", userId).gte("data", de).lte("data", ate);
  if (error) return [];
  return (data ?? []) as { data: string; tipo: string; nivel: number | null }[];
}

export async function ultimoHabitoPorAluna(): Promise<Record<string, string>> {
  const { data, error } = await supa().from("habitos").select("user_id, data").order("data", { ascending: false }).limit(2000);
  if (error) return {};
  const out: Record<string, string> = {};
  for (const h of data ?? []) if (!out[h.user_id as string]) out[h.user_id as string] = h.data as string;
  return out;
}

// ------------------------------------------------------------------ vídeos --
export type Video = { id: string; youtube_id: string; titulo: string; categoria: string };

export async function listarVideos(): Promise<Video[]> {
  const { data, error } = await supa().from("videos").select("id, youtube_id, titulo, categoria").order("categoria").order("titulo");
  if (error) return [];
  return (data ?? []) as Video[];
}

export async function videosPorYoutubeId(ids: string[]): Promise<Record<string, Video>> {
  if (!ids.length) return {};
  const { data } = await supa().from("videos").select("id, youtube_id, titulo, categoria").in("youtube_id", ids);
  return Object.fromEntries(((data ?? []) as Video[]).map((v) => [v.youtube_id, v]));
}

// ----------------------------------------------------------------- treinos --
export type Treino = {
  id: string;
  user_id: string;
  data: string;
  modalidade: string;
  titulo: string;
  conteudo: string;
  videos: string[];
  concluido_em: string | null;
  esforco: number | null;
  comentario: string | null;
  criado_em: string;
};

const COLUNAS_TREINO = "id, user_id, data, modalidade, titulo, conteudo, videos, concluido_em, esforco, comentario, criado_em";

export async function treinosDaAluna(userId: string, limite = 60): Promise<Treino[]> {
  const { data, error } = await supa().from("treinos").select(COLUNAS_TREINO).eq("user_id", userId).order("data", { ascending: false }).limit(limite);
  if (error) return [];
  return (data ?? []) as Treino[];
}

export async function treinoPorId(id: string): Promise<Treino | null> {
  const { data, error } = await supa().from("treinos").select(COLUNAS_TREINO).eq("id", id).maybeSingle();
  if (error) return null;
  return (data as Treino | null) ?? null;
}

// --------------------------------------------------------------- registros --
import type { Registro } from "./registro";
const COLUNAS_REGISTRO = "id, user_id, treino_id, tipo, data, titulo, duracao_s, distancia_m, kcal, fc_media, fc_max, obs, esforco, criado_em";

export async function registrosDaAluna(userId: string, limite = 30): Promise<(Registro & { esforco: number | null })[]> {
  const { data, error } = await supa().from("atividades").select(COLUNAS_REGISTRO).eq("user_id", userId).order("data", { ascending: false }).order("criado_em", { ascending: false }).limit(limite);
  if (error) return [];
  return (data ?? []) as (Registro & { esforco: number | null })[];
}

export async function registroPorId(id: string): Promise<(Registro & { esforco: number | null }) | null> {
  const { data, error } = await supa().from("atividades").select(COLUNAS_REGISTRO).eq("id", id).maybeSingle();
  if (error) return null;
  return (data as (Registro & { esforco: number | null }) | null) ?? null;
}

export async function registroDoTreino(treinoId: string): Promise<{ id: string } | null> {
  const { data } = await supa().from("atividades").select("id").eq("treino_id", treinoId).order("criado_em", { ascending: false }).limit(1).maybeSingle();
  return (data as { id: string } | null) ?? null;
}
