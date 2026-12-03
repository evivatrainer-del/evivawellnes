import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { Marked } from "marked";
import GithubSlugger from "github-slugger";
import { BLOG_CATEGORIAS, type BlogCategoria, type Heading, type Post } from "./blogShared";

// Blog em arquivos: cada post é um .md em conteudo/blog/ com frontmatter
// (titulo, descricao, data, categoria, publicado). Post novo = arquivo novo + deploy.

export { BLOG_CATEGORIAS, dataBonita } from "./blogShared";
export type { BlogCategoria, Heading, Post } from "./blogShared";

const DIR = path.join(process.cwd(), "conteudo/blog");
const CATEGORIA_PADRAO: BlogCategoria = "Treino & Metodologia";

export function listarPosts(): Post[] {
  let arquivos: string[] = [];
  try {
    arquivos = fs.readdirSync(DIR).filter((f) => f.endsWith(".md"));
  } catch {
    return [];
  }
  return arquivos
    .map((arquivo) => carregar(arquivo))
    .filter((p): p is Post => p !== null)
    .sort((a, b) => (a.data < b.data ? 1 : -1));
}

export function lerPost(slug: string): Post | null {
  return carregar(`${slug}.md`);
}

// ~200 palavras/min, ignorando blocos de código
function tempoDeLeitura(conteudo: string): number {
  const palavras = conteudo
    .replace(/```[\s\S]*?```/g, "")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}

// Renderiza o markdown E monta a lista de headings no mesmo passe — um único
// slugger, então o id gravado no HTML e o link do sumário nunca divergem.
function renderConteudo(conteudo: string): { html: string; headings: Heading[] } {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const innerHtml = this.parser.parseInline(tokens);
        const text = innerHtml.replace(/<[^>]+>/g, "").trim();
        const slug = slugger.slug(text);
        headings.push({ depth, text, slug });
        return `<h${depth} id="${slug}">${innerHtml}</h${depth}>\n`;
      },
    },
  });
  const html = marked.parse(conteudo, { async: false }) as string;
  return { html, headings };
}

function carregar(arquivo: string): Post | null {
  try {
    const bruto = fs.readFileSync(path.join(DIR, path.basename(arquivo)), "utf8");
    const { data, content } = matter(bruto);
    if (data.publicado === false) return null;
    const categoria: BlogCategoria = (BLOG_CATEGORIAS as readonly string[]).includes(data.categoria)
      ? data.categoria
      : CATEGORIA_PADRAO;
    const { html, headings } = renderConteudo(content);
    return {
      slug: arquivo.replace(/\.md$/, ""),
      titulo: String(data.titulo ?? arquivo),
      descricao: String(data.descricao ?? ""),
      data: String(data.data ?? ""),
      categoria,
      html,
      minutosLeitura: tempoDeLeitura(content),
      headings: headings.filter((h) => h.depth === 2),
    };
  } catch {
    return null;
  }
}
