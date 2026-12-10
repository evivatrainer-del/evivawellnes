import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { anamneseDe, habitosNoPeriodo, hojeBrt, janelaDoJardim, treinosDaAluna } from "@/lib/jornada";
import { jardimCompleto, montarJardim } from "@/lib/jardim";
import { NIVEIS } from "@/lib/anamnese";
import { dataCurta, rotuloModalidade } from "@/lib/treinos-ui";
import { HabitosHoje } from "@/components/clube/HabitosHoje";
import { Jardim } from "@/components/clube/Jardim";
import { aulaDoDia } from "@/modulos/tvbox/db";
import { CardDesafio } from "@/components/clube/CardDesafio";
import { desafioAtual } from "@/lib/desafios";
import { dataBR, planoVencido, temPlano } from "@/lib/acesso";
import { planoPorId, whatsappLu } from "@/lib/investimento";
import { listarParceiros } from "@/lib/parceiros-db";
import { LetreiroParceiros } from "@/components/LetreiroParceiros";

export const dynamic = "force-dynamic";

const cartao = "rounded-2xl border border-line bg-panel p-4";
const rotulo = "text-xs font-semibold uppercase tracking-widest text-indigo-300";

export default async function InicioPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");

  const hoje = hojeBrt();
  const janela = await janelaDoJardim();
  const [anamnese, habitos, treinos, geral, desafio, parceiros] = await Promise.all([
    anamneseDe(user.id),
    habitosNoPeriodo(user.id, janela.dias[0], janela.dias[janela.dias.length - 1]),
    treinosDaAluna(user.id, 30),
    aulaDoDia(hoje).then((r) => r.dia).catch(() => null),
    desafioAtual(),
    listarParceiros(true),
  ]);
  const marcadosHoje = habitos.filter((h) => h.data === hoje).map((h) => ({ tipo: h.tipo, nivel: h.nivel }));
  const atual = montarJardim(janela.dias, habitos, hoje);
  const completo = jardimCompleto(janela.dias, hoje);
  const deHoje = treinos.filter((t) => t.data === hoje);
  const proximo = treinos.filter((t) => t.data > hoje).sort((a, b) => a.data.localeCompare(b.data))[0];
  const nivel = anamnese?.perfil?.nivel;
  const liberado = temPlano(user);
  const pedido = planoPorId(user.plano_escolhido);
  const contratado = planoPorId(user.plano_ativo);
  const vencido = planoVencido(user);
  const pausado = !!contratado && !!user.plano_pausado && !vencido;
  // título, texto e mensagem do quadro do plano, conforme a situação
  const quadro = vencido
    ? { rotulo: "Seu plano", titulo: `${contratado!.nome} venceu`, texto: `Venceu em ${dataBR(user.plano_validade!)}. Treinos, comunidade e desafios voltam assim que você renovar com a Lu.`, zap: `Oi, Lu! Meu ${contratado!.nome} no Clube EVIVA venceu e quero renovar.` }
    : pausado
      ? { rotulo: "Seu plano", titulo: "Acesso pausado", texto: "Seu acesso aos treinos e à comunidade está pausado. Fale com a Lu para retomar.", zap: "Oi, Lu! Meu acesso no Clube EVIVA está pausado, pode me ajudar?" }
      : pedido
        ? { rotulo: "Seu plano", titulo: `${pedido.nome}: falta liberar`, texto: "Assim que o pagamento for confirmado, a Lu libera treinos, comunidade e o resto do Clube.", zap: `Oi, Lu! Escolhi o ${pedido.nome} no Clube EVIVA e quero liberar meu acesso.` }
        : null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm text-neutral-400">Olá, {user.nome.split(" ")[0]}</p>
        <h1 className="display text-4xl text-white">Seu dia</h1>
        {nivel && (
          <p className="mt-1 text-xs text-indigo-200/70">
            Seu momento: <span className="font-semibold text-indigo-200">{NIVEIS[nivel].nome}</span>
          </p>
        )}
      </div>

      {!liberado && (
        <section className="rounded-2xl border border-indigo-400/60 bg-indigo-500/15 p-4">
          <p className={rotulo}>{quadro ? quadro.rotulo : "Plano gratuito"}</p>
          <p className="mt-1 font-nacelle text-2xl font-semibold text-gray-100">{quadro ? quadro.titulo : "Escolha o seu plano"}</p>
          <p className="mt-1 text-sm text-indigo-200/75">
            {quadro ? quadro.texto : "No gratuito você cuida da sua árvore. Treinos, comunidade e desafios abrem com um plano."}
          </p>
          {quadro ? (
            <a href={whatsappLu(quadro.zap)} target="_blank" rel="noopener noreferrer" className="btn-brand mt-3 w-full">
              Falar com a Lu no WhatsApp
            </a>
          ) : (
            <Link href="/clube/app/investimento" className="btn-brand mt-3 w-full">Ver os planos -&gt;</Link>
          )}
          {quadro && (
            <Link href="/clube/app/investimento" className="mt-2 block text-center text-xs text-indigo-200/70 underline">
              {pedido && !vencido && !pausado ? "Trocar de plano" : "Ver os planos"}
            </Link>
          )}
        </section>
      )}

      {!anamnese?.concluida && (
        <Link href="/clube/app/anamnese" className="block rounded-2xl border border-indigo-400/60 bg-indigo-500/15 p-4">
          <p className={rotulo}>Primeiro passo</p>
          <p className="mt-1 font-nacelle text-2xl font-semibold text-gray-100">
            {anamnese ? "Termine sua anamnese" : "Faça sua anamnese"}
          </p>
          <p className="mt-1 text-sm text-indigo-200/75">
            Uns 8 minutos sobre você, sua fase da vida e seu corpo. É com ela que a Lu e a Karla montam o seu treino.
          </p>
          <span className="btn-brand mt-3 w-full">{anamnese ? "Continuar de onde parei" : "Começar agora"} -&gt;</span>
        </Link>
      )}

      {liberado && <CardDesafio desafio={desafio} userId={user.id} hoje={hoje} />}

      {liberado && (
      <section className={cartao}>
        <p className={rotulo}>Treino de hoje</p>
        {deHoje.length === 0 && !geral ? (
          <p className="mt-1 text-sm text-neutral-400">
            {proximo
              ? `Hoje é dia de descanso ativo. Próximo treino: ${dataCurta(proximo.data)}, ${proximo.titulo}.`
              : "Ainda não tem treino para hoje. Quando a Lu e a Karla mandarem, ele aparece aqui."}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {deHoje.map((t) => (
              <li key={t.id}>
                <Link href={`/clube/app/treinos/${t.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-3 transition hover:border-indigo-400/60">
                  <span className="min-w-0">
                    <span className="block text-[11px] uppercase tracking-widest text-neutral-500">{rotuloModalidade(t.modalidade)} · só para você</span>
                    <span className="block truncate font-semibold text-gray-100">{t.titulo}</span>
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${t.concluido_em ? "text-verde" : "text-indigo-300"}`}>
                    {t.concluido_em ? "Feito ✓" : "Abrir →"}
                  </span>
                </Link>
              </li>
            ))}
            {geral && (
              <li>
                <Link href="/clube/app/treinar/aula" className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-3 transition hover:border-indigo-400/60">
                  <span className="min-w-0">
                    <span className="block text-[11px] uppercase tracking-widest text-neutral-500">Treino da comunidade</span>
                    <span className="block truncate font-semibold text-gray-100">{geral.titulo || "Treino do dia"}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-indigo-300">Abrir →</span>
                </Link>
              </li>
            )}
          </ul>
        )}
      </section>
      )}

      <section className={cartao}>
        <p className={rotulo}>Cuide da sua árvore hoje</p>
        <div className="mt-2">
          <HabitosHoje marcados={marcadosHoje} />
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-end justify-between">
          <p className={rotulo}>{janela.nome}</p>
          <Link href="/clube/app/jardim" className="text-xs font-semibold text-indigo-300">Ver a árvore →</Link>
        </div>
        <Jardim atual={atual} completo={completo} hoje={hoje} compacto />
        <LetreiroParceiros iniciais={parceiros.map(({ id, nome, logo_url, link, silhueta }) => ({ id, nome, logo_url, link, silhueta }))} className="mt-6" />
      </section>
    </div>
  );
}
