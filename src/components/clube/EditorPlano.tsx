"use client";

import { useState, useTransition } from "react";
import { salvarPlanoAluna } from "@/lib/actions";

const MODELO = `## Objetivo
Ganhar força e voltar a correr sem dor.

## Semana
- **Seg:** treino de força (o do dia na plataforma)
- **Qua:** corrida leve 30 min
- **Sex:** treino de força
- **Sáb:** movimento livre (bike, trilha, caminhada)

## Atenção
Joelho direito: sem impacto nas primeiras 2 semanas.`;

export function EditorPlano({ alunaId, alunaNome, inicial }: { alunaId: string; alunaNome: string; inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  const [msg, setMsg] = useState<{ ok?: boolean; erro?: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const mudou = texto !== inicial;

  return (
    <div>
      <p className="font-nacelle text-2xl font-semibold text-gray-100">{alunaNome}</p>
      <p className="mt-1 mb-3 text-xs text-gray-500">
        Escreva do jeito que quiser. Dá para usar <code>## Título</code>, listas com <code>-</code> e{" "}
        <code>**negrito**</code>.
      </p>
      <textarea
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setMsg(null);
        }}
        placeholder={MODELO}
        rows={18}
        className="field min-h-[22rem] font-mono text-sm leading-relaxed"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={salvando || !mudou}
          onClick={() =>
            iniciar(async () => {
              setMsg(await salvarPlanoAluna(alunaId, texto));
            })
          }
          className="btn-brand disabled:opacity-50"
        >
          {salvando ? "Salvando..." : "Salvar plano"}
        </button>
        {!texto && (
          <button type="button" onClick={() => setTexto(MODELO)} className="btn-ghost">
            Começar pelo modelo
          </button>
        )}
        {msg?.ok && !mudou && <span className="text-sm text-verde">Salvo. Ela já vê em “Meu plano”.</span>}
        {msg?.erro && <span className="text-sm text-red-400">{msg.erro}</span>}
      </div>
    </div>
  );
}
