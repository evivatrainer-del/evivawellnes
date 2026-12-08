"use client";

// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// O CRM do admin (kanban de leads), no mesmo formato em todas as
// academias (decisão do Bruno, 12/11/2026: é tela interna, pode ser igual).
// O que é de cada casa chega por prop, vindo da ponte: colunas, textos do
// WhatsApp, grade da experimental, marca e a classe do botão.

import { useState } from "react";
import { cpfValido } from "./ficha";
import { nivelParado, type FiltroCrm, type Prazos } from "./parado";
import { cortarColuna, filtrar, interesseSemTentativa, paradosDa, PODE_REAGENDAR } from "./quadro";
import { BarraCrm, DicaObservacao, ParadosDaColuna, Reagendar, SelosLead, SugerePerdido, VerMais } from "./Pecas";
import { excluirLeadAction, fichaLeadAction, moverLeadAction, observacaoLeadAction, type LeadReagendado } from "./actions";
import type { Fechada, GradeExperimental } from "./reagendar";
import type { CoachCrm, ColunaCrm, ContaCrm, FichaCrm, LeadCrm, TextosCrm } from "./tipos";
import Link from "next/link";
import { AcessoAluna } from "@/components/clube/AcessoAluna";
import { ROTULO_SITUACAO, situacaoPlano, type Situacao } from "@/lib/acesso";
import { planoPorId } from "@/lib/investimento";

// EVIVA: selo do plano no card (só quando ela já tem conta no Clube).
const COR_PLANO: Record<Situacao, string> = {
  gratuito: "bg-neutral-800 text-neutral-300",
  aguardando: "bg-amber-500/15 text-amber-200",
  ativo: "bg-emerald-500/15 text-emerald-300",
  vence_logo: "bg-amber-500/15 text-amber-200",
  vencido: "bg-red-500/15 text-red-300",
  pausado: "bg-neutral-700 text-neutral-200",
};
function SeloPlano({ conta, hoje }: { conta: ContaCrm; hoje: string }) {
  const sit = situacaoPlano(conta, hoje);
  const nome = planoPorId(sit === "aguardando" ? conta.plano_escolhido : conta.plano_ativo)?.nome;
  return (
    <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${COR_PLANO[sit]}`} data-selo-plano>
      {ROTULO_SITUACAO[sit]}
      {nome && sit !== "gratuito" ? ` · ${nome}` : ""}
    </span>
  );
}

const soDigitos = (v: string) => v.replace(/\D/g, "");
const mascaraCpf = (v: string) =>
  soDigitos(v)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
const mascaraCep = (v: string) => soDigitos(v).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");

// Ficha completa = CPF, nascimento, email e CEP
const fichaCompleta = (l: LeadCrm) => !!(l.cpf && l.data_nascimento && l.cep && l.email);
const exibir = (l: LeadCrm) => interesseSemTentativa(l.interesse_exibir || l.interesse) || "Sem preferência";
const primeiro = (nome: string) => (nome || "").trim().split(/\s+/)[0] || "atleta";
const zap = (tel: string, texto: string) => `https://wa.me/55${soDigitos(tel).replace(/^55/, "")}?text=${encodeURIComponent(texto)}`;
const preencher = (t: string, l: LeadCrm) => t.replaceAll("{primeiro}", primeiro(l.nome)).replaceAll("{interesse}", exibir(l));
const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function zapCoach(c: CoachCrm, l: LeadCrm, abertura: string) {
  const linhas = [
    `Fala, ${primeiro(c.nome)}! ${abertura}`,
    `Atleta: ${l.nome}`,
    `Aula: ${l.interesse_exibir || l.interesse || "sem preferência de horário"}`,
    l.objetivo && `Objetivo: ${l.objetivo}`,
    l.experiencia && `Experiência: ${l.experiencia}`,
    l.lesao && l.lesao !== "Não" && `Lesão/limitação: ${l.lesao}`,
    `WhatsApp do atleta: ${l.telefone}`,
  ].filter(Boolean);
  return zap(c.whatsapp, linhas.join("\n"));
}

// Card compacto -- só o essencial para escanear a coluna rápido. Detalhe e
// ações vivem no modal (abre no clique).
function Card({
  l,
  umDia,
  agora,
  prazos,
  arrastando,
  onDragStart,
  onDragEnd,
  onAbrir,
  conta,
  hoje,
}: {
  l: LeadCrm;
  conta?: ContaCrm;
  hoje: string;
  umDia: number;
  agora: number;
  prazos: Prazos;
  arrastando: string | null;
  onDragStart: (id: string, e: React.DragEvent) => void;
  onDragEnd: () => void;
  onAbrir: (id: string) => void;
}) {
  const temLesao = !!l.lesao && l.lesao !== "Não";
  const nivel = nivelParado(l, agora, prazos);
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(l.id, e)}
      onDragEnd={onDragEnd}
      onClick={() => onAbrir(l.id)}
      data-lead-card
      className={`block w-full cursor-pointer overflow-hidden rounded-2xl p-px text-left transition hover:bg-brand/40 ${nivel === 2 ? "bg-red-500/50" : "bg-neutral-800"} ${
        arrastando === l.id ? "opacity-40" : ""
      }`}
    >
      <div className="cursor-grab rounded-[inherit] bg-neutral-950 p-3 active:cursor-grabbing">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 break-words font-semibold text-neutral-100">
            {l.nome}
            {temLesao && (
              <span className="ml-1.5 text-red-400" title="Tem lesão/limitação">
                ●
              </span>
            )}
            {!!l.observacao && (
              <span className="ml-1.5 text-neutral-500" title={l.observacao}>
                ✎
              </span>
            )}
            {fichaCompleta(l) && (
              <span className="ml-1.5 text-brand" title="Ficha completa (CPF, nascimento, email e CEP)">
                ✓
              </span>
            )}
            {new Date(l.criado_em).getTime() > umDia && (
              <span className="ml-1.5 rounded-full bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand">novo</span>
            )}
          </p>
          <span className="shrink-0 text-xs text-neutral-600">›</span>
        </div>
        <p className="break-words text-xs text-neutral-400">{exibir(l)}</p>
        <SelosLead l={l} agora={agora} prazos={prazos} />
        {conta && <SeloPlano conta={conta} hoje={hoje} />}
      </div>
    </div>
  );
}

