"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Coach cola o texto da semana; o parser (sem IA, roda aqui mesmo) separa por
// data e em blocos com timer. A prévia mostra dia a dia o que foi entendido,
// com edição simples (título, timer, texto do bloco) antes de salvar.

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  blocoComTexto,
  formatoDoBloco,
  parsearSemana,
  partesDaAula,
  textoDoBloco,
  type BlocoAula,
  type DiaAula,
  type TipoBloco,
  type Timer,
  type TipoTimer,
} from "./aula";
import { salvarSemanaAction, type RespostaSemana } from "./actions";

const TIPOS: { v: TipoBloco; r: string }[] = [
  { v: "mobilidade", r: "Alongamento/Mobilidade" },
  { v: "warmup", r: "Warm Up" },
  { v: "forca", r: "Força/Complex" },
  { v: "wod", r: "WOD" },
  { v: "rest", r: "Rest" },
  { v: "cargas", r: "Sugestão de Cargas" },
  { v: "obs", r: "Obs" },
  { v: "outro", r: "Outro" },
];

const TIMERS: { v: TipoTimer | ""; r: string }[] = [
  { v: "", r: "Sem timer" },
  { v: "amrap", r: "AMRAP (regressivo)" },
  { v: "fortime", r: "For Time / cap (progressivo)" },
  { v: "emom", r: "Intervalos (Every / EMOM)" },
  { v: "rest", r: "Descanso" },
  { v: "livre", r: "Cronômetro livre" },
];

// "10" → 600 · "1:45" → 105 · "" → null
function segDeTexto(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const m = /^(\d{1,3})(?::(\d{1,2}))?$/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
}
const textoDeSeg = (s: number | null | undefined) => (s ? (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s / 60)) : "");

const fmtData = (d: string) => {
  const w = new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" });
  return `${d.slice(8, 10)}/${d.slice(5, 7)} · ${w}`;
};

function CampoTempo({ rotulo, valor, onChange }: { rotulo: string; valor: number | null | undefined; onChange: (s: number | null) => void }) {
  const [txt, setTxt] = useState(textoDeSeg(valor));
  return (
    <label className="block min-w-0 flex-1">
      <span className="mb-0.5 block text-[10px] uppercase tracking-widest text-neutral-500">{rotulo}</span>
      <input
        className="field !py-1.5 text-sm"
        inputMode="numeric"
        placeholder="min ou m:ss"
        value={txt}
        onChange={(e) => setTxt(e.target.value)}
        onBlur={() => onChange(segDeTexto(txt))}
      />
    </label>
  );
}

function EditorTimer({ timer, onChange }: { timer: Timer | null; onChange: (t: Timer | null) => void }) {
  const tipo = timer?.tipo ?? "";
  const mudarTipo = (v: string) => {
    if (!v) return onChange(null);
    if (v === "livre") return onChange({ tipo: "livre", duracao_s: null });
    if (v === "emom") return onChange({ tipo: "emom", intervalo_s: timer?.intervalo_s ?? 60, series: timer?.series ?? 5, duracao_s: (timer?.intervalo_s ?? 60) * (timer?.series ?? 5) });
    onChange({ tipo: v as TipoTimer, duracao_s: timer?.duracao_s ?? (v === "fortime" ? null : 600) });
  };
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="block min-w-[11rem] flex-1">
        <span className="mb-0.5 block text-[10px] uppercase tracking-widest text-neutral-500">Timer</span>
        <select className="field !py-1.5 text-sm" value={tipo} onChange={(e) => mudarTipo(e.target.value)}>
          {TIMERS.map((t) => (
            <option key={t.v} value={t.v}>
              {t.r}
            </option>
          ))}
        </select>
      </label>
      {(tipo === "amrap" || tipo === "rest") && <CampoTempo key={tipo} rotulo="Duração" valor={timer?.duracao_s} onChange={(s) => onChange(s ? { tipo, duracao_s: s } : null)} />}
      {tipo === "fortime" && <CampoTempo key={tipo} rotulo="Time cap (vazio = sem)" valor={timer?.duracao_s} onChange={(s) => onChange({ tipo: "fortime", duracao_s: s })} />}
      {tipo === "emom" && (
        <>
          <CampoTempo
            key="int"
            rotulo="Cada"
            valor={timer?.intervalo_s}
            onChange={(s) => {
              const i = s && s >= 10 ? s : 60;
              onChange({ tipo: "emom", intervalo_s: i, series: timer?.series ?? 1, duracao_s: i * (timer?.series ?? 1) });
            }}
          />
          <label className="block w-20">
            <span className="mb-0.5 block text-[10px] uppercase tracking-widest text-neutral-500">Séries</span>
            <input
              className="field !py-1.5 text-sm"
              type="number"
              min={1}
              max={60}
              value={timer?.series ?? 1}
              onChange={(e) => {
                const n = Math.max(1, Math.min(60, Number(e.target.value) || 1));
                onChange({ tipo: "emom", intervalo_s: timer?.intervalo_s ?? 60, series: n, duracao_s: (timer?.intervalo_s ?? 60) * n });
              }}
            />
          </label>
        </>
      )}
    </div>
  );
}

