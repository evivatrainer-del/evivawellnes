// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Grade de EXEMPLO só para os testes do módulo (nenhuma academia real).
import type { SemanaTurmas, TurmaGrade } from "./grade";

const MANHA = ["06:00", "07:00", "08:00", "09:00", "12:15"];
const t = (modalidade: string, horas: string[]): TurmaGrade[] => horas.map((horario) => ({ modalidade, horario }));
const CROSS = [...MANHA, "16:00", "17:00", "18:15", "19:30"];
export const SEMANA_EXEMPLO: SemanaTurmas = {
  "1": t("Cross", CROSS),
  "2": [...t("HYROX", [...MANHA, "17:00", "18:15", "19:30"]), ...t("Kids", ["16:00"])],
  "3": t("Cross", CROSS),
  "4": [...t("HYROX", [...MANHA, "17:00", "18:15", "19:30"]), ...t("Kids", ["16:00"])],
  "5": t("Cross", [...MANHA, "16:00", "17:15", "18:30"]),
  "6": t("HYROX", ["08:00", "09:30"]),
};