// Ficha do consultor: o que o lead do site não traz (CPF, nascimento, email e CEP).
function FichaLead({ l, botaoSec, onSalvar }: { l: LeadCrm; botaoSec: string; onSalvar: (id: string, ficha: FichaCrm) => Promise<string | undefined> }) {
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
    "mt-1 w-full rounded-lg border border-neutral-800 bg-neutral-900 p-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-brand focus:outline-none";
  const rotulo = "text-[10px] font-semibold uppercase tracking-widest text-neutral-500";
  const cpfRuim = soDigitos(cpf).length === 11 && !cpfValido(cpf);
  return (
    <div className="mt-4 rounded-xl border border-neutral-800 p-3">
      <p className={rotulo}>Ficha do atleta</p>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block">
          <span className={rotulo}>CPF</span>
          <input value={cpf} onChange={(e) => mudou(setCpf)(mascaraCpf(e.target.value))} inputMode="numeric" placeholder="000.000.000-00" className={campo} />
        </label>
        <label className="block">
          <span className={rotulo}>Data de nascimento</span>
          <input type="date" value={nascimento} onChange={(e) => mudou(setNascimento)(e.target.value)} className={campo} />
        </label>
        <label className="block">
          <span className={rotulo}>Email</span>
          <input type="email" value={email} onChange={(e) => mudou(setEmail)(e.target.value)} placeholder="atleta@email.com" className={campo} />
        </label>
        <label className="block">
          <span className={rotulo}>CEP</span>
          <input value={cep} onChange={(e) => mudou(setCep)(mascaraCep(e.target.value))} inputMode="numeric" placeholder="00000-000" className={campo} />
        </label>
      </div>
      {cpfRuim && <p className="mt-2 text-xs text-amber-300">Esse CPF não passa na validação do dígito verificador.</p>}
      {erro && <p className="mt-2 text-xs text-red-400">{erro}</p>}
      <button
        onClick={async () => {
          setEstado("salvando");
          const msg = await onSalvar(l.id, { cpf, dataNascimento: nascimento, email, cep });
          if (msg) {
            setErro(msg);
            setEstado("parado");
          } else setEstado("salvo");
        }}
        disabled={estado === "salvando"}
        className={`mt-2 ${botaoSec}`}
      >
        {estado === "salvo" ? "Salvo ✓" : estado === "salvando" ? "Salvando..." : "Salvar ficha"}
      </button>
    </div>
  );
}

