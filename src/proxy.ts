import { NextResponse, type NextRequest } from "next/server";

// Interruptor de lançamento do Clube: enquanto CLUBE_ATIVO != 1, as rotas
// do Clube redirecionam para página "em breve".
export function proxy(req: NextRequest) {
  if (process.env.CLUBE_ATIVO === "1") return NextResponse.next();
  return NextResponse.redirect(new URL("/em-breve", req.url));
}

export const config = {
  matcher: ["/clube/:path*"],
};
