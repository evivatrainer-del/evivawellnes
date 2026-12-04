"use client";

import { useState, useTransition } from "react";
import { apagarTreino } from "@/lib/actions-jornada";

// Confirmação em dois toques, sem window.confirm (diálogo nativo trava o app
// dentro do navegador do Instagram e atrapalha automação de teste).
export function BotaoApagarTreino({ id }: { id: string }) {
  const [certeza, setCerteza] = useState(false);
  const [, iniciar] = useTransition();
  return (
    <button
      type="button"
      onClick={() => (certeza ? iniciar(() => apagarTreino(id)) : setCerteza(true))}
      onBlur={() => setCerteza(false)}
      className={`shrink-0 cursor-pointer text-xs ${certeza ? "font-semibold text-red-400" : "text-gray-500 hover:text-red-400"}`}
    >
      {certeza ? "Toque de novo para apagar" : "Apagar"}
    </button>
  );
}
