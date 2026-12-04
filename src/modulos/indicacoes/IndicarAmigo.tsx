"use client";

// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Fluxo do "Indique uma amiga e ganhe": 1) amigos (nome, WhatsApp, fale sobre
// ele), 3 por vez; 2) avisar cada um pelo WhatsApp (mensagem pronta, sai do
// WhatsApp do próprio aluno) — o presente só libera depois disso; 3) presente.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { linkWhats, mensagemParaAmigo, POR_VEZ, MAX_POR_ENVIO, SOBRE_MAX, type AmigoEntrada, type MarcaIndicacao } from "./logica";
import { avisadoAction, indicarAmigosAction } from "./actions";

type Item = { id: string; nome: string; telefone: string; valida: boolean; avisado: boolean };
type Conta = { contam: number; ganhos: number; entregues: number; aRetirar: number; faltamProProximo: number; semEstoque: number };

const vazio = (): AmigoEntrada => ({ nome: "", telefone: "", sobre: "" });

function mascaraTel(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function IndicarAmigo({ botao, marca, meuNome, lista, presente, comoRetirar, aCada, conta, restantes }: { botao: string; marca: MarcaIndicacao; meuNome: string; lista: Item[]; presente: string; comoRetirar: string; aCada: number; conta: Conta; restantes: number | null }) {
  const router = useRouter();
  const [amigos, setAmigos] = useState<AmigoEntrada[]>(() => Array.from({ length: POR_VEZ }, vazio));
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, start] = useTransition();
  const [avisadosAgora, setAvisadosAgora] = useState<Set<string>>(new Set());
  const [formAberto, setFormAberto] = useState(lista.length === 0);

  // quem já estava com a gente não trava o presente (não conta, não precisa avisar)
  const pendentes = lista.filter((i) => i.valida && !i.avisado && !avisadosAgora.has(i.id));
  const campo = "mt-1 w-full rounded-lg border border-mod-linha bg-black/40 px-3 py-2.5 text-base text-white placeholder:text-neutral-600 focus:border-brand focus:outline-none";
  const mudar = (i: number, k: keyof AmigoEntrada, v: string) => setAmigos((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  // conta "otimista": quem acabou de ser avisado já entra na conta da tela
  const contamAgora = conta.contam + lista.filter((i) => i.valida && !i.avisado && avisadosAgora.has(i.id)).length;
  // com estoque, a tela nunca promete além do que sobrou (o servidor confirma no refresh)
  const novosAgora = Math.floor(contamAgora / Math.max(1, aCada)) - Math.floor(conta.contam / Math.max(1, aCada));
  const ganhosAgora = conta.ganhos + (restantes === null ? novosAgora : Math.min(novosAgora, restantes));
  const esgotouPraMim = conta.semEstoque > 0 || (restantes !== null && novosAgora > restantes);
  const aRetirarAgora = Math.max(0, ganhosAgora - conta.entregues);
  const faltam = Math.max(1, aCada) - (contamAgora % Math.max(1, aCada));

  return (
    <div className="mt-6 flex flex-col gap-6">
      {/* 2) AVISAR — etapa antes do presente */}
      {pendentes.length > 0 && (
        <section className="rounded-2xl border border-brand/50 bg-brand/5 p-4" data-avisar>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Falta um passo</p>
          <h2 className="mt-1 text-lg font-bold text-white">Avise {pendentes.length === 1 ? "sua amiga" : "suas amigas"} no WhatsApp</h2>
          <p className="mt-1 text-sm text-neutral-400">A mensagem já está pronta e sai do seu WhatsApp. Assim ele já sabe que a gente vai chamar. O presente libera depois do aviso.</p>
          <ul className="mt-3 flex flex-col gap-2">
            {pendentes.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-mod-linha bg-mod-painel px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-white">{i.nome}</span>
                  <span className="block text-xs text-neutral-500">{mascaraTel(i.telefone)}</span>
                </span>
                <a
                  href={linkWhats(i.telefone, mensagemParaAmigo(i.nome, meuNome, marca))}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setAvisadosAgora((s) => new Set(s).add(i.id));
                    void avisadoAction(i.id).then(() => router.refresh());
                  }}
                  className={`${botao} min-h-11 shrink-0 !px-4 !text-sm`}
                  data-avisar-amigo={i.id}
                >
                  Avisar no WhatsApp
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 3) PRESENTE */}
      {pendentes.length === 0 && aRetirarAgora > 0 && (
        <section className="rounded-2xl border border-brand bg-brand/10 p-5" data-presente>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Presente liberado</p>
          <h2 className="display mt-1 text-2xl text-white">{presente}</h2>
          {aRetirarAgora > 1 && <p className="mt-1 text-sm font-semibold text-white">{aRetirarAgora} para retirar</p>}
          <p className="mt-2 text-sm text-neutral-300">{comoRetirar}</p>
          <p className="mt-3 text-xs text-neutral-500">Indicação de {meuNome}. Valeu por trazer gente boa para treinar com a gente.</p>
        </section>
      )}
      {pendentes.length === 0 && esgotouPraMim && aRetirarAgora === 0 && (
        <p className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-400" data-esgotado>
          Os brindes acabaram antes da sua indicação. Valeu demais por trazer sua amiga: a indicação continua valendo para ela.
        </p>
      )}
      {pendentes.length === 0 && lista.length > 0 && aRetirarAgora === 0 && !esgotouPraMim && (
        <p className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-400">
          {conta.entregues > 0 && ganhosAgora <= conta.entregues ? `Você já retirou ${conta.entregues === 1 ? "seu presente" : `${conta.entregues} presentes`}. ` : ""}
          {aCada > 1 || conta.entregues > 0 ? `Falta${faltam === 1 ? "" : "m"} ${faltam} amiga${faltam === 1 ? "" : "s"} para o próximo presente.` : "Indica mais uma amiga para ganhar de novo."}
        </p>
      )}

      {aviso && <p className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-300">{aviso}</p>}

      {/* 1) AMIGOS */}
      {formAberto ? (
        <section data-form-indicar>
          <h2 className="text-lg font-bold text-white">Quem você quer trazer?</h2>
          <div className="mt-3 flex flex-col gap-4">
            {amigos.map((a, i) => (
              <div key={i} className="rounded-2xl border border-mod-linha bg-mod-painel p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Amiga {i + 1}</p>
                <label className="mt-2 block text-sm text-neutral-400">
                  Nome
                  <input value={a.nome} onChange={(e) => mudar(i, "nome", e.target.value)} className={campo} autoComplete="off" maxLength={80} />
                </label>
                <label className="mt-3 block text-sm text-neutral-400">
                  WhatsApp com DDD
                  <input value={a.telefone} onChange={(e) => mudar(i, "telefone", mascaraTel(e.target.value))} inputMode="tel" placeholder="(62) 99999-9999" className={campo} autoComplete="off" />
                </label>
                <label className="mt-3 block text-sm text-neutral-400">
                  Fale sobre essa amiga
                  <textarea
                    value={a.sobre}
                    onChange={(e) => mudar(i, "sobre", e.target.value)}
                    rows={2}
                    maxLength={SOBRE_MAX}
                    placeholder="Ex.: quer voltar a treinar, corre na rua, gosta de desafio, horário que pode..."
                    className={`${campo} resize-none`}
                  />
                </label>
              </div>
            ))}
          </div>
          {amigos.length < MAX_POR_ENVIO && (
            <button type="button" onClick={() => setAmigos((a) => [...a, ...Array.from({ length: POR_VEZ }, vazio)].slice(0, MAX_POR_ENVIO))} className="mt-3 flex min-h-11 w-full items-center justify-center text-sm font-semibold text-brand">
              + Adicionar mais {POR_VEZ} amigas
            </button>
          )}
          {erro && <p className="mt-3 text-sm text-red-400">{erro}</p>}
          <button
            type="button"
            disabled={enviando}
            onClick={() =>
              start(async () => {
                setErro("");
                setAviso("");
                const r = await indicarAmigosAction(amigos);
                if (r.erro) return setErro(r.erro);
                const novas = r.novas ?? [];
                const naoValem = novas.filter((n) => !n.valida).length;
                setAviso(
                  [
                    novas.length ? `${novas.length === 1 ? "Amiga indicada" : `${novas.length} amigas indicadas`}. Agora é só avisar no WhatsApp.` : "",
                    naoValem ? `${naoValem === 1 ? "Um deles já estava" : `${naoValem} deles já estavam`} com a gente, então não ${naoValem === 1 ? "conta" : "contam"} para o presente.` : "",
                    r.repetidos ? `${r.repetidos === 1 ? "Uma amiga você já tinha" : `${r.repetidos} amigas você já tinha`} indicado antes.` : "",
                  ]
                    .filter(Boolean)
                    .join(" "),
                );
                setAmigos(Array.from({ length: POR_VEZ }, vazio));
                setFormAberto(false);
                router.refresh();
              })
            }
            className={`${botao} mt-4 flex w-full justify-center py-4 text-base font-bold disabled:opacity-60`}
            data-enviar-indicacao
          >
            {enviando ? "Enviando..." : "Indicar"}
          </button>
          <p className="mt-2 text-center text-xs text-neutral-500">Ao indicar, você confirma que sua amiga topa receber uma mensagem {marca.de}.</p>
        </section>
      ) : (
        <button type="button" onClick={() => setFormAberto(true)} className="flex min-h-12 w-full items-center justify-center rounded-full border border-mod-linha text-sm font-semibold text-white hover:border-brand" data-indicar-mais>
          Indicar mais amigos
        </button>
      )}

      {/* histórico */}
      {lista.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-neutral-500">Suas indicações</h2>
          <ul className="mt-2 flex flex-col gap-1.5">
            {lista.map((i) => {
              const avisado = i.avisado || avisadosAgora.has(i.id);
              return (
                <li key={i.id} className="flex items-center justify-between gap-3 rounded-lg border border-mod-linha bg-mod-painel px-3 py-2 text-sm">
                  <span className="min-w-0 truncate text-white">{i.nome}</span>
                  <span className={`shrink-0 text-xs ${!i.valida ? "text-neutral-500" : avisado ? "text-brand" : "text-amber-300"}`}>
                    {!i.valida ? "já estava com a gente" : avisado ? "avisado" : "falta avisar"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