// Cada bloco nasce FECHADO: uma linha com o que o sistema entendeu (título,
// formato/tempo, começo do texto). "Ajustar" abre os campos. O normal é colar a
// semana, conferir os resumos e salvar, sem abrir nada (pedido do dono: simples).
export function EditorBloco({ b, onChange, onRemover }: { b: BlocoAula; onChange: (b: BlocoAula) => void; onRemover: () => void }) {
  const [texto, setTexto] = useState(textoDoBloco(b));
  const [aberto, setAberto] = useState(false);
  const fmt = formatoDoBloco(b);
  if (!aberto) {
    const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
    return (
      <div className="flex items-start gap-2 rounded-lg border border-mod-linha bg-black/40 px-3 py-2" data-bloco={b.titulo}>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white">
            {b.titulo}
            {fmt && (
              <span className="ml-2 text-xs font-semibold text-brand" data-formato>
                {fmt}
              </span>
            )}
            {b.grupo && <span className="ml-2 text-xs font-normal text-neutral-500">{b.grupo}</span>}
          </p>
          {linhas.length > 0 && (
            <p className="truncate text-xs text-neutral-500">
              {linhas.slice(0, 2).join(" · ")}
              {linhas.length > 2 ? ` · +${linhas.length - 2}` : ""}
            </p>
          )}
        </div>
        <button type="button" onClick={() => setAberto(true)} className="shrink-0 rounded border border-mod-linha px-2 py-1 text-xs text-neutral-300 hover:border-brand/60">
          Ajustar
        </button>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-mod-linha bg-black/40 p-3" data-bloco={b.titulo}>
      <div className="flex items-start gap-2">
        <input className="field !py-1.5 min-w-0 flex-1 text-sm font-bold" value={b.titulo} onChange={(e) => onChange({ ...b, titulo: e.target.value })} aria-label="Título do bloco" />
        <select className="field !w-auto !py-1.5 text-xs" value={b.tipo} onChange={(e) => onChange({ ...b, tipo: e.target.value as TipoBloco })} aria-label="Tipo do bloco">
          {TIPOS.map((t) => (
            <option key={t.v} value={t.v}>
              {t.r}
            </option>
          ))}
        </select>
        <button type="button" onClick={onRemover} className="shrink-0 rounded border border-mod-linha px-2 py-1.5 text-xs text-neutral-400 hover:border-red-500/60 hover:text-red-300" aria-label="Remover bloco">
          ✕
        </button>
        <button type="button" onClick={() => { onChange(blocoComTexto(b, texto)); setAberto(false); }} className="shrink-0 rounded border border-brand/60 px-2 py-1.5 text-xs text-brand">
          Ok
        </button>
      </div>
      {(b.grupo || fmt) && (
        <p className="mt-1.5 text-xs">
          {b.grupo && <span className="mr-2 text-neutral-500">{b.grupo}</span>}
          {fmt && <span className="font-semibold text-brand" data-formato>{fmt}</span>}
        </p>
      )}
      {b.tipo !== "cargas" && b.tipo !== "obs" && (
        <div className="mt-2">
          <EditorTimer timer={b.timer} onChange={(timer) => onChange({ ...b, timer })} />
        </div>
      )}
      <textarea
        className="field mt-2 min-h-20 font-mono text-xs"
        value={texto}
        rows={Math.min(12, Math.max(2, texto.split("\n").length))}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => onChange(blocoComTexto(b, texto))}
        aria-label="Texto do bloco (linhas com * são notas)"
      />
    </div>
  );
}

