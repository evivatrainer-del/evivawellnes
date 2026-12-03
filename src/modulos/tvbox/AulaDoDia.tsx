// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// A aula completa do dia no Clube (aluno e coach): blocos na ordem, com o
// formato/timer de cada um, as notas e as cargas sugeridas. Sem estado.

import { cargasDaAula, estacoesDoBloco, formatoDoBloco, type Aula, type BlocoAula } from "./aula";

// EMOM com estações: um minuto em cada, na ordem, repetindo (15/11/2026)
function ComoFunciona({ b }: { b: BlocoAula }) {
  const est = estacoesDoBloco(b);
  if (!est.length || b.timer?.tipo !== "emom") return null;
  const passo = b.timer.intervalo_s ?? 60;
  const quando = passo === 60 ? "Cada minuto" : `A cada ${Math.floor(passo / 60)}:${String(passo % 60).padStart(2, "0")}`;
  const voltas = Math.floor((b.timer.series ?? est.length) / est.length);
  return (
    <p className="mt-2 rounded-lg border border-brand/30 bg-brand/5 px-3 py-2 text-xs leading-snug text-neutral-300" data-emom-estacoes>
      {quando} uma estação, na ordem {est.map((e) => e.letra).join(" → ")}, e repete{voltas > 1 ? `: ${voltas} voltas` : ""}. Começou o minuto, faz a estação da vez e descansa o que sobrar.
    </p>
  );
}

function Linhas({ b }: { b: BlocoAula }) {
  return (
    <>
      <ComoFunciona b={b} />
      {b.linhas.length > 0 && (
        <ul className="mt-2 text-[15px] leading-snug text-white">
          {b.linhas.map((l, i) => (l === "" ? <li key={i} className="h-2" aria-hidden /> : <li key={i}>{l}</li>))}
        </ul>
      )}
      {b.notas.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-xs leading-snug text-neutral-400">
          {b.notas.map((n, i) => (
            <li key={i}>* {n}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export function AulaDoDia({ aula, acoes }: { aula: Aula; acoes?: (b: BlocoAula) => React.ReactNode }) {
  const cargas = cargasDaAula(aula);
  return (
    <ol className="flex flex-col gap-2.5" data-aula>
      {aula.blocos.map((b) => {
        if (b.tipo === "cargas") {
          if (!cargas.length) return null;
          return (
            <li key={b.id} className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">Sugestão de cargas</p>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {cargas.map((c, i) => (
                  <span key={i}>
                    {c.nivel && <span className="font-bold text-brand">{c.nivel} </span>}
                    <span className="text-white">{c.carga}</span>
                  </span>
                ))}
              </div>
            </li>
          );
        }
        if (b.tipo === "obs") {
          return (
            <li key={b.id} className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-300">
              <span className="font-bold text-neutral-500">Obs: </span>
              {b.notas.join(" ")}
            </li>
          );
        }
        const fmt = formatoDoBloco(b);
        const wod = b.tipo === "wod";
        return (
          <li key={b.id} className={`rounded-xl border px-4 py-3 ${wod ? "border-brand/50 bg-brand/5" : "border-mod-linha bg-mod-painel"}`} data-bloco={b.titulo}>
            {b.grupo && <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">{b.grupo}</p>}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className={`display text-lg ${wod ? "text-white" : "text-neutral-100"}`}>{b.titulo}</p>
              {fmt && <p className="text-xs font-bold tracking-wide text-brand">{fmt}</p>}
            </div>
            {b.subtitulo && !fmt && <p className="text-xs text-neutral-400">{b.subtitulo}</p>}
            <Linhas b={b} />
            {acoes?.(b)}
          </li>
        );
      })}
    </ol>
  );
}
