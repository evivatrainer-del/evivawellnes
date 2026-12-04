"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { salvarDesafio } from "@/lib/actions-jornada";

const somar = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

export function DesafioForm({ hoje }: { hoje: string }) {
  const [v, setV] = useState({ nome: "", descricao: "", inicio: hoje, fim: somar(hoje, 27), premio: "", regra: "meta", meta_dias: "20", top_n: "3", ativar: true });
  const [msg, setMsg] = useState<{ ok?: boolean; erro?: string } | null>(null);
  const [salvando, iniciar] = useTransition();
  const router = useRouter();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((a) => ({ ...a, [k]: e.target.value }));
  const dias = Math.round((Date.parse(v.fim) - Date.parse(v.inicio)) / 86400000) + 1;
  const rot = "text-[10px] font-semibold uppercase tracking-widest text-gray-500";

  return (
    <div className="flex flex-col gap-3">
      <input className="field" placeholder="Nome do desafio (ex: 21 dias de constância)" value={v.nome} onChange={set("nome")} />
      <textarea className="field" rows={2} placeholder="Descrição curta para as alunas (opcional)" value={v.descricao} onChange={set("descricao")} />
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1"><span className={rot}>Começa</span><input type="date" className="field" value={v.inicio} onChange={set("inicio")} /></label>
        <label className="flex flex-col gap-1"><span className={rot}>Termina</span><input type="date" className="field" value={v.fim} onChange={set("fim")} /></label>
      </div>
      <p className="-mt-1 text-xs text-gray-500">{dias > 0 ? `${dias} dias de desafio` : "Confira as datas"}</p>

      <div>
        <p className={`${rot} mb-1.5`}>Quem ganha?</p>
        <div className="grid gap-2">
          {[
            ["meta", "Todas que cuidarem da árvore em X dias"],
            ["ranking", "As mais constantes (top N)"],
            ["sem_premio", "Sem prêmio, só a jornada"],
          ].map(([val, r]) => (
            <button type="button" key={val} onClick={() => setV((a) => ({ ...a, regra: val }))} className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-sm ${v.regra === val ? "border-indigo-400 bg-indigo-500/20 text-gray-100" : "border-gray-800 text-gray-300"}`}>
              {r}
            </button>
          ))}
        </div>
      </div>
      {v.regra === "meta" && (
        <label className="flex items-center gap-2 text-sm text-gray-300">
          Cuidar da árvore em <input className="field !w-20 text-center" inputMode="numeric" value={v.meta_dias} onChange={set("meta_dias")} /> dias
        </label>
      )}
      {v.regra === "ranking" && (
        <label className="flex items-center gap-2 text-sm text-gray-300">
          As <input className="field !w-20 text-center" inputMode="numeric" value={v.top_n} onChange={set("top_n")} /> primeiras ganham
        </label>
      )}
      {v.regra !== "sem_premio" && <input className="field" placeholder="Prêmio (ex: uma aula particular com a Lu e a Karla)" value={v.premio} onChange={set("premio")} />}
      <label className="flex items-center gap-2 text-sm text-gray-300">
        <input type="checkbox" checked={v.ativar} onChange={(e) => setV((a) => ({ ...a, ativar: e.target.checked }))} className="accent-[#c992a4]" />
        Ativar agora (substitui o desafio ativo; a árvore das alunas passa a seguir este)
      </label>
      {msg?.erro && <p className="text-sm text-red-400">{msg.erro}</p>}
      {msg?.ok && <p className="text-sm text-verde">Desafio salvo.</p>}
      <button
        type="button"
        disabled={salvando}
        onClick={() =>
          iniciar(async () => {
            const r = await salvarDesafio(v);
            setMsg(r);
            if (r.ok) {
              setV((a) => ({ ...a, nome: "", descricao: "", premio: "" }));
              router.refresh();
            }
          })
        }
        className="btn-brand disabled:opacity-60"
      >
        {salvando ? "Salvando..." : "Criar desafio"}
      </button>
    </div>
  );
}

export function BotaoAtivar({ id, ativo, acao }: { id: string; ativo: boolean; acao: (id: string, ativo: boolean) => Promise<void> }) {
  const [, iniciar] = useTransition();
  const router = useRouter();
  return (
    <button type="button" onClick={() => iniciar(async () => { await acao(id, !ativo); router.refresh(); })} className="btn-ghost btn-sm">
      {ativo ? "Encerrar" : "Ativar"}
    </button>
  );
}
