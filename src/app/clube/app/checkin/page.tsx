import { CheckinForm } from "@/components/clube/CheckinForm";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";
import { usuarioAtual } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function CheckinPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Registrar treino" />;
  return (
    <div>
      <h1 className="display text-3xl text-white">Registrar o treino</h1>
      <p className="mt-2 mb-6 text-neutral-400">
        Treinou, registrou, pontuou. Um registro por dia: aqui o jogo é constância.
      </p>
      <CheckinForm />
    </div>
  );
}
