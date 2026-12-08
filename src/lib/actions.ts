"use server";

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  supa,
  desafioAtivo,
  usuarioPorEmail,
  timePorConvite,
} from "./db";
import { criarSessao, encerrarSessao, usuarioAtual } from "./auth";
import { marcarHabitoInterno } from "./jornada";
import { ADMIN_EMAILS, PONTOS, STATUS_LEAD } from "./config";
import { cpfValido, idade, soDigitos, validaNascimento } from "./pessoa";
import {
  PARQ_VERSAO,
  PERGUNTAS_PARQ,
  declaracaoParq,
  documentoCanonico,
  ehParqPositivo,
  type RespostasParq,
  type Signatario,
} from "./parq";
import { ERRO_SEM_PLANO, temPlano } from "./acesso";

export type FormResult = { erro?: string } | undefined;

const ALFABETO_CONVITE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function gerarConvite() {
  return Array.from(crypto.randomBytes(6))
    .map((b) => ALFABETO_CONVITE[b % ALFABETO_CONVITE.length])
    .join("");
}

// ---------- Conta ----------

export async function cadastrar(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const nome = String(formData.get("nome") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const whatsapp = String(formData.get("whatsapp") ?? "").replace(/\D/g, "");
  const senha = String(formData.get("senha") ?? "");
  const jaTreina = formData.get("ja_treina") === "sim";
  const convite = String(formData.get("convite") ?? "").trim().toUpperCase();

  if (nome.length < 2) return { erro: "Conta para gente o seu nome." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { erro: "Esse email não parece válido." };
  if (whatsapp.length < 10) return { erro: "Coloca seu WhatsApp com DDD." };
  if (senha.length < 6) return { erro: "A senha precisa de pelo menos 6 caracteres." };

  if (await usuarioPorEmail(email)) {
    return { erro: "Já existe conta com esse email. Tenta entrar." };
  }

  let teamId: string | null = null;
  if (convite) {
    const time = await timePorConvite(convite);
    if (!time) return { erro: "Código de convite não encontrado. Confere com a sua capitã." };
    teamId = time.id;
  }

  const { data, error } = await supa()
    .from("users")
    .insert({
      nome,
      email,
      whatsapp,
      senha_hash: bcrypt.hashSync(senha, 10),
      ja_treina: jaTreina,
      team_id: teamId,
    })
    .select("id")
    .single();
  if (error || !data) return { erro: "Não consegui criar sua conta agora. Tenta de novo." };

  await criarSessao(data.id);
  // conta nova começa pela anamnese: é dela que sai o treino
  redirect("/clube/app/anamnese");
}

export async function entrar(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const senha = String(formData.get("senha") ?? "");
  const user = await usuarioPorEmail(email);
  if (!user || !bcrypt.compareSync(senha, user.senha_hash)) {
    return { erro: "Email ou senha não bateram. Tenta de novo." };
  }
  await criarSessao(user.id);
  redirect("/clube/app");
}

export async function sair() {
  await encerrarSessao();
  redirect("/clube");
}

// ---------- Senha ----------
// O Clube não tem "esqueci minha senha" por email (exigiria serviço de envio).
// O destravamento é pelo admin: gera uma senha temporária, o consultor passa
// para o atleta, e o atleta troca aqui no perfil quando quiser.

// 8 caracteres do alfabeto sem ambiguidade (nada de O/0, I/1) — é senha para
// ser ditada no WhatsApp sem o atleta errar.
function gerarSenhaTemporaria() {
  return Array.from(crypto.randomBytes(8))
    .map((b) => ALFABETO_CONVITE[b % ALFABETO_CONVITE.length])
    .join("");
}

export async function resetarSenhaAtleta(
  id: string
): Promise<{ senha?: string; erro?: string }> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return { erro: "Só admins resetam senha." };

  const senha = gerarSenhaTemporaria();
  const { error } = await supa()
    .from("users")
    .update({ senha_hash: bcrypt.hashSync(senha, 10) })
    .eq("id", id);
  if (error) return { erro: "Não consegui resetar agora. Tenta de novo." };

  return { senha };
}

export type TrocaSenhaResult = { erro?: string; ok?: boolean } | undefined;

export async function trocarMinhaSenha(
  _prev: TrocaSenhaResult,
  formData: FormData
): Promise<TrocaSenhaResult> {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");

  const atual = String(formData.get("atual") ?? "");
  const nova = String(formData.get("nova") ?? "");
  if (!bcrypt.compareSync(atual, user.senha_hash)) return { erro: "A senha atual não bateu." };
  if (nova.length < 6) return { erro: "A senha nova precisa de pelo menos 6 caracteres." };
  if (nova === atual) return { erro: "A senha nova tem que ser diferente da atual." };

  const { error } = await supa()
    .from("users")
    .update({ senha_hash: bcrypt.hashSync(nova, 10) })
    .eq("id", user.id);
  if (error) return { erro: "Não consegui salvar agora. Tenta de novo." };

  return { ok: true };
}

// ---------- Seleção (time) ----------

export async function criarSelecao(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };
  if (user.team_id) return { erro: "Você já tem equipe. Fala com a gente para trocar." };

  const nome = String(formData.get("nome") ?? "").trim();
  const premio = String(formData.get("premio") ?? "").trim().slice(0, 200);
  if (nome.length < 3) return { erro: "Dá um nome para sua equipe (3 letras ou mais)." };

  // convite é único — em caso de colisão, tenta outro código
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    let r = await supa()
      .from("teams")
      .insert({ nome, convite: gerarConvite(), capitao_id: user.id, premio })
      .select("id")
      .single();
    // se a coluna premio ainda não existir no banco, cria sem ela
    if (r.error && r.error.message.includes("premio")) {
      r = await supa()
        .from("teams")
        .insert({ nome, convite: gerarConvite(), capitao_id: user.id })
        .select("id")
        .single();
    }
    const { data, error } = r;
    if (!error && data) {
      await supa().from("users").update({ team_id: data.id }).eq("id", user.id);
      revalidatePath("/clube/app", "layout");
      return undefined;
    }
    if (error && !error.message.includes("duplicate")) {
      return { erro: "Não consegui criar a equipe agora. Tenta de novo." };
    }
  }
  return { erro: "Não consegui criar a equipe agora. Tenta de novo." };
}

