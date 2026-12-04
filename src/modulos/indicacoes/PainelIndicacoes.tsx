// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Conteúdo do Admin → Indicações. O site decide a moldura (modal, seção) e
// só renderiza <PainelIndicacoes />; os dados são lidos aqui.

import { MARCA, STATUS_LEAD_TITULOS, UI, moduloLigado } from "@/modulos/ponte";
import { contaPresentes, nomeDoPresente } from "./logica";
import { distribuicaoDePresentes, lerConfigIndicacaoDb, resumoIndicacoesAdmin } from "./db";
import { IndicacoesAdmin } from "./IndicacoesAdmin";

export async function PainelIndicacoes() {
  if (!moduloLigado("indicacoes")) return null;
  const cfg = await lerConfigIndicacaoDb();
  const [resumo, dist] = await Promise.all([resumoIndicacoesAdmin(), distribuicaoDePresentes(cfg)]);
  return (
    <IndicacoesAdmin
      cfg={cfg}
      linhas={resumo.linhas}
      migracao={resumo.migracao}
      ganhosPorUsuario={cfg.estoque === null ? null : Object.fromEntries(dist.porUsuario)}
      liberados={dist.liberados}
      presentePadrao={nomeDoPresente({ ...cfg, presente: "" }, MARCA)}
      statusLead={STATUS_LEAD_TITULOS}
      botao={UI.botao}
    />
  );
}

// Para o rótulo do botão no admin: presentes esperando entrega e total de indicações.
export async function resumoIndicacoes(): Promise<{ aEntregar: number; total: number }> {
  if (!moduloLigado("indicacoes")) return { aEntregar: 0, total: 0 };
  const cfg = await lerConfigIndicacaoDb();
  const [resumo, dist] = await Promise.all([resumoIndicacoesAdmin(), distribuicaoDePresentes(cfg)]);
  const aEntregar = resumo.linhas.reduce(
    (s, l) => s + contaPresentes(l.indicacoes, cfg.a_cada, l.entregues, cfg.estoque === null ? undefined : (dist.porUsuario.get(l.user_id) ?? 0)).aRetirar,
    0,
  );
  return { aEntregar, total: resumo.linhas.reduce((t, l) => t + l.indicacoes.length, 0) };
}
