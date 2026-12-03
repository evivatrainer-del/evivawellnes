import { PaginaIndicar } from "@/modulos/indicacoes/PaginaIndicar";

// Indique um amigo e ganhe: a página mora no módulo compartilhado
// (src/modulos/indicacoes, vem do academia-modulos). Aqui só a rota.
export const dynamic = "force-dynamic";

export default function IndicarPage() {
  return <PaginaIndicar />;
}
