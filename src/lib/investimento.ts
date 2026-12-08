// Planos de investimento da EVIVA (tabela das fundadoras, 08/12/2026).
// Fonte única: página do Clube, ação que grava a escolha e o admin leem daqui.
// O pagamento é combinado com a Lu no WhatsApp; o site só registra a escolha.

export type PlanoInvestimento = {
  id: string;
  nome: string;
  frequencia: string;
  preco: number;
  de?: number; // preço cheio, quando tem desconto
  inclui?: string;
  destaque?: boolean;
};

export const PLANOS_INVESTIMENTO: PlanoInvestimento[] = [
  { id: "mobilidade", nome: "Mobilidade", frequencia: "2x por semana", preco: 99 },
  { id: "condicionamento", nome: "Condicionamento", frequencia: "3x por semana", preco: 129 },
  { id: "corrida", nome: "Corrida", frequencia: "2x por semana", preco: 99 },
  { id: "forca", nome: "Treino de força", frequencia: "3x por semana", preco: 129 },
  {
    id: "completo",
    nome: "Plano completo",
    frequencia: "Mobilidade, condicionamento, corrida e força",
    preco: 228,
    de: 456,
    inclui: "Os quatro treinos juntos pela metade do preço",
    destaque: true,
  },
];

// WhatsApp da Lu: pagamento do plano e socorro de senha
export const WHATSAPP_PAGAMENTO = "556296160106";
export const whatsappLu = (msg: string) => `https://wa.me/${WHATSAPP_PAGAMENTO}?text=${encodeURIComponent(msg)}`;

export const planoPorId = (id: string | null | undefined) => PLANOS_INVESTIMENTO.find((p) => p.id === id) ?? null;

export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function mensagemPagamento(nome: string, plano: PlanoInvestimento): string {
  const primeiro = nome.trim().split(/\s+/)[0] || "";
  return `Oi, Lu! Aqui é a ${primeiro}, do Clube EVIVA. Escolhi o ${plano.nome} (${plano.frequencia}) por ${reais(plano.preco)} por mês e quero fazer o pagamento.`;
}

export const linkPagamento = (nome: string, plano: PlanoInvestimento) =>
  `https://wa.me/${WHATSAPP_PAGAMENTO}?text=${encodeURIComponent(mensagemPagamento(nome, plano))}`;

// ---- mensagens da gestão (a admin manda do WhatsApp dela para a aluna) ----
const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] || "";
const dataBR = (iso: string) => iso.split("-").reverse().join("/");

export function mensagemCobranca(nome: string, plano: PlanoInvestimento, validade: string | null): string {
  const quando = validade ? ` vence em ${dataBR(validade)}` : " está para renovar";
  return `Oi, ${primeiroNome(nome)}! Aqui é da EVIVA. Seu ${plano.nome} (${reais(plano.preco)} por mês)${quando}. Para renovar, me responde aqui que eu te passo o pagamento.`;
}

export function mensagemAtraso(nome: string, plano: PlanoInvestimento, validade: string | null): string {
  const quando = validade ? ` venceu em ${dataBR(validade)}` : " está em aberto";
  return `Oi, ${primeiroNome(nome)}! Aqui é da EVIVA. Seu ${plano.nome}${quando} e o acesso aos treinos e à comunidade fica pausado até a renovação. Me responde aqui que a gente resolve rapidinho.`;
}

// link do WhatsApp da ALUNA (o número dela, com 55)
export function whatsappDaAluna(telefone: string | null | undefined, msg: string): string | null {
  const d = String(telefone ?? "").replace(/\D/g, "");
  if (d.length < 10) return null;
  const num = d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
}
