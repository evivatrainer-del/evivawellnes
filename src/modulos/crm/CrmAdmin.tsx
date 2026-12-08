// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// CRM do admin (servidor): carrega leads (TODOS), prazos, coaches e datas
// fechadas e entrega para o kanban. A página de admin do site só põe
// <CrmAdmin leads={...} agora={...} /> no lugar.

import { CRM_TEXTOS, exibirInteresse, GRADE_EXPERIMENTAL, listarCoachesCrm, listarFechadasCrm, MARCA, STATUS_CRM, UI } from "@/modulos/ponte";
import { lerPrazosCrm } from "./db";
import { KanbanCrm } from "./Kanban";
import type { ContaCrm, LeadCrm } from "./tipos";

// EVIVA: `contas` liga o card à conta da aluna no Clube (plano e acesso no próprio card).
export async function CrmAdmin({ leads, agora, contas = {}, hoje }: { leads: LeadCrm[]; agora: number; contas?: Record<string, ContaCrm>; hoje: string }) {
  const [prazos, coaches, fechadas] = await Promise.all([lerPrazosCrm(), listarCoachesCrm().catch(() => []), listarFechadasCrm().catch(() => [])]);
  const comExibir = leads.map((l) => ({ ...l, interesse_exibir: exibirInteresse ? exibirInteresse(l) : null }));
  return (
    <KanbanCrm
      leads={comExibir}
      agora={agora}
      prazos={prazos.prazos}
      prazosMigracao={prazos.migracao}
      colunas={STATUS_CRM}
      coaches={coaches.map((c) => ({ id: String(c.id), nome: c.nome, whatsapp: c.whatsapp }))}
      fechadas={fechadas}
      grade={GRADE_EXPERIMENTAL}
      marca={MARCA.de}
      botao={UI.botao}
      textos={CRM_TEXTOS}
      contas={contas}
      hoje={hoje}
    />
  );
}
