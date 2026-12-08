// "Esqueci minha senha" por email (08/12/2026). Grátis: sai pelo Gmail da
// EVIVA (SMTP com senha de app), sem serviço pago e sem tabela nova.
//
// - O link leva um token assinado com chave PRÓPRIA (AUTH_SECRET + ":senha"),
//   então ele nunca serve como sessão, e vice-versa.
// - Vale 1 hora e é de uso único: carrega uma "digital" do hash da senha
//   atual; trocou a senha, todo link antigo morre.
// - A resposta é sempre a mesma, exista ou não a conta (ninguém descobre
//   quem é aluna digitando emails).
// - Sem GMAIL_USER / GMAIL_APP_PASSWORD no ambiente, `emailLigado()` é falso
//   e a página oferece o WhatsApp da Lu no lugar.

import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import nodemailer from "nodemailer";
import { STUDIO } from "@/lib/config";

const VALIDADE = "1h";
const chave = () => {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET não definido");
  return new TextEncoder().encode(`${s}:senha`);
};
export const digitalDaSenha = (senhaHash: string) => createHash("sha256").update(senhaHash).digest("hex").slice(0, 16);

export const emailLigado = () => !!process.env.GMAIL_USER && !!process.env.GMAIL_APP_PASSWORD;

export async function gerarToken(userId: string, senhaHash: string): Promise<string> {
  return new SignJWT({ sub: userId, d: digitalDaSenha(senhaHash) }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(VALIDADE).sign(chave());
}

// devolve o id da usuária se o token vale para a senha atual dela
export async function lerToken(token: string, senhaHashAtual: (id: string) => Promise<string | null>): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: ["HS256"] });
    const id = typeof payload.sub === "string" ? payload.sub : null;
    if (!id) return null;
    const hash = await senhaHashAtual(id);
    return hash && payload.d === digitalDaSenha(hash) ? id : null;
  } catch {
    return null;
  }
}

// trava simples contra encher a caixa de alguém: 1 email a cada 2 min por
// endereço (por instância da função; o Gmail ainda limita 500/dia)
const ultimoEnvio = new Map<string, number>();
export function podeEnviar(email: string, agora = Date.now()): boolean {
  const t = ultimoEnvio.get(email);
  if (t && agora - t < 120_000) return false;
  ultimoEnvio.set(email, agora);
  return true;
}

const limpo = (s: string) => s.replace(/[<>&"]/g, "");

export function textoDoEmail(nome: string, link: string): { assunto: string; texto: string; html: string } {
  const primeiro = nome.split(" ")[0] || "";
  const assunto = "Clube EVIVA: crie uma senha nova";
  const texto = [
    `Oi${primeiro ? `, ${primeiro}` : ""}!`,
    "",
    "Recebemos um pedido para trocar a senha do seu acesso ao Clube EVIVA.",
    "Toque no link abaixo e escolha a senha nova (ele vale por 1 hora):",
    "",
    link,
    "",
    "Se não foi você, pode ignorar este email: sua senha continua a mesma.",
    "",
    "Lu e Karla · EVIVA Wellness",
  ].join("\n");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#261c24">
  <p style="font-size:16px">Oi${primeiro ? `, ${limpo(primeiro)}` : ""}!</p>
  <p style="font-size:15px;line-height:1.5">Recebemos um pedido para trocar a senha do seu acesso ao <b>Clube EVIVA</b>. Toque no botão e escolha a senha nova. O link vale por 1 hora.</p>
  <p style="margin:28px 0"><a href="${link}" style="background:#845b69;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:10px;display:inline-block">Criar senha nova</a></p>
  <p style="font-size:13px;color:#6b5a64;line-height:1.5">Se o botão não abrir, copie este endereço no navegador:<br><span style="word-break:break-all">${link}</span></p>
  <p style="font-size:13px;color:#6b5a64">Se não foi você, pode ignorar este email: sua senha continua a mesma.</p>
  <p style="font-size:13px;color:#6b5a64">Lu e Karla · EVIVA Wellness</p>
</div>`;
  return { assunto, texto, html };
}

export async function enviarEmailRecuperacao(para: string, nome: string, token: string): Promise<boolean> {
  if (!emailLigado()) return false;
  const link = `${STUDIO.url}/clube/redefinir?t=${encodeURIComponent(token)}`;
  const { assunto, texto, html } = textoDoEmail(nome, link);
  const transporte = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });
  try {
    await transporte.sendMail({ from: `"EVIVA Wellness" <${process.env.GMAIL_USER}>`, to: para, subject: assunto, text: texto, html });
    return true;
  } catch (e) {
    console.error("[recuperar-senha] envio falhou:", e instanceof Error ? e.message : e);
    return false;
  }
}
