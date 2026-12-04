// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// Prazos dos selos de lead parado: tabela `ajustes`, chave `crm_prazos_parado`.
// Sem o SQL 001 do módulo: vale 10/20/30 e salvar devolve erro claro.

import { supa } from "@/modulos/ponte";
import { lerPrazos, PRAZOS_PADRAO, type Prazos } from "./parado";

export const ERRO_MIGRACAO_CRM = "Falta rodar o SQL do módulo CRM no Supabase (src/modulos/crm/sql/001-crm.sql).";
const semTabela = (m: string) => /does not exist|schema cache|could not find/i.test(m);

// migracao = a linha de prazos existe (SQL 001 colado).
export async function lerPrazosCrm(): Promise<{ prazos: Prazos; migracao: boolean }> {
  try {
    const { data, error } = await supa().from("ajustes").select("valor").eq("chave", "crm_prazos_parado").maybeSingle();
    if (error) return { prazos: [...PRAZOS_PADRAO], migracao: !semTabela(error.message) };
    return { prazos: lerPrazos((data as { valor?: unknown } | null)?.valor), migracao: !!data };
  } catch {
    return { prazos: [...PRAZOS_PADRAO], migracao: false };
  }
}

export async function gravarPrazosCrm(prazos: Prazos): Promise<{ erro?: string }> {
  const { error } = await supa()
    .from("ajustes")
    .upsert({ chave: "crm_prazos_parado", valor: prazos, atualizado_em: new Date().toISOString() }, { onConflict: "chave" });
  if (!error) return {};
  return { erro: semTabela(error.message) ? ERRO_MIGRACAO_CRM : "Não consegui salvar os prazos." };
}

export async function lerLeadParaReagendar(id: string): Promise<{ interesse: string | null; status: string | null; observacao: string | null } | null> {
  const { data, error } = await supa().from("leads").select("interesse, status, observacao").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return data as { interesse: string | null; status: string | null; observacao: string | null };
}

export async function gravarReagendamento(id: string, dados: { interesse: string; status: string; observacao: string }): Promise<boolean> {
  const { error } = await supa().from("leads").update(dados).eq("id", id);
  return !error;
}

// TODOS os leads, do mais novo para o mais antigo (os sites tinham teto de 200 ou
// 300 e o kanban parecia "perder" lead). O Supabase devolve no máximo 1000 por
// chamada, então pagina.
export async function listarTodosLeads<T = Record<string, unknown>>(): Promise<T[]> {
  const todos: T[] = [];
  const PAGINA = 1000;
  for (let de = 0; de < 50_000; de += PAGINA) {
    const { data, error } = await supa()
      .from("leads")
      .select("*")
      .order("criado_em", { ascending: false })
      .order("id", { ascending: true })
      .range(de, de + PAGINA - 1);
    if (error) return todos;
    todos.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGINA) break;
  }
  return todos;
}
