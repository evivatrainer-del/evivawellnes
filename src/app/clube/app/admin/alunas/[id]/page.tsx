import Link from "next/link";
import { planoPorId, reais } from "@/lib/investimento";
import { notFound, redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { listarAtletas } from "@/lib/db";
import { anamneseDe, habitosNoPeriodo, hojeBrt, janelaDoJardim, listarVideos, treinosDaAluna } from "@/lib/jornada";
import { BLOCOS, FASES, NIVEIS, ROTULO_MENTE, ROTULO_MOBILIDADE, ROTULO_RECUPERACAO, rotuloDe, visiveis } from "@/lib/anamnese";
import { jardimCompleto, montarJardim } from "@/lib/jardim";
import { dataCurta, rotuloModalidade } from "@/lib/treinos-ui";
import { ehEquipe } from "@/lib/equipe";
import { Jardim } from "@/components/clube/Jardim";
import { NovoTreino } from "@/components/clube/NovoTreino";
import { BotaoApagarTreino } from "@/components/clube/BotaoApagarTreino";

export const dynamic = "force-dynamic";

const fmt = (v: unknown) => (Array.isArray(v) ? v : [v]);

export default async function AlunaAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!ehEquipe(user)) redirect("/clube/app");
  const { id } = await params;
  const alunas = await listarAtletas();
  const aluna = alunas.find((a) => a.id === id);
  if (!aluna) notFound();

  const hoje = hojeBrt();
  const janela = await janelaDoJardim();
  const [anam, treinos, habitos, videos] = await Promise.all([
    anamneseDe(id),
    treinosDaAluna(id, 60),
    habitosNoPeriodo(id, janela.dias[0], janela.dias[janela.dias.length - 1]),
    listarVideos(),
  ]);
  const p = anam?.perfil;
  const r = anam?.respostas ?? {};
  const zap = aluna.whatsapp ? `https://wa.me/55${aluna.whatsapp.replace(/^55/, "")}` : null;

  return (
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href="/clube/app/admin/alunas" className="text-sm text-gray-500 hover:text-gray-300">&larr; Alunas</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-nacelle text-3xl font-semibold text-gray-100">{aluna.nome}</h1>
            <p className="text-sm text-gray-500">
              {aluna.email}
              {p?.idade ? ` · ${p.idade} anos` : ""}
            </p>
            <p className="mt-0.5 text-xs text-indigo-200/80">
              {planoPorId(aluna.plano_escolhido)
                ? `Escolheu: ${planoPorId(aluna.plano_escolhido)!.nome} · ${reais(planoPorId(aluna.plano_escolhido)!.preco)}/mês (pagamento com a Lu no WhatsApp)`
                : "Ainda não escolheu o plano de investimento"}
            </p>
          </div>
          <div className="flex gap-2">
            {zap && <a href={zap} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">WhatsApp</a>}
            <Link href={`/clube/app/admin/planos?aluna=${aluna.id}`} className="btn-ghost btn-sm">Plano individual</Link>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-6">
            {/* PERFIL */}
            <section className="rounded-2xl border border-gray-800 p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Perfil da anamnese</p>
              {!p ? (
                <p className="mt-2 text-sm text-gray-500">{anam ? "Ela começou a anamnese mas ainda não terminou." : "Ela ainda não fez a anamnese."}</p>
              ) : (
                <>
                  <p className="mt-1 font-nacelle text-3xl font-semibold text-gray-100">{NIVEIS[p.nivel].nome}</p>
                  <p className="text-sm text-gray-400">{NIVEIS[p.nivel].descricao}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                    {[
                      ["Fase da vida", FASES[p.fase]],
                      ["Objetivo", p.objetivo || "—"],
                      ["Mobilidade", ROTULO_MOBILIDADE[p.mobilidade]],
                      ["Recuperação", ROTULO_RECUPERACAO[p.recuperacao]],
                      ["Mente", ROTULO_MENTE[p.mente]],
                      ["Disponibilidade", p.disponibilidade],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[11px] uppercase tracking-widest text-gray-500">{k}</dt>
                        <dd className="text-gray-200">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {p.alertas.length > 0 && (
                    <ul className="mt-4 flex flex-col gap-1.5">
                      {p.alertas.map((a) => (
                        <li key={a} className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">{a}</li>
                      ))}
                    </ul>
                  )}
                </>
              )}
              {anam && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-semibold text-indigo-300">Ver todas as respostas</summary>
                  <div className="mt-3 flex flex-col gap-4">
                    {BLOCOS.map((b) => (
                      <div key={b.id}>
                        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">{b.titulo}</p>
                        <dl className="mt-1 flex flex-col gap-1.5">
                          {visiveis(b, r).map((q) => (
                            <div key={q.id} className="text-sm">
                              <dt className="text-gray-500">{q.texto}</dt>
                              <dd className="text-gray-200">
                                {r[q.id] === undefined || r[q.id] === ""
                                  ? "—"
                                  : q.opcoes
                                    ? fmt(r[q.id]).map((x) => rotuloDe(q, String(x))).join(", ")
                                    : `${r[q.id]}${q.unidade ? ` ${q.unidade}` : ""}`}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </section>

            {/* JARDIM */}
            <section>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-indigo-300">Jardim · {janela.nome}</p>
              <Jardim atual={montarJardim(janela.dias, habitos, hoje)} completo={jardimCompleto(janela.dias, hoje)} hoje={hoje} />
            </section>
          </div>

          <div className="flex flex-col gap-6">
            {/* NOVO TREINO */}
            <section className="rounded-2xl border border-indigo-400/40 p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Mandar treino</p>
              <NovoTreino
                alunaId={aluna.id}
                alunas={alunas.map((a) => ({ id: a.id, nome: a.nome }))}
                videos={videos}
                hoje={hoje}
              />
            </section>

            {/* TREINOS */}
            <section>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-indigo-300">Treinos dela ({treinos.length})</p>
              {treinos.length === 0 ? (
                <p className="rounded-xl border border-gray-800 px-4 py-3 text-sm text-gray-500">Nenhum treino enviado ainda.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {treinos.map((t) => (
                    <li key={t.id} className="rounded-xl border border-gray-800 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <Link href={`/clube/app/treinos/${t.id}`} className="min-w-0">
                          <span className="block text-[11px] uppercase tracking-widest text-gray-500">
                            {dataCurta(t.data)} · {rotuloModalidade(t.modalidade)}
                          </span>
                          <span className="block truncate font-semibold text-gray-100">{t.titulo}</span>
                        </Link>
                        <BotaoApagarTreino id={t.id} />
                      </div>
                      {t.concluido_em ? (
                        <p className="mt-1 text-sm text-verde">
                          Feito ✓{t.esforco ? ` · esforço ${t.esforco}/10` : ""}
                          {t.comentario ? <span className="text-gray-400"> · “{t.comentario}”</span> : null}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-gray-500">{t.data < hoje ? "Não marcou como feito" : "Aguardando"}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