export async function entrarSelecao(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };
  if (user.team_id) return { erro: "Você já está numa equipe." };

  const convite = String(formData.get("convite") ?? "").trim().toUpperCase();
  const time = await timePorConvite(convite);
  if (!time) return { erro: "Código não encontrado. Confere com a sua capitã." };

  await supa().from("users").update({ team_id: time.id }).eq("id", user.id);
  revalidatePath("/clube/app", "layout");
  return undefined;
}

export async function definirPremio(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!user.team_id) return { erro: "Você precisa estar numa equipe." };

  const time = await supa().from("teams").select("capitao_id").eq("id", user.team_id).maybeSingle();
  if (time.data?.capitao_id !== user.id) {
    return { erro: "Só a capitã define o prêmio." };
  }

  const premio = String(formData.get("premio") ?? "").trim().slice(0, 200);
  const { error } = await supa().from("teams").update({ premio }).eq("id", user.team_id);
  if (error) return { erro: "Não consegui salvar o prêmio. Roda a atualização do banco." };

  revalidatePath("/clube/app", "layout");
  return undefined;
}

// ---------- Check-in ----------

const TIPOS_FOTO: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/heic": ".heic",
};

export async function fazerCheckin(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };

  const desafio = await desafioAtivo();
  if (!desafio) return { erro: "Nenhum desafio ativo agora. Já já começa o próximo." };

  const titulo = String(formData.get("titulo") ?? "").trim();
  const tipo = formData.get("tipo") === "studio" ? "studio" : "fora";
  const foto = formData.get("foto");

  if (titulo.length < 2) return { erro: "Conta para gente o que foi o treino de hoje." };
  if (!(foto instanceof File) || foto.size === 0) {
    return { erro: "O check-in só vale com foto. Manda aquela suada." };
  }
  if (foto.size > 10 * 1024 * 1024) return { erro: "Foto muito pesada — máximo 10MB." };
  const ext = TIPOS_FOTO[foto.type];
  if (!ext) return { erro: "Formato de foto não suportado. Usa JPG, PNG ou WebP." };

  // 1 check-in por dia (horário de Brasília, UTC-3): início do dia local em UTC
  const diaLocal = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const inicioDoDia = `${diaLocal}T03:00:00Z`;
  const { count } = await supa()
    .from("checkins")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("challenge_id", desafio.id)
    .gte("criado_em", inicioDoDia);
  if ((count ?? 0) > 0) return { erro: "Você já garantiu o ponto de hoje. Amanhã tem mais." };

  // sobe a foto para o Storage (bucket público "checkins")
  const nomeArquivo = `${crypto.randomUUID()}${ext}`;
  const upload = await supa()
    .storage.from("checkins")
    .upload(nomeArquivo, Buffer.from(await foto.arrayBuffer()), { contentType: foto.type });
  if (upload.error) return { erro: "Não consegui subir a foto. Tenta de novo." };
  const { data: publica } = supa().storage.from("checkins").getPublicUrl(nomeArquivo);

  const { error } = await supa().from("checkins").insert({
    user_id: user.id,
    challenge_id: desafio.id,
    titulo,
    tipo,
    foto: publica.publicUrl,
    pontos: tipo === "studio" ? PONTOS.treinoNoStudio : PONTOS.treinoFora,
  });
  if (error) return { erro: "Não consegui salvar o check-in. Tenta de novo." };

  // a foto do treino também rega o jardim
  await marcarHabitoInterno(user.id, tipo === "studio" ? "treino" : "movimento").catch(() => {});

  revalidatePath("/clube/app", "layout");
  redirect("/clube/app/comunidade");
}

