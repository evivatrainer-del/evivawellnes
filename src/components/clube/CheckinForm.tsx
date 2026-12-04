"use client";

import { useActionState, useState } from "react";
import { fazerCheckin, type FormResult } from "@/lib/actions";

// Comprime a foto no aparelho antes de enviar: sobe rápido no 4G e fica
// dentro do limite do servidor (foto de celular crua tem 3-8MB).
async function comprimirFoto(arquivo: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1440 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((res) =>
      canvas.toBlob((b) => res(b), "image/jpeg", 0.82)
    );
    if (!blob) return arquivo;
    return new File([blob], "checkin.jpg", { type: "image/jpeg" });
  } catch {
    return arquivo; // se o aparelho não suportar, manda a original
  }
}

export function CheckinForm() {
  const [state, action, pending] = useActionState<FormResult, FormData>(
    fazerCheckin,
    undefined
  );
  const [preview, setPreview] = useState<string | null>(null);
  const [fotoPronta, setFotoPronta] = useState<File | null>(null);
  const [comprimindo, setComprimindo] = useState(false);

  return (
    <form
      action={(fd) => {
        if (fotoPronta) fd.set("foto", fotoPronta);
        action(fd);
      }}
      className="flex flex-col gap-4"
    >
      {state?.erro && (
        <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {state.erro}
        </p>
      )}

      <label className="block cursor-pointer">
        <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-neutral-500">
          Foto do treino
        </span>
        <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded border border-dashed border-line bg-panel">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Prévia do check-in" className="h-full w-full object-cover" />
          ) : (
            <span className="px-6 text-center text-neutral-500">
              Toca aqui para tirar a foto ou escolher da galeria
            </span>
          )}
        </div>
        <input
          type="file"
          name="foto"
          accept="image/*"
          capture="environment"
          className="hidden"
          required
          onChange={async (e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : null);
            setFotoPronta(null);
            if (f) {
              setComprimindo(true);
              setFotoPronta(await comprimirFoto(f));
              setComprimindo(false);
            }
          }}
        />
      </label>

      <input
        name="titulo"
        placeholder="Como foi o treino de hoje?"
        className="field"
        required
        maxLength={120}
      />

      <fieldset className="rounded border border-line bg-panel p-4">
        <legend className="px-1 text-xs font-bold uppercase tracking-widest text-neutral-500">
          Que treino foi?
        </legend>
        <div className="flex flex-col gap-3 pt-1 text-sm text-neutral-200">
          <label className="flex items-center gap-2">
            <input type="radio" name="tipo" value="studio" className="accent-brand" defaultChecked />
            Treino da EVIVA, o da plataforma (15 pontos)
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="tipo" value="fora" className="accent-brand" />
            Movimento livre: corrida, bike, trilha, caminhada (10 pontos)
          </label>
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending || comprimindo}
        className="btn-brand disabled:opacity-60"
      >
        {comprimindo
          ? "Preparando a foto..."
          : pending
            ? "Registrando..."
            : "Registrar meu treino"}
      </button>
    </form>
  );
}
