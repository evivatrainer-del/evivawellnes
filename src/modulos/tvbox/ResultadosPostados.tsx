// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Resultados postados do treino do dia (migração 28), no ranking do dia:
// um quadro por bloco (WOD, força), filtro por turma, ordem por nível
// (RX, AM, SC) e pelo melhor resultado. Sem estado.

import Link from "next/link";
import { compararResultados, fmtResultado } from "./resultado";
import type { ResultadoPostado } from "./db";

export function ResultadosPostados({ lista, meuId, turma, href }: { lista: ResultadoPostado[]; meuId: string; turma: string; href: (turma: string) => string }) {
  const turmas = [...new Set(lista.map((r) => r.resultado.turma).filter((t): t is string => !!t))].sort();
  const filtrada = turma ? lista.filter((r) => r.resultado.turma === turma) : lista;
  const blocos = new Map<string, { titulo: string; itens: ResultadoPostado[] }>();
  for (const r of filtrada) {
    const g = blocos.get(r.resultado.bloco) ?? { titulo: r.resultado.bloco_titulo, itens: [] };
    g.itens.push(r);
    blocos.set(r.resultado.bloco, g);
  }
  const ordem = [...blocos.entries()].sort((a, b) => (a[0].startsWith("wod") === b[0].startsWith("wod") ? a[0].localeCompare(b[0], "pt", { numeric: true }) : a[0].startsWith("wod") ? -1 : 1));

  return (
    <section id="wod" className="mt-6" data-resultados-postados>
      <h2 className="display text-2xl text-white">WOD do dia</h2>
      <p className="mt-1 text-xs text-neutral-500">Resultados postados pelos atletas no treino do dia.</p>
      {turmas.length > 0 && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          {["", ...turmas].map((t) => (
            <Link key={t || "todas"} href={href(t)} className={`shrink-0 rounded-full border px-3 py-1 text-xs ${t === turma ? "border-brand bg-brand/10 text-brand" : "border-mod-linha text-neutral-300"}`}>
              {t ? `Turma ${t}` : "Todas as turmas"}
            </Link>
          ))}
        </div>
      )}
      {ordem.length === 0 ? (
        <p className="mt-3 rounded border border-mod-linha bg-mod-painel p-4 text-sm text-neutral-400">Ninguém postou resultado {turma ? "nessa turma" : "ainda"}.</p>
      ) : (
        ordem.map(([id, g]) => (
          <div key={id} className="mt-4">
            <h3 className="display text-lg text-brand">{g.titulo}</h3>
            <ol className="mt-2 flex flex-col gap-1.5">
              {[...g.itens]
                .sort((a, b) => compararResultados(a.resultado, b.resultado))
                .map((r, i) => (
                  <li key={r.id} className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${r.user_id === meuId ? "border-brand/60 bg-brand/5" : "border-mod-linha bg-mod-painel"}`}>
                    <span className="w-6 shrink-0 text-center font-mono text-xs text-neutral-500">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{r.nome}</span>
                      <span className="block truncate text-[11px] text-neutral-500">
                        {r.resultado.turma ? `turma ${r.resultado.turma}` : "fora da turma"}
                        {r.resultado.texto ? ` · ${r.resultado.texto}` : ""}
                      </span>
                    </span>
                    {r.resultado.nivel && <span className="shrink-0 rounded border border-brand/50 px-1.5 py-px text-[10px] font-semibold text-brand">{r.resultado.nivel}</span>}
                    <span className="shrink-0 font-mono text-sm font-bold text-white">{r.resultado.tipo === "livre" ? "ok" : fmtResultado(r.resultado)}</span>
                  </li>
                ))}
            </ol>
          </div>
        ))
      )}
    </section>
  );
}