export async function excluirCheckin(checkinId: string) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");

  const { data: checkin } = await supa()
    .from("checkins")
    .select("id, user_id, foto")
    .eq("id", checkinId)
    .maybeSingle();
  if (!checkin || checkin.user_id !== user.id) return; // só o dono exclui

  await supa().from("checkins").delete().eq("id", checkinId);
  const arquivo = String(checkin.foto).split("/").pop();
  if (arquivo) await supa().storage.from("checkins").remove([arquivo]);

  revalidatePath("/clube/app", "layout");
}

// ---------- Comentários ----------

export async function comentar(checkinId: string, _prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return { erro: ERRO_SEM_PLANO };

  const texto = String(formData.get("texto") ?? "").trim();
  if (texto.length === 0) return { erro: "Escreve alguma coisa." };
  if (texto.length > 300) return { erro: "Comentário muito longo (máximo 300)." };

  const { error } = await supa()
    .from("comentarios")
    .insert({ checkin_id: checkinId, user_id: user.id, texto });
  if (error) return { erro: "Não consegui comentar agora. Tenta de novo." };

  revalidatePath("/clube/app");
  return undefined;
}

// ---------- Captação de leads (aula experimental) ----------

export async function salvarLead(dados: {
  nome: string;
  telefone: string;
  email: string;
  interesse: string;
  // ficha completa — só a página /experimental manda; nos outros botões do
  // site vem vazio e o consultor completa no kanban
  cpf?: string;
  dataNascimento?: string;
  cep?: string;
  origem?: string;
}): Promise<string | null> {
  const nome = dados.nome.trim().slice(0, 120);
  const telefone = dados.telefone.replace(/\D/g, "").slice(0, 15);
  const email = dados.email.trim().toLowerCase().slice(0, 160);
  if (!nome || !telefone) return null;

  const base = {
    nome,
    telefone,
    email,
    interesse: dados.interesse.slice(0, 160),
    origem: dados.origem?.slice(0, 40) || "site",
  };
  const ficha = fichaLimpa({
    cpf: dados.cpf,
    data_nascimento: dados.dataNascimento,
    cep: dados.cep,
  });

  // melhor perder o registro do que travar o caminho para o WhatsApp
  try {
    const inserir = (linha: Record<string, unknown>) =>
      supa().from("leads").insert(linha).select("id").single();

    let r = await inserir({ ...base, ...ficha });
    // se a atualização 09 ainda não rodou no banco, salva sem a ficha em vez
    // de perder o lead inteiro (os dados seguem na mensagem do WhatsApp)
    if (r.error && /cpf|data_nascimento|cep/.test(r.error.message)) {
      r = await inserir(base);
    }
    if (r.error) console.error("[LEAD_FALHOU]", r.error.message);
    return r.data?.id ?? null;
  } catch (e) {
    // Sem esse log, um Supabase pausado come todo lead em silêncio.
    console.error("[LEAD_FALHOU]", e);
    return null;
  }
}

