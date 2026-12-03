// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Topo do Início do Clube (desenho de 10/11/2026): o treino do dia,
// "o treino de amanhã já saiu" (a partir das 20:00) e "Meu treino de hoje"
// com o que o aluno já postou hoje. O site põe <HojeNoClube user=... /> no
// topo do Início e passa o botão de indicar (ou outro) em `children`.

import type { ReactNode } from "react";
import Link from "next/link";
import { LINKS_TREINO, MARCA, moduloLigado, UI } from "@/modulos/ponte";
import { hojeBrt } from "./grade";
import { aulaDoDia, registrosDoDia, somarDias } from "./db";
import { wodPrincipal } from "./aula";
import { fmtResultado } from "./resultado";
import { ultimoDiaLiberado } from "./liberacao";

// relógio do request fora do componente (regra de pureza do React)
const liberadoAte = () => ultimoDiaLiberado(Date.now());

const cartao = "rounded-2xl border border-mod-linha bg-mod-painel p-4";
const rotulo = "text-xs font-semibold uppercase tracking-widest text-brand";

export async function HojeNoClube({ user, children }: { user: { id: string }; children?: ReactNode }) {
  if (!moduloLigado("tvbox")) return <>{children}</>;
  const hoje = hojeBrt();
  const amanha = somarDias(hoje, 1);
  const [{ dia }, deAmanha, meus] = await Promise.all([
    aulaDoDia(hoje).catch(() => ({ dia: null })),
    liberadoAte() >= amanha ? aulaDoDia(amanha).then((r) => r.dia).catch(() => null) : Promise.resolve(null),
    registrosDoDia(user.id, hoje).catch(() => []),
  ]);
  const aula = dia?.aula ?? null;
  const titulo = aula ? (wodPrincipal(aula)?.titulo ?? dia?.titulo ?? "Treino do dia") : (dia?.titulo ?? null);
  const comResultado = meus.filter((r) => r.resultado);

  return (
    <div data-hoje-no-clube>
      <div className={`mb-4 ${cartao}`}>
        <p className={rotulo}>Hoje {MARCA.de}</p>
        <p className="mt-1 text-lg font-semibold text-white">{titulo ? `Treino do dia: ${titulo}` : "Treino do dia ainda não postado"}</p>
        {aula?.rotulo && <p className="mt-0.5 text-xs text-neutral-400">{aula.rotulo}</p>}
        {deAmanha && (
          <Link href={`/clube/app/treinar/aula?data=${amanha}`} className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-brand/50 bg-brand/10 px-3 py-2.5" data-amanha-inicio>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-widest text-brand">Treino de amanhã já saiu</span>
              <span className="block truncate text-sm font-semibold text-white">{deAmanha.titulo}</span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-brand">Ver →</span>
          </Link>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/clube/app/treinar/aula" className="btn btn-ghost min-h-11 !px-4 !py-2 !text-sm">
            {aula ? "Ver o treino de hoje" : "Abrir o treino da semana"}
          </Link>
          {LINKS_TREINO.presenca && (
            <Link href={LINKS_TREINO.presenca} className="btn btn-ghost min-h-11 !px-4 !py-2 !text-sm">
              Marcar presença
            </Link>
          )}
        </div>
      </div>

      <section className={`mb-5 ${cartao}`} data-meu-treino-hoje>
        <p className={rotulo}>Meu treino de hoje</p>
        {comResultado.length === 0 ? (
          <p className="mt-1 text-sm text-neutral-400">
            {aula ? "Fez o treino? Posta teu resultado: entra no teu histórico e nos resultados da turma." : "Quando o coach postar o treino, ele aparece aqui."}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {comResultado.map((r) => (
              <li key={r.id} className="rounded-lg border border-mod-linha px-3 py-2 text-sm text-neutral-200">
                <span className="font-semibold">{r.resultado!.bloco_titulo}</span>: <span className="text-brand">{fmtResultado(r.resultado!)}</span>
                {r.resultado!.nivel ? ` · ${r.resultado!.nivel}` : ""}
              </li>
            ))}
          </ul>
        )}
        {aula && (
          <Link href="/clube/app/treinar/aula" className={`${UI.botao} mt-3 flex w-full justify-center py-4 text-base font-bold`} data-postar-wod>
            {comResultado.length ? "Ver ou editar meu resultado" : "Postar resultado do WOD de hoje"}
          </Link>
        )}
        {LINKS_TREINO.registrar && (
          <Link href={LINKS_TREINO.registrar} className="mt-2 flex min-h-11 items-center justify-center text-sm font-semibold text-brand">
            Registrar outro treino →
          </Link>
        )}
        {children}
      </section>
    </div>
  );
}
