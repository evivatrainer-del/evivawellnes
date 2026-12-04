"use client";

// MÓDULO COMPARTILHADO (academia-modulos/crm) — não editar no site.
// Peças de tela do CRM que entram DENTRO do kanban de cada site (o card, o
// modal e o topo continuam com o visual da casa). Cores só neutral/brand e os
// tons dos selos; o botão principal vem do site por prop (`botao`).

import { useState } from "react";
import { diasParado, nivelParado, pedeObservacao, PRAZO_MAX, type FiltroCrm, type Prazos } from "./parado";
import { filtrosDe, LIMITE_COLUNA } from "./quadro";
import {
  diasParaReagendar,
  horasParaReagendar,
  mensagemWhatsReagendada,
  modalidadeDoInteresse,
  minutoBrt,
  modalidadesDe,
  regraEspecial,
  taxaDeFalta,
  tentativaDo,
  type Fechada,
  type GradeExperimental,
} from "./reagendar";
import { reagendarLeadAction, salvarPrazosCrmAction, type LeadReagendado } from "./actions";

type LeadSelo = { status?: string | null; criado_em: string; mexido_em?: string | null; observacao?: string | null; origem?: string | null; interesse?: string | null };

const COR_NIVEL = [
  "bg-yellow-400/15 text-yellow-300 border-yellow-400/40",
  "bg-orange-500/15 text-orange-300 border-orange-500/40",
  "bg-red-500/20 text-red-300 border-red-500/50",
];
const selo = "rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider";
const chip = (ativo: boolean) =>
  `min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition ${
    ativo ? "border-brand bg-brand/15 text-brand" : "border-mod-linha text-neutral-300 hover:border-brand"
  }`;
const botaoSec =
  "min-h-10 cursor-pointer rounded-full border border-brand/60 bg-brand/15 px-4 text-xs font-semibold text-brand hover:bg-brand/25 disabled:cursor-default disabled:border-mod-linha disabled:bg-transparent disabled:text-neutral-600";

// Nível do selo, para borda vermelha do card no 3º nível.
export const nivelDoCard = (l: LeadSelo, agora: number, prazos: Prazos) => nivelParado(l, agora, prazos);

// Selos do card: indicação, Nª tentativa, +N dias parado, sem observação.
export function SelosLead({ l, agora, prazos }: { l: LeadSelo; agora: number; prazos: Prazos }) {
  const nivel = nivelParado(l, agora, prazos);
  const semObs = pedeObservacao(l);
  const tentativa = tentativaDo(l.interesse);
  const indicacao = l.origem === "indicacao";
  if (nivel === null && !semObs && tentativa < 2 && !indicacao) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {indicacao && (
        <span className={`${selo} border-fuchsia-400/50 bg-fuchsia-400/10 text-fuchsia-300`} data-indicacao>
          indicação
        </span>
      )}
      {tentativa > 1 && (
        <span className={`${selo} border-sky-400/50 bg-sky-400/10 text-sky-300`} data-tentativa={tentativa}>
          {tentativa}ª tentativa
        </span>
      )}
      {nivel !== null && (
        <span className={`${selo} ${COR_NIVEL[nivel]}`} title={`Sem mexer há ${diasParado(l, agora)} dias (mudar de coluna ou escrever observação zera)`} data-parado={nivel}>
          +{prazos[nivel]} dias parado
        </span>
      )}
      {semObs && (
        <span className={`${selo} border-dashed border-amber-400/60 text-amber-300`} data-sem-obs>
          sem observação
        </span>
      )}
    </div>
  );
}

// Contador "N parados" no título da coluna.
export function ParadosDaColuna({ n, prazo }: { n: number; prazo: number }) {
  if (n <= 0) return null;
  return (
    <span className="rounded-full bg-orange-500/15 px-1.5 py-0.5 text-[10px] normal-case tracking-normal text-orange-300" title={`Parados há ${prazo} dias ou mais`}>
      {n} parados
    </span>
  );
}

