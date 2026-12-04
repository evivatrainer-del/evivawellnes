"use client";

import { useState } from "react";
import {
  moverStatusLead,
  excluirLead,
  salvarObservacaoLead,
  salvarFichaLead,
} from "@/lib/actions";
import { quando } from "@/lib/format";
import { STATUS_LEAD } from "@/lib/config";
import type { Coach, Lead } from "@/lib/db";

const COLUNAS: { status: string; titulo: string }[] = [...STATUS_LEAD];

type Ficha = { cpf: string; dataNascimento: string; email: string; cep: string };

const soDigitos = (v: string) => v.replace(/\D/g, "");

const mascaraCpf = (v: string) =>
  soDigitos(v)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const mascaraCep = (v: string) => soDigitos(v).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");

// Ficha completa = veio da /experimental (ou o consultor já preencheu)
const fichaCompleta = (l: Lead) => !!(l.cpf && l.data_nascimento && l.cep && l.email);

function zapCoach(c: Coach, l: Lead) {
  const linhas = [
    `Oi, ${c.nome.split(" ")[0]}! Nova aluna EVIVA:`,
    `Aluna: ${l.nome}`,
    `Aula: ${l.interesse || "sem preferência de horário"}`,
    l.objetivo && `Objetivo: ${l.objetivo}`,
    l.experiencia && `Experiência: ${l.experiencia}`,
    l.lesao && `Lesão/limitação: ${l.lesao}`,
    `WhatsApp da aluna: ${l.telefone}`,
  ].filter(Boolean);
  return `https://wa.me/55${c.whatsapp.replace(/^55/, "")}?text=${encodeURIComponent(linhas.join("\n"))}`;
}

// Card compacto -- só o essencial para escanear a coluna rápido. Detalhe
// completo e ações vivem no modal (abre no clique), não no próprio card:
// um <details> expandindo dentro da coluna vazava largura para o lado.
function Card({
  l,
  umDia,
  arrastando,
  onDragStart,
  onDragEnd,
  onAbrir,
}: {
  l: Lead;
  umDia: number;
  arrastando: string | null;
  onDragStart: (id: string, e: React.DragEvent) => void;
  onDragEnd: () => void;
  onAbrir: (id: string) => void;
}) {
  const temLesao = !!l.lesao && l.lesao !== "Não";
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(l.id, e)}
      onDragEnd={onDragEnd}
      onClick={() => onAbrir(l.id)}
      className={`block w-full cursor-pointer overflow-hidden rounded-2xl bg-gray-800 p-px text-left transition hover:bg-indigo-500/40 ${
        arrastando === l.id ? "opacity-40" : ""
      }`}
    >
      <div className="cursor-grab rounded-[inherit] bg-gray-950 p-3 active:cursor-grabbing">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 break-words font-semibold text-gray-100">
            {l.nome}
            {temLesao && <span className="ml-1.5 text-red-400" title="Tem lesão/limitação">●</span>}
            {!!l.observacao && (
              <span className="ml-1.5 text-gray-500" title={l.observacao}>
                ✎
              </span>
            )}
            {fichaCompleta(l) && (
              <span className="ml-1.5 text-indigo-400" title="Ficha completa (CPF, nascimento, email e CEP)">
                ✓
              </span>
            )}
            {new Date(l.criado_em).getTime() > umDia && (
              <span className="ml-1.5 rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
                novo
              </span>
            )}
          </p>
          <span className="shrink-0 text-xs text-gray-600">›</span>
        </div>
        <p className="break-words text-xs text-indigo-200/65">{l.interesse || "Sem preferência"}</p>
      </div>
    </div>
  );
}

