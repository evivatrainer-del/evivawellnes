// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Rota do site: src/app/clube/app/treinar/aula/page.tsx → PaginaAula
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ehCoach, LINKS_TREINO, moduloLigado, ROTAS, SEMANA_TURMAS, usuarioAtual } from "@/modulos/ponte";
import { hojeBrt } from "./grade";
import { aulaDoDia, diasPostados, registrosDoDia, segundaDa, somarDias, temMigracao28 } from "./db";
import { registroParaResultado } from "./juntar";
import { blocoComResultado, fmtResultado, tipoResultadoDoBloco } from "./resultado";
import { formatoDoBloco, wodPrincipal } from "./aula";
import { turmaDoMomento, turmasDoDia } from "./grade";
import { AulaDoDia } from "./AulaDoDia";
import { HORA_LIBERA_AMANHA, ultimoDiaLiberado } from "./liberacao";
import { ResultadoForm } from "./ResultadoForm";


const primeiro = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const fmtCurto = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const semana = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
// fora do componente: hora do request (a regra de pureza do React barra Date.now no render)
const turmaAgora = () => turmaDoMomento(SEMANA_TURMAS, Date.now());
const liberadoAte = () => ultimoDiaLiberado(Date.now());
const diaSemana = (d: string) => semana[new Date(`${d}T12:00:00Z`).getUTCDay()];

