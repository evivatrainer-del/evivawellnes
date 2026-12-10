"use server";

// Parceiros do letreiro: só admin mexe (checagem aqui no servidor).

import { revalidatePath } from "next/cache";
import { usuarioAtual } from "./auth";
import { ADMIN_EMAILS } from "./config";
import { supa } from "./db";
import { listarParceiros } from "./parceiros-db";

const BUCKET = "parceiros";
const TIPOS: Record<string, string> = { "image/png": ".png", "image/webp": ".webp", "image/jpeg": ".jpg" };

async function admin() {
  const u = await usuarioAtual();
  return !!u && ADMIN_EMAILS.includes(u.email);
}

const pronto = () => {
  revalidatePath("/clube/app", "layout");
};

const linkValido = (v: string) => {
  const t = v.trim();
  if (!t) return null;
  const url = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    return new URL(url).toString();
  } catch {
    return undefined;
  }
};

export async function adicionarParceiroAction(fd: FormData): Promise<{ erro?: string }> {
  if (!(await admin())) return { erro: "Sem permissão." };
  const nome = String(fd.get("nome") ?? "").trim().slice(0, 80);
  const link = linkValido(String(fd.get("link") ?? ""));
  const arquivo = fd.get("logo");
  if (nome.length < 2) return { erro: "Coloque o nome do parceiro." };
  if (link === undefined) return { erro: "O link não parece um endereço de site." };
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha a imagem da logo." };
  const ext = TIPOS[arquivo.type];
  if (!ext) return { erro: "A logo precisa ser PNG, WebP ou JPG (de preferência PNG com fundo transparente)." };
  if (arquivo.size > 2 * 1024 * 1024) return { erro: "A imagem passa de 2 MB. Mande uma menor." };

  const nomeArquivo = `${crypto.randomUUID()}${ext}`;
  const up = await supa().storage.from(BUCKET).upload(nomeArquivo, Buffer.from(await arquivo.arrayBuffer()), { contentType: arquivo.type });
  if (up.error) {
    console.error("[PARCEIROS]", up.error.message);
    return { erro: "Não consegui subir a imagem. Tenta de novo." };
  }
  const { data: pub } = supa().storage.from(BUCKET).getPublicUrl(nomeArquivo);
  const todos = await listarParceiros(false);
  const { error } = await supa()
    .from("parceiros")
    .insert({ nome, link, logo_url: pub.publicUrl, silhueta: fd.get("silhueta") === "1", ordem: Math.max(0, ...todos.map((p) => p.ordem)) + 1 });
  if (error) return { erro: "Não consegui salvar o parceiro." };
  pronto();
  return {};
}

export async function atualizarParceiroAction(id: string, dados: { nome?: string; link?: string; ativo?: boolean; silhueta?: boolean }): Promise<{ erro?: string }> {
  if (!(await admin())) return { erro: "Sem permissão." };
  const linha: Record<string, unknown> = {};
  if (dados.nome !== undefined) {
    if (dados.nome.trim().length < 2) return { erro: "Coloque o nome do parceiro." };
    linha.nome = dados.nome.trim().slice(0, 80);
  }
  if (dados.link !== undefined) {
    const l = linkValido(dados.link);
    if (l === undefined) return { erro: "O link não parece um endereço de site." };
    linha.link = l;
  }
  if (dados.ativo !== undefined) linha.ativo = dados.ativo;
  if (dados.silhueta !== undefined) linha.silhueta = dados.silhueta;
  const { error } = await supa().from("parceiros").update(linha).eq("id", id);
  if (error) return { erro: "Não consegui salvar." };
  pronto();
  return {};
}

export async function moverParceiroAction(id: string, direcao: -1 | 1): Promise<{ erro?: string }> {
  if (!(await admin())) return { erro: "Sem permissão." };
  const todos = await listarParceiros(false);
  const i = todos.findIndex((p) => p.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= todos.length) return {};
  const nova = [...todos];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  await Promise.all(nova.map((p, k) => supa().from("parceiros").update({ ordem: k + 1 }).eq("id", p.id)));
  pronto();
  return {};
}

export async function removerParceiroAction(id: string): Promise<{ erro?: string }> {
  if (!(await admin())) return { erro: "Sem permissão." };
  const { data } = await supa().from("parceiros").select("logo_url").eq("id", id).maybeSingle();
  const { error } = await supa().from("parceiros").delete().eq("id", id);
  if (error) return { erro: "Não consegui remover." };
  const marca = `/storage/v1/object/public/${BUCKET}/`;
  if (data?.logo_url?.includes(marca)) await supa().storage.from(BUCKET).remove([data.logo_url.split(marca)[1]]);
  pronto();
  return {};
}
