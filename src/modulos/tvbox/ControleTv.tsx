"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Controle da TV Box no celular do coach: escolhe o dia e a turma, anda pelos
// blocos da aula e controla o relógio (play com 3-2-1, pausa, retomar, zerar,
// +/- 1 min, cronômetro livre). Cada toque vai para /clube/api/tvbox, que grava
// com a hora do servidor; a TV recebe pelo Realtime. Aqui o estado também
// chega pelo Realtime (dois coaches com o controle aberto veem a mesma coisa).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fmtRelogio, type Acao, type EstadoTv } from "./timer";
import { vistaDaTv } from "./tela";
import { formatoDoBloco, type Aula } from "./aula";
import { relogioBrt, turmasDoDia, type SemanaTurmas } from "./grade";
import { useAgora, useEstadoTv } from "./useEstadoTv";
import { EditarDiaTv } from "./EditarDiaTv";

type Dia = { data: string; titulo: string };

const fmtDia = (d: string) => {
  const w = new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
  return `${w} ${d.slice(8, 10)}/${d.slice(5, 7)}`;
};

export function ControleTv({ url, anon, tela, hoje, dias, aulaHoje, semana, dominio }: { url: string; anon: string; tela: string; hoje: string; dias: Dia[]; aulaHoje: Aula | null; semana: SemanaTurmas; dominio: string }) {
  const { estado, migracao, agora, aplicar } = useEstadoTv(url, anon, tela);
  const t = useAgora(agora, 250);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const abriu = useRef(false);

  async function enviar(corpo: { acao?: Acao; dia?: string }) {
    setOcupado(true);
    setErro(null);
    try {
      const r = await fetch("/clube/api/tvbox", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tela, ...corpo }) });
      const j = (await r.json().catch(() => ({}))) as { estado?: EstadoTv; agora?: number; erro?: string };
      if (!r.ok || !j.estado) setErro(j.erro ?? "Não consegui falar com a TV. Tenta de novo.");
      else aplicar(j.estado, j.agora);
    } catch {
      setErro("Sem conexão. Tenta de novo.");
    } finally {
      setOcupado(false);
    }
  }

  // primeira abertura no dia: a TV vai para o treino de hoje (padrão)
  const doCoachHoje = !!estado?.atualizado_em && relogioBrt(Date.parse(estado.atualizado_em)).data === hoje && !!estado.data;
  useEffect(() => {
    if (abriu.current || migracao !== true || !estado) return;
    if (doCoachHoje) {
      abriu.current = true;
      return;
    }
    const id = setTimeout(() => {
      abriu.current = true;
      void enviar({ dia: hoje });
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [migracao, estado, doCoachHoje, hoje]);

  const v = vistaDaTv(estado, aulaHoje, t, semana);
  const l = v.leitura;
  const dataNaTela = doCoachHoje ? (estado?.data ?? hoje) : hoje;
  const turmas = turmasDoDia(semana, new Date(`${dataNaTela}T12:00:00Z`).getUTCDay());
  const turmaSel = estado && doCoachHoje && (estado.modalidade || estado.horario) ? `${estado.modalidade ?? ""}|${estado.horario ?? ""}` : "";
  const rodando = l.fase === "valendo" || l.fase === "contagem";
  const parado = l.fase === "aguardando" || l.fase === "fim";

  if (migracao === false) {
    return (
      <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
        Falta rodar o SQL do módulo TV Box no Supabase (src/modulos/tvbox/sql/001-tvbox.sql). Sem ele a TV Box não recebe o controle.
      </p>
    );
  }

  const estadoTxt =
    l.fase === "aguardando" ? "Parado" : l.fase === "contagem" ? `Contagem ${l.contagem}` : l.fase === "pausado" ? "Pausado" : l.fase === "fim" ? "TEMPO!" : l.descanso ? "Descanso" : l.series ? `Série ${l.serie} de ${l.series}` : "Valendo";

  return (
    <div className="flex flex-col gap-4" data-controle="tvbox">
      {erro && <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p>}

      {/* dia */}
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-500">Dia na TV</p>
        {dias.length === 0 ? (
          <p className="text-sm text-neutral-400">
            Nenhum treino postado nesta semana.{" "}
            <Link href="/clube/app/treinar/semana" className="text-brand underline-offset-2 hover:underline">
              Postar a semana
            </Link>
          </p>
        ) : (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {dias.map((d) => (
              <button
                key={d.data}
                type="button"
                disabled={ocupado}
                onClick={() => void enviar({ dia: d.data })}
                className={`shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold capitalize ${d.data === dataNaTela ? "border-brand bg-brand/10 text-brand" : "border-mod-linha bg-mod-painel text-neutral-300"}`}
              >
                {d.data === hoje ? "hoje" : fmtDia(d.data)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* turma */}
      <label className="block">
        <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-widest text-neutral-500">Turma na TV</span>
        <select
          className="field"
          value={turmaSel}
          disabled={ocupado}
          onChange={(e) => {
            const [modalidade, horario] = e.target.value.split("|");
            void enviar({ acao: { tipo: "turma", modalidade: modalidade || null, horario: horario || null } });
          }}
        >
          <option value="">Automática pela grade{v.horario && !turmaSel ? ` (agora: ${v.modalidade} ${v.horario})` : ""}</option>
          {turmas.map((x) => (
            <option key={`${x.modalidade}|${x.horario}`} value={`${x.modalidade}|${x.horario}`}>
              {x.modalidade} · {x.horario}
            </option>
          ))}
        </select>
      </label>

      {/* bloco atual e relógio */}
      <div className="rounded-2xl border border-brand/40 bg-black p-4 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
          {v.partes.length ? `Bloco ${v.parte + 1} de ${v.partes.length}` : "Sem treino nesse dia"}
        </p>
        <p className="display mt-1 text-2xl text-white">{v.partes[v.parte]?.rotulo ?? "—"}</p>
        {v.blocos[0] && <p className="text-xs font-semibold text-brand">{formatoDoBloco(v.blocos[0]) || "sem timer (cronômetro livre)"}</p>}
        <p className="display mt-2 text-6xl tabular-nums text-white" data-controle="relogio">
          {l.fase === "contagem" ? l.contagem : fmtRelogio(l.mostrador_ms, l.regressivo)}
        </p>
        <p className={`mt-1 text-sm font-bold uppercase tracking-widest ${l.fase === "pausado" || l.fase === "aguardando" ? "text-neutral-400" : "text-brand"}`} data-controle="estado">
          {estadoTxt}
          {estado?.livre ? " · livre" : ""}
        </p>
      </div>

      {/* play / pausa */}
      <div className="grid grid-cols-2 gap-2">
        {parado ? (
          <button type="button" disabled={ocupado || !v.partes.length} onClick={() => void enviar({ acao: { tipo: "play" } })} className="btn btn-brand col-span-2 min-h-16 text-xl">
            Play
          </button>
        ) : l.fase === "pausado" ? (
          <button type="button" disabled={ocupado} onClick={() => void enviar({ acao: { tipo: "retomar" } })} className="btn btn-brand col-span-2 min-h-16 text-xl">
            Retomar
          </button>
        ) : (
          <button type="button" disabled={ocupado || !rodando} onClick={() => void enviar({ acao: { tipo: "pausar" } })} className="btn btn-ghost col-span-2 min-h-16 text-xl">
            Pausa
          </button>
        )}
        <button type="button" disabled={ocupado || v.parte === 0} onClick={() => void enviar({ acao: { tipo: "anterior" } })} className="btn btn-ghost min-h-14">
          ← Anterior
        </button>
        <button type="button" disabled={ocupado || v.parte >= v.partes.length - 1} onClick={() => void enviar({ acao: { tipo: "proximo" } })} className="btn btn-ghost min-h-14">
          Próximo →
        </button>
        <button type="button" disabled={ocupado || !estado?.corrida} onClick={() => void enviar({ acao: { tipo: "ajustar", segundos: -60 } })} className="btn btn-ghost min-h-12">
          − 1 min
        </button>
        <button type="button" disabled={ocupado || !estado?.corrida} onClick={() => void enviar({ acao: { tipo: "ajustar", segundos: 60 } })} className="btn btn-ghost min-h-12">
          + 1 min
        </button>
        <button type="button" disabled={ocupado || !estado?.corrida} onClick={() => void enviar({ acao: { tipo: "zerar" } })} className="btn btn-ghost min-h-12">
          Zerar
        </button>
        <button type="button" disabled={ocupado || !v.partes.length} onClick={() => void enviar({ acao: { tipo: "livre" } })} className="btn btn-ghost min-h-12">
          Cronômetro livre
        </button>
      </div>

      {/* partes */}
      {v.partes.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-500">Partes da aula</p>
          <ol className="flex flex-col gap-1.5">
            {v.partes.map((p, i) => (
              <li key={i}>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void enviar({ acao: { tipo: "parte", parte: i } })}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm ${i === v.parte ? "border-brand bg-brand/10" : "border-mod-linha bg-mod-painel"}`}
                >
                  <span className={`font-semibold ${i === v.parte ? "text-brand" : "text-white"}`}>{p.rotulo}</span>
                  <span className="shrink-0 text-xs text-neutral-500">{v.aula ? formatoDoBloco(v.aula.blocos[p.blocos[0]]) : ""}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      {estado?.data && v.aula && <EditarDiaTv key={estado.data} data={estado.data} aula={v.aula} />}

      <p className="text-center text-xs text-neutral-500">
        A TV fica em{" "}
        <Link href={tela === "principal" ? "/tvbox" : `/tvbox?tela=${tela}`} target="_blank" className="text-brand underline-offset-2 hover:underline">
          {dominio}/tvbox
        </Link>
        . Recarregar a TV não perde o ponto.
      </p>
    </div>
  );
}
