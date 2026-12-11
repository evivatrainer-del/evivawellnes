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

// ---- mais de um treino (11/12/2026) ----
// A aluna pode juntar modalidades: o pedido vira um id composto em ordem fixa
// ("mobilidade+corrida"), gravado no MESMO campo de sempre. Preço = soma das
// avulsas; as quatro juntas viram o Plano completo (metade do preço).
export const MODALIDADES_AVULSAS = PLANOS_INVESTIMENTO.filter((p) => p.id !== "completo");
const COMPLETO = PLANOS_INVESTIMENTO.find((p) => p.id === "completo")!;

// lista de modalidades → id do pedido ("" quando vazio)
export function idDoPacote(ids: Iterable<string>): string {
  const set = new Set(ids);
  if (set.has("completo")) return "completo";
  const escolhidas = MODALIDADES_AVULSAS.filter((p) => set.has(p.id));
  if (escolhidas.length === MODALIDADES_AVULSAS.length) return "completo";
  return escolhidas.map((p) => p.id).join("+");
}

// id do pedido → modalidades que ele inclui
export function modalidadesDoPlano(id: string | null | undefined): string[] {
  if (id === "completo") return MODALIDADES_AVULSAS.map((p) => p.id);
  return planoPorId(id) ? String(id).split("+") : [];
}

// soma das avulsas escolhidas (para comparar com o completo)
export const somaAvulsas = (ids: string[]) => MODALIDADES_AVULSAS.filter((p) => ids.includes(p.id)).reduce((t, p) => t + p.preco, 0);
export const PRECO_COMPLETO = COMPLETO.preco;

export function planoPorId(id: string | null | undefined): PlanoInvestimento | null {
  if (!id) return null;
  const simples = PLANOS_INVESTIMENTO.find((p) => p.id === id);
  if (simples) return simples;
  const partes = id.split("+");
  if (partes.length < 2 || new Set(partes).size !== partes.length) return null;
  const itens = partes.map((x) => MODALIDADES_AVULSAS.find((p) => p.id === x));
  if (itens.some((p) => !p)) return null;
  // só aceita a forma canônica (mesma ordem da tabela), senão o mesmo pacote teria dois ids
  if (idDoPacote(partes) !== id) return null;
  const lista = itens as PlanoInvestimento[];
  return {
    id,
    nome: `Plano ${lista.map((p) => p.nome).join(" + ")}`,
    frequencia: lista.map((p) => `${p.nome} ${p.frequencia.replace(" por semana", "")}`).join(", ") + " por semana",
    preco: lista.reduce((t, p) => t + p.preco, 0),
  };
}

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
