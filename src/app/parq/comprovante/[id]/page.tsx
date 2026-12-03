import Image from "next/image";
import { notFound } from "next/navigation";
import { parqPorId } from "@/lib/db";
import { PERGUNTAS_PARQ, NIVEL_PROVA, type NivelProva } from "@/lib/parq";
import { dataBr, mascaraCpf } from "@/lib/pessoa";
import { STUDIO, confirmado } from "@/lib/config";

// Comprovante do PARQ assinado. É o documento que a recepção anexa no cadastro
// (a API da Pacto é só leitura, esse passo é pessoa anexando) e que o atleta
// recebe. Aberto por URL de propósito: o id uuid não é adivinhável e o atleta
// precisa conseguir abrir sem ter conta no Clube.
export const dynamic = "force-dynamic";

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-gray-800 py-2 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-xs uppercase tracking-widest text-gray-500">{rotulo}</span>
      <span className="break-all text-sm text-gray-200 sm:text-right">{valor}</span>
    </div>
  );
}

export default async function ComprovanteParqPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parq = await parqPorId(id);
  if (!parq) notFound();

  const assinado = !!parq.assinado_em;
  const nivel = (parq.nivel_prova ?? "legado") as NivelProva;
  const carimbo = parq.assinado_em ?? parq.criado_em;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 print:max-w-none print:py-0">
      <div className="mb-6 flex items-center justify-between">
        <Image src="/logo.png" alt="EVIVA" width={146} height={100} className="h-9 w-auto" />
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-widest text-gray-500">Protocolo</p>
          <p className="font-nacelle text-lg font-semibold text-[#9cc5ae]">
            {parq.protocolo ?? "—"}
          </p>
        </div>
      </div>

      <h1 className="display text-2xl text-white">
        Declaração de prontidão para atividade física
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        {STUDIO.nome}
        {confirmado(STUDIO.cidade) ? ` — ${STUDIO.cidade}` : ""}
      </p>

      {!assinado && (
        <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-300">
          Registro anterior à assinatura eletrônica: as respostas foram
          coletadas, mas não há assinatura nem trilha de auditoria.
        </p>
      )}

      <section className="mt-6">
        <h2 className="mb-2 font-nacelle text-sm font-semibold uppercase tracking-widest text-gray-400">
          Aluna
        </h2>
        <Linha rotulo="Nome" valor={parq.nome} />
        {parq.cpf && <Linha rotulo="CPF" valor={mascaraCpf(parq.cpf)} />}
        {parq.data_nascimento && (
          <Linha rotulo="Nascimento" valor={dataBr(parq.data_nascimento)} />
        )}
        <Linha rotulo="WhatsApp" valor={parq.telefone} />
        {parq.matricula && <Linha rotulo="Matrícula" valor={parq.matricula} />}
        {parq.objetivos && <Linha rotulo="Objetivo" valor={parq.objetivos} />}
      </section>

      {parq.menor_de_idade && (
        <section className="mt-6">
          <h2 className="mb-2 font-nacelle text-sm font-semibold uppercase tracking-widest text-gray-400">
            Responsável legal (signatário)
          </h2>
          <Linha rotulo="Nome" valor={parq.responsavel_nome ?? "—"} />
          {parq.responsavel_cpf && <Linha rotulo="CPF" valor={mascaraCpf(parq.responsavel_cpf)} />}
          <Linha rotulo="Parentesco" valor={parq.responsavel_parentesco ?? "—"} />
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 font-nacelle text-sm font-semibold uppercase tracking-widest text-gray-400">
          Respostas
        </h2>
        <ol className="flex flex-col gap-2">
          {PERGUNTAS_PARQ.map((p, i) => {
            const sim = !!parq.respostas?.[p.chave];
            return (
              <li
                key={p.chave}
                className={`rounded-lg border p-2.5 ${sim ? "border-red-500/30 bg-red-500/5" : "border-gray-800"}`}
              >
                <p className="text-xs text-gray-400">
                  {i + 1}. {p.texto}
                </p>
                <p className={`mt-1 text-sm font-semibold ${sim ? "text-red-300" : "text-gray-300"}`}>
                  {sim ? "SIM" : "NÃO"}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {parq.declaracao_texto && (
        <section className="mt-6">
          <h2 className="mb-2 font-nacelle text-sm font-semibold uppercase tracking-widest text-gray-400">
            Declaração assinada
          </h2>
          <p className="whitespace-pre-line rounded-xl border border-gray-800 bg-gray-900/40 p-3 text-xs leading-relaxed text-gray-400">
            {parq.declaracao_texto}
          </p>
        </section>
      )}

      {parq.assinatura_png && (
        <section className="mt-6">
          <h2 className="mb-2 font-nacelle text-sm font-semibold uppercase tracking-widest text-gray-400">
            Assinatura
          </h2>
          <div className="rounded-xl border border-gray-800 bg-gray-900/40 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URI do banco, next/image não serve */}
            <img
              src={parq.assinatura_png}
              alt="Rubrica do signatário"
              className="mx-auto max-h-32 w-auto"
            />
            <p className="mt-2 border-t border-dashed border-gray-800 pt-2 text-center text-xs text-gray-500">
              {parq.menor_de_idade ? parq.responsavel_nome : parq.nome}
            </p>
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 font-nacelle text-sm font-semibold uppercase tracking-widest text-gray-400">
          Trilha de auditoria
        </h2>
        <Linha rotulo="Protocolo" valor={parq.protocolo ?? "—"} />
        <Linha
          rotulo="Assinado em"
          valor={new Date(carimbo).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
        />
        <Linha rotulo="Identificação" valor={NIVEL_PROVA[nivel] ?? nivel} />
        {parq.ip && <Linha rotulo="Endereço IP" valor={parq.ip} />}
        {parq.user_agent && <Linha rotulo="Dispositivo" valor={parq.user_agent} />}
        {parq.documento_versao && <Linha rotulo="Versão do documento" valor={parq.documento_versao} />}
        {parq.documento_hash && <Linha rotulo="Hash SHA-256" valor={parq.documento_hash} />}
        <Linha rotulo="Registro" valor={parq.id} />
      </section>

      <p className="mt-6 text-xs leading-relaxed text-gray-600">
        Documento assinado por meio eletrônico na forma da Lei 14.063/2020. O
        hash SHA-256 acima é calculado sobre o texto integral da declaração, as
        7 perguntas e as respostas — qualquer alteração no conteúdo muda o hash.
        O registro é imutável no banco depois de assinado.
      </p>
    </main>
  );
}
