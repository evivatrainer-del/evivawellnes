// Quem acessa o quê no Clube (08/12/2026, regra das fundadoras):
//   - conta nova = plano GRATUITO: só "Cuide da sua árvore hoje" e a árvore
//     (mais anamnese, perfil e a página de planos, que levam ao plano pago);
//   - o resto (treinos, comunidade, registro, ranking, desafio, equipe…) exige
//     um plano LIBERADO pela admin em users.plano_ativo, dentro da validade
//     (users.plano_validade = último dia com acesso) e sem pausa
//     (users.plano_pausado). Vencido ou pausado = volta ao gratuito sozinho;
//   - a equipe (admins/coaches) vê tudo.
// A escolha da aluna (plano_escolhido) é só o pedido; quem libera é a admin,
// depois do pagamento combinado com a Lu. Funções puras: servem ao servidor,
// às telas e aos testes.

import type { User } from "./db";
import { ehEquipe } from "./equipe";
import { planoPorId } from "./investimento";

type ComPlano = Pick<User, "plano_ativo" | "plano_validade" | "plano_pausado" | "plano_escolhido">;

// hoje no fuso de Brasília, yyyy-mm-dd
export const hojeSP = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

export function somarDiasISO(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// dias até vencer (0 = vence hoje, negativo = vencido há N dias)
export function diasParaVencer(validade: string, hoje = hojeSP()): number {
  const a = new Date(`${hoje}T12:00:00Z`).getTime();
  const b = new Date(`${validade}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export const planoVencido = (u: Partial<ComPlano> | null | undefined, hoje = hojeSP()) =>
  !!planoPorId(u?.plano_ativo) && !!u?.plano_validade && u.plano_validade < hoje;

// plano que está valendo HOJE (null = gratuito)
export const planoAtivo = (u: Partial<ComPlano> | null | undefined, hoje = hojeSP()) =>
  !u || u.plano_pausado || planoVencido(u, hoje) ? null : planoPorId(u.plano_ativo);

export const temPlano = (u: User | null | undefined) => !!u && (ehEquipe(u) || !!planoAtivo(u));

export type Situacao = "gratuito" | "aguardando" | "ativo" | "vence_logo" | "vencido" | "pausado";

// Situação para a gestão. vence_logo = vence em até 7 dias.
export function situacaoPlano(u: Partial<ComPlano>, hoje = hojeSP()): Situacao {
  const tem = !!planoPorId(u.plano_ativo);
  if (!tem) return planoPorId(u.plano_escolhido) ? "aguardando" : "gratuito";
  if (u.plano_pausado) return "pausado";
  if (planoVencido(u, hoje)) return "vencido";
  if (u.plano_validade && diasParaVencer(u.plano_validade, hoje) <= 7) return "vence_logo";
  return "ativo";
}

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  gratuito: "Gratuito",
  aguardando: "Aguardando liberar",
  ativo: "Plano ativo",
  vence_logo: "Vence em breve",
  vencido: "Em atraso",
  pausado: "Acesso pausado",
};

export const dataBR = (iso: string) => iso.split("-").reverse().join("/");

export const ERRO_SEM_PLANO = "Essa parte do Clube é liberada com um plano. Veja os planos em Perfil → Planos e investimento.";
