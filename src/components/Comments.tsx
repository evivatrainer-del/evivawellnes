import Script from "next/script";

// Widget de comentários (Cusdis) — sem login para comentar, sem cookies,
// moderação manual no painel. Some sozinho se a env var não estiver setada
// (setup em CLAUDE.md, seção "Comentários do blog").
export function Comments({
  pageId,
  pageUrl,
  pageTitle,
}: {
  pageId: string;
  pageUrl: string;
  pageTitle: string;
}) {
  const appId = process.env.NEXT_PUBLIC_CUSDIS_APP_ID;
  if (!appId) {
    if (process.env.NODE_ENV !== "production") {
      return (
        <div className="rounded-xl border border-dashed border-gray-700 p-4 text-sm text-gray-500">
          Comentários desativados: falta configurar NEXT_PUBLIC_CUSDIS_APP_ID no .env (ver CLAUDE.md).
        </div>
      );
    }
    return null;
  }

  return (
    <div>
      <p className="mb-4 text-xs font-medium tracking-widest text-indigo-400 uppercase">Comentários</p>
      <div
        id="cusdis_thread"
        data-host="https://cusdis.com"
        data-app-id={appId}
        data-page-id={pageId}
        data-page-url={pageUrl}
        data-page-title={pageTitle}
        data-theme="dark"
      />
      <Script async src="https://cusdis.com/js/cusdis.es.js" strategy="afterInteractive" />
    </div>
  );
}