// Ficha do consultor: o que o lead do site não traz (CPF, nascimento, email
// e CEP). Quem veio da /experimental já chega com tudo — aqui é só conferir.
function FichaLead({
  l,
  onSalvar,
}: {
  l: Lead;
  onSalvar: (id: string, ficha: Ficha) => Promise<string | undefined>;
}) {
  const [cpf, setCpf] = useState(mascaraCpf(l.cpf ?? ""));
  const [nascimento, setNascimento] = useState(l.data_nascimento ?? "");
  const [email, setEmail] = useState(l.email ?? "");
  const [cep, setCep] = useState(mascaraCep(l.cep ?? ""));
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo">("parado");
  const [erro, setErro] = useState("");

  const mudou = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setEstado("parado");
    setErro("");
  };

  const campo =
    "mt-1 w-full rounded-lg border border-gray-800 bg-gray-900 p-2 text-sm text-gray-200 placeholder:text-gray-600 focus:border-indigo-500 focus:outline-none";
  const rotulo = "text-[10px] font-semibold uppercase tracking-widest text-gray-500";

  return (
    <div className="mt-4 rounded-xl border border-gray-800 p-3">
      <p className={rotulo}>Ficha da aluna</p>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block">
          <span className={rotulo}>CPF</span>
          <input
            value={cpf}
            onChange={(e) => mudou(setCpf)(mascaraCpf(e.target.value))}
            inputMode="numeric"
            placeholder="000.000.000-00"
            className={campo}
          />
        </label>
        <label className="block">
          <span className={rotulo}>Data de nascimento</span>
          <input
            type="date"
            value={nascimento}
            onChange={(e) => mudou(setNascimento)(e.target.value)}
            className={campo}
          />
        </label>
        <label className="block">
          <span className={rotulo}>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => mudou(setEmail)(e.target.value)}
            placeholder="aluna@email.com"
            className={campo}
          />
        </label>
        <label className="block">
          <span className={rotulo}>CEP</span>
          <input
            value={cep}
            onChange={(e) => mudou(setCep)(mascaraCep(e.target.value))}
            inputMode="numeric"
            placeholder="00000-000"
            className={campo}
          />
        </label>
      </div>
      {erro && <p className="mt-2 text-xs text-red-400">{erro}</p>}
      <button
        onClick={async () => {
          setEstado("salvando");
          const msg = await onSalvar(l.id, {
            cpf,
            dataNascimento: nascimento,
            email,
            cep,
          });
          if (msg) {
            setErro(msg);
            setEstado("parado");
          } else {
            setEstado("salvo");
          }
        }}
        disabled={estado === "salvando"}
        className="mt-2 cursor-pointer rounded-full border border-indigo-500/60 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:cursor-wait disabled:border-gray-800 disabled:bg-transparent disabled:text-gray-600"
      >
        {estado === "salvo" ? "Salvo ✓" : estado === "salvando" ? "Salvando..." : "Salvar ficha"}
      </button>
    </div>
  );
}