export function PostarSemana({ inicial, hoje }: { inicial: DiaAula[]; hoje: string }) {
  const [texto, setTexto] = useState("");
  const [dias, setDias] = useState<DiaAula[]>(inicial);
  const [lido, setLido] = useState(inicial.length > 0);
  const [versao, setVersao] = useState(0); // remonta editores ao reler o texto
  const [resp, setResp] = useState<RespostaSemana | null>(null);
  const [salvando, startSalvar] = useTransition();

  const ler = () => {
    const d = parsearSemana(texto);
    setDias(d);
    setLido(true);
    setResp(null);
    setVersao((x) => x + 1);
  };
  const mudarDia = (i: number, d: DiaAula) => setDias((l) => l.map((x, j) => (j === i ? d : x)));
  const mudarBloco = (i: number, k: number, b: BlocoAula) => mudarDia(i, { ...dias[i], aula: { ...dias[i].aula, blocos: dias[i].aula.blocos.map((x, j) => (j === k ? b : x)) } });
  const removerBloco = (i: number, k: number) => mudarDia(i, { ...dias[i], aula: { ...dias[i].aula, blocos: dias[i].aula.blocos.filter((_, j) => j !== k) } });

  const salvar = () =>
    startSalvar(async () => {
      setResp(null);
      setResp(await salvarSemanaAction(dias.map((d) => ({ data: d.data, aula: d.aula }))));
    });

  return (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-widest text-neutral-500">Texto da semana</span>
        <textarea
          className="field min-h-48 font-mono text-xs"
          placeholder={"09/11/2026\nTREINO - Segunda-feira\n\nAlongamento\n\nWarm Up: 2 Rounds\n...\n\nWOD - AMRAP: 10 min\n..."}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          name="semana"
        />
      </label>
      <button type="button" onClick={ler} disabled={!texto.trim()} className="btn btn-brand w-full py-3">
        Ler a semana
      </button>

      {lido && dias.length > 0 && (
        <p className="rounded border border-brand/40 bg-brand/10 px-3 py-2 text-sm text-neutral-200">
          Entendi {dias.length === 1 ? "1 dia" : `${dias.length} dias`}: {dias.map((d) => fmtData(d.data)).join(", ")}. Confere os resumos abaixo e salva; só toca em &quot;Ajustar&quot; se algo saiu errado.
        </p>
      )}
      {lido && dias.length === 0 && (
        <p className="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">Não achei nenhuma data. Cada dia precisa começar com a data em dd/mm/aaaa (ex.: 09/11/2026).</p>
      )}

      {dias.map((d, i) => {
        const partes = partesDaAula(d.aula);
        const passado = d.data < hoje;
        return (
          <section key={`${versao}-${i}`} className="rounded-xl border border-mod-linha bg-mod-painel p-3" data-dia={d.data}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="display text-lg capitalize text-white">{fmtData(d.data)}</p>
                {d.aula.rotulo && <p className="truncate text-xs text-neutral-500">{d.aula.rotulo}</p>}
              </div>
              <button type="button" onClick={() => setDias((l) => l.filter((_, j) => j !== i))} className="shrink-0 rounded border border-mod-linha px-2 py-1 text-xs text-neutral-400 hover:border-red-500/60 hover:text-red-300">
                Tirar o dia
              </button>
            </div>
            {passado && <p className="mt-1 text-xs text-amber-300">Esse dia já passou: ao salvar, substitui o que estava.</p>}
            <p className="mt-2 text-[11px] uppercase tracking-widest text-neutral-500" data-partes>
              {partes.map((p) => p.rotulo).join(" · ")}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {d.aula.blocos.map((b, k) => (
                <EditorBloco key={`${versao}-${i}-${k}-${d.aula.blocos.length}`} b={b} onChange={(nb) => mudarBloco(i, k, nb)} onRemover={() => removerBloco(i, k)} />
              ))}
            </div>
          </section>
        );
      })}

      {resp?.erro && <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{resp.erro}</p>}
      {resp?.salvos && (
        <div className="rounded-lg border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-neutral-200" data-salvo>
          {resp.salvos.length === 1 ? "1 dia salvo." : `${resp.salvos.length} dias salvos.`}{" "}
          <Link href="/clube/app/treinar/aula" className="text-brand underline-offset-2 hover:underline">
            Ver como o aluno vê
          </Link>
          {resp.semAula && (
            <p className="mt-2 text-amber-200">
              Falta rodar o SQL do módulo TV Box no Supabase: por enquanto só o WOD principal de cada dia foi salvo. A aula completa e a TV Box entram quando o SQL rodar; aí é só salvar de novo.
            </p>
          )}
        </div>
      )}

      {dias.length > 0 && (
        <button type="button" onClick={salvar} disabled={salvando} className="btn btn-brand sticky bottom-24 w-full py-3 text-base shadow-2xl shadow-black">
          {salvando ? "Salvando..." : dias.length === 1 ? "Salvar 1 dia" : `Salvar ${dias.length} dias`}
        </button>
      )}
    </div>
  );
}