// Normaliza CPF/nascimento/CEP para o banco: só dígitos no CPF e no CEP, data em
// ISO ou null (coluna `date` não aceita string vazia). Campo não informado
// simplesmente não entra no update/insert.
function fichaLimpa(dados: {
  cpf?: string | null;
  data_nascimento?: string | null;
  cep?: string | null;
}) {
  const out: Record<string, string | null> = {};
  if (dados.cpf !== undefined) {
    const so = (dados.cpf ?? "").replace(/\D/g, "").slice(0, 11);
    out.cpf = so.length === 11 ? so : null;
  }
  if (dados.data_nascimento !== undefined) {
    const d = (dados.data_nascimento ?? "").trim();
    out.data_nascimento = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  }
  if (dados.cep !== undefined) {
    const so = (dados.cep ?? "").replace(/\D/g, "").slice(0, 8);
    out.cep = so.length === 8 ? so : null;
  }
  return out;
}

// Ficha preenchida pelo consultor direto no card do kanban — os dados que o
// lead do site não traz (CPF, nascimento, email, CEP).
export async function salvarFichaLead(
  id: string,
  ficha: { cpf: string; dataNascimento: string; email: string; cep: string }
): Promise<{ erro?: string }> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return { erro: "Sem permissão." };

  const cpfSo = ficha.cpf.replace(/\D/g, "");
  if (cpfSo && cpfSo.length !== 11) return { erro: "CPF precisa de 11 dígitos." };
  const cepSo = ficha.cep.replace(/\D/g, "");
  if (cepSo && cepSo.length !== 8) return { erro: "CEP precisa de 8 dígitos." };
  const email = ficha.email.trim().toLowerCase().slice(0, 160);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { erro: "Esse email não parece válido." };
  }

  const { error } = await supa()
    .from("leads")
    .update({
      email,
      ...fichaLimpa({ cpf: cpfSo, data_nascimento: ficha.dataNascimento, cep: cepSo }),
    })
    .eq("id", id);
  if (error) return { erro: "Não consegui salvar. Roda a atualização 09 do banco." };

  revalidatePath("/clube/app/admin");
  return {};
}

// Kanban do admin: novo -> em_contato -> confirmado -> veio -> em_negociacao
// -> matriculou, ou perdido a qualquer momento (ver STATUS_LEAD em config).
// observacao é opcional (ex.: motivo de ter marcado como perdido).
export async function moverStatusLead(id: string, status: string, observacao?: string): Promise<void> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return;
  if (!STATUS_LEAD.some((c) => c.status === status)) return;
  try {
    const dados: { status: string; observacao?: string } = { status };
    if (observacao !== undefined) dados.observacao = observacao.trim().slice(0, 300);
    await supa().from("leads").update(dados).eq("id", id);
  } catch {
    /* silencioso -- não trava a página do admin */
  }
  revalidatePath("/clube/app/admin");
}

