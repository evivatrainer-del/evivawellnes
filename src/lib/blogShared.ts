// Tipos e helpers do blog que não tocam fs/marked — seguro para importar em
// Client Components (ex: BlogGrid.tsx). Lógica de leitura de arquivo fica em
// lib/blog.ts, que reexporta tudo daqui para os Server Components.

export const BLOG_CATEGORIAS = [
  "Treino & Metodologia",
  "Saúde & Performance",
  "Comunidade EVIVA",
] as const;
export type BlogCategoria = (typeof BLOG_CATEGORIAS)[number];

export type Heading = { depth: number; text: string; slug: string };

export type Post = {
  slug: string;
  titulo: string;
  descricao: string;
  data: string; // ISO yyyy-mm-dd
  categoria: BlogCategoria;
  html: string;
  minutosLeitura: number;
  headings: Heading[];
};

export function dataBonita(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}