const BOTAO_SEC =
  "cursor-pointer rounded-full border border-brand/60 bg-brand/15 px-3.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand/25 disabled:cursor-default disabled:border-neutral-800 disabled:bg-transparent disabled:text-neutral-600";

type Contexto = {
  colunas: ColunaCrm[];
  coaches: CoachCrm[];
  fechadas: Fechada[];
  grade: GradeExperimental;
  marca: string;
  botao: string;
  textos: TextosCrm;
  contas: Record<string, ContaCrm>;
  hoje: string;
};

function ModalLead({
  l,
  ctx,
  onReagendado,
  onFechar,
  onMover,
  onExcluir,
  onSalvarObservacao,
  onSalvarFicha,
}: {
  l: LeadCrm;
  ctx: Contexto;
  onReagendado: (id: string, novo: LeadReagendado) => void;
  onFechar: () => void;
  onMover: (id: string, status: string, observacao?: string) => void;
  onExcluir: (id: string) => void;
  onSalvarObservacao: (id: string, observacao: string) => Promise<string | undefined>;
  onSalvarFicha: (id: string, ficha: FichaCrm) => Promise<string | undefined>;
}) {
  const temLesao = !!l.lesao && l.lesao !== "Não";
  const [observacao, setObservacao] = useState(l.observacao ?? "");
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo">("parado");
  const [erro, setErro] = useState("");
  // "sujo" sai do que está no banco: se salvar falhar, o botão volta a pedir.
  const sujo = observacao.trim() !== (l.observacao ?? "").trim();

  async function salvarObservacao() {
    setEstado("salvando");
    setErro("");
    const msg = await onSalvarObservacao(l.id, observacao);
    if (msg) {
      setErro(msg);
      setEstado("parado");
      return;
    }
    setEstado("salvo");
  }

  // Fechar com nota não salva era o jeito mais comum de perder o texto.
  function fechar() {
    if (sujo && !window.confirm("A observação não foi salva. Fechar mesmo assim?")) return;
    onFechar();
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm" onClick={fechar}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-950 p-5" data-modal-lead>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="break-words text-lg font-semibold text-neutral-100">
              {l.nome}
              {temLesao && (
                <span className="ml-1.5 text-red-400" title="Tem lesão/limitação">
                  ●
                </span>
              )}
            </p>
            <p className="break-words text-sm text-neutral-400">{l.interesse_exibir || l.interesse || "Sem preferência"}</p>
          </div>
          <button onClick={fechar} className="shrink-0 cursor-pointer text-sm text-neutral-500 transition hover:text-neutral-300">
            Fechar
          </button>
        </div>

        <p className="mt-3 break-words text-sm text-neutral-500">
          {[l.email, l.telefone, dataHora(l.criado_em), l.origem && l.origem !== "site" ? `origem: ${l.origem}` : ""].filter(Boolean).join(" · ")}
        </p>

        <FichaLead key={l.id} l={l} botaoSec={BOTAO_SEC} onSalvar={onSalvarFicha} />

        <div className="mt-4" data-plano-crm>
          {ctx.contas[l.id] ? (
            <>
              <AcessoAluna key={`plano-${l.id}`} aluna={ctx.contas[l.id]} hoje={ctx.hoje} historico={[]} />
              <Link href={`/clube/app/admin/alunas/${ctx.contas[l.id].id}`} className="mt-2 inline-block text-xs text-neutral-500 underline hover:text-brand">
                Abrir a ficha completa (treinos e histórico do plano)
              </Link>
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-neutral-800 p-3 text-sm text-neutral-500">
              Plano: ela ainda não criou a conta no Clube. Assim que entrar com este e-mail ou WhatsApp, o plano aparece aqui para liberar.
            </p>
          )}
        </div>

        {(l.objetivo || l.experiencia || temLesao) && (
          <div className="mt-3 flex flex-col gap-1.5 text-sm text-neutral-300">
            {l.objetivo && <p>Objetivo: {l.objetivo}</p>}
            {l.experiencia && <p>Experiência: {l.experiencia}</p>}
            {temLesao && (
              <p>
                <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-semibold text-red-300">Lesão: {l.lesao}</span>
              </p>
            )}
          </div>
        )}

        {ctx.coaches.length > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
            Enviar para a coach:
            {ctx.coaches.map((c) => (
              <a
                key={c.id}
                href={zapCoach(c, l, ctx.textos.coach)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-neutral-700/60 px-2.5 py-1 text-neutral-300 transition hover:border-brand hover:text-brand"
              >
                {primeiro(c.nome)}
              </a>
            ))}
          </p>
        )}

        <div className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
            Observação {l.status === "perdido" && <span className="text-neutral-600">(por que perdeu?)</span>}
            <DicaObservacao l={l} />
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
            className="mt-1.5 w-full resize-none rounded-lg border border-neutral-800 bg-neutral-900 p-2 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-brand focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button onClick={salvarObservacao} disabled={!sujo || estado === "salvando"} className={BOTAO_SEC}>
              {estado === "salvando" ? "Salvando..." : !sujo && estado === "salvo" ? "Salvo ✓" : "Salvar observação"}
            </button>
            {sujo && estado !== "salvando" && <span className="text-xs text-amber-400">não salvo</span>}
          </div>
          {erro && <p className="mt-1.5 text-xs text-red-400">{erro}</p>}
        </div>

        <SugerePerdido l={l} onPerdido={() => onMover(l.id, "perdido", sujo ? observacao : undefined)} />

        {PODE_REAGENDAR.includes(l.status || "novo") && (
          <Reagendar key={`reagendar-${l.id}`} l={l} grade={ctx.grade} fechadas={ctx.fechadas} marca={ctx.marca} botao={ctx.botao} onFeito={onReagendado} />
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a href={zap(l.telefone, preencher(ctx.textos.lead, l))} target="_blank" rel="noopener noreferrer" className={`${ctx.botao} text-sm`}>
            WhatsApp
          </a>
          {ctx.colunas
            .filter((c) => c.status !== (l.status || "novo"))
            .map((c) => (
              <button
                key={c.status}
                onClick={() => onMover(l.id, c.status, sujo ? observacao : undefined)}
                className="cursor-pointer rounded-full border border-neutral-700/60 px-3 py-1.5 text-xs text-neutral-400 transition hover:border-brand hover:text-brand"
              >
                → {c.titulo}
              </button>
            ))}
        </div>

        <button onClick={() => onExcluir(l.id)} className="mt-4 cursor-pointer text-xs text-neutral-600 transition hover:text-red-400">
          × Excluir lead
        </button>
      </div>
    </div>
  );
}

export function KanbanCrm({
  leads: leadsIniciais,
  agora,
  prazos,
  prazosMigracao,
  ...ctx
}: Contexto & {
  leads: LeadCrm[];
  // relógio do SERVIDOR (ms): o mesmo no HTML e no navegador, sem erro de hidratação
  agora: number;
  prazos: Prazos;
  prazosMigracao: boolean;
}) {
  const [leads, setLeads] = useState(leadsIniciais);
  const [leadsAnteriores, setLeadsAnteriores] = useState(leadsIniciais);
  const [abaMobile, setAbaMobile] = useState(ctx.colunas[0]?.status ?? "novo");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroCrm>("todos");
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  const [aviso, setAviso] = useState("");

  // Página recebeu lista nova (revalidatePath depois de mover/excluir): adota.
  if (leadsIniciais !== leadsAnteriores) {
    setLeadsAnteriores(leadsIniciais);
    setLeads(leadsIniciais);
  }

  const umDia = agora - 24 * 3600_000;
  const aberto = leads.find((l) => l.id === abertoId) ?? null;
  const agoraIso = () => new Date().toISOString();

  function mover(id: string, status: string, observacao?: string) {
    const antes = leads;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status, mexido_em: agoraIso(), ...(observacao !== undefined ? { observacao } : {}) } : l)));
    void moverLeadAction(id, status, observacao).then((r) => {
      if (r.erro) {
        setLeads(antes);
        setAviso(r.erro);
      }
    });
  }

  async function salvarFicha(id: string, ficha: FichaCrm): Promise<string | undefined> {
    const r = await fichaLeadAction(id, ficha);
    if (r.erro) return r.erro;
    setLeads((ls) =>
      ls.map((l) =>
        l.id === id
          ? { ...l, cpf: soDigitos(ficha.cpf) || null, data_nascimento: ficha.dataNascimento || null, email: ficha.email.trim().toLowerCase(), cep: soDigitos(ficha.cep) || null }
          : l,
      ),
    );
    return undefined;
  }

  async function salvarObservacao(id: string, observacao: string): Promise<string | undefined> {
    const r = await observacaoLeadAction(id, observacao);
    if (r.erro) return r.erro;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, observacao: observacao.trim(), mexido_em: agoraIso() } : l)));
    return undefined;
  }

  function reagendado(id: string, novo: LeadReagendado) {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...novo, interesse_exibir: null } : l)));
  }

  function excluir(id: string) {
    if (!window.confirm("Excluir esse lead? Não dá para desfazer.")) return;
    setLeads((ls) => ls.filter((l) => l.id !== id));
    void excluirLeadAction(id).then((r) => r.erro && setAviso(r.erro));
    setAbertoId(null);
  }

  function onDragStart(id: string, e: React.DragEvent) {
    setArrastando(id);
    e.dataTransfer.setData("text/plain", id);
  }

  const visiveis = filtrar(leads, filtro, agora, prazos);
  const porColuna = (status: string) => visiveis.filter((l) => (l.status || "novo") === status);
  const trocar = (status: string) => setAbertas((a) => ({ ...a, [status]: !a[status] }));
  const cardProps = { hoje: ctx.hoje, umDia, agora, prazos, arrastando, onDragStart, onDragEnd: () => setArrastando(null), onAbrir: setAbertoId };

  return (
    <div data-crm>
      <p className="mb-3 text-xs text-neutral-600">
        Arrasta o card para outra coluna (no computador) ou clica para abrir e usar os botões (funciona em qualquer aparelho). Selo de parado conta desde a
        última mudança de coluna ou observação.
      </p>

      <BarraCrm
        status={leads.map((l) => l.status)}
        prazos={prazos}
        migracao={prazosMigracao}
        filtro={filtro}
        onFiltro={setFiltro}
        contar={(f) => filtrar(leads, f, agora, prazos).length}
      />

      {aviso && (
        <p className="mb-3 rounded-xl border border-red-500/40 bg-red-500/5 p-3 text-sm text-red-200">
          {aviso}{" "}
          <button type="button" onClick={() => setAviso("")} className="ml-1 cursor-pointer underline">
            ok
          </button>
        </p>
      )}

      {/* Computador/tablet: colunas lado a lado, com arrastar. Rola na horizontal. */}
      <div className="hidden gap-3 overflow-x-auto pb-2 md:flex">
        {ctx.colunas.map((col) => {
          const doColuna = porColuna(col.status);
          return (
            <div
              key={col.status}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id && leads.find((l) => l.id === id)?.status !== col.status) mover(id, col.status);
                setArrastando(null);
              }}
              className="w-56 shrink-0 rounded-2xl border border-dashed border-transparent p-1 transition"
              data-coluna={col.status}
            >
              <p className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">
                <span className="truncate">{col.titulo}</span>
                <span className="flex shrink-0 items-center gap-1">
                  <ParadosDaColuna n={paradosDa(doColuna, agora, prazos)} prazo={prazos[0]} />
                  <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-neutral-400">{doColuna.length}</span>
                </span>
              </p>
              <div className="flex flex-col gap-2">
                {cortarColuna(doColuna, filtro, !!abertas[col.status], agora).map((l) => (
                  <Card key={l.id} l={l} conta={ctx.contas[l.id]} {...cardProps} />
                ))}
                <VerMais status={col.status} total={doColuna.length} aberta={!!abertas[col.status]} onTrocar={() => trocar(col.status)} />
                {doColuna.length === 0 && <div className="rounded-2xl border border-dashed border-neutral-800 p-3 text-center text-xs text-neutral-600">vazio</div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Celular: abas -- uma coluna por vez */}
      <div className="md:hidden">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {ctx.colunas.map((col) => (
            <button
              key={col.status}
              onClick={() => setAbaMobile(col.status)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                abaMobile === col.status ? "border-brand bg-brand/15 text-brand" : "border-neutral-800 text-neutral-500"
              }`}
            >
              {col.titulo} · {porColuna(col.status).length}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {cortarColuna(porColuna(abaMobile), filtro, !!abertas[abaMobile], agora).map((l) => (
            <Card key={l.id} l={l} conta={ctx.contas[l.id]} {...cardProps} />
          ))}
          <VerMais status={abaMobile} total={porColuna(abaMobile).length} aberta={!!abertas[abaMobile]} onTrocar={() => trocar(abaMobile)} />
          {porColuna(abaMobile).length === 0 && <div className="rounded-2xl border border-dashed border-neutral-800 p-4 text-center text-xs text-neutral-600">vazio</div>}
        </div>
      </div>

      {aberto && (
        <ModalLead
          l={aberto}
          ctx={ctx}
          onReagendado={reagendado}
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
