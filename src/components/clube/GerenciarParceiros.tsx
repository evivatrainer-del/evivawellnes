"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adicionarParceiroAction, atualizarParceiroAction, moverParceiroAction, removerParceiroAction } from "@/lib/actions-parceiros";
import { FILTRO_NEUTRO, type Parceiro } from "@/lib/parceiros";

// Logo com fundo transparente vira silhueta clara; com fundo, vai em cinza.
// Confere os 4 cantos da imagem: se algum é transparente, é PNG "recortado".
async function temFundoTransparente(arquivo: File): Promise<boolean> {
  if (arquivo.type === "image/jpeg") return false;
  try {
    const bmp = await createImageBitmap(arquivo);
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0);
    const pts = [
      [0, 0],
      [bmp.width - 1, 0],
      [0, bmp.height - 1],
      [bmp.width - 1, bmp.height - 1],
    ];
    return pts.some(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3] < 20);
  } catch {
    return false;
  }
}

export function GerenciarParceiros({ parceiros }: { parceiros: Parceiro[] }) {
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [previa, setPrevia] = useState<{ url: string; silhueta: boolean } | null>(null);
  const [pend, iniciar] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const rodar = (f: () => Promise<{ erro?: string }>, msg = "") =>
    iniciar(async () => {
      setErro("");
      setOk("");
      const r = await f();
      if (r.erro) return setErro(r.erro);
      if (msg) setOk(msg);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-2">
        {parceiros.map((p, i) => (
          <li key={p.id} className={`flex flex-wrap items-center gap-3 rounded-xl border border-gray-800 p-3 ${p.ativo ? "" : "opacity-50"}`} data-parceiro={p.nome}>
            <div className="flex h-10 w-28 items-center justify-center rounded-lg bg-gray-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.logo_url} alt={p.nome} className="h-6 w-auto max-w-[96px] object-contain opacity-70" style={{ filter: FILTRO_NEUTRO(p) }} />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-gray-100">{p.nome}</p>
              <p className="truncate text-xs text-gray-500">{p.link ?? "sem link"}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button type="button" disabled={pend || i === 0} onClick={() => rodar(() => moverParceiroAction(p.id, -1))} className="btn-ghost btn-sm disabled:opacity-30" aria-label="Subir">
                ↑
              </button>
              <button type="button" disabled={pend || i === parceiros.length - 1} onClick={() => rodar(() => moverParceiroAction(p.id, 1))} className="btn-ghost btn-sm disabled:opacity-30" aria-label="Descer">
                ↓
              </button>
              <button type="button" disabled={pend} onClick={() => rodar(() => atualizarParceiroAction(p.id, { ativo: !p.ativo }))} className="btn-ghost btn-sm">
                {p.ativo ? "Esconder" : "Mostrar"}
              </button>
              <button
                type="button"
                disabled={pend}
                onClick={() => rodar(() => atualizarParceiroAction(p.id, { silhueta: !p.silhueta }))}
                className="btn-ghost btn-sm"
                title="Silhueta clara (logo recortada) ou cinza (logo com fundo)"
              >
                {p.silhueta ? "Tom: claro" : "Tom: cinza"}
              </button>
              <button
                type="button"
                disabled={pend}
                onClick={() => window.confirm(`Remover ${p.nome} do letreiro?`) && rodar(() => removerParceiroAction(p.id))}
                className="cursor-pointer px-2 text-gray-500 hover:text-red-400"
              >
                Remover
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form
        ref={form}
        className="flex flex-col gap-2 rounded-2xl border border-indigo-400/40 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          fd.set("silhueta", previa?.silhueta ? "1" : "0");
          rodar(async () => {
            const r = await adicionarParceiroAction(fd);
            if (!r.erro) {
              form.current?.reset();
              setPrevia(null);
            }
            return r;
          }, "Parceiro adicionado. Já está no letreiro.");
        }}
      >
        <p className="text-sm font-semibold text-gray-100">Adicionar parceiro</p>
        <input name="nome" placeholder="Nome do parceiro" className="field" required />
        <input name="link" placeholder="Site ou Instagram (opcional)" className="field" />
        <label className="text-xs text-gray-500">
          Logo (PNG com fundo transparente, até 2 MB)
          <input
            name="logo"
            type="file"
            accept="image/png,image/webp,image/jpeg"
            required
            className="field mt-1"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setPrevia(f ? { url: URL.createObjectURL(f), silhueta: await temFundoTransparente(f) } : null);
            }}
          />
        </label>
        {previa && (
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <div className="flex h-10 w-28 items-center justify-center rounded-lg bg-gray-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previa.url} alt="" className="h-6 w-auto max-w-[96px] object-contain opacity-70" style={{ filter: FILTRO_NEUTRO(previa) }} />
            </div>
            {previa.silhueta ? "Assim ela vai aparecer no letreiro." : "Essa imagem tem fundo: vai aparecer em cinza. Se tiver a versão PNG recortada, fica melhor."}
          </div>
        )}
        {erro && <p className="text-sm text-red-400">{erro}</p>}
        {ok && <p className="text-sm text-verde">{ok}</p>}
        <button type="submit" disabled={pend} className="btn-brand self-start disabled:opacity-60">
          {pend ? "Salvando..." : "Adicionar ao letreiro"}
        </button>
      </form>
    </div>
  );
}
