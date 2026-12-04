"use server";

// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// Ações do CRM. Prazos dos selos e reagendar são do módulo. Mover card,
// observação, ficha e excluir PASSAM PELO SITE (ponte → CRM_ACOES): cada um
// mantém a própria validação e os efeitos (ex.: Matriculou → aluno).

import { revalidatePath } from "next/cache";
import { CRM_ACOES, ehAdmin, formatarInteresse, GRADE_EXPERIMENTAL, listarFechadasCrm, usuarioAtual } from "@/modulos/ponte";
import type { FichaCrm } from "./tipos";
import { validarPrazos } from "./parado";
import {
  interesseReagendado,
  minutoBrt,
  observacaoComReagendamento,
  resumoDoInteresse,
  rotuloDiaCurto,
  tentativaDo,
  validarReagendamento,
} from "./reagendar";
import { gravarPrazosCrm, gravarReagendamento, lerLeadParaReagendar } from "./db";

const hojeBrasil = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export async function salvarPrazosCrmAction(valores: string[]): Promise<{ erro?: string }> {
  const user = await usuarioAtual();
  if (!user || !ehAdmin(user)) return { erro: "Só admins mudam os prazos." };
  const v = validarPrazos(Array.isArray(valores) ? valores : []);
  if (!v.ok) return { erro: v.erro };
  const r = await gravarPrazosCrm(v.prazos);
  if (!r.erro) revalidatePath("/clube/app/admin");
  return r;
}

export type LeadReagendado = { interesse: string; status: string; observacao: string; mexido_em: string };

// Data nova no interesse (no formato do site), volta para Confirmado,
// histórico no fim da observação, tentativa +1.
export async function reagendarLeadAction(id: string, modalidade: string, data: string, hora: string | null): Promise<{ erro?: string; lead?: LeadReagendado }> {
  const user = await usuarioAtual();
  if (!user || !ehAdmin(user)) return { erro: "Sessão expirada. Entra de novo." };
  const hoje = hojeBrasil();
  const fechadas = await listarFechadasCrm().catch(() => []);
  const erro = validarReagendamento(GRADE_EXPERIMENTAL, { modalidade, data, hora }, hoje, fechadas, minutoBrt(Date.now()));
  if (erro) return { erro };
  const atual = await lerLeadParaReagendar(String(id ?? ""));
  if (!atual) return { erro: "Lead não encontrado." };
  const interesse = interesseReagendado(GRADE_EXPERIMENTAL, modalidade, data, hora, tentativaDo(atual.interesse) + 1, formatarInteresse);
  const para = `${rotuloDiaCurto(data)}${hora ? ` ${hora}` : ""}`;
  const observacao = observacaoComReagendamento(atual.observacao, resumoDoInteresse(atual.interesse), para, hoje, atual.status === "faltou");
  if (!(await gravarReagendamento(String(id), { interesse, status: "confirmado", observacao }))) return { erro: "Não consegui reagendar. Tenta de novo." };
  revalidatePath("/clube/app/admin");
  return { lead: { interesse, status: "confirmado", observacao, mexido_em: new Date().toISOString() } };
}

const erroDe = (r: { erro?: string } | void) => (r && r.erro ? r.erro : undefined);
// O site também confere admin nas próprias ações; aqui é a segunda trava.
const souAdmin = async () => {
  const u = await usuarioAtual();
  return !!u && ehAdmin(u);
};
const SEM_SESSAO = { erro: "Sessão expirada. Entra de novo." };

export async function moverLeadAction(id: string, status: string, observacao?: string): Promise<{ erro?: string }> {
  if (!(await souAdmin())) return SEM_SESSAO;
  return { erro: erroDe(await CRM_ACOES.mover(String(id), String(status), observacao)) };
}

export async function observacaoLeadAction(id: string, observacao: string): Promise<{ erro?: string }> {
  if (!(await souAdmin())) return SEM_SESSAO;
  return { erro: erroDe(await CRM_ACOES.observacao(String(id), String(observacao ?? ""))) };
}

export async function fichaLeadAction(id: string, ficha: FichaCrm): Promise<{ erro?: string }> {
  if (!(await souAdmin())) return SEM_SESSAO;
  return { erro: erroDe(await CRM_ACOES.ficha(String(id), ficha)) };
}

export async function excluirLeadAction(id: string): Promise<{ erro?: string }> {
  if (!(await souAdmin())) return SEM_SESSAO;
  return { erro: erroDe(await CRM_ACOES.excluir(String(id))) };
}
