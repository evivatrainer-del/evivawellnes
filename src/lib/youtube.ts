// Reconhece vídeo do YouTube em qualquer formato de link que a coach colar:
// watch?v=, youtu.be/, shorts/, embed/, live/ (com ou sem www/m.).
const RE_YT = /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/g;

export function idDoYoutube(url: string): string | null {
  RE_YT.lastIndex = 0;
  const m = RE_YT.exec(url.trim());
  return m ? m[1] : null;
}

// Todos os vídeos citados num texto (na ordem, sem repetir)
export function idsNoTexto(texto: string): string[] {
  const out: string[] = [];
  for (const m of texto.matchAll(RE_YT)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

// Texto sem os links do YouTube (eles viram player embaixo)
export const semLinksYoutube = (texto: string) => texto.replace(RE_YT, "").replace(/[ \t]+\n/g, "\n").trim();

export const miniatura = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
// youtube-nocookie: o vídeo não deixa cookie de rastreamento enquanto não toca
export const embed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
