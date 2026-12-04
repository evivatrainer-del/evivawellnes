// MÓDULO COMPARTILHADO (academia-modulos/indicacoes) — não editar no site.
// Página do aluno: /clube/app/indicar. O site só monta a rota apontando para cá.

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MARCA, ROTAS, UI, moduloLigado, usuarioAtual } from "@/modulos/ponte";
import { contaPresentes, nomeDoPresente } from "./logica";
import { distribuicaoDePresentes, indicacoesDoUsuario, lerConfigIndicacaoDb } from "./db";
import { IndicarAmigo } from "./IndicarAmigo";

export async function PaginaIndicar() {
  if (!moduloLigado("indicacoes")) notFound();
  const user = await usuarioAtual();
  if (!user) redirect(`${ROTAS.entrar}?volta=/clube/app/indicar`);
  const [cfg, minhas] = await Promise.all([lerConfigIndicacaoDb(), indicacoesDoUsuario(user.id)]);
  const dist = await distribuicaoDePresentes(cfg);
  const conta = contaPresentes(minhas.lista, cfg.a_cada, minhas.entregues, cfg.estoque === null ? undefined : (dist.porUsuario.get(user.id) ?? 0));
  const presente = nomeDoPresente(cfg, MARCA);

  return (
    <div>
      <Link href={ROTAS.voltar.href} className="inline-flex min-h-11 items-center text-sm text-neutral-500 hover:text-neutral-300">
        ← {ROTAS.voltar.rotulo}
      </Link>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-brand">Indique uma amiga</p>
      <h1 className="display mt-1 text-3xl text-white">Treinar junto é melhor. E ainda vale presente.</h1>
      <p className="mt-2 text-neutral-400">
        {cfg.a_cada === 1 ? "Cada amiga que você indicar" : `A cada ${cfg.a_cada} amigas que você indicar`} e avisar pelo WhatsApp vale{" "}
        <span className="font-semibold text-white">{presente}</span>. A gente chama a sua amiga para conhecer a EVIVA.
      </p>
      {dist.restantes !== null && (
        <p className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${dist.restantes > 0 ? "border-brand/50 text-brand" : "border-mod-linha text-neutral-500"}`} data-estoque>
          {dist.restantes > 0 ? `Só para os primeiros: ${dist.restantes === 1 ? "resta 1 brinde" : `restam ${dist.restantes} brindes`}` : "Brindes esgotados. A indicação continua valendo para o sua amiga."}
        </p>
      )}

      {!minhas.migracao ? (
        <p className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">As indicações ainda não estão no ar. Volta daqui a pouco.</p>
      ) : !cfg.ligado ? (
        <p className="mt-6 rounded-xl border border-mod-linha bg-mod-painel px-4 py-3 text-sm text-neutral-400">As indicações estão pausadas no momento.</p>
      ) : (
        <IndicarAmigo
          botao={UI.botao}
          marca={MARCA}
          meuNome={user.nome}
          lista={minhas.lista.map((i) => ({ id: i.id, nome: i.nome, telefone: i.telefone, valida: i.valida, avisado: !!i.avisado_em }))}
          presente={presente}
          comoRetirar={cfg.como_retirar}
          aCada={cfg.a_cada}
          conta={conta}
          restantes={dist.restantes}
        />
      )}
    </div>
  );
}
