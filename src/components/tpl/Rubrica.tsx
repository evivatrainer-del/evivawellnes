"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Rubrica no dedo. Canvas nativo, sem biblioteca.
//
// Três detalhes decidem se funciona no celular:
//   - touch-action: none — senão o dedo rola a página em vez de desenhar
//   - pointer events — um handler só para dedo, caneta e mouse
//   - buffer em pixels de dispositivo (devicePixelRatio) — senão o traço sai
//     serrilhado em tela retina
//
// A coordenada é calculada pela proporção do getBoundingClientRect, então
// girar o celular no meio da assinatura estica o traço já feito mas os
// próximos continuam caindo no lugar certo.

const ALTURA_CSS = 180;
const TRACO_MINIMO = 40; // diagonal da caixa do traço, em px de CSS

type Caixa = { x1: number; y1: number; x2: number; y2: number };

export function Rubrica({
  onChange,
  nome,
}: {
  onChange: (png: string | null) => void;
  nome: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const dprRef = useRef(1);
  const desenhando = useRef(false);
  const caixa = useRef<Caixa | null>(null);
  const [temTraco, setTemTraco] = useState(false);

  const preparar = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    dprRef.current = dpr;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(ALTURA_CSS * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 2.5 * dpr;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#e5e7eb";
    ctxRef.current = ctx;
  }, []);

  useEffect(() => {
    preparar();
  }, [preparar]);

  const limpar = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    caixa.current = null;
    setTemTraco(false);
    onChange(null);
  };

  // Coordenada em pixels do buffer, derivada da proporção da caixa na tela.
  const posicao = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };

  const registrar = ({ x, y }: { x: number; y: number }) => {
    const c = caixa.current;
    caixa.current = c
      ? { x1: Math.min(c.x1, x), y1: Math.min(c.y1, y), x2: Math.max(c.x2, x), y2: Math.max(c.y2, y) }
      : { x1: x, y1: y, x2: x, y2: y };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    desenhando.current = true;
    const p = posicao(e);
    registrar(p);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    // Toque parado precisa marcar um ponto, senão não aparece nada.
    ctx.lineTo(p.x + 0.01, p.y);
    ctx.stroke();
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = ctxRef.current;
    if (!desenhando.current || !ctx) return;
    e.preventDefault();
    const p = posicao(e);
    registrar(p);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  // Recorta o espaço vazio antes de exportar — a rubrica sai com 5 a 10KB em
  // vez do PNG da caixa inteira.
  const exportar = () => {
    const canvas = canvasRef.current;
    const c = caixa.current;
    if (!canvas || !c) return null;
    const dpr = dprRef.current;
    const margem = 8 * dpr;
    const x = Math.max(0, c.x1 - margem);
    const y = Math.max(0, c.y1 - margem);
    const largura = Math.min(canvas.width - x, c.x2 - c.x1 + margem * 2);
    const altura = Math.min(canvas.height - y, c.y2 - c.y1 + margem * 2);
    const recorte = document.createElement("canvas");
    recorte.width = Math.max(1, Math.round(largura));
    recorte.height = Math.max(1, Math.round(altura));
    const ctx = recorte.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(canvas, -x, -y);
    return recorte.toDataURL("image/png");
  };

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando.current) return;
    desenhando.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    const c = caixa.current;
    const dpr = dprRef.current;
    // Toque acidental não é assinatura: exige um traço de tamanho mínimo.
    const diagonal = c ? Math.hypot(c.x2 - c.x1, c.y2 - c.y1) / dpr : 0;
    if (diagonal < TRACO_MINIMO) {
      setTemTraco(false);
      onChange(null);
      return;
    }
    setTemTraco(true);
    onChange(exportar());
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-gray-700 bg-gray-900/40">
        <canvas
          ref={canvasRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          style={{ height: ALTURA_CSS, touchAction: "none" }}
          className="block w-full cursor-crosshair select-none"
        />
        {!temTraco && (
          <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs text-gray-600">
            assina aqui com o dedo
          </p>
        )}
        <div className="pointer-events-none absolute inset-x-6 bottom-11 border-b border-dashed border-gray-800" />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <p className="text-xs text-gray-600">{nome || "Aluna"}</p>
        <button
          type="button"
          onClick={limpar}
          className="cursor-pointer text-xs text-gray-500 underline transition hover:text-gray-300"
        >
          limpar e assinar de novo
        </button>
      </div>
    </div>
  );
}
