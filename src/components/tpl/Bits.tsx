import type { ReactNode } from "react";

// Blocos visuais do design (padrão Open PRO adaptado à marca EVIVA).
// "indigo" nas classes = rampa rosé da marca (ver globals.css).

const GRADIENTE_TITULO =
  "animate-[gradient_6s_linear_infinite] bg-[linear-gradient(to_right,var(--color-gray-200),var(--color-indigo-200),var(--color-gray-50),var(--color-indigo-300),var(--color-gray-200))] bg-[length:200%_auto] bg-clip-text font-nacelle font-semibold text-transparent";

export function H1Grad({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h1 className={`${GRADIENTE_TITULO} pb-5 text-5xl md:text-6xl ${className}`} data-aos="fade-up">
      {children}
    </h1>
  );
}

// H2 sem a animação de gradiente — só o H1 anima (performance)
export function H2Grad({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2
      className={`bg-[linear-gradient(to_right,var(--color-gray-200),var(--color-indigo-200),var(--color-gray-50))] bg-clip-text pb-4 font-nacelle text-3xl font-semibold text-transparent md:text-4xl ${className}`}
    >
      {children}
    </h2>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex items-center gap-3 pb-3 before:h-px before:w-8 before:bg-linear-to-r before:from-transparent before:to-indigo-200/50 after:h-px after:w-8 after:bg-linear-to-l after:from-transparent after:to-indigo-200/50">
      <span className="inline-flex bg-linear-to-r from-indigo-300 to-indigo-100 bg-clip-text text-transparent">
        {children}
      </span>
    </div>
  );
}

export function BotaoPrimario({
  href,
  children,
  className = "",
  externo = false,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  externo?: boolean;
}) {
  return (
    <a
      href={href}
      {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`btn group bg-linear-to-t from-indigo-600 to-indigo-500 bg-[length:100%_100%] bg-[bottom] font-semibold text-white shadow-[inset_0px_1px_0px_0px_--theme(--color-white/.16)] hover:bg-[length:100%_150%] ${className}`}
    >
      <span className="relative inline-flex items-center">
        {children}
        <span className="ml-1 tracking-normal text-white/60 transition-transform group-hover:translate-x-0.5">
          -&gt;
        </span>
      </span>
    </a>
  );
}

export function BotaoSecundario({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={`btn relative border border-gray-700/60 bg-linear-to-b from-gray-800 to-gray-800/60 bg-[length:100%_100%] bg-[bottom] text-gray-300 transition hover:border-gray-600 hover:bg-[length:100%_150%] ${className}`}
    >
      {children}
    </a>
  );
}

// Cartão com spotlight que segue o mouse (usar dentro de <Spotlight>)
export function CartaoSpotlight({ children }: { children: ReactNode }) {
  return (
    <div className="group/card relative h-full overflow-hidden rounded-2xl bg-gray-800 p-px before:pointer-events-none before:absolute before:-left-40 before:-top-40 before:z-10 before:h-80 before:w-80 before:translate-x-[var(--mouse-x)] before:translate-y-[var(--mouse-y)] before:rounded-full before:bg-indigo-500/80 before:opacity-0 before:blur-3xl before:transition-opacity before:duration-500 after:pointer-events-none after:absolute after:-left-48 after:-top-48 after:z-30 after:h-64 after:w-64 after:translate-x-[var(--mouse-x)] after:translate-y-[var(--mouse-y)] after:rounded-full after:bg-indigo-500 after:opacity-0 after:blur-3xl after:transition-opacity after:duration-500 hover:after:opacity-20 group-hover:before:opacity-100">
      <div className="relative z-20 h-full overflow-hidden rounded-[inherit] bg-gray-950 after:absolute after:inset-0 after:bg-linear-to-br after:from-gray-900/50 after:via-gray-800/25 after:to-gray-900/50">
        {children}
      </div>
    </div>
  );
}

export function EtiquetaCartao({ children }: { children: ReactNode }) {
  return (
    <span className="btn-sm relative rounded-full border border-gray-700/40 bg-gray-800/40 px-2.5 py-0.5 text-xs font-normal">
      <span className="bg-linear-to-r from-indigo-300 to-indigo-100 bg-clip-text text-transparent">
        {children}
      </span>
    </span>
  );
}
