"use client";

// Notificação "Coloque a EVIVA na tela do celular". Aparece nos 3 primeiros
// acessos ao Clube (um por visita) ou até a aluna tocar "Já instalei".
// Some sozinha quando o Clube já está aberto como app e no computador.
// Android com Chrome: botão "Instalar agora" (evento beforeinstallprompt);
// iPhone: os 3 passos do Safari, que não tem botão de instalar.

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Aparelho = "iphone" | "android" | "outro";
type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const FEITO = "eviva_instalar_feito";
const VISTOS = "eviva_instalar_vistos";
const NESTA_VISITA = "eviva_instalar_visita";
const MAX_VISITAS = 3;

function detectar(): Aparelho {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (window.matchMedia?.("(display-mode: standalone)").matches || nav.standalone === true) return "outro";
  const ua = nav.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && nav.maxTouchPoints > 1)) return "iphone";
  return /Android/i.test(ua) ? "android" : "outro";
}

export function AvisoInstalar() {
  const [aparelho, setAparelho] = useState<Aparelho>("outro");
  const [visivel, setVisivel] = useState(false);
  const [passos, setPassos] = useState(false);
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const pathname = usePathname();
  // na anamnese não: ela está respondendo, a notificação cobriria as perguntas
  const naAnamnese = pathname.startsWith("/clube/app/anamnese");

  useEffect(() => {
    if (naAnamnese) {
      setVisivel(false);
      return;
    }
    const a = detectar();
    if (a === "outro") return;
    try {
      if (localStorage.getItem(FEITO)) return;
      let vistos = Number(localStorage.getItem(VISTOS) ?? 0);
      if (!sessionStorage.getItem(NESTA_VISITA)) {
        if (vistos >= MAX_VISITAS) return;
        vistos += 1;
        localStorage.setItem(VISTOS, String(vistos));
        sessionStorage.setItem(NESTA_VISITA, "mostrar");
      } else if (sessionStorage.getItem(NESTA_VISITA) !== "mostrar") return;
    } catch {
      return; // navegador sem storage (aba anônima restrita): não incomoda
    }
    setAparelho(a);
    const t = setTimeout(() => setVisivel(true), 1200);
    const aoPrompt = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
    };
    const aoInstalar = () => {
      localStorage.setItem(FEITO, "1");
      setVisivel(false);
    };
    window.addEventListener("beforeinstallprompt", aoPrompt);
    window.addEventListener("appinstalled", aoInstalar);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", aoPrompt);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, [naAnamnese]);

  if (!visivel || naAnamnese) return null;

  const jaInstalei = () => {
    try {
      localStorage.setItem(FEITO, "1");
    } catch {}
    setVisivel(false);
  };
  const agoraNao = () => {
    try {
      sessionStorage.setItem(NESTA_VISITA, "fechado");
    } catch {}
    setVisivel(false);
  };
  const instalar = async () => {
    if (!evento) return setPassos(true);
    await evento.prompt();
    const r = await evento.userChoice.catch(() => null);
    if (r?.outcome === "accepted") jaInstalei();
  };

  const passo = (n: number, t: React.ReactNode) => (
    <li className="flex gap-2.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/30 text-[11px] font-bold text-indigo-100">{n}</span>
      <span>{t}</span>
    </li>
  );

  return (
    <div className="fixed inset-x-0 bottom-[68px] z-[60] px-3 pb-[env(safe-area-inset-bottom)]" role="dialog" aria-label="Instalar a EVIVA no celular">
      <div className="mx-auto max-w-2xl animate-[subir_.35s_ease-out] rounded-2xl border border-indigo-400/60 bg-[#2a1d27]/95 p-4 shadow-[0_18px_40px_rgba(0,0,0,.55)] backdrop-blur">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-gray-50">Coloque a EVIVA na tela do celular</p>
            <p className="mt-0.5 text-[13px] leading-snug text-indigo-100/80">Vira um app: abre direto, em tela cheia, sem procurar o site.</p>
          </div>
          <button type="button" onClick={agoraNao} className="-mr-1 -mt-1 cursor-pointer p-1 text-lg leading-none text-neutral-400" aria-label="Fechar">
            ×
          </button>
        </div>

        {passos && (
          <ol className="mt-3 flex flex-col gap-1.5 text-[13px] text-gray-200">
            {aparelho === "iphone" ? (
              <>
                {passo(1, <>No Safari, toque em <b className="text-white">Compartilhar</b> (o quadrado com a seta para cima, embaixo).</>)}
                {passo(2, <>Role e toque em <b className="text-white">Adicionar à Tela de Início</b>.</>)}
                {passo(3, <>Toque em <b className="text-white">Adicionar</b>. O ícone da EVIVA fica junto com os seus apps.</>)}
              </>
            ) : (
              <>
                {passo(1, <>No Chrome, toque no menu <b className="text-white">⋮</b> (canto de cima).</>)}
                {passo(2, <>Toque em <b className="text-white">Instalar app</b> ou <b className="text-white">Adicionar à tela inicial</b>.</>)}
                {passo(3, <>Confirme. O ícone da EVIVA aparece junto com os seus apps.</>)}
              </>
            )}
          </ol>
        )}

        <div className="mt-3 flex gap-2">
          {aparelho === "android" && evento ? (
            <button type="button" onClick={instalar} className="btn-brand flex-1 !py-2.5">Instalar agora</button>
          ) : (
            <button type="button" onClick={() => setPassos((p) => !p)} className="btn-brand flex-1 !py-2.5">
              {passos ? "Esconder passos" : "Como fazer"}
            </button>
          )}
          <button type="button" onClick={jaInstalei} className="btn-ghost flex-1 !py-2.5">Já instalei</button>
        </div>
      </div>
    </div>
  );
}