function ModalLead({
  l,
  coaches,
  onFechar,
  onMover,
  onExcluir,
  onSalvarObservacao,
  onSalvarFicha,
}: {
  l: Lead;
  coaches: Coach[];
  onFechar: () => void;
  onMover: (id: string, status: string, observacao?: string) => void;
  onExcluir: (id: string) => void;
  onSalvarObservacao: (id: string, observacao: string) => Promise<string | undefined>;
  onSalvarFicha: (id: string, ficha: Ficha) => Promise<string | undefined>;
}) {
  const temLesao = !!l.lesao && l.lesao !== "Não";
  const [observacao, setObservacao] = useState(l.observacao ?? "");
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo">("parado");
  const [erro, setErro] = useState("");
  // "sujo" sai do que está no banco, não de um flag local: se o salvamento
  // falhar, o botão volta a pedir para salvar em vez de mentir "Salvo ✓".
  const sujo = observacao.trim() !== (l.observacao ?? "").trim();

  async function salvarObservacao(): Promise<boolean> {
    setEstado("salvando");
    setErro("");
    const msg = await onSalvarObservacao(l.id, observacao);
    if (msg) {
      setErro(msg);
      setEstado("parado");
      return false;
    }
    setEstado("salvo");
    return true;
  }

  // Fechar com nota não salva era o jeito mais comum de perder o texto.
  function fechar() {
    if (sujo && !window.confirm("A observação não foi salva. Fechar mesmo assim?")) return;
    onFechar();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm"
      onClick={fechar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-gray-800 bg-gray-950 p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="break-words text-lg font-semibold text-gray-100">
              {l.nome}
              {temLesao && <span className="ml-1.5 text-red-400" title="Tem lesão/limitação">●</span>}
            </p>
            <p className="break-words text-sm text-indigo-200/65">{l.interesse || "Sem preferência"}</p>
          </div>
          <button
            onClick={fechar}
            className="shrink-0 cursor-pointer text-sm text-gray-500 transition hover:text-gray-300"
          >
            Fechar
          </button>
        </div>

        <p className="mt-3 break-words text-sm text-gray-500">
          {l.email} · {l.telefone} · {quando(l.criado_em)}
        </p>

        <FichaLead key={l.id} l={l} onSalvar={onSalvarFicha} />

        {(l.objetivo || l.experiencia || l.lesao) && (
          <div className="mt-3 flex flex-col gap-1.5 text-sm text-gray-300">
            {l.objetivo && <p>Objetivo: {l.objetivo}</p>}
            {l.experiencia && <p>Experiência: {l.experiencia}</p>}
            {temLesao && (
              <p>
                <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-semibold text-red-300">
                  Lesão: {l.lesao}
                </span>
              </p>
            )}
          </div>
        )}

        {coaches.length > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-gray-500">
            Enviar para o coach:
            {coaches.map((c) => (
              <a
                key={c.id}
                href={zapCoach(c, l)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-gray-700/60 px-2.5 py-1 text-gray-300 transition hover:border-indigo-500 hover:text-indigo-300"
              >
                {c.nome.split(" ")[0]}
              </a>
            ))}
          </p>
        )}

        <div className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            Observação {l.status === "perdido" && <span className="text-gray-600">(por que perdeu?)</span>}
          </label>
          <textarea
            value={observacao}
            onChange={(e) => {
              setObservacao(e.target.value);
              setEstado("parado");
              setErro("");
            }}
            rows={2}
            maxLength={300}
            placeholder="Ex.: achou caro, já treina em outro lugar, não respondeu mais..."
            className="mt-1.5 w-full resize-none rounded-lg border border-gray-800 bg-gray-900 p-2 text-sm text-gray-200 placeholder:text-gray-600 focus:border-indigo-500 focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={salvarObservacao}
              disabled={!sujo || estado === "salvando"}
              className="cursor-pointer rounded-full border border-indigo-500/60 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:cursor-default disabled:border-gray-800 disabled:bg-transparent disabled:text-gray-600"
            >
              {estado === "salvando"
                ? "Salvando..."
                : !sujo && estado === "salvo"
                  ? "Salvo ✓"
                  : "Salvar observação"}
            </button>
            {sujo && estado !== "salvando" && (
              <span className="text-xs text-amber-400">não salvo</span>
            )}
          </div>
          {erro && <p className="mt-1.5 text-xs text-red-400">{erro}</p>}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a
            href={`https://wa.me/55${l.telefone.replace(/^55/, "")}?text=${encodeURIComponent(
              `Oi, ${l.nome.split(" ")[0]}! Aqui é da EVIVA. Vi que você quer fazer parte da plataforma, que bom! Posso te contar como funciona?`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brand text-sm"
          >
            WhatsApp
          </a>
          {COLUNAS.filter((c) => c.status !== (l.status || "novo")).map((c) => (
            <button
              key={c.status}
              onClick={() => onMover(l.id, c.status, sujo ? observacao : undefined)}
              className="cursor-pointer rounded-full border border-gray-700/60 px-3 py-1.5 text-xs text-gray-400 transition hover:border-indigo-500 hover:text-indigo-300"
            >
              → {c.titulo}
            </button>
          ))}
        </div>

        <button
          onClick={() => onExcluir(l.id)}
          className="mt-4 cursor-pointer text-xs text-gray-600 transition hover:text-red-400"
        >
          × Excluir lead
        </button>
      </div>
    </div>
  );
}

export function LeadsKanban({ leads: leadsIniciais, coaches }: { leads: Lead[]; coaches: Coach[] }) {
  const [leads, setLeads] = useState(leadsIniciais);
  const [leadsAnteriores, setLeadsAnteriores] = useState(leadsIniciais);
  const [abaMobile, setAbaMobile] = useState("novo");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [agora] = useState(() => Date.now());

  // sincroniza sem efeito: se a página recebeu uma lista nova (revalidatePath
  // depois de mover/excluir), adota ela -- sem isso, o estado local ficava
  // preso na primeira leitura para sempre.
  if (leadsIniciais !== leadsAnteriores) {
    setLeadsAnteriores(leadsIniciais);
    setLeads(leadsIniciais);
  }

  const umDia = agora - 24 * 3600_000;
  const aberto = leads.find((l) => l.id === abertoId) ?? null;

  function mover(id: string, status: string, observacao?: string) {
    setLeads((ls) =>
      ls.map((l) => (l.id === id ? { ...l, status, ...(observacao !== undefined ? { observacao } : {}) } : l))
    );
    void moverStatusLead(id, status, observacao);
  }

  async function salvarFicha(id: string, ficha: Ficha): Promise<string | undefined> {
    const r = await salvarFichaLead(id, ficha);
    if (r.erro) return r.erro;
    setLeads((ls) =>
      ls.map((l) =>
        l.id === id
          ? {
              ...l,
              cpf: soDigitos(ficha.cpf) || null,
              data_nascimento: ficha.dataNascimento || null,
              email: ficha.email.trim().toLowerCase(),
              cep: soDigitos(ficha.cep) || null,
            }
          : l
      )
    );
    return undefined;
  }

  async function salvarObservacao(id: string, observacao: string): Promise<string | undefined> {
    const r = await salvarObservacaoLead(id, observacao);
    if (r.erro) return r.erro;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, observacao: observacao.trim() } : l)));
    return undefined;
  }

  function excluir(id: string) {
    if (!window.confirm("Excluir esse lead? Não dá para desfazer.")) return;
    setLeads((ls) => ls.filter((l) => l.id !== id));
    void excluirLead(id);
    setAbertoId(null);
  }

  function onDragStart(id: string, e: React.DragEvent) {
    setArrastando(id);
    e.dataTransfer.setData("text/plain", id);
  }

  const porColuna = (status: string) => leads.filter((l) => (l.status || "novo") === status);

  return (
    <div>
      <p className="mb-3 text-xs text-gray-600">
        Arrasta o card para outra coluna (no computador) ou clica para abrir e usar os botões (funciona em qualquer aparelho).
        No card aberto dá para completar a ficha da aluna (CPF, nascimento, email e CEP).
      </p>

      {/* Desktop/tablet: 7 colunas lado a lado, com arrastar. São colunas
          demais para um grid -- rola na horizontal, largura fixa por coluna */}
      <div className="hidden gap-3 overflow-x-auto pb-2 md:flex">
        {COLUNAS.map((col) => {
          const doColuna = porColuna(col.status);
          return (
            <div
              key={col.status}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) mover(id, col.status);
                setArrastando(null);
              }}
              className="w-56 shrink-0 rounded-2xl border border-dashed border-transparent p-1 transition"
            >
              <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-gray-500">
                {col.titulo}
                <span className="rounded-full bg-gray-800 px-2 py-0.5 text-gray-400">{doColuna.length}</span>
              </p>
              <div className="flex flex-col gap-2">
                {doColuna.map((l) => (
                  <Card
                    key={l.id}
                    l={l}
                    umDia={umDia}
                    arrastando={arrastando}
                    onDragStart={onDragStart}
                    onDragEnd={() => setArrastando(null)}
                    onAbrir={setAbertoId}
                  />
                ))}
                {doColuna.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-gray-800 p-3 text-center text-xs text-gray-600">
                    vazio
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile: abas -- uma coluna por vez, sem tentar espremer 4 lado a lado */}
      <div className="md:hidden">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {COLUNAS.map((col) => (
            <button
              key={col.status}
              onClick={() => setAbaMobile(col.status)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                abaMobile === col.status
                  ? "border-indigo-500 bg-indigo-500/15 text-indigo-300"
                  : "border-gray-800 text-gray-500"
              }`}
            >
              {col.titulo} · {porColuna(col.status).length}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {porColuna(abaMobile).map((l) => (
            <Card
              key={l.id}
              l={l}
              umDia={umDia}
              arrastando={arrastando}
              onDragStart={onDragStart}
              onDragEnd={() => setArrastando(null)}
              onAbrir={setAbertoId}
            />
          ))}
          {porColuna(abaMobile).length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-800 p-4 text-center text-xs text-gray-600">
              vazio
            </div>
          )}
        </div>
      </div>

      {aberto && (
        <ModalLead
          l={aberto}
          coaches={coaches}
          onFechar={() => setAbertoId(null)}
          onMover={mover}
          onExcluir={excluir}
          onSalvarObservacao={salvarObservacao}
          onSalvarFicha={salvarFicha}
        />
      )}
    </div>
  );
}