// "Prazos dos selos": o admin define os três prazos ali mesmo no CRM.
function PrazosSelos({ prazos, migracao }: { prazos: Prazos; migracao: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [v, setV] = useState(prazos.map(String));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const nomes = ["Amarelo", "Laranja", "Vermelho"];
  const cores = ["text-yellow-300", "text-orange-300", "text-red-300"];
  return (
    <div className="mb-3 text-xs text-neutral-500" data-prazos-selos>
      <button type="button" onClick={() => setAberto((a) => !a)} className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 hover:text-neutral-300">
        Prazos dos selos:{" "}
        {prazos.map((p, i) => (
          <span key={i} className={`font-semibold ${cores[i]}`}>
            {p}
            {i < 2 ? " ·" : ""}
          </span>
        ))}{" "}
        dias <span className="underline">{aberto ? "fechar" : "ajustar"}</span>
      </button>
      {aberto && (
        <form
          className="mt-1 flex flex-wrap items-end gap-2 rounded-xl border border-mod-linha bg-mod-painel p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setSalvando(true);
            const r = await salvarPrazosCrmAction(v);
            setSalvando(false);
            setErro(r.erro ?? "");
            if (!r.erro) setAberto(false);
          }}
        >
          {nomes.map((n, i) => (
            <label key={n} className="flex flex-col gap-1">
              <span className={cores[i]}>{n} a partir de</span>
              <span className="flex items-center gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={PRAZO_MAX}
                  value={v[i]}
                  onChange={(e) => setV((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
                  className="w-20 rounded-lg border border-mod-linha bg-black/30 p-2 text-sm text-neutral-200 focus:border-brand focus:outline-none"
                />
                dias
              </span>
            </label>
          ))}
          <button disabled={salvando} className={botaoSec}>
            {salvando ? "Salvando..." : "Salvar prazos"}
          </button>
          <p className="basis-full text-neutral-600">Conta desde a última mudança de coluna ou observação. Vale para todo o CRM na hora.</p>
          {!migracao && <p className="basis-full text-amber-300">Falta rodar o SQL do módulo CRM no Supabase (src/modulos/crm/sql/001-crm.sql). Até lá vale 10 · 20 · 30 e o tempo conta da chegada.</p>}
          {erro && <p className="basis-full text-red-400">{erro}</p>}
        </form>
      )}
    </div>
  );
}

// Topo do CRM: prazos dos selos, taxa de falta e filtros (com contagem).
export function BarraCrm({
  status,
  prazos,
  migracao,
  filtro,
  onFiltro,
  contar,
}: {
  status: (string | null | undefined)[];
  prazos: Prazos;
  migracao: boolean;
  filtro: FiltroCrm;
  onFiltro: (f: FiltroCrm) => void;
  contar: (f: FiltroCrm) => number;
}) {
  const t = taxaDeFalta(status);
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <PrazosSelos key={prazos.join("-")} prazos={prazos} migracao={migracao} />
        {t.pct !== null && (
          <p className="mb-3 inline-flex min-h-9 items-center text-xs text-neutral-500" title="faltou ÷ (faltou + veio + em negociação + matriculou)" data-taxa-falta>
            Falta nas experimentais: <span className={`ml-1 font-semibold ${t.pct >= 30 ? "text-red-300" : "text-neutral-300"}`}>{t.pct}%</span>
            <span className="ml-1 text-neutral-600">
              ({t.faltou} de {t.base})
            </span>
          </p>
        )}
      </div>
      <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1" data-filtros-crm>
        {filtrosDe(prazos).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onFiltro(f.id)}
            className={`flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
              filtro === f.id ? "border-brand bg-brand/15 text-brand" : "border-mod-linha text-neutral-400 hover:border-neutral-500"
            }`}
          >
            {f.rotulo}
            <span className="rounded-full bg-mod-linha px-1.5 py-0.5 text-[10px] text-neutral-400">{contar(f.id)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Setinha "ver mais N" / "recolher" no pé da coluna.
export function VerMais({ total, aberta, onTrocar, status }: { total: number; aberta: boolean; onTrocar: () => void; status: string }) {
  if (total <= LIMITE_COLUNA) return null;
  return (
    <button
      type="button"
      onClick={onTrocar}
      className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-mod-linha text-xs font-semibold text-neutral-400 transition hover:border-brand hover:text-brand"
      data-ver-mais={status}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={aberta ? "rotate-180" : ""}>
        <path d="m6 9 6 6 6-6" />
      </svg>
      {aberta ? "recolher" : `ver mais ${total - LIMITE_COLUNA}`}
    </button>
  );
}

// "Já faltou N vezes. Mover para Perdido?" (não move sozinho).
export function SugerePerdido({ l, onPerdido }: { l: LeadSelo; onPerdido: () => void }) {
  const n = tentativaDo(l.interesse);
  if (l.status !== "faltou" || n < 2) return null;
  return (
    <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/5 p-3 text-sm text-red-200" data-sugere-perdido>
      Já faltou {n} vezes.{" "}
      <button type="button" onClick={onPerdido} className="cursor-pointer font-semibold underline">
        Mover para Perdido?
      </button>
    </div>
  );
}

// Aviso ao lado do título da observação quando o lead ativo está sem nota.
export function DicaObservacao({ l }: { l: LeadSelo }) {
  if (!pedeObservacao(l)) return null;
  return <span className="ml-1.5 normal-case tracking-normal text-amber-400">escreve como está esse lead</span>;
}

const hojeBrt = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const zap = (tel: string, texto: string) => `https://wa.me/55${tel.replace(/\D/g, "").replace(/^55/, "")}?text=${encodeURIComponent(texto)}`;

// Reagendar: dia e horário da grade da modalidade, datas fechadas riscadas.
// Salvou: card volta para Confirmado com a data nova e aparece o WhatsApp
// pronto confirmando.
export function Reagendar({
  l,
  grade,
  fechadas,
  marca,
  botao,
  onFeito,
}: {
  l: { id: string; nome: string; telefone: string; interesse?: string | null; status?: string | null };
  grade: GradeExperimental;
  fechadas: Fechada[];
  // "da Academia X", "do Box Y": entra em "Aqui é ..."
  marca: string;
  botao: string;
  onFeito?: (id: string, novo: LeadReagendado) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [modalidade, setModalidade] = useState(modalidadeDoInteresse(grade, l.interesse) ?? "");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState<{ data: string; hora: string | null; modalidade: string } | null>(null);
  const [hoje] = useState(hojeBrt);
  // relógio lido no clique que abre o formulário (não no render: hidratação)
  const [minAgora, setMinAgora] = useState<number | undefined>(undefined);
  const dias = modalidade ? diasParaReagendar(grade, modalidade, hoje, fechadas, 10, minAgora) : [];
  const horas = modalidade && data ? horasParaReagendar(grade, modalidade, data, hoje, minAgora) : [];

  if (feito) {
    return (
      <div className="mt-4 rounded-xl border border-brand/40 bg-brand/5 p-3 text-sm text-neutral-300" data-reagendado>
        <p>
          Reagendado para{" "}
          <span className="font-semibold text-neutral-100">
            {feito.data.slice(8, 10)}/{feito.data.slice(5, 7)}
            {feito.hora ? ` às ${feito.hora}` : ""}
          </span>
          . O card voltou para Confirmado.
        </p>
        <a href={zap(l.telefone, mensagemWhatsReagendada(grade, marca, l.nome, feito.modalidade, feito.data, feito.hora))} target="_blank" rel="noopener noreferrer" className={`${botao} mt-2 inline-flex text-sm`}>
          Avisar no WhatsApp
        </a>
      </div>
    );
  }
  if (!aberto) {
    return (
      <button type="button" onClick={() => { setMinAgora(minutoBrt(Date.now())); setAberto(true); }} className="mt-4 min-h-10 cursor-pointer rounded-full border border-amber-400/60 bg-amber-400/10 px-4 text-xs font-semibold text-amber-200 hover:bg-amber-400/20" data-reagendar>
        Reagendar aula
      </button>
    );
  }
  const esp = modalidade && data ? regraEspecial(grade, modalidade, data) : null;
  return (
    <div className="mt-4 rounded-xl border border-mod-linha bg-mod-painel p-3" data-reagendar-form>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Reagendar aula experimental</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {modalidadesDe(grade).map((m) => (
          <button key={m} type="button" onClick={() => { setModalidade(m); setData(""); setHora(""); }} className={chip(modalidade === m)}>
            {m}
          </button>
        ))}
      </div>
      {modalidade && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {dias.map((d) => (
            <button
              key={d.data}
              type="button"
              disabled={!!d.fechada}
              title={d.fechada ?? undefined}
              data-dia={d.data}
              onClick={() => { setData(d.data); setHora(""); }}
              className={`${chip(data === d.data)} disabled:cursor-not-allowed disabled:border-mod-linha disabled:text-neutral-600 disabled:line-through`}
            >
              {d.rotulo}
            </button>
          ))}
        </div>
      )}
      {horas.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {horas.map((h) => (
            <button key={h} type="button" data-hora={h} onClick={() => setHora(h)} className={chip(hora === h)}>
              {h}
            </button>
          ))}
        </div>
      )}
      {esp && <p className="mt-2 text-xs text-amber-300">{esp.aviso}</p>}
      {erro && <p className="mt-2 text-xs text-red-400">{erro}</p>}
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          disabled={salvando || !modalidade || !data || (horas.length > 0 && !hora)}
          data-confirmar-reagendar
          onClick={async () => {
            setSalvando(true);
            const r = await reagendarLeadAction(l.id, modalidade, data, horas.length ? hora : null);
            setSalvando(false);
            if (r.erro || !r.lead) return setErro(r.erro ?? "Não consegui reagendar.");
            setErro("");
            onFeito?.(l.id, r.lead);
            setFeito({ data, hora: horas.length ? hora : null, modalidade });
          }}
          className={botaoSec}
        >
          {salvando ? "Salvando..." : "Confirmar novo dia"}
        </button>
        <button type="button" onClick={() => setAberto(false)} className="text-xs text-neutral-500 hover:text-neutral-300">
          cancelar
        </button>
      </div>
    </div>
  );
}
