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
