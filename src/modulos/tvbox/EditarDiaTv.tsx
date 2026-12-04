"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Editar o treino do dia que está na TV, direto do controle do coach: entre
// uma turma e outra (deu a das 06:00 e precisa mudar tempo ou exercício). Os
// blocos vêm fechados (linha de resumo) e "Ajustar" abre os campos, igual à
// prévia de Postar a semana. Salvar grava o dia (Clube de todos os alunos) e o
// servidor troca a aula da TV na hora, mantendo a parte e o relógio.

import { useState, useTransition } from "react";
import { EditorBloco } from "./PostarSemana";
import { salvarSemanaAction } from "./actions";
import type { Aula, BlocoAula } from "./aula";

export function EditarDiaTv({ data, aula }: { data: string; aula: Aula }) {
  const [aberto, setAberto] = useState(false);
  const [blocos, setBlocos] = useState<BlocoAula[]>(aula.blocos);
  const [mudou, setMudou] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [salvando, startSalvar] = useTransition();

  const mudar = (k: number, b: BlocoAula) => {
    setBlocos((l) => l.map((x, j) => (j === k ? b : x)));
    setMudou(true);
    setMsg(null);
  };
  const remover = (k: number) => {
    setBlocos((l) => l.filter((_, j) => j !== k));
    setMudou(true);
    setMsg(null);
  };
  const salvar = () =>
    startSalvar(async () => {
      const r = await salvarSemanaAction([{ data, aula: { ...aula, blocos } }]);
      if (r.erro) setMsg({ ok: false, texto: r.erro });
      else {
        setMudou(false);
        setMsg({ ok: true, texto: "Salvo. A TV e o Clube já mostram a versão nova." });
      }
    });

  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="w-full rounded-lg border border-mod-linha bg-mod-painel px-3 py-3 text-sm text-neutral-200 hover:border-brand/60">
        Editar o treino deste dia
        <span className="block text-xs text-neutral-500">mudar tempo, formato ou exercício entre uma turma e outra</span>
      </button>
    );
  }
  return (
    <div className="rounded-xl border border-brand/40 bg-mod-painel p-3" data-editar-dia={data}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">Editar o treino deste dia</p>
        <button type="button" onClick={() => setAberto(false)} className="text-xs text-neutral-500 hover:text-neutral-300">
          fechar
        </button>
      </div>
      <p className="mb-3 text-xs text-neutral-500">Toque em Ajustar no bloco, mude e toque em Ok. Depois salve: vale para TV e para o Clube de todos os alunos.</p>
      <div className="flex flex-col gap-2">
        {blocos.map((b, k) => (
          <EditorBloco key={`${k}-${blocos.length}`} b={b} onChange={(nb) => mudar(k, nb)} onRemover={() => remover(k)} />
        ))}
      </div>
      {msg && <p className={`mt-3 rounded px-3 py-2 text-sm ${msg.ok ? "border border-brand/40 bg-brand/10 text-neutral-200" : "border border-red-500/40 bg-red-500/10 text-red-300"}`}>{msg.texto}</p>}
      <button type="button" onClick={salvar} disabled={!mudou || salvando} className="btn btn-brand mt-3 w-full py-3 disabled:opacity-40">
        {salvando ? "Salvando..." : mudou ? "Salvar alterações" : "Nada mudou ainda"}
      </button>
    </div>
  );
}
