import { createClient } from "@supabase/supabase-js";

// Acesso ao Postgres do Supabase com a chave de servidor (service_role).
// O app faz a própria autenticação; a chave pública não acessa nada (RLS).
function criarCliente() {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) {
    throw new Error("SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY precisam estar no ambiente");
  }
  return createClient(url, chave, { auth: { persistSession: false } });
}

const globalForDb = globalThis as unknown as { __supa?: ReturnType<typeof criarCliente> };
export function supa() {
  return (globalForDb.__supa ??= criarCliente());
}

export type User = {
  id: string;
  nome: string;
  email: string;
  whatsapp: string;
  senha_hash: string;
  ja_treina: boolean;
  team_id: string | null;
  criado_em: string;
  plano_escolhido?: string | null;
  plano_escolhido_em?: string | null;
  plano_ativo?: string | null;
  plano_ativo_em?: string | null;
  plano_validade?: string | null;
  plano_pausado?: boolean;
};

export type Team = {
  id: string;
  nome: string;
  convite: string;
  capitao_id: string;
  premio?: string | null;
  criado_em: string;
};

export type Challenge = {
  id: string;
  nome: string;
  descricao: string;
  inicio: string;
  fim: string;
  ativo: boolean;
};

export type FeedCheckin = {
  id: string;
  titulo: string;
  tipo: "studio" | "fora";
  foto: string;
  pontos: number;
  criado_em: string;
  atleta: string;
  selecao: string | null;
  bumps: number;
  eu_bumpei: boolean;
};

function ouErro<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export async function desafioAtivo(): Promise<Challenge | null> {
  const r = await supa()
    .from("challenges")
    .select("*")
    .eq("ativo", true)
    .order("inicio", { ascending: false })
    .limit(1)
    .maybeSingle();
  return ouErro(r);
}

export async function feedDoDesafio(challengeId: string, meuId: string): Promise<FeedCheckin[]> {
  const r = await supa().rpc("feed_do_desafio", { p_challenge: challengeId, p_user: meuId });
  return ouErro(r) ?? [];
}

export async function rankingSelecoes(challengeId: string) {
  const r = await supa().rpc("ranking_selecoes", { p_challenge: challengeId });
  return (ouErro(r) ?? []) as { id: string; nome: string; atletas: number; pontos: number; checkins: number }[];
}

export async function rankingAtletas(challengeId: string) {
  const r = await supa().rpc("ranking_atletas", { p_challenge: challengeId });
  return (ouErro(r) ?? []) as { id: string; nome: string; selecao: string | null; pontos: number; checkins: number }[];
}

export async function membrosDaSelecao(teamId: string) {
  const r = await supa().rpc("membros_da_selecao", { p_team: teamId });
  return (ouErro(r) ?? []) as { id: string; nome: string; ja_treina: boolean; pontos: number }[];
}

export async function usuarioPorId(id: string): Promise<User | null> {
  const r = await supa().from("users").select("*").eq("id", id).maybeSingle();
  return ouErro(r);
}

export async function usuarioPorEmail(email: string): Promise<User | null> {
  const r = await supa().from("users").select("*").eq("email", email).maybeSingle();
  return ouErro(r);
}

export async function timePorId(id: string): Promise<Team | null> {
  const r = await supa().from("teams").select("*").eq("id", id).maybeSingle();
  return ouErro(r);
}

export async function timePorConvite(convite: string): Promise<Team | null> {
  const r = await supa().from("teams").select("*").eq("convite", convite).maybeSingle();
  return ouErro(r);
}

export async function checkinsDoUsuario(userId: string, challengeId: string): Promise<Set<string>> {
  const { data } = await supa()
    .from("checkins")
    .select("id")
    .eq("user_id", userId)
    .eq("challenge_id", challengeId);
  return new Set((data ?? []).map((c) => c.id as string));
}

// Datas locais (UTC-3) com check-in, mais recente primeiro
export async function datasDeCheckin(userId: string): Promise<string[]> {
  const { data } = await supa()
    .from("checkins")
    .select("criado_em")
    .eq("user_id", userId)
    .order("criado_em", { ascending: false })
    .limit(400);
  const dias = (data ?? []).map((c) =>
    new Date(new Date(c.criado_em as string).getTime() - 3 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10)
  );
  return [...new Set(dias)];
}

export async function pontosNoDesafio(userId: string, challengeId: string) {
  const { data } = await supa()
    .from("checkins")
    .select("pontos")
    .eq("user_id", userId)
    .eq("challenge_id", challengeId);
  const linhas = data ?? [];
  return {
    pontos: linhas.reduce((t, c) => t + (c.pontos as number), 0),
    checkins: linhas.length,
  };
}

