"use server";

// Ações da jornada: anamnese, hábitos do jardim, repertório de vídeos e
// treinos individuais. Toda checagem de papel roda AQUI, no servidor.

import { revalidatePath } from "next/cache";
import { usuarioAtual } from "./auth";
import { ADMIN_EMAILS } from "./config";
import { supa, type User } from "./db";
import { BLOCOS, TODAS, calcularPerfil, faltando, type Respostas } from "./anamnese";
import { TIPOS_HABITO } from "./jardim";
import { hojeBrt, marcarHabitoInterno, treinoPorId } from "./jornada";
import { idDoYoutube } from "./youtube";

const ehEquipe = (u: User | null) => !!u && (ADMIN_EMAILS.includes(u.email) || (u as { coach?: boolean }).coach === true);

// ---------------------------------------------------------------- anamnese --
// Salva a cada bloco (quem para no meio não perde nada). `concluir` só passa
// se nenhuma pergunta obrigatória visível ficou sem resposta.
export async function salvarAnamnese(respostas: Respostas, concluir: boolean): Promise<{ erro?: string; ok?: boolean }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo pra salvar." };

  // só guarda o que é pergunta conhecida (nada de campo arbitrário no banco)
  const ids = new Set(TODAS.map((p) => p.id));
  const limpas: Respostas = {};
  for (const [k, v] of Object.entries(respostas)) {
    if (!ids.has(k)) continue;
    limpas[k] = typeof v === "string" ? v.slice(0, 1000) : Array.isArray(v) ? v.slice(0, 20).map((x) => String(x).slice(0, 60)) : v;
  }
  if (concluir) {
    const falta = BLOCOS.flatMap((b) => faltando(b, limpas));
    if (falta.length) return { erro: `Falta responder: ${falta[0].texto}` };
  }
  const perfil = calcularPerfil(limpas);
  const { error } = await supa()
    .from("anamneses")
    .upsert({ user_id: user.id, respostas: limpas, perfil, concluida: concluir, atualizado_em: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) {
    console.error("[ANAMNESE_FALHOU]", error.message);
    return { erro: "Não consegui salvar agora. Tenta de novo." };
  }
  revalidatePath("/clube/app", "layout");
  return { ok: true };
}

// ----------------------------------------------------------------- hábitos --
// Liga/desliga um hábito de HOJE (fuso de Brasília). Devolve o estado novo.
export async function alternarHabito(tipo: string): Promise<{ marcado?: boolean; erro?: string }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo." };
  if (!TIPOS_HABITO.has(tipo)) return { erro: "Hábito desconhecido." };
  const data = hojeBrt();
  const ja = await supa().from("habitos").select("tipo").eq("user_id", user.id).eq("data", data).eq("tipo", tipo).maybeSingle();
  if (ja.data) {
    await supa().from("habitos").delete().eq("user_id", user.id).eq("data", data).eq("tipo", tipo);
    revalidatePath("/clube/app", "layout");
    return { marcado: false };
  }
  const { error } = await supa().from("habitos").insert({ user_id: user.id, data, tipo });
  if (error) return { erro: "Não consegui marcar agora." };
  revalidatePath("/clube/app", "layout");
  return { marcado: true };
}


// ------------------------------------------------------------------ vídeos --
export async function adicionarVideo(url: string, categoria: string, tituloManual: string): Promise<{ erro?: string; ok?: boolean }> {
  const user = await usuarioAtual();
  if (!ehEquipe(user)) return { erro: "Sem permissão." };
  const id = idDoYoutube(url);
  if (!id) return { erro: "Não reconheci esse link do YouTube." };
  let titulo = tituloManual.trim();
  if (!titulo) {
    // título oficial pelo oEmbed (público, sem chave)
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { cache: "no-store" });
      if (r.ok) titulo = String((await r.json()).title ?? "").slice(0, 160);
    } catch {
      /* sem título automático: usa o padrão abaixo */
    }
  }
  const { error } = await supa()
    .from("videos")
    .upsert({ youtube_id: id, titulo: titulo || `Vídeo ${id}`, categoria: categoria || "outro" }, { onConflict: "youtube_id" });
  if (error) return { erro: "Não consegui salvar o vídeo." };
  revalidatePath("/clube/app/admin/videos");
  return { ok: true };
}

export async function removerVideo(id: string): Promise<void> {
  const user = await usuarioAtual();
  if (!ehEquipe(user)) return;
  await supa().from("videos").delete().eq("id", id);
  revalidatePath("/clube/app/admin/videos");
}

// ----------------------------------------------------------------- treinos --
export type NovoTreino = {
  alunas: string[];
  data: string;
  modalidade: string;
  titulo: string;
  conteudo: string;
  videos: string[]; // youtube ids
};

export async function criarTreino(t: NovoTreino): Promise<{ erro?: string; ok?: boolean; criados?: number }> {
  const user = await usuarioAtual();
  if (!ehEquipe(user)) return { erro: "Sem permissão." };
  if (!t.alunas.length) return { erro: "Escolha pelo menos uma aluna." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.data)) return { erro: "Escolha a data do treino." };
  if (t.titulo.trim().length < 2) return { erro: "Dê um título pro treino." };
  const videos = [...new Set(t.videos.filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v)))].slice(0, 12);
  const linhas = t.alunas.slice(0, 200).map((user_id) => ({
    user_id,
    data: t.data,
    modalidade: t.modalidade.slice(0, 30) || "forca",
    titulo: t.titulo.trim().slice(0, 120),
    conteudo: t.conteudo.slice(0, 20000),
    videos,
    criado_por: user!.id,
  }));
  const { error } = await supa().from("treinos").insert(linhas);
  if (error) {
    console.error("[TREINO_FALHOU]", error.message);
    return { erro: "Não consegui salvar o treino." };
  }
  revalidatePath("/clube/app", "layout");
  return { ok: true, criados: linhas.length };
}

export async function apagarTreino(id: string): Promise<void> {
  const user = await usuarioAtual();
  if (!ehEquipe(user)) return;
  await supa().from("treinos").delete().eq("id", id);
  revalidatePath("/clube/app", "layout");
}

export async function concluirTreino(id: string, esforco: number, comentario: string): Promise<{ erro?: string; ok?: boolean }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo." };
  const t = await treinoPorId(id);
  if (!t || t.user_id !== user.id) return { erro: "Treino não encontrado." };
  const e = Math.round(Number(esforco));
  const { error } = await supa()
    .from("treinos")
    .update({
      concluido_em: new Date().toISOString(),
      esforco: e >= 1 && e <= 10 ? e : null,
      comentario: comentario.trim().slice(0, 1000) || null,
    })
    .eq("id", id);
  if (error) return { erro: "Não consegui registrar agora." };
  await marcarHabitoInterno(user.id, "treino");
  revalidatePath("/clube/app", "layout");
  return { ok: true };
}
