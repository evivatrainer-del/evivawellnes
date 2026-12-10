// Parceiros: logos do letreiro (Clube e rodapé do site). Puro: tipo e regras
// de exibição. Toda logo aparece em tom neutro, venha colorida ou não.

export type Parceiro = {
  id: string;
  nome: string;
  logo_url: string;
  link: string | null;
  // true = PNG transparente, vira silhueta clara; false = tem fundo, vai em cinza
  silhueta: boolean;
  ordem: number;
  ativo: boolean;
};

export const FILTRO_NEUTRO = (p: Pick<Parceiro, "silhueta">) =>
  p.silhueta ? "brightness(0) invert(1)" : "grayscale(1) contrast(1.05)";

// O letreiro precisa de itens suficientes para não ter buraco na volta.
export function repetirParaLetreiro<T>(itens: T[], minimo = 8): T[] {
  if (itens.length === 0) return [];
  const out: T[] = [];
  while (out.length < minimo) out.push(...itens);
  return out;
}
