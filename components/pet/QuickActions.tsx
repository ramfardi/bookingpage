"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { FaPhoneAlt, FaCommentDots, FaClock } from "react-icons/fa";
import { useSiteBase } from "@/app/lib/useSiteBase";
import { hasWeeklySchedule, toMinutes } from "@/app/lib/bookingSlots";
import type { CustomerConfig, ScheduleDay } from "@/app/lib/customerConfig";
import { clientLanguage, clockText, pick, weekdayShort } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";
import { callingCodeFor, whatsappLink } from "@/app/lib/phone";

/*
 * Pet grooming homepage, under the About row: Call (tap to call), Message
 * (opens the "Ask the groomer" box, or a text / WhatsApp chat; with the price
 * estimate on, a "Get an estimate" link sits beside it) and Hours (open or closed right now, from
 * the weekly schedule, in the business's time zone). Each tile only shows
 * when it has something to show.
 */

const DAYS: ScheduleDay[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];


/* Weekday and minutes since midnight, now, in the business's time zone. */
function nowIn(timeZone?: string): { day: number; min: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      ...(timeZone ? { timeZone } : {}),
    }).formatToParts(new Date());
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    const day = DAYS.indexOf(get("weekday") as ScheduleDay);
    if (day >= 0) return { day, min: Number(get("hour")) * 60 + Number(get("minute")) };
  } catch {
    /* unknown time zone: fall through to the browser's clock */
  }
  const d = new Date();
  return { day: (d.getDay() + 6) % 7, min: d.getHours() * 60 + d.getMinutes() };
}

/* "Open now · until 5 PM" or "Closed · opens Tue 9 AM", or null without a schedule. */
export function openStatus(customer: CustomerConfig): { open: boolean; text: string } | null {
  const schedule = customer.schedule;
  if (!hasWeeklySchedule(schedule)) return null;
  const step = schedule.intervalMinutes > 0 ? schedule.intervalMinutes : 30;
  const blocks = (d: number) =>
    [...new Set((schedule.days[DAYS[d]] ?? []).map(toMinutes))].filter(Number.isFinite).sort((a, b) => a - b);
  const { day, min } = nowIn(customer.timeZone?.trim() || undefined);
  const lang = clientLanguage(customer);
  const tx = pick(home, lang);
  const clock = (m: number) => clockText(m, lang);

  const today = blocks(day);
  if (today.some((s) => min >= s && min < s + step)) {
    // Open: find where this run of back-to-back blocks ends.
    let end = today.find((s) => min >= s && min < s + step)! + step;
    while (today.includes(end)) end += step;
    return { open: true, text: tx.openUntil(clock(end)) };
  }
  const later = today.find((s) => s > min);
  if (later !== undefined) return { open: false, text: tx.closedOpens(clock(later)) };
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const first = blocks(d)[0];
    if (first !== undefined) return { open: false, text: tx.closedOpens(`${i === 1 ? tx.tomorrow : weekdayShort(d, lang)} ${clock(first)}`) };
  }
  return { open: false, text: tx.closed };
}

function Tile({ icon, title, children, tint }: { icon: ReactNode; title: ReactNode; children?: ReactNode; tint: string }) {
  return (
    <div className="flex h-full items-center gap-4 rounded-3xl border bg-white p-5 shadow-sm transition hover:shadow-md">
      <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg ${tint}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-lg font-bold text-gray-900">{title}</div>
        {children && <div className="mt-0.5 text-sm text-gray-600">{children}</div>}
      </div>
    </div>
  );
}

export default function QuickActions({
  customer,
  onMessage,
  onEstimate,
}: {
  customer: CustomerConfig;
  onMessage?: () => void; // "Ask the groomer" box is on
  onEstimate?: () => void; // price estimate is on
}) {
  const base = useSiteBase();
  const tx = pick(home, customer);
  const phone = customer.contact?.phone?.trim() ?? "";
  const whatsapp = customer.contact?.whatsapp === true;
  const dial = phone.replace(/[^\d+]/g, "");

  // Open / closed depends on the time now: worked out in the browser only,
  // and refreshed every minute.
  const [status, setStatus] = useState<ReturnType<typeof openStatus>>(null);
  const hasHours = hasWeeklySchedule(customer.schedule);
  useEffect(() => {
    const update = () => setStatus(openStatus(customer));
    update();
    const t = setInterval(update, 60_000);
    return () => clearInterval(t);
  }, [customer]);

  // Message: the "Ask the groomer" box, or a text message to the groomer's
  // phone. With neither, the tile is just "Get an estimate" (if it's on).
  const canMessage = Boolean(onMessage || dial || onEstimate);
  const estimateOnly = !onMessage && !dial;
  if (!dial && !canMessage && !hasHours) return null;

  const tiles = [dial, canMessage, hasHours].filter(Boolean).length;
  const cols = tiles === 3 ? "md:grid-cols-3" : tiles === 2 ? "sm:grid-cols-2" : "";

  return (
    <section className="px-5 py-10 sm:px-6 sm:py-12">
      <div className={`mx-auto grid max-w-6xl gap-4 ${cols} ${tiles === 1 ? "max-w-md" : tiles === 2 ? "max-w-3xl" : ""}`}>
        {dial && (
          <a href={`tel:${dial}`} aria-label={tx.callAria(phone)} className="block">
            <Tile icon={<FaPhoneAlt />} title={tx.call} tint="bg-emerald-50 text-emerald-600">
              <bdi dir="ltr" className="font-medium text-emerald-700">{phone}</bdi>
            </Tile>
          </a>
        )}

        {canMessage && (
          <div className="flex h-full items-center gap-4 rounded-3xl border bg-white p-5 shadow-sm transition hover:shadow-md">
            {onMessage ? (
              <button type="button" onClick={onMessage} className="flex min-w-0 flex-1 items-center gap-4 text-start">
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-lg text-indigo-600">
                  <FaCommentDots />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-bold text-gray-900">{tx.message}</span>
                  <span className="mt-0.5 block text-sm text-gray-600">{tx.askGroomerQuestion}</span>
                </span>
              </button>
            ) : estimateOnly ? (
              <button type="button" onClick={onEstimate} className="flex min-w-0 flex-1 items-center gap-4 text-start">
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-lg text-indigo-600">
                  <FaCommentDots />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-bold text-gray-900">{tx.getEstimate}</span>
                  <span className="mt-0.5 block text-sm text-gray-600">{tx.seePriceForPet}</span>
                </span>
              </button>
            ) : (
              <a
                href={whatsapp ? whatsappLink(phone, "", callingCodeFor(customer.timeZone)) : `sms:${dial}`}
                {...(whatsapp ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex min-w-0 flex-1 items-center gap-4"
              >
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-lg text-indigo-600">
                  <FaCommentDots />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-bold text-gray-900">{tx.message}</span>
                  <span className="mt-0.5 block text-sm text-gray-600">{whatsapp ? tx.sendWhatsApp : tx.sendText}</span>
                </span>
              </a>
            )}
            {onEstimate && !estimateOnly && (
              <button
                type="button"
                onClick={onEstimate}
                className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                {tx.getEstimate}
              </button>
            )}
          </div>
        )}

        {hasHours && (
          <Link href={`${base}/schedule`} className="block">
            <Tile
              icon={<FaClock />}
              tint={status?.open ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}
              title={tx.hours}
            >
              <span className={`font-semibold ${status?.open ? "text-emerald-700" : "text-amber-700"}`}>
                {status ? status.text : tx.seeHours}
              </span>
            </Tile>
          </Link>
        )}
      </div>
    </section>
  );
}