// Editar a observação sem mudar o status (anotar algo a qualquer momento).
// Devolve erro em vez de engolir: falha silenciosa aqui aparecia para o consultor
// como "escrevi e sumiu" -- o revalidate trazia de volta a versão sem a nota.
export async function salvarObservacaoLead(id: string, observacao: string): Promise<{ erro?: string }> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) {
    return { erro: "Sessão expirada. Entra de novo para salvar." };
  }
  try {
    const { error } = await supa()
      .from("leads")
      .update({ observacao: observacao.trim().slice(0, 300) })
      .eq("id", id);
    if (error) return { erro: "Não consegui salvar a observação. Tenta de novo." };
  } catch {
    return { erro: "Não consegui salvar a observação. Tenta de novo." };
  }
  revalidatePath("/clube/app/admin");
  return {};
}

export async function excluirLead(id: string): Promise<void> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return;
  await supa().from("leads").delete().eq("id", id);
  revalidatePath("/clube/app/admin");
}

// Completa um lead já salvo com o que veio DEPOIS da gravação. Todos os
// campos são opcionais: o modal grava o lead assim que tem nome + WhatsApp e
// vai completando a ficha a cada tela seguinte — email, ficha da
// /experimental e o boletim de visita chegam em updates separados, conforme
// a pessoa avança. Mesma regra do salvarLead — nunca travar o fluxo.
export async function completarLead(
  id: string,
  extras: {
    nome?: string;
    telefone?: string;
    email?: string;
    cpf?: string;
    dataNascimento?: string;
    cep?: string;
    objetivo?: string;
    experiencia?: string;
    lesao?: string;
  }
): Promise<void> {
  if (!id) return;

  const patch: Record<string, string | null> = {
    ...fichaLimpa({
      cpf: extras.cpf,
      data_nascimento: extras.dataNascimento,
      cep: extras.cep,
    }),
  };
  if (extras.nome !== undefined) {
    const nome = extras.nome.trim().slice(0, 120);
    if (nome) patch.nome = nome;
  }
  if (extras.telefone !== undefined) {
    const tel = extras.telefone.replace(/\D/g, "").slice(0, 15);
    if (tel) patch.telefone = tel;
  }
  if (extras.email !== undefined) {
    patch.email = extras.email.trim().toLowerCase().slice(0, 160);
  }
  if (extras.objetivo !== undefined) patch.objetivo = extras.objetivo.slice(0, 80);
  if (extras.experiencia !== undefined) {
    patch.experiencia = extras.experiencia.slice(0, 80);
  }
  if (extras.lesao !== undefined) patch.lesao = extras.lesao.slice(0, 160);
  if (Object.keys(patch).length === 0) return;

  try {
    const r = await supa().from("leads").update(patch).eq("id", id);
    // se a atualização 09 ainda não rodou no banco, salva sem a ficha em vez
    // de perder o resto do update (mesma regra do salvarLead)
    if (r.error && /cpf|data_nascimento|cep/.test(r.error.message)) {
      const semFicha = { ...patch };
      delete semFicha.cpf;
      delete semFicha.data_nascimento;
      delete semFicha.cep;
      if (Object.keys(semFicha).length > 0) {
        await supa().from("leads").update(semFicha).eq("id", id);
      }
    }
  } catch {
    /* silencioso de propósito */
  }
}

// Medição do funil de agendamento: uma linha por tela vista, agrupadas pela
// `sessao` de cada abertura do modal. É o que responde "em que passo as
// pessoas desistem?" — sem isso, acesso sem lead é um mistério sem pista.
//
// Fire-and-forget do cliente; falha não trava nada. O log existe porque a
// tabela (supabase/atualizacao-11.sql) pode ainda não ter sido colada no SQL
// Editor — sem ele a coleta morta seria invisível.
export async function registrarEventoFunil(dados: {
  sessao: string;
  evento: string;
  etapa?: string;
  origem?: string;
}): Promise<void> {
  if (!dados.sessao || !dados.evento) return;
  try {
    const { error } = await supa().from("eventos_funil").insert({
      sessao: dados.sessao.slice(0, 40),
      evento: dados.evento.slice(0, 24),
      etapa: dados.etapa?.slice(0, 24) ?? null,
      origem: dados.origem?.slice(0, 40) ?? null,
    });
    if (error) console.error("[EVENTO_FALHOU]", error.message);
  } catch (e) {
    console.error("[EVENTO_FALHOU]", e);
  }
}

