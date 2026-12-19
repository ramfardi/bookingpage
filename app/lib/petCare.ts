/*
 * Pet care details the groomer keeps on the pet card (Clients): groom
 * difficulty, usual groom time and known health issues. Shown as badges on
 * the pet's next appointments (Upcoming, Route, client profile) and in the
 * new booking request email. Pure, safe in the browser.
 */

export type PetDifficulty = "easy" | "medium" | "hard";

export type PetCare = {
  difficulty: PetDifficulty | null;
  groomMinutes: number | null;
  healthIssues: boolean;
  healthNotes: string | null;
};

export const DIFFICULTY_LABEL: Record<PetDifficulty, string> = { easy: "Easy groom", medium: "Medium groom", hard: "Hard groom" };
export const DIFFICULTY_DOT: Record<PetDifficulty, string> = { easy: "🟢", medium: "🟡", hard: "🔴" };

/* From a client_pets row; null when the groomer hasn't set anything. */
export function petCareFrom(row: Record<string, unknown> | null | undefined): PetCare | null {
  if (!row) return null;
  const d = row.difficulty;
  const difficulty = d === "easy" || d === "medium" || d === "hard" ? d : null;
  const m = Number(row.groom_minutes);
  const groomMinutes = row.groom_minutes != null && Number.isFinite(m) && m > 0 ? Math.round(m) : null;
  const healthIssues = row.health_issues === true;
  const notes = typeof row.health_notes === "string" ? row.health_notes.trim() : "";
  if (!difficulty && !groomMinutes && !healthIssues) return null;
  return { difficulty, groomMinutes, healthIssues, healthNotes: healthIssues && notes ? notes : null };
}

/* 105 -> "1 h 45 min" */
export function groomTimeText(minutes: number) {
  const h = Math.floor(minutes / 60);
  const r = minutes % 60;
  return [h ? `${h} h` : "", r ? `${r} min` : ""].filter(Boolean).join(" ");
}

/* Plain lines for emails: "🔴 Hard groom · usually 1 h 45 min", "🩺 Health: ..." */
export function petCareLines(care: PetCare): string[] {
  const first = [
    care.difficulty ? `${DIFFICULTY_DOT[care.difficulty]} ${DIFFICULTY_LABEL[care.difficulty]}` : "",
    care.groomMinutes ? `usually ${groomTimeText(care.groomMinutes)}` : "",
  ].filter(Boolean);
  return [
    first.join(" · "),
    care.healthIssues ? `🩺 Known health issues${care.healthNotes ? `: ${care.healthNotes}` : ""}` : "",
  ].filter(Boolean);
}