// Treino do dia completo para o aluno: a aula postada pelo coach (blocos,
// cargas), os dias da semana já postados e "Postar meu resultado" nos blocos
// de WOD e força. ?data=AAAA-MM-DD · ?postar=<bloco> abre o formulário.
export async function PaginaAula({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!moduloLigado("tvbox")) notFound();
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar?volta=/clube/app/treinar/aula");
  const sp = await searchParams;
  const hoje = hojeBrt();
  const dp = primeiro(sp.data);
  const data = /^\d{4}-\d{2}-\d{2}$/.test(dp) && Number.isFinite(Date.parse(`${dp}T12:00:00Z`)) ? dp : hoje;
  const postar = primeiro(sp.postar);
  const salvo = primeiro(sp.salvo);
  const seg = segundaDa(data);
  const coach = ehCoach(user);
  // aluno: hoje e o passado; amanhã só a partir das 20:00 da véspera (coach vê tudo)
  const ate = liberadoAte();
  const liberado = coach || data <= ate;
  const amanha = somarDias(hoje, 1);
  // atalho "o treino de amanhã já saiu": busca amanhã direto (no domingo, amanhã já é outra semana)
  const olharAmanha = !coach && data === hoje && ate >= amanha;
  const [{ dia: diaBruto }, daSemanaBruto, meus, migracao, postadoAmanha] = await Promise.all([
    liberado ? aulaDoDia(data) : Promise.resolve({ dia: null }),
    diasPostados(seg, somarDias(seg, 6)),
    registrosDoDia(user.id, data),
    temMigracao28(),
    olharAmanha ? diasPostados(amanha, amanha) : Promise.resolve([]),
  ]);
  const dia = liberado ? diaBruto : null;
  // dia ainda fechado nem mostra se já tem treino postado
  const daSemana = coach ? daSemanaBruto : daSemanaBruto.filter((x) => x.data <= ate);
  const amanhaAberto = olharAmanha && postadoAmanha.length > 0;
  const podePostar = data <= hoje && migracao;
  const turmas = turmasDoDia(SEMANA_TURMAS, new Date(`${data}T12:00:00Z`).getUTCDay()).map((t) => t.horario);
  const turmaPadrao = data === hoje ? (turmaAgora()?.horario ?? null) : null;
  // um registro só por WOD (juntar.ts): no WOD principal o registro pode ser o do "Fazer sozinho"
  const wodId = dia?.aula ? (wodPrincipal(dia.aula)?.id ?? null) : null;
  const meuDe = (blocoId: string) => registroParaResultado(meus, blocoId, wodId);

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
        <Link href={ROTAS.voltar.href} className="hover:text-neutral-300">
          {ROTAS.voltar.rotulo}
        </Link>{" "}
        · Treino do dia
      </p>
      <h1 className="display mt-1 text-3xl text-white">{data === hoje ? "Treino de hoje" : `Treino de ${diaSemana(data)} ${fmtCurto(data)}`}</h1>
      {dia?.aula?.rotulo && <p className="mt-1 text-sm text-neutral-400">{dia.aula.rotulo}</p>}

      {/* dias da semana */}
      <nav className="mt-4 flex items-center gap-1.5" aria-label="Dias da semana">
        <Link href={`/clube/app/treinar/aula?data=${somarDias(seg, -7)}`} className="btn btn-ghost min-h-11 min-w-9 justify-center !px-2.5 !py-1.5 !text-xs" aria-label="Semana anterior">
          ←
        </Link>
        <div className="grid min-w-0 flex-1 grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => somarDias(seg, i)).map((d) => {
            const tem = daSemana.some((x) => x.data === d);
            const ativo = d === data;
            return (
              <Link
                key={d}
                href={`/clube/app/treinar/aula?data=${d}`}
                className={`flex flex-col items-center rounded-lg border py-1.5 text-[11px] leading-tight ${ativo ? "border-brand bg-brand/10 text-brand" : tem ? "border-mod-linha bg-mod-painel text-neutral-200" : "border-transparent text-neutral-600"}`}
              >
                <span className="font-bold uppercase">{diaSemana(d)}</span>
                <span>{d === hoje ? "hoje" : fmtCurto(d)}</span>
                {tem && !ativo && <span className="mt-0.5 h-1 w-1 rounded-full bg-brand" aria-hidden />}
              </Link>
            );
          })}
        </div>
        <Link href={`/clube/app/treinar/aula?data=${somarDias(seg, 7)}`} className="btn btn-ghost min-h-11 min-w-9 justify-center !px-2.5 !py-1.5 !text-xs" aria-label="Próxima semana">
          →
        </Link>
      </nav>

      {salvo && (
        <div className="mt-4 rounded-lg border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-neutral-200" data-salvo>
          {salvo === "checkin" ? "Resultado postado e check-in do dia garantido." : "Resultado salvo."}{" "}
          {LINKS_TREINO.resultadosDoDia && (
            <Link href={`${LINKS_TREINO.resultadosDoDia}${data === hoje ? "" : `?data=${data}`}#wod`} className="inline-flex min-h-11 items-center text-brand underline-offset-2 hover:underline">
              Ver resultados da turma
            </Link>
          )}
        </div>
      )}

      {amanhaAberto && (
        <Link href={`/clube/app/treinar/aula?data=${amanha}`} className="mt-4 flex items-center justify-between rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-neutral-200" data-amanha>
          O treino de amanhã já saiu. Bora se preparar?
          <span className="font-semibold text-brand">Ver →</span>
        </Link>
      )}

      <div className="mt-5">
        {!liberado ? (
          <p className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-400" data-fechado>
            {data === amanha
              ? `O treino de amanhã aparece hoje às ${HORA_LIBERA_AMANHA}:00. Volta mais tarde para se preparar.`
              : `O treino desse dia aparece na véspera, às ${HORA_LIBERA_AMANHA}:00.`}
          </p>
        ) : !dia?.aula ? (
          <p className="rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-400">
            {data > hoje ? "O coach ainda não postou o treino desse dia." : "Sem treino postado nesse dia."}
            {coach && (
              <Link href="/clube/app/treinar/semana" className="btn btn-ghost mt-3 flex w-full justify-center py-2.5 text-sm">
                Postar a semana
              </Link>
            )}
          </p>
        ) : (
          <AulaDoDia
            aula={dia.aula}
            acoes={(b) => {
              if (!blocoComResultado(b)) return null;
              const meu = meuDe(b.id);
              const aberto = postar === b.id;
              return (
                <div className="mt-3" id={`r-${b.id}`}>
                  {meu?.resultado && !aberto && (
                    <p className="rounded-lg border border-brand/40 bg-black/40 px-3 py-2 text-sm text-white" data-meu-resultado>
                      Meu resultado: <span className="font-bold text-brand">{fmtResultado(meu.resultado)}</span>
                      {meu.resultado.nivel ? ` · ${meu.resultado.nivel}` : ""}
                      {meu.resultado.turma ? ` · turma ${meu.resultado.turma}` : ""}
                      {(meu.kcal != null || meu.fc_media != null || meu.fc_max != null) && (
                        <span className="mt-0.5 block text-xs text-neutral-400">
                          {[meu.kcal != null ? `${meu.kcal} kcal` : null, meu.fc_media != null ? `FC média ${meu.fc_media}` : null, meu.fc_max != null ? `FC máx ${meu.fc_max}` : null].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </p>
                  )}
                  {aberto && podePostar ? (
                    <ResultadoForm
                      data={data}
                      bloco={{ id: b.id, titulo: b.titulo, formato: formatoDoBloco(b) }}
                      tipo={tipoResultadoDoBloco(b)}
                      turmas={turmas}
                      turmaPadrao={turmaPadrao}
                      atual={meu ? { id: meu.id, resultado: meu.resultado, duracao_s: meu.duracao_s, kcal: meu.kcal, fc_max: meu.fc_max, fc_media: meu.fc_media } : null}
                    />
                  ) : podePostar ? (
                    <Link href={`/clube/app/treinar/aula?data=${data}&postar=${b.id}#r-${b.id}`} className={`${b.tipo === "wod" && !meu?.resultado ? "btn btn-brand" : "btn btn-ghost"} mt-2 flex w-full justify-center py-2.5 text-sm`}>
                      {meu?.resultado ? "Editar meu resultado" : "Postar meu resultado"}
                    </Link>
                  ) : null}
                </div>
              );
            }}
          />
        )}
        {dia?.aula && data <= hoje && !migracao && (
          <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">Postar resultado fica liberado quando o SQL do módulo TV Box rodar no Supabase.</p>
        )}
        {dia && !dia.completo && coach && (
          <p className="mt-3 text-xs text-neutral-500">Esse dia foi postado pela tela antiga (só o WOD). Para ter a aula completa e a TV Box, poste a semana.</p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-2" id="resultados">
        {LINKS_TREINO.resultadosDoDia && (
          <Link href={`${LINKS_TREINO.resultadosDoDia}${data === hoje ? "" : `?data=${data}`}#wod`} className="btn btn-ghost min-h-11 !px-3 !py-1.5 !text-xs">
            Resultados do dia
          </Link>
        )}
        {LINKS_TREINO.registrar && (
          <Link href={LINKS_TREINO.registrar} className="btn btn-ghost min-h-11 !px-3 !py-1.5 !text-xs">
            Registrar outro treino
          </Link>
        )}
        {coach && (
          <>
            <Link href={`/clube/app/treinar/semana?semana=${seg}`} className="btn btn-ghost min-h-11 !px-3 !py-1.5 !text-xs">
              Editar a semana
            </Link>
            <Link href="/tvbox/controle" className="btn btn-ghost min-h-11 !px-3 !py-1.5 !text-xs">
              Controle da TV
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
