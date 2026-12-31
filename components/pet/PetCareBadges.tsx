import { useT } from "@/components/OwnerLanguage";
import { DIFFICULTY_LABEL, groomTimeText, type PetCare } from "@/app/lib/petCare";

/*
 * Pet card details on an appointment: difficulty (colour coded), usual
 * groom time and a health warning with the groomer's note.
 */

const DIFFICULTY_CLASS = {
  easy: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  medium: "bg-amber-100 text-amber-800 ring-amber-200",
  hard: "bg-red-100 text-red-800 ring-red-200",
} as const;

const DOT = { easy: "bg-emerald-500", medium: "bg-amber-400", hard: "bg-red-500" } as const;

export default function PetCareBadges({ care, compact = false }: { care?: PetCare | null; compact?: boolean }) {
  const t = useT();
  if (!care) return null;
  const size = compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs";
  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {care.difficulty && (
          <span className={`inline-flex items-center gap-1 rounded-full font-semibold ring-1 ${size} ${DIFFICULTY_CLASS[care.difficulty]}`}>
            <span className={`h-2 w-2 rounded-sm ${DOT[care.difficulty]}`} aria-hidden="true" />
            {t(DIFFICULTY_LABEL[care.difficulty])}
          </span>
        )}
        {care.groomMinutes && (
          <span className={`inline-flex items-center rounded-full bg-gray-100 font-medium text-gray-700 ring-1 ring-gray-200 ${size}`}>
            ⏱ {t("usually")} {groomTimeText(care.groomMinutes)}
          </span>
        )}
        {care.healthIssues && (
          <span className={`inline-flex items-center rounded-full bg-red-600 font-semibold text-white ${size}`}>{t("🩺 Health issues")}</span>
        )}
      </div>
      {care.healthIssues && care.healthNotes && !compact && (
        <p className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-800">🩺 {care.healthNotes}</p>
      )}
    </div>
  );
}