export type Lead = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  interesse: string;
  origem: string;
  criado_em: string;
  // boletim de visita digital (opcional — vazio se a pessoa pulou)
  objetivo?: string;
  experiencia?: string;
  lesao?: string;
  // ficha do consultor — a página /experimental já manda preenchido; nos
  // demais botões do site vem vazio e o Igor completa no kanban
  cpf?: string | null;
  data_nascimento?: string | null; // ISO (YYYY-MM-DD)
  cep?: string | null;
  status: string; // ver STATUS_LEAD em lib/config
  observacao?: string | null;
};

export async function listarLeads(limite = 200): Promise<Lead[]> {
  const { data, error } = await supa()
    .from("leads")
    .select("*")
    .order("criado_em", { ascending: false })
    .limit(limite);
  if (error) return [];
  return (data ?? []) as Lead[];
}

// ---------- Funil do site ----------

// Ordem canônica das telas do modal de agendamento. Serve para achar a ÚLTIMA
// tela que uma sessão viu antes de desistir — os eventos chegam fora de ordem
// garantida e nem toda trilha passa por todas (botão específico da grade pula
// mod/hora; Musculação não pergunta hora; ficha só na /experimental).
const ORDEM_ETAPAS = [
  "mod", "dia", "hora", "nome", "tel", "email",
  "cpf", "nascimento", "cep", "objetivo", "exp", "lesao", "final",
];

export type FunilDoSite = {
  dias: number;
  abriram: number;
  marcos: { rotulo: string; sessoes: number }[];
  porOrigem: { origem: string; sessoes: number }[];
  desistencias: { etapa: string; sessoes: number }[];
};

/**
 * O funil do agendamento, agregado dos eventos anônimos (eventos_funil).
 *
 * Os marcos são COMPARÁVEIS entre todas as trilhas do modal — quem toca num
 * botão específico da grade pula mod/hora, então o funil não conta tela a
 * tela e sim os pontos por onde todo mundo passa. "Viraram lead" = viu a tela
 * do email, porque é ao sair do telefone que o lead é gravado no banco.
 */
export async function funilDoSite(dias = 7): Promise<FunilDoSite> {
  const inicio = new Date(Date.now() - dias * 86_400_000).toISOString();
  const { data } = await supa()
    .from("eventos_funil")
    .select("sessao, evento, etapa, origem")
    .gte("criado_em", inicio)
    .limit(10000);

  type Sessao = { origem: string; vistas: Set<string>; zap: boolean };
  const sessoes = new Map<string, Sessao>();
  for (const l of data ?? []) {
    const s =
      sessoes.get(l.sessao) ??
      ({ origem: "site", vistas: new Set(), zap: false } as Sessao);
    if (l.evento === "zap") s.zap = true;
    else if (l.etapa) s.vistas.add(l.etapa);
    if (l.origem) s.origem = l.origem;
    sessoes.set(l.sessao, s);
  }

  const todas = [...sessoes.values()];
  const conta = (f: (s: Sessao) => boolean) => todas.filter(f).length;

  const porOrigem = new Map<string, number>();
  const desistencias = new Map<string, number>();
  for (const s of todas) {
    porOrigem.set(s.origem, (porOrigem.get(s.origem) ?? 0) + 1);
    if (s.zap) continue;
    // A tela mais avançada que a sessão viu — é onde a pessoa desistiu.
    const ultima = [...s.vistas].sort(
      (a, b) => ORDEM_ETAPAS.indexOf(b) - ORDEM_ETAPAS.indexOf(a),
    )[0];
    if (ultima) desistencias.set(ultima, (desistencias.get(ultima) ?? 0) + 1);
  }

  const desc = (m: Map<string, number>) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]);

  return {
    dias,
    abriram: todas.length,
    marcos: [
      { rotulo: "abriram o modal", sessoes: todas.length },
      {
        rotulo: "chegaram nos dados",
        sessoes: conta((s) => s.vistas.has("nome")),
      },
      {
        rotulo: "viraram lead (nome + WhatsApp)",
        sessoes: conta((s) => s.vistas.has("email")),
      },
      {
        rotulo: "chegaram na tela final",
        sessoes: conta((s) => s.vistas.has("final")),
      },
      {
        rotulo: "tocaram em Agendar no WhatsApp",
        sessoes: conta((s) => s.zap),
      },
    ],
    porOrigem: desc(porOrigem).map(([origem, sessoes]) => ({ origem, sessoes })),
    desistencias: desc(desistencias).map(([etapa, sessoes]) => ({
      etapa,
      sessoes,
    })),
  };
}

export type Atleta = {
  id: string;
  nome: string;
  email: string;
  whatsapp: string;
  criado_em: string;
  plano_escolhido: string | null;
  plano_ativo: string | null;
  plano_validade: string | null;
  plano_pausado: boolean;
};