// ---------- Coaches (admin) ----------
// Cadastro do WhatsApp dos coaches: hoje alimenta o botão de envio manual
// no admin; é a base para automatizar o repasse do lead via API depois.

export async function adicionarCoach(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return { erro: "Só admins mexem nos coaches." };

  const nome = String(formData.get("nome") ?? "").trim().slice(0, 80);
  const whatsapp = String(formData.get("whatsapp") ?? "").replace(/\D/g, "").slice(0, 15);
  if (nome.length < 2) return { erro: "Me diz o nome do coach." };
  if (whatsapp.length < 10) return { erro: "Coloca o WhatsApp do coach com DDD." };

  const { error } = await supa().from("coaches").insert({ nome, whatsapp });
  if (error) return { erro: "Não consegui salvar. Roda a atualização 04 do banco." };

  revalidatePath("/clube/app/admin");
  return undefined;
}

export async function removerCoach(id: string) {
  const user = await usuarioAtual();
  if (!user || !ADMIN_EMAILS.includes(user.email)) return;
  await supa().from("coaches").delete().eq("id", id);
  revalidatePath("/clube/app/admin");
}

// ---------- Fistbump ----------

export async function fistbump(checkinId: string) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return;

  const { data } = await supa()
    .from("fistbumps")
    .select("checkin_id")
    .eq("checkin_id", checkinId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (data) {
    await supa().from("fistbumps").delete().eq("checkin_id", checkinId).eq("user_id", user.id);
  } else {
    await supa().from("fistbumps").insert({ checkin_id: checkinId, user_id: user.id });
  }
  revalidatePath("/clube/app");
}

// ---------- PARQ do aluno já matriculado (régua parq_pendente do CorePV) ----------
// Registro NOSSO — a API da Pacto é só leitura, então isso não assina o PARQ
// lá; o CorePV cruza matrícula/telefone com essa tabela para parar de cobrar
// quem já respondeu, e a recepção anexa o comprovante no cadastro citando o
// protocolo (ver supabase/atualizacao-10.sql para o desenho da assinatura).

// Protocolo do documento: FLK-<AAMM>-<4 dígitos>. Curto de propósito, o Igor
// vai ler e digitar isso. Não é segredo nem autenticação — quem abre o
// comprovante por URL usa o id uuid.
function gerarProtocolo() {
  const agora = new Date();
  const aa = String(agora.getFullYear()).slice(2);
  const mm = String(agora.getMonth() + 1).padStart(2, "0");
  const n = crypto.randomInt(0, 10000);
  return `FLK-${aa}${mm}-${String(n).padStart(4, "0")}`;
}

export type ResultadoParq =
  | { ok: true; id: string; protocolo: string }
  // Migração 10 ainda não rodou: as respostas foram salvas, a assinatura não
  // pôde ser arquivada. Melhor que perder o PARQ inteiro do atleta.
  | { ok: true; id: string; protocolo: ""; semAssinatura: true }
  | { ok: false; erro: string };

// 42703 = undefined_column (Postgres). PGRST204 = o schema cache do Supabase
// não conhece a coluna. Os dois querem dizer "a migração 10 não rodou aqui".
const COLUNA_FALTANDO = ["42703", "PGRST204"];

