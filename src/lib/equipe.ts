import { ADMIN_EMAILS } from "./config";
import type { User } from "./db";

// Equipe EVIVA = admin (lista de e-mails) ou coach (users.coach).
export const ehEquipe = (u: User | null | undefined) =>
  !!u && (ADMIN_EMAILS.includes(u.email) || (u as { coach?: boolean }).coach === true);
