import { CheckinForm } from "@/components/clube/CheckinForm";

export default function CheckinPage() {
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
