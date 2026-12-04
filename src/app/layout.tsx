import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import Script from "next/script";
import { GA4_ID, STUDIO, confirmado } from "@/lib/config";
import "./globals.css";

// Serifada elegante nos títulos (conversa com o EVIVA do logo sem tentar
// imitá-lo) + Montserrat no corpo (o "WELLNESS" do logo é dessa família).
const cormorant = Cormorant_Garamond({
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-cormorant",
});

const montserrat = Montserrat({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-montserrat",
});

// Título e descrição saem do config: cidade e região são dado do cliente, e
// dado do cliente mora num lugar só. Enquanto a cidade não for confirmada, o
// título fica sem ela em vez de publicar praça errada — trocar a praça depois
// custa reindexação.
export const metadata: Metadata = {
  metadataBase: new URL(STUDIO.url),
  title: `${STUDIO.nome} — treino personalizado e comunidade para mulheres`,
  description:
    "Treinos personalizados para cada fase da vida da mulher e uma comunidade que acolhe, conecta e fortalece. Por Luciane Araujo e Karla Ramos.",
  manifest: "/manifest.webmanifest",
  // Sem bloco `icons` de propósito: declarar ele aqui DESLIGA a convenção de
  // arquivo do Next, e era por isso que o site saía sem <link rel="icon"> --
  // a aba do navegador ficava sem ícone. Os ícones vêm de app/favicon.ico,
  // app/icon.png e app/apple-icon.png.
};

export const viewport: Viewport = {
  themeColor: "#1b1419",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      className={`${cormorant.variable} ${montserrat.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        {/*
          GA4 — só entra com o ID configurado (ver GA4_ID no config). Mede o
          site inteiro: pageviews, origem do tráfego e navegação. O funil do
          modal tem medição própria (eventos_funil), que não depende disto.
        */}
        {GA4_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA4_ID}');`}
            </Script>
          </>
        )}
        {/*
          JSON-LD da marca. A EVIVA é plataforma online, sem endereço de
          atendimento: Organization, não HealthClub (ficha local inventada é
          pior que nenhuma).
        */}
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: STUDIO.nome,
              url: STUDIO.url,
              logo: `${STUDIO.url}/icon-512.png`,
              founder: [
                { "@type": "Person", name: "Luciane Araujo" },
                { "@type": "Person", name: "Karla Ramos" },
              ],
              ...(confirmado(STUDIO.whatsapp) && { telephone: `+${STUDIO.whatsapp}` }),
              ...(confirmado(STUDIO.instagram) && {
                sameAs: [`https://www.instagram.com/${STUDIO.instagram}`],
              }),
            }),
          }}
        />
        <div className="flex min-h-screen flex-col overflow-hidden supports-[overflow:clip]:overflow-clip">
          {children}
        </div>
      </body>
    </html>
  );
}
