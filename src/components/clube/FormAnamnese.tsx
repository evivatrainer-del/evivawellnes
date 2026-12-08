"use client";

// Anamnese em blocos. Salva no fim de cada bloco (quem para no meio volta de
// onde parou) e só conclui com todas as obrigatórias respondidas. Perguntas e
// regras: lib/anamnese.ts.

import { useState, useTransition } from "react";
import Link from "next/link";
import { BLOCOS, EXCLUSIVAS, NIVEIS, calcularPerfil, faltando, visiveis, type Pergunta, type Respostas } from "@/lib/anamnese";
import { salvarAnamnese } from "@/lib/actions-jornada";

function Campo({ p, v, mudar }: { p: Pergunta; v: Respostas[string]; mudar: (v: Respostas[string]) => void }) {
  const base = "cursor-pointer rounded-xl border px-3 py-2.5 text-left text-sm transition";
  const on = "border-indigo-400 bg-indigo-500/20 text-gray-100";
  const off = "border-line bg-panel text-gray-300 hover:border-gray-600";
  if (p.tipo === "unica")
    return (
      <div className="grid gap-2">
        {p.opcoes!.map((o) => (
          <button type="button" key={o.v} onClick={() => mudar(o.v)} className={`${base} ${v === o.v ? on : off}`}>
            {o.r}
          </button>
        ))}
      </div>
    );
  if (p.tipo === "multipla") {
    const lista = Array.isArray(v) ? v : [];
    const alternar = (x: string) => {
      if (EXCLUSIVAS.has(x)) return mudar(lista.includes(x) ? [] : [x]);
      const sem = lista.filter((y) => !EXCLUSIVAS.has(y));
      mudar(sem.includes(x) ? sem.filter((y) => y !== x) : [...sem, x]);
    };
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {p.opcoes!.map((o) => (
          <button type="button" key={o.v} onClick={() => alternar(o.v)} className={`${base} ${lista.includes(o.v) ? on : off}`}>
            <span className="mr-2 inline-block w-4 text-indigo-300">{lista.includes(o.v) ? "✓" : ""}</span>
            {o.r}
          </button>
        ))}
      </div>
    );
  }
  if (p.tipo === "escala")
    return (
      <div>
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => mudar(n)} className={`${base} py-3 text-center text-base font-semibold ${Number(v) === n ? on : off}`}>
              {n}
            </button>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-neutral-500">
          <span>{p.pontas?.[0]}</span>
          <span>{p.pontas?.[1]}</span>
        </div>
      </div>
    );
  if (p.tipo === "texto")
    return <textarea value={typeof v === "string" ? v : ""} onChange={(e) => mudar(e.target.value)} rows={3} className="field" placeholder="Escreva aqui (opcional)" />;
  if (p.tipo === "data")
    return <input type="date" value={typeof v === "string" ? v : ""} onChange={(e) => mudar(e.target.value)} className="field" />;
  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        inputMode="decimal"
        min={p.min}
        max={p.max}
        value={v === undefined ? "" : String(v)}
        onChange={(e) => mudar(e.target.value === "" ? undefined : Number(e.target.value))}
        className="field max-w-[10rem]"
      />
      <span className="text-sm text-neutral-400">{p.unidade}</span>
    </div>
  );
}

export function FormAnamnese({ nome, inicial, jaConcluida }: { nome: string; inicial: Respostas; jaConcluida: boolean }) {
  const [r, setR] = useState<Respostas>(inicial);
  const primeiroIncompleto = BLOCOS.findIndex((b) => faltando(b, inicial).length > 0);
  const [i, setI] = useState(jaConcluida ? 0 : Math.max(0, primeiroIncompleto));
  const [fim, setFim] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  const bloco = BLOCOS[i];
  const ultimo = i === BLOCOS.length - 1;

  const avancar = () => {
    const falta = faltando(bloco, r);
    if (falta.length) {
      setErro(`Falta: ${falta[0].texto}`);
      document.getElementById(`p-${falta[0].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErro("");
    iniciar(async () => {
      const res = await salvarAnamnese(r, ultimo);
      if (res.erro) return setErro(res.erro);
      if (ultimo) setFim(true);
      else {
        setI(i + 1);
        window.scrollTo({ top: 0 });
      }
    });
  };

  if (fim) {
    const perfil = calcularPerfil(r);
    return (
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Anamnese concluída</p>
        <h1 className="display mt-2 text-4xl text-white">Obrigada, {nome}!</h1>
        <p className="mt-3 text-indigo-200/75">
          Seu ponto de partida hoje é <span className="font-semibold text-indigo-200">{NIVEIS[perfil.nivel].nome}</span>.
          A Lu e a Karla vão olhar suas respostas com carinho e montar o seu treino.
        </p>
        <div className="mt-6 rounded-2xl border border-line bg-panel p-4 text-left">
          <p className="font-semibold text-gray-100">Falta só uma coisa: sua ficha de saúde (PARQ)</p>
          <p className="mt-1 text-sm text-neutral-400">São 7 perguntas e a sua assinatura. É o que garante que você pode treinar com segurança.</p>
          <Link href="/parq" className="btn-brand mt-3 w-full">Assinar meu PARQ -&gt;</Link>
        </div>
        <div className="mt-3 rounded-2xl border border-line bg-panel p-4 text-left">
          <p className="font-semibold text-gray-100">Escolha o seu plano</p>
          <p className="mt-1 text-sm text-neutral-400">Mobilidade, condicionamento, corrida, força ou o plano completo. Depois é só chamar a Lu no WhatsApp para o pagamento.</p>
          <Link href="/clube/app/investimento" className="btn-ghost mt-3 w-full">Ver os planos -&gt;</Link>
        </div>
        <Link href="/clube/app" className="btn-ghost mt-3 w-full">Ir para o meu dia</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex gap-1.5">
        {BLOCOS.map((b, k) => (
          <span key={b.id} className={`h-1.5 flex-1 rounded-full ${k <= i ? "bg-indigo-400" : "bg-gray-800"}`} />
        ))}
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
        Anamnese · {i + 1} de {BLOCOS.length}
      </p>
      <h1 className="display mt-1 text-4xl text-white">{bloco.titulo}</h1>
      <p className="mt-1 mb-6 text-sm text-indigo-200/70">{bloco.intro}</p>

      <div className="flex flex-col gap-7">
        {visiveis(bloco, r).map((p) => (
          <div key={p.id} id={`p-${p.id}`} className="scroll-mt-24">
            <p className="font-semibold text-gray-100">
              {p.texto}
              {p.opcional && <span className="ml-1 text-xs font-normal text-neutral-500">(opcional)</span>}
            </p>
            {p.ajuda && <p className="mt-0.5 text-xs text-neutral-500">{p.ajuda}</p>}
            <div className="mt-2.5">
              <Campo p={p} v={r[p.id]} mudar={(v) => setR((x) => ({ ...x, [p.id]: v }))} />
            </div>
          </div>
        ))}
      </div>

      {erro && <p className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p>}
      <div className="mt-6 flex gap-3">
        {i > 0 && (
          <button type="button" onClick={() => { setErro(""); setI(i - 1); window.scrollTo({ top: 0 }); }} className="btn-ghost">
            Voltar
          </button>
        )}
        <button type="button" onClick={avancar} disabled={salvando} className="btn-brand flex-1 disabled:opacity-60">
          {salvando ? "Salvando..." : ultimo ? "Concluir anamnese" : "Continuar"}
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-neutral-500">Suas respostas ficam salvas a cada etapa. Só a Lu e a Karla veem.</p>
    </div>
  );
}