export async function assinarParq(dados: {
  matricula: string;
  nome: string;
  telefone: string;
  cpf: string;
  nascimento: string;
  respostas: Record<string, boolean>;
  objetivos: string;
  querAvaliacao: boolean;
  responsavel: { nome: string; cpf: string; parentesco: string } | null;
  assinaturaPng: string;
  aceite: boolean;
}): Promise<ResultadoParq> {
  // Revalida tudo aqui: o cliente valida para dar feedback, o servidor valida
  // porque é ele que assina.
  const nome = dados.nome.trim().slice(0, 120);
  const telefone = dados.telefone.replace(/\D/g, "").slice(0, 15);
  const cpf = soDigitos(dados.cpf);
  const nascimento = dados.nascimento.trim();

  if (nome.length < 2) return { ok: false, erro: "Nome incompleto." };
  if (telefone.length < 10) return { ok: false, erro: "WhatsApp incompleto." };
  if (!cpfValido(cpf)) return { ok: false, erro: "Confere esse CPF." };
  const erroNascimento = validaNascimento(nascimento);
  if (erroNascimento) return { ok: false, erro: erroNascimento };
  if (!dados.aceite) return { ok: false, erro: "Falta marcar o aceite da declaração." };
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dados.assinaturaPng)) {
    return { ok: false, erro: "Assinatura inválida — assina de novo." };
  }
  if (dados.assinaturaPng.length > 400_000) {
    return { ok: false, erro: "Assinatura muito grande — limpa e assina de novo." };
  }

  const respostas: RespostasParq = {};
  for (const p of PERGUNTAS_PARQ) {
    const v = dados.respostas[p.chave];
    if (typeof v !== "boolean") return { ok: false, erro: "Responde todas as 7 perguntas." };
    respostas[p.chave] = v;
  }

  // Menor de 18 assina pelo responsável legal — assinatura do próprio menor
  // não vale.
  const menor = idade(nascimento) < 18;
  let responsavel: { nome: string; cpf: string; parentesco: string } | null = null;
  if (menor) {
    const rNome = (dados.responsavel?.nome ?? "").trim().slice(0, 120);
    const rCpf = soDigitos(dados.responsavel?.cpf ?? "");
    const rParentesco = (dados.responsavel?.parentesco ?? "").trim().slice(0, 40);
    if (rNome.length < 2) return { ok: false, erro: "Falta o nome do responsável." };
    if (!cpfValido(rCpf)) return { ok: false, erro: "Confere o CPF do responsável." };
    if (!rParentesco) return { ok: false, erro: "Diz qual o parentesco com a aluna." };
    responsavel = { nome: rNome, cpf: rCpf, parentesco: rParentesco };
  }

  const matricula = dados.matricula.trim().slice(0, 20);
  const objetivos = dados.objetivos.trim().slice(0, 400);
  const signatario: Signatario = { nome, cpf, nascimento, telefone, matricula, responsavel };

  const declaracao = declaracaoParq(signatario, respostas);
  const documentoHash = crypto
    .createHash("sha256")
    .update(documentoCanonico(signatario, respostas, { objetivos, querAvaliacao: dados.querAvaliacao }), "utf8")
    .digest("hex");

  // Trilha do ato. Na Netlify o IP real vem no x-nf-client-connection-ip; o
  // x-forwarded-for é o fallback (primeiro da cadeia é o cliente).
  const h = await headers();
  const ip =
    h.get("x-nf-client-connection-ip") ??
    h.get("x-forwarded-for")?.split(",")[0].trim() ??
    null;
  const userAgent = h.get("user-agent")?.slice(0, 400) ?? null;

  // Assinou logado no Clube? A conta é prova de identidade melhor que o CPF
  // declarado. Nome fica o declarado de propósito: pai logado pode estar
  // assinando o PARQ do filho.
  const user = await usuarioAtual();

  const linha = {
    matricula: matricula || null,
    nome,
    telefone,
    cpf,
    data_nascimento: nascimento,
    respostas,
    parq_positivo: ehParqPositivo(respostas),
    objetivos,
    quer_avaliacao: dados.querAvaliacao,
    declaracao_texto: declaracao,
    documento_versao: PARQ_VERSAO,
    documento_hash: documentoHash,
    assinatura_png: dados.assinaturaPng,
    assinado_em: new Date().toISOString(),
    nivel_prova: user ? "clube" : "declarado",
    user_id: user?.id ?? null,
    ip,
    user_agent: userAgent,
    menor_de_idade: menor,
    responsavel_nome: responsavel?.nome ?? null,
    responsavel_cpf: responsavel?.cpf ?? null,
    responsavel_parentesco: responsavel?.parentesco ?? null,
    // Não existe banco de staging: teste de ponta a ponta grava em produção.
    // Nome começando com TESTE marca a linha, que sai do painel e escapa da
    // trava de imutabilidade para poder ser apagada depois.
    teste: /^teste\b/i.test(nome),
  };

  // Protocolo tem índice único; colisão de 4 dígitos no mesmo mês existe, daí
  // a retentativa.
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    const protocolo = gerarProtocolo();
    const { data, error } = await supa()
      .from("parq_respostas")
      .insert({ ...linha, protocolo })
      .select("id")
      .single();
    if (!error && data) {
      revalidatePath("/clube/app/admin/parq");
      return { ok: true, id: data.id as string, protocolo };
    }
    if (error && COLUNA_FALTANDO.includes(error.code)) {
      return await salvarParqSemAssinatura(linha);
    }
    // 23505 = unique_violation. Qualquer outro erro não melhora com retry.
    if (error?.code !== "23505") {
      return { ok: false, erro: "Não deu para registrar agora. Tenta de novo em instantes." };
    }
  }
  return { ok: false, erro: "Não deu para gerar o protocolo. Fala com a equipe EVIVA." };
}

