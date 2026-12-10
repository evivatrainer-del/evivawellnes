import { listarParceiros } from "@/lib/parceiros-db";

// Letreiro do rodapé (páginas estáticas): a lista vem daqui e fica 5 min no
// cache da CDN, então trocar a logo no painel aparece sem publicar o site.
export async function GET() {
  const parceiros = await listarParceiros(true);
  return Response.json(
    parceiros.map(({ id, nome, logo_url, link, silhueta }) => ({ id, nome, logo_url, link, silhueta })),
    { headers: { "Cache-Control": "public, max-age=60", "Netlify-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
