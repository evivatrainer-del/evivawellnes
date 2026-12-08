import type { MetadataRoute } from "next";
import { STUDIO } from "@/lib/config";

/*
  Bloqueia só a área logada e o comprovante: `/clube` sem `/app` é a landing
  PÚBLICA do Clube e precisa ser indexada. O `noindex` de cada página já cobre
  o caso, mas robots evita o rastreamento antes disso — e comprovante de PARQ
  assinado indexado é o tipo de vazamento que não se desfaz.
*/
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/clube/app/", "/clube/redefinir", "/parq/comprovante/", "/em-breve"],
    },
    sitemap: `${STUDIO.url}/sitemap.xml`,
  };
}
