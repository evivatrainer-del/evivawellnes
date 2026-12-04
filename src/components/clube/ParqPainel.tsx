"use client";

import { useState } from "react";
import Link from "next/link";
import { quando } from "@/lib/format";
import type { ParqResposta } from "@/lib/db";
import { PERGUNTAS_PARQ, NIVEL_PROVA, type NivelProva } from "@/lib/parq";

function respostasPositivas(p: ParqResposta) {
  return PERGUNTAS_PARQ.filter((q) => p.respostas?.[q.chave]).map((q) => q.rotulo);
}

function Card({ p }: { p: ParqResposta }) {
  const positivas = respostasPositivas(p);
  const risco = positivas.length > 0;
  return (
    <li
      className={`overflow-hidden rounded-2xl p-px ${risco ? "bg-red-500/40" : "bg-gray-800"}`}
    >
      <details className="group block w-full rounded-[inherit] bg-gray-950">
        <summary className="flex cursor-pointer list-none flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-semibold break-words text-gray-100">
              {p.nome}
              {p.matricula && (
                <span className="ml-2 text-xs font-normal text-gray-600">matrícula {p.matricula}</span>
              )}
              {p.quer_avaliacao && (
                <span className="ml-2 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                  quer avaliação
                </span>
              )}
              {p.menor_de_idade && (
                <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                  menor · resp. {p.responsavel_nome?.split(" ")[0]}
                </span>
              )}
              <span className="ml-2 text-xs text-gray-600 group-open:hidden">ver respostas ›</span>
            </p>
            {/* Protocolo é o que a recepção cita no cadastro e usa para anexar
                o comprovante na Pacto. Registro sem assinatura é de antes da
                migração 10 — vale como resposta, não como documento. */}
            {p.protocolo ? (
              <p className="mt-0.5 text-xs">
                <span className="font-mono text-[#9cc5ae]">{p.protocolo}</span>
                <span className="ml-2 text-gray-600">
                  {NIVEL_PROVA[(p.nivel_prova ?? "legado") as NivelProva] ?? p.nivel_prova}
                </span>
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-gray-600">sem assinatura (registro antigo)</p>
            )}
            {p.objetivos && <p className="break-words text-sm text-indigo-200/65">{p.objetivos}</p>}
            {risco ? (
              <p className="mt-1 text-xs">
                <span className="rounded-full bg-red-500/20 px-2 py-0.5 font-semibold text-red-300">
                  RISCO: {positivas.join(", ")}
                </span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-gray-500">PARQ sem restrições</p>
            )}
            <p className="mt-0.5 text-xs text-gray-600">
              {p.telefone} · {quando(p.criado_em)}
            </p>
          </div>
          <a
            href={`https://wa.me/55${p.telefone.replace(/^55/, "")}?text=${encodeURIComponent(
              `Fala, ${p.nome.split(" ")[0]}! Vi aqui que você respondeu o PARQ, valeu!`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="btn-brand shrink-0 text-xs"
          >
            Chamar no WhatsApp
          </a>
        </summary>
        <div className="border-t border-gray-800 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Respostas do PARQ
          </p>
          <ul className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
            {PERGUNTAS_PARQ.map((q) => {
              const sim = !!p.respostas?.[q.chave];
              return (
                <li
                  key={q.chave}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                    sim ? "border-red-500/30 bg-red-500/5" : "border-gray-800"
                  }`}
                >
                  <span className="text-gray-300">{q.rotulo}</span>
                  <span className={`font-semibold ${sim ? "text-red-300" : "text-gray-500"}`}>
                    {sim ? "Sim" : "Não"}
                  </span>
                </li>
              );
            })}
          </ul>
          {p.objetivos && (
            <p className="mt-3 text-sm text-gray-400">
              <span className="font-semibold text-gray-300">Objetivo:</span> {p.objetivos}
            </p>
          )}
          {p.assinado_em && (
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-800 pt-3">
              <Link
                href={`/parq/comprovante/${p.id}`}
                className="btn-ghost text-xs"
                target="_blank"
              >
                Abrir comprovante
              </Link>
              <span className="text-xs text-gray-600">
                assinado em {quando(p.assinado_em)}
                {p.documento_versao && ` · ${p.documento_versao}`}
              </span>
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

export function ParqPainel({ parqs }: { parqs: ParqResposta[] }) {
  const risco = parqs.filter((p) => respostasPositivas(p).length > 0);
  const ok = parqs.filter((p) => respostasPositivas(p).length === 0);

  const ABAS = [
    { chave: "risco", titulo: "PARQ com risco", lista: risco },
    { chave: "ok", titulo: "PARQ OK", lista: ok },
    { chave: "objetivos", titulo: "Objetivos", lista: parqs },
  ] as const;

  const [aba, setAba] = useState<(typeof ABAS)[number]["chave"]>(risco.length > 0 ? "risco" : "objetivos");
  const atual = ABAS.find((a) => a.chave === aba) ?? ABAS[0];

  return (
    <div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {ABAS.map((a) => (
          <button
            key={a.chave}
            onClick={() => setAba(a.chave)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              aba === a.chave
                ? a.chave === "risco"
                  ? "border-red-500 bg-red-500/15 text-red-300"
                  : "border-indigo-500 bg-indigo-500/15 text-indigo-300"
                : "border-gray-800 text-gray-500"
            }`}
          >
            {a.titulo} · {a.lista.length}
          </button>
        ))}
      </div>

      <ul className="mt-3 flex flex-col gap-2">
        {atual.lista.map((p) => (
          <Card key={p.id} p={p} />
        ))}
        {atual.lista.length === 0 && (
          <li className="rounded-2xl border border-dashed border-gray-800 p-4 text-center text-xs text-gray-600">
            ninguém aqui
          </li>
        )}
      </ul>
    </div>
  );
}
