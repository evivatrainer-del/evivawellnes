import { classificacao, regraEmTexto, type Desafio } from "@/lib/desafios";

// Card do desafio para aluna: prêmio, regra e quanto falta para ganhar.
export async function CardDesafio({ desafio, userId, hoje }: { desafio: Desafio | null; userId: string; hoje: string }) {
  if (!desafio) return null;
  const tabela = await classificacao(desafio);
  const eu = tabela.find((c) => c.user_id === userId);
  const pos = eu ? tabela.indexOf(eu) + 1 : null;
  const dias = eu?.dias ?? 0;
  const fim = desafio.fim.slice(0, 10);
  const restam = Math.max(0, Math.round((Date.parse(`${fim}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86400000));
  const meta = desafio.regra === "meta" ? desafio.meta_dias ?? 0 : 0;
  const frac = meta ? Math.min(1, dias / meta) : 0;
  return (
    <section className="rounded-2xl border border-indigo-400/40 bg-gradient-to-br from-indigo-500/15 to-transparent p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Desafio · faltam {restam} dias</p>
      <p className="mt-1 font-nacelle text-2xl font-semibold text-gray-100">{desafio.nome}</p>
      {desafio.premio && (
        <p className="mt-1 text-sm text-gray-200">
          <span className="text-indigo-200">Prêmio:</span> {desafio.premio}
        </p>
      )}
      <p className="mt-0.5 text-xs text-neutral-400">{regraEmTexto(desafio)}</p>
      {desafio.regra === "meta" && meta > 0 && (
        <div className="mt-3">
          <div className="h-2.5 overflow-hidden rounded-full bg-gray-800">
            <div className="h-full rounded-full bg-gradient-to-r from-[#7caa8b] to-[#c992a4]" style={{ width: `${frac * 100}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-gray-300">
            {dias >= meta ? "Meta batida! O prêmio é seu." : `${dias} de ${meta} dias cuidados · faltam ${meta - dias}`}
          </p>
        </div>
      )}
      {desafio.regra === "ranking" && (
        <p className="mt-2 text-xs text-gray-300">
          {pos ? `Você está em ${pos}º, com ${dias} dias cuidados.` : "Cuide da sua árvore hoje para entrar no ranking."}
          {pos && desafio.top_n && pos <= desafio.top_n ? " Hoje, você está no prêmio!" : ""}
        </p>
      )}
    </section>
  );
}
