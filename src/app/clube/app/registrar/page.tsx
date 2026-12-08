import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { hojeBrt } from "@/lib/jornada";
import { RegistrarTreino } from "@/components/clube/RegistrarTreino";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";

export const dynamic = "force-dynamic";

export default async function RegistrarPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Registrar treino" />;
  return (
    <div>
      <Link href="/clube/app/treinos" className="text-sm text-neutral-500">&larr; Meus treinos</Link>
      <h1 className="display mt-2 text-4xl text-white">Registrar treino</h1>
      <p className="mt-1 mb-5 text-sm text-neutral-400">Treinou por conta? Corrida, bike, trilha, aula: registre aqui e compartilhe.</p>
      <RegistrarTreino hoje={hojeBrt()} />
    </div>
  );
}
