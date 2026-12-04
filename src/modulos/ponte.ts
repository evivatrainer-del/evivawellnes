// PONTE EVIVA com os módulos compartilhados (academia-modulos).
// Arquivo DO SITE: o sincronizar nunca sobrescreve. Os módulos só enxergam o
// site por aqui (banco, login, marca, rotas e quais módulos estão ligados).
// Módulos copiados ficam em src/modulos/<nome>/ e NÃO se editam aqui.

import { ADMIN_EMAILS, STATUS_LEAD } from "@/lib/config";
import type { User } from "@/lib/db";

import { excluirLead, moverStatusLead, salvarFichaLead, salvarObservacaoLead } from "@/lib/actions";
import { listarCoaches } from "@/lib/db";
import type { Fechada, GradeExperimental } from "@/modulos/crm/reagendar";
import type { SemanaTurmas } from "@/modulos/tvbox/grade";
import type { AcoesCrmSite, ColunaCrm, TextosCrm } from "@/modulos/crm/tipos";

export { supa } from "@/lib/db";
export { usuarioAtual } from "@/lib/auth";
export const ehAdmin = (u: User | null | undefined) => !!u && ADMIN_EMAILS.includes(u.email.toLowerCase());

export const MARCA = { nome: "EVIVA", de: "da EVIVA" };

export const ROTAS = {
  entrar: "/clube/entrar",
  // "← Clube" das páginas de módulo: para onde volta e o texto do link
  voltar: { href: "/clube/app", rotulo: "Clube" },
};

// Classe do botão principal NESTE site (componente cliente recebe por prop:
// a ponte não pode ir para o navegador). "btn-brand" sozinho ou "btn btn-brand".
export const UI = { botao: "btn-brand" };

export const STATUS_LEAD_TITULOS: Record<string, string> = Object.fromEntries(STATUS_LEAD.map((c) => [c.status, c.titulo]));

// Módulos ligados neste site. Desligado = some do Clube e do admin, rota dá 404.
export const MODULOS: readonly string[] = ["indicacoes", "crm", "tvbox"];
export const moduloLigado = (m: string) => MODULOS.includes(m);

// ------------------------------------------------------------- módulo crm --
// O CRM do admin vem do módulo; o que é da EVIVA mora aqui.

// Mover, observação, ficha e excluir passam pelas ações da EVIVA.
export const CRM_ACOES: AcoesCrmSite = {
  mover: async (id, status, observacao) => {
    await moverStatusLead(id, status, observacao);
  },
  observacao: salvarObservacaoLead,
  ficha: salvarFichaLead,
  excluir: async (id) => {
    await excluirLead(id);
  },
};

export const STATUS_CRM: ColunaCrm[] = STATUS_LEAD.map((c) => ({ status: c.status, titulo: c.titulo }));

export const CRM_TEXTOS: TextosCrm = {
  lead: "Oi, {primeiro}! Aqui é da EVIVA. Vi que você quer fazer parte da plataforma, que bom! Posso te contar como funciona?",
  coach: "Nova aluna EVIVA:",
};

export const listarCoachesCrm = listarCoaches;
// sem aula experimental, sem datas fechadas: nenhum dia riscado
export const listarFechadasCrm = async (): Promise<Fechada[]> => [];
// sem reescrita: mostra o interesse como foi gravado
export const exibirInteresse: ((l: { interesse?: string | null; criado_em: string }) => string) | null = null;

// A EVIVA é online: não tem grade de aula experimental. Reagendar no card
// fica sem horários sugeridos (o CRM mostra só a data).
export const GRADE_EXPERIMENTAL: GradeExperimental = { modalidades: [] };

const rotuloData = (d: Date) =>
  d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "");

export const formatarInteresse = (nome: string, dataIso: string, hora: string | null): string =>
  [nome, rotuloData(new Date(`${dataIso}T12:00:00`)), hora].filter(Boolean).join(" — ");

// ----------------------------------------------------------- módulo tvbox --
// TV Box, Postar a semana, treino do dia do aluno e o topo do Início.

// Coach = admin ou quem tem users.coach (coluna criada pelo SQL do módulo tvbox)
export const ehCoach = (u: User | null | undefined) => ehAdmin(u) || (u as { coach?: boolean } | null | undefined)?.coach === true;

export const MARCA_TV = { nome: "EVIVA", cor: "#c992a4", logo: "/logo.png" };
export const DOMINIO = "evivawellness.com.br";

// Este site não tem registro livre de treino nem resultados do dia: só a presença
export const LINKS_TREINO: { registrar?: string; resultadosDoDia?: string; presenca?: string } = { registrar: "/clube/app/registrar", presenca: "/clube/app/checkin" };

// O check-in deste site é o do desafio (com foto): resultado do WOD não vira check-in
export const checkinDoTreino = async (_userId: string, _a: { id: string }): Promise<boolean> => false;

// Sem turmas por horário (plataforma online): a TV não tem "turma do momento".
export const SEMANA_TURMAS: SemanaTurmas = {};
