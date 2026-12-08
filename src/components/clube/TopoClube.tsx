import Link from "next/link";
import Image from "next/image";

// Logo + "Clube EVIVA" das telas de fora do Clube (entrar, senha)
export function TopoClube() {
  return (
    <Link href="/" className="mb-8 flex items-center gap-3">
      <Image src="/logo.png" alt="EVIVA" width={600} height={212} className="h-9 w-auto" />
      <span className="display text-xl text-white">
        Clube <span className="text-brand">EVIVA</span>
      </span>
    </Link>
  );
}
