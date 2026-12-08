import Link from "next/link";
import type { User } from "@/lib/db";
import { planoPorId, whatsappLu } from "@/lib/investimento";

// Tela das áreas que exigem plano, para quem está no gratuito.
export function Bloqueado({ user, area }: { user: User; area: string }) {
  const pedido = planoPorId(user.plano_escolhido);
  return (
    <div className="flex flex-col gap-4 pt-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">{area}</p>
      <h1 className="display text-4xl text-white">Liberado com um plano</h1>
      <p className="text-sm text-indigo-200/75">
        No plano gratuito você cuida da sua árvore todos os dias. Treinos, comunidade e o resto do Clube abrem quando o seu plano é liberado.
      </p>
      {pedido ? (
        <div className="rounded-2xl border border-line bg-panel p-4">
          <p className="text-sm text-neutral-300">
            Você escolheu o <span className="font-semibold text-gray-100">{pedido.nome}</span>. Assim que o pagamento for confirmado, a Lu libera o seu acesso.
          </p>
          <a
            href={whatsappLu(`Oi, Lu! Escolhi o ${pedido.nome} no Clube EVIVA e quero liberar meu acesso.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brand mt-3 w-full"
          >
            Falar com a Lu no WhatsApp
          </a>
        </div>
      ) : (
        <Link href="/clube/app/investimento" className="btn-brand w-full">
          Ver os planos -&gt;
        </Link>
      )}
      <Link href="/clube/app" className="btn-ghost w-full">
        Voltar para o meu dia
      </Link>
    </div>
  );
}
