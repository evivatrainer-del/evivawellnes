"use server";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Ações da aula completa (migração 28): coach salva a semana colada; aluno
// posta, edita e apaga o resultado do treino do dia.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ehAdmin, ehCoach, usuarioAtual } from "@/modulos/ponte";
import { apagarResultado, atualizarTvComDias, gravarLetreiro, postarResultado, salvarSemana } from "./db";
import { avisosDoTexto } from "./letreiro";
import { ERRO_SEM_PLANO, temPlano } from "@/lib/acesso";

export type RespostaSemana = { erro?: string; salvos?: string[]; semAula?: boolean };

export async function salvarSemanaAction(dias: unknown): Promise<RespostaSemana> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre no Clube." };
  if (!ehCoach(user)) return { erro: "Só coach posta a semana." };
  const r = await salvarSemana(user, dias);
  if (!r.ok) return { erro: r.erro };
  // dia editado que está na TV: troca o conteúdo na hora, sem perder o relógio
  if (r.salvos?.length) await atualizarTvComDias(r.salvos).catch(() => {});
  revalidatePath("/clube/app", "layout");
  return { salvos: r.salvos, semAula: r.semAula };
}

export type RespostaResultado = { erro?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function postarResultadoAction(_prev: RespostaResultado, fd: FormData): Promise<RespostaResultado> {
  const data = str(fd, "data");
  const user = await usuarioAtual();
  if (!user) redirect(`/clube/entrar?volta=/clube/app/treinar/aula`);
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { erro: "Dia inválido." };
  const r = await postarResultado(user, data, {
    bloco: str(fd, "bloco"),
    rounds: str(fd, "rounds"),
    reps: str(fd, "reps"),
    tempo: str(fd, "tempo"),
    no_cap: str(fd, "no_cap"),
    carga: str(fd, "carga"),
    unidade: str(fd, "unidade"),
    texto: str(fd, "texto"),
    nivel: str(fd, "nivel"),
    turma: str(fd, "turma"),
    duracao: str(fd, "duracao"),
    kcal: str(fd, "kcal"),
    fc_max: str(fd, "fc_max"),
    fc_media: str(fd, "fc_media"),
  });
  if (!r.ok) return { erro: r.erro };
  revalidatePath("/clube/app", "layout");
  // sem âncora: o aviso de salvo (com Compartilhar no Instagram) fica no topo
  redirect(`/clube/app/treinar/aula?data=${data}&salvo=${r.checkinCriado ? "checkin" : "1"}&r=${encodeURIComponent(str(fd, "bloco"))}`);
}

export async function apagarResultadoAction(id: string): Promise<{ erro?: string }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre no Clube." };
  const r = await apagarResultado(user, String(id ?? ""));
  if (!r.erro) revalidatePath("/clube/app", "layout");
  return r;
}

// Letreiro da TV Box (letreiro.ts): avisos do admin, um por linha. A TV busca
// de novo a cada minuto; não precisa recarregar a TV.
type FormResult = { erro?: string } | undefined;
export async function salvarLetreiroAction(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user || !ehAdmin(user)) return { erro: "Só admins mexem no letreiro." };
  const avisos = avisosDoTexto(String(formData.get("avisos") ?? ""));
  const ligado = formData.get("ligado") === "on";
  const r = await gravarLetreiro({ ligado, avisos });
  if (r.erro) return { erro: r.erro };
  revalidatePath("/clube/app/admin");
  return undefined;
}
