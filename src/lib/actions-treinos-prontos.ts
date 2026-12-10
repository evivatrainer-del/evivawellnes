"use server";

// Treinos prontos (planejamento por modalidade, nível e semana). Só a equipe
// mexe; a checagem roda aqui no servidor.

import { revalidatePath } from "next/cache";
import { usuarioAtual } from "./auth";
import { supa } from "./db";
import { ehEquipe } from "./equipe";
import { MODALIDADES } from "./treinos-ui";
import { nivelValidoTreino } from "./treinos-prontos";

export type ModeloEntrada = {
  id?: string;
  modalidade: string;
  nivel: string;
  semana: number;
  ordem: number;
  titulo: string;
  conteudo: string;
  videos: string[];
};

const pronto = () => {
  revalidatePath("/clube/app/admin/treinos-prontos");
  revalidatePath("/clube/app/admin/alunas", "layout");
};

export async function salvarTreinoProntoAction(m: ModeloEntrada): Promise<{ erro?: string; id?: string }> {
  if (!ehEquipe(await usuarioAtual())) return { erro: "Sem permissão." };
  if (!MODALIDADES.some((x) => x.v === m.modalidade)) return { erro: "Escolha a modalidade." };
  if (!nivelValidoTreino(m.nivel)) return { erro: "Escolha o nível." };
  const semana = Math.trunc(Number(m.semana));
  if (!(semana >= 1 && semana <= 52)) return { erro: "A semana vai de 1 a 52." };
  if (m.titulo.trim().length < 2) return { erro: "Dê um título para o treino." };
  const linha = {
    modalidade: m.modalidade,
    nivel: m.nivel,
    semana,
    ordem: Math.max(1, Math.min(20, Math.trunc(Number(m.ordem)) || 1)),
    titulo: m.titulo.trim().slice(0, 120),
    conteudo: m.conteudo.slice(0, 20000),
    videos: [...new Set(m.videos.filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v)))].slice(0, 12),
    atualizado_em: new Date().toISOString(),
  };
  const q = m.id ? supa().from("treinos_modelo").update(linha).eq("id", m.id).select("id").single() : supa().from("treinos_modelo").insert(linha).select("id").single();
  const { data, error } = await q;
  if (error) {
    console.error("[TREINOS_PRONTOS]", error.message);
    return { erro: "Não consegui salvar. Tenta de novo." };
  }
  pronto();
  return { id: data.id };
}

export async function apagarTreinoProntoAction(id: string): Promise<{ erro?: string }> {
  if (!ehEquipe(await usuarioAtual())) return { erro: "Sem permissão." };
  const { error } = await supa().from("treinos_modelo").delete().eq("id", id);
  if (error) return { erro: "Não consegui apagar." };
  pronto();
  return {};
}