// Lista para o admin destravar quem esqueceu a senha (sem trazer o hash junto)
export async function listarAtletas(): Promise<Atleta[]> {
  const { data, error } = await supa()
    .from("users")
    .select("id, nome, email, whatsapp, criado_em, plano_escolhido, plano_ativo, plano_validade, plano_pausado")
    .order("nome");
  if (error) return [];
  return (data ?? []) as Atleta[];
}

export type ParqResposta = {
  id: string;
  matricula: string | null;
  nome: string;
  telefone: string;
  respostas: Record<string, boolean>;
  parq_positivo: boolean;
  objetivos: string | null;
  quer_avaliacao: boolean;
  criado_em: string;
  // Assinatura eletrônica (atualizacao-10.sql). Tudo opcional: registro de
  // antes da assinatura existir vem com esses campos em null.
  protocolo?: string | null;
  cpf?: string | null;
  data_nascimento?: string | null;
  declaracao_texto?: string | null;
  documento_versao?: string | null;
  documento_hash?: string | null;
  assinatura_png?: string | null;
  assinado_em?: string | null;
  nivel_prova?: string | null;
  ip?: string | null;
  user_agent?: string | null;
  menor_de_idade?: boolean | null;
  responsavel_nome?: string | null;
  responsavel_cpf?: string | null;
  responsavel_parentesco?: string | null;
};

// Sem a assinatura (colunas leves) — a lista do painel não precisa carregar o
// PNG da rubrica nem o texto da declaração de centenas de registros.
const COLUNAS_PARQ_LISTA =
  "id, matricula, nome, telefone, respostas, parq_positivo, objetivos, quer_avaliacao, criado_em, protocolo, assinado_em, nivel_prova, menor_de_idade, responsavel_nome, documento_versao";

export async function listarParq(limite = 500): Promise<ParqResposta[]> {
  const { data, error } = await supa()
    .from("parq_respostas")
    .select(COLUNAS_PARQ_LISTA)
    .not("teste", "is", true) // linha de teste de produção fica fora do painel
    .order("criado_em", { ascending: false })
    .limit(limite);
  // Migração 10 pode não ter rodado ainda: cai para o select antigo em vez de
  // deixar o painel vazio.
  if (error) {
    const antigo = await supa()
      .from("parq_respostas")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(limite);
    if (antigo.error) return [];
    return (antigo.data ?? []) as ParqResposta[];
  }
  return (data ?? []) as unknown as ParqResposta[];
}

// Comprovante: aqui sim vem tudo, inclusive rubrica e declaração integral.
export async function parqPorId(id: string): Promise<ParqResposta | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supa().from("parq_respostas").select("*").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return data as ParqResposta;
}

export type Coach = {
  id: string;
  nome: string;
  whatsapp: string;
  criado_em: string;
};

export async function listarCoaches(): Promise<Coach[]> {
  const { data, error } = await supa().from("coaches").select("*").order("nome");
  if (error) return [];
  return (data ?? []) as Coach[];
}

export async function numerosDaOperacao(challengeId: string | null) {
  const s = supa();
  const [atletas, selecoes, checkins] = await Promise.all([
    s.from("users").select("id", { count: "exact", head: true }),
    s.from("teams").select("id", { count: "exact", head: true }),
    challengeId
      ? s.from("checkins").select("id", { count: "exact", head: true }).eq("challenge_id", challengeId)
      : Promise.resolve({ count: 0 }),
  ]);
  return {
    atletas: atletas.count ?? 0,
    selecoes: selecoes.count ?? 0,
    checkins: (checkins as { count: number | null }).count ?? 0,
  };
}

export type Comentario = {
  id: string;
  checkin_id: string;
  texto: string;
  criado_em: string;
  autor: string;
};

// Comentários de vários check-ins de uma vez, agrupados por check-in
export async function comentariosDosCheckins(
  checkinIds: string[]
): Promise<Record<string, Comentario[]>> {
  if (checkinIds.length === 0) return {};
  const { data, error } = await supa()
    .from("comentarios")
    .select("id, checkin_id, texto, criado_em, users(nome)")
    .in("checkin_id", checkinIds)
    .order("criado_em", { ascending: true });
  if (error) return {}; // tabela pode ainda não existir — feed segue sem comentários
  const grupos: Record<string, Comentario[]> = {};
  for (const c of data ?? []) {
    const item: Comentario = {
      id: c.id as string,
      checkin_id: c.checkin_id as string,
      texto: c.texto as string,
      criado_em: c.criado_em as string,
      autor: ((c.users as unknown as { nome: string } | null)?.nome ?? "Atleta") as string,
    };
    (grupos[item.checkin_id] ??= []).push(item);
  }
  return grupos;
}