// Degradação: grava só o que a tabela tinha antes da migração 10, para não
// jogar fora as respostas do atleta. A recepção confirma a assinatura depois.
async function salvarParqSemAssinatura(linha: {
  matricula: string | null;
  nome: string;
  telefone: string;
  respostas: RespostasParq;
  parq_positivo: boolean;
  objetivos: string;
  quer_avaliacao: boolean;
}): Promise<ResultadoParq> {
  const { data, error } = await supa()
    .from("parq_respostas")
    .insert({
      matricula: linha.matricula,
      nome: linha.nome,
      telefone: linha.telefone,
      respostas: linha.respostas,
      parq_positivo: linha.parq_positivo,
      objetivos: linha.objetivos,
      quer_avaliacao: linha.quer_avaliacao,
    })
    .select("id")
    .single();
  if (error || !data) {
    return { ok: false, erro: "Não deu para registrar agora. Tenta de novo em instantes." };
  }
  revalidatePath("/clube/app/admin/parq");
  return { ok: true, id: data.id as string, protocolo: "", semAssinatura: true };
}


// ---------- Plano individual (Meu plano) ----------
// Admin ou coach escreve o plano de uma aluna. A checagem roda AQUI, no
// servidor: esconder o botão na tela não protege nada.
export async function salvarPlanoAluna(
  alunaId: string,
  conteudo: string
): Promise<{ erro?: string; ok?: boolean }> {
  const user = await usuarioAtual();
  const coach = (user as { coach?: boolean } | null)?.coach === true;
  if (!user || (!ADMIN_EMAILS.includes(user.email) && !coach)) return { erro: "Sem permissão." };
  const texto = conteudo.slice(0, 20000);
  const { error } = await supa()
    .from("planos")
    .upsert(
      { user_id: alunaId, conteudo: texto, atualizado_em: new Date().toISOString(), atualizado_por: user.id },
      { onConflict: "user_id" }
    );
  if (error) {
    console.error("[PLANO_FALHOU]", error.message);
    return { erro: "Não consegui salvar. O banco já tem a tabela de planos (supabase/planos.sql)?" };
  }
  revalidatePath("/clube/app/admin/planos");
  revalidatePath("/clube/app/plano");
  return { ok: true };
}
