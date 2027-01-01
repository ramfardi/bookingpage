/*
 * Pet grooming setup: the site score as a dog that smiles more as the site
 * gets better (public/images/setup/dog-smile-1..4.webp, all square and
 * framed the same). All four are stacked and cross-fade, so switching never
 * flickers. The score stays readable as a small badge.
 */
export const smileLevel = (score: number) => (score >= 85 ? 4 : score >= 65 ? 3 : score >= 40 ? 2 : 1);

export default function SmileMeter({ score, label, className = "h-28 w-28 rounded-2xl", badge = true }: { score: number; label?: string; className?: string; badge?: boolean }) {
  const level = smileLevel(score);
  return (
    <div className={`relative shrink-0 overflow-hidden bg-[#221f1b] ${className}`} role="img" aria-label={`${label ?? "Score"}: ${score}`}>
      {[1, 2, 3, 4].map((n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={n}
          src={`/images/setup/dog-smile-${n}.webp`}
          alt=""
          width={240}
          height={240}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${n === level ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      {badge && <span className="absolute bottom-1 left-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-gray-900 shadow-sm">{score}</span>}
    </div>
  );
}
