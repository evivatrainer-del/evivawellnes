"use server";

// Ações da jornada: anamnese, hábitos do jardim, repertório de vídeos e
// treinos individuais. Toda checagem de papel roda AQUI, no servidor.

import { revalidatePath } from "next/cache";
import { usuarioAtual } from "./auth";
import { ADMIN_EMAILS } from "./config";
import { supa, type User } from "./db";
import { BLOCOS, TODAS, calcularPerfil, faltando, type Respostas } from "./anamnese";
import { TIPOS_HABITO, nivelValido } from "./jardim";
import { hojeBrt, marcarHabitoInterno, treinoPorId } from "./jornada";
import { idDoYoutube } from "./youtube";
import { planoPorId } from "./investimento";
import { habitoDoRegistro, validarRegistro } from "./registro";
import { ERRO_SEM_PLANO, temPlano } from "./acesso";

const ehEquipe = (u: User | null) => !!u && (ADMIN_EMAILS.includes(u.email) || (u as { coach?: boolean }).coach === true);

// ---------------------------------------------------------------- anamnese --
// Salva a cada bloco (quem para no meio não perde nada). `concluir` só passa
// se nenhuma pergunta obrigatória visível ficou sem resposta.
export async function salvarAnamnese(respostas: Respostas, concluir: boolean): Promise<{ erro?: string; ok?: boolean }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo para salvar." };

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

// Hábito com opções (Treino, Água, Meditação, Sono): grava COMO foi hoje.
// nivel null = limpar a marcação do dia.
export async function marcarNivelHabito(tipo: string, nivel: number | null): Promise<{ ok?: boolean; erro?: string }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo." };
  if (!TIPOS_HABITO.has(tipo)) return { erro: "Hábito desconhecido." };
  const data = hojeBrt();
  if (nivel == null) {
    const { error } = await supa().from("habitos").delete().eq("user_id", user.id).eq("data", data).eq("tipo", tipo);
    if (error) return { erro: "Não consegui salvar agora." };
  } else {
    if (!Number.isInteger(nivel) || !nivelValido(tipo, nivel)) return { erro: "Opção inválida." };
    const { error } = await supa().from("habitos").upsert({ user_id: user.id, data, tipo, nivel }, { onConflict: "user_id,data,tipo" });
    if (error) {
      console.error("[HABITO_FALHOU]", error.message);
      return { erro: "Não consegui salvar agora." };
    }
  }
  revalidatePath("/clube/app", "layout");
  return { ok: true };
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
  if (t.titulo.trim().length < 2) return { erro: "Dê um título para o treino." };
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

// Registro de treino (livre, ou a conclusão de um treino prescrito quando
// vem com treinoId). Rega a árvore com o hábito do tipo, se for de hoje.
export async function registrarTreino(
  campos: Record<string, string>,
  treinoId: string | null,
): Promise<{ erro?: string; id?: string }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo." };
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };
  const hoje = hojeBrt();
  const v = validarRegistro(campos, hoje);
  if (!v.ok) return { erro: v.erro };
  const esf = Math.round(Number(campos.esforco));
  const esforco = esf >= 1 && esf <= 10 ? esf : null;

  let treino = null;
  if (treinoId) {
    treino = await treinoPorId(treinoId);
    if (!treino || treino.user_id !== user.id) return { erro: "Treino não encontrado." };
  }
  const { data, error } = await supa()
    .from("atividades")
    .insert({ user_id: user.id, origem: treino ? "treino" : "manual", treino_id: treino?.id ?? null, esforco, ...v.e, titulo: v.e.titulo ?? treino?.titulo ?? null })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[REGISTRO_FALHOU]", error?.message);
    return { erro: "Não consegui salvar agora. Tenta de novo." };
  }
  if (treino) {
    await supa().from("treinos").update({ concluido_em: new Date().toISOString(), esforco, comentario: v.e.obs }).eq("id", treino.id);
  }
  if (v.e.data === hoje) await marcarHabitoInterno(user.id, habitoDoRegistro(v.e.tipo));
  revalidatePath("/clube/app", "layout");
  return { id: data.id as string };
}

// ---------------------------------------------------------------- desafios --
// Só admin. Criar um desafio ativo desativa o anterior (a árvore da aluna
// acompanha o desafio ativo).
export async function salvarDesafio(d: {
  id?: string;
  nome: string;
  descricao: string;
  inicio: string;
  fim: string;
  premio: string;
  regra: string;
  meta_dias: string;
  top_n: string;
  ativar: boolean;
}): Promise<{ erro?: string; ok?: boolean }> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return { erro: "Só admins criam desafio." };
  if (d.nome.trim().length < 3) return { erro: "Dê um nome para o desafio." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(d.fim) || d.fim < d.inicio) return { erro: "Confira as datas de início e fim." };
  const regra = ["meta", "ranking", "sem_premio"].includes(d.regra) ? d.regra : "meta";
  const meta = Number(d.meta_dias);
  const top = Number(d.top_n);
  const dias = Math.round((Date.parse(d.fim) - Date.parse(d.inicio)) / 86400000) + 1;
  if (regra === "meta" && (!Number.isInteger(meta) || meta < 1 || meta > dias)) return { erro: `A meta precisa ser entre 1 e ${dias} dias.` };
  if (regra === "ranking" && (!Number.isInteger(top) || top < 1 || top > 50)) return { erro: "Quantas ganham? (1 a 50)" };
  if (regra !== "sem_premio" && !d.premio.trim()) return { erro: "Qual é o prêmio?" };
  const linha = {
    nome: d.nome.trim().slice(0, 80),
    descricao: d.descricao.trim().slice(0, 600),
    inicio: `${d.inicio}T00:00:00-03:00`,
    fim: `${d.fim}T23:59:59-03:00`,
    premio: regra === "sem_premio" ? null : d.premio.trim().slice(0, 160),
    regra,
    meta_dias: regra === "meta" ? meta : null,
    top_n: regra === "ranking" ? top : null,
  };
  if (d.ativar) await supa().from("challenges").update({ ativo: false }).neq("id", d.id ?? "00000000-0000-0000-0000-000000000000");
  const r = d.id
    ? await supa().from("challenges").update({ ...linha, ...(d.ativar ? { ativo: true } : {}) }).eq("id", d.id)
    : await supa().from("challenges").insert({ ...linha, ativo: d.ativar });
  if (r.error) {
    console.error("[DESAFIO_FALHOU]", r.error.message);
    return { erro: "Não consegui salvar o desafio." };
  }
  revalidatePath("/clube", "layout");
  return { ok: true };
}

export async function ativarDesafio(id: string, ativo: boolean): Promise<void> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return;
  if (ativo) await supa().from("challenges").update({ ativo: false }).neq("id", id);
  await supa().from("challenges").update({ ativo }).eq("id", id);
  revalidatePath("/clube", "layout");
}

// ------------------------------------------------------------ investimento --
// A aluna aceita um plano. Grava a escolha (a equipe vê no admin) e a tela
// libera o botão de chamar a Lu no WhatsApp para pagar.
export async function escolherPlanoInvestimento(id: string): Promise<{ ok?: boolean; erro?: string }> {
  const user = await usuarioAtual();
  if (!user) return { erro: "Entre de novo." };
  if (!planoPorId(id)) return { erro: "Plano desconhecido." };
  const { error } = await supa().from("users").update({ plano_escolhido: id, plano_escolhido_em: new Date().toISOString() }).eq("id", user.id);
  if (error) {
    console.error("[PLANO_FALHOU]", error.message);
    return { erro: "Não consegui salvar sua escolha agora. Tenta de novo." };
  }
  revalidatePath("/clube/app", "layout");
  return { ok: true };
}
