import type { CustomerConfig } from "@/app/lib/customerConfig";
import { PET_PLANS, FREE_BOOKINGS, TRIAL_DAYS, formatPlanPrice, proPlusOffered } from "@/app/lib/petPlans";
import { businessInCanada } from "@/app/lib/canada";
import { proplusRequestUrl } from "@/app/lib/proplusRequest";
import { STAFF_PRICE, STAFF_REPLY_PRICE } from "@/app/lib/staff";
import {
  EmailBuilder,
  SIMPLEBOOKME_THEME,
  ACCENTS,
  bold,
  isPetSite,
  join,
  link,
  type Rich,
} from "./template";

/*
 * "Your website is live" email sent once, right after setup.
 * Pet grooming sites get the free start (first 100 bookings, up to 90 days), a full feature list and a
 * grooming checklist; everyone else the general version.
 *
 * The private edit link is only behind the "Edit my website" button,
 * never written out: a long token URL in the body looks like phishing
 * to people and spam filters.
 */

const SITE = "https://simplebookme.com";

/* Plan links in emails: start Stripe Checkout for this site (app/api/billing/checkout). */
/* team (Pro Plus): "forward" = groomer seats at $5 (replies forwarded), "reply" = $8 (groomers can reply). */
export const planCheckoutUrl = (siteId: string, plan: "basic" | "pro" | "proplus", team?: "forward" | "reply") =>
  `${SITE}/api/billing/checkout?site=${encodeURIComponent(siteId)}&plan=${plan}${plan === "proplus" && team ? `&team=${team}` : ""}`;

export function onboardingEmail(info: {
  customer: CustomerConfig;
  publicUrl: string;
  editUrl: string;
}) {
  const { customer, publicUrl, editUrl } = info;
  const business = customer.businessName?.trim() || "your business";
  const pet = isPetSite(customer);
  const basic = PET_PLANS.basic;
  const pro = PET_PLANS.pro;

  const e = new EmailBuilder(
    { ...SIMPLEBOOKME_THEME, accent: pet ? ACCENTS.pet : ACCENTS.default },
    pet
      ? `${business} can take bookings now. Your first ${FREE_BOOKINGS} grooms are free, with every Pro feature.`
      : `${business} can take bookings now. Here's how to get your first booking.`
  );

  e.heading(pet ? `${business} is ready for bookings` : `Your booking website is live`);
  e.paragraph(
    pet
      ? bold(`Congratulations! Your grooming booking page for **${business}** is live. Pet owners can now see your services, pick a time and book you directly.`)
      : bold(`Congratulations! The booking website for **${business}** is live. Customers can now see your services, pick a time and send you booking requests.`)
  );
  e.buttons([
    { label: "View my website", href: publicUrl },
    { label: "Edit my website", href: editUrl },
  ]);
  // The edit link is the key to the editor: never shared.
  e.callout(
    bold(
      `The **Edit my website** button is your private key to your editor: anyone with it can change your website and see your bookings. **Don't share it or forward this email**${pet ? ", not even with your groomers (they get their own My day link)" : ""}. Share only your website with ${pet ? "clients" : "customers"}.`
    ),
    "warning",
    "Keep your edit link private"
  );

  // Editor on the phone's home screen, like an app (the private link stays in the saved address).
  e.subheading("Put your editor on your phone's home screen");
  e.paragraph("Open your editor with one tap, like an app. Do this on your phone:");
  e.paragraph(bold("**iPhone (Safari)**"));
  e.steps([
    bold("First, tap the **Edit my website** button above. Your editor opens."),
    bold("If it opened inside your email app, tap the **Safari** (compass) icon or **Open in Safari**."),
    bold("Tap the **Share** button (the square with an arrow, at the bottom or top of the screen)."),
    bold("Scroll down and tap **Add to Home Screen**, then **Add**."),
  ]);
  e.paragraph(bold("**Android (Chrome)**"));
  e.steps([
    bold("First, tap the **Edit my website** button above. Your editor opens."),
    bold("If it opened inside your email app, tap **⋮** and **Open in Chrome**."),
    bold("Tap the **⋮** menu at the top right."),
    bold("Tap **Add to Home screen** (or **Install app**), then **Add**."),
  ]);
  e.small(
    "When we add something new, tap ↻ Refresh in your editor to get the latest version. The home-screen icon is private too: it opens your editor without asking for a password, so keep your phone locked."
  );

  if (pet) {
    e.callout(
      bold(
        `Your **first ${FREE_BOOKINGS} bookings are free** with every Pro feature, for up to ${TRIAL_DAYS} days, no card needed. Choose a plan anytime to keep taking bookings after that: **Basic ${formatPlanPrice(basic)}/month** or **Pro ${formatPlanPrice(pro)}/month** (USD or CAD, plus tax). Cancel anytime.`
      ),
      "success",
      `Your first ${FREE_BOOKINGS} grooms are free`
    );
    e.buttons([
      { label: `Choose Pro · ${formatPlanPrice(pro)}/mo`, href: planCheckoutUrl(customer.siteId, "pro") },
      { label: `Choose Basic · ${formatPlanPrice(basic)}/mo`, href: planCheckoutUrl(customer.siteId, "basic") },
    ]);
    e.small(`See everything each plan includes: ${SITE}/pet-grooming/pricing`);

    // Pro Plus is Canada only (app/lib/canada.ts) and switched on by hand (/admin/plans).
    if (proPlusOffered() && businessInCanada(customer)) {
      const plus = PET_PLANS.proplus;
      e.callout(
        bold(
          `**Pro Plus · ${formatPlanPrice(plus)}/month** adds automatic text reminders and two-way texts with your clients (businesses in Canada). Have groomers? Clients' text replies can go to the groomer they booked: **$${STAFF_PRICE}/month per groomer** (forwarded to their phone, they call or text back) or **$${STAFF_REPLY_PRICE}/month per groomer** (they reply right from their phone). Tap an option and we'll switch it on for you, free during your free start.`
        ),
        "info",
        "Want text reminders? Ask for Pro Plus"
      );
      e.buttons([
        { label: "Ask for Pro Plus (just me)", href: proplusRequestUrl(customer.siteId, null) },
        { label: `Pro Plus + groomers at $${STAFF_PRICE}`, href: proplusRequestUrl(customer.siteId, "forward") },
        { label: `Pro Plus + groomers at $${STAFF_REPLY_PRICE}`, href: proplusRequestUrl(customer.siteId, "reply") },
      ]);
    }
    e.small("Mobile grooming is on for your site. Set where you drive from, your travel fee and your zone days in the editor under Pet grooming tools → Mobile services. Have a salon instead? Just untick \"I travel to clients\".");
    e.small("No plan when your free bookings run out? Your website stays online, and online booking pauses until you choose one. Optional tools such as deposits and mobile grooming are off until you turn them on in the editor.");
  }

  e.subheading(pet ? "Get your first groom booked" : "Get your first booking");

  const steps: Rich[] = pet
    ? [
        bold("**Check your services and times.** In the editor, set a price and how long each service takes (a full groom might be 2 hours), and your weekly hours."),
        bold("**Pick your extras.** Turn on deposits or mobile grooming if you use them, and adjust your rebook reminder interval."),
        join(
          bold("**Share your link everywhere.** "),
          "Add it to your Instagram bio, your van, your Facebook page and your Google Business Profile (",
          link("free guide", `${SITE}/guide/google-business`),
          ")."
        ),
        bold("**Do a test booking** with a different email address, then confirm it from the email you receive."),
      ]
    : [
        bold("**Check your services, prices and hours** in the editor. Set how long each service takes so booked times are blocked correctly."),
        bold("**Do a test booking** with a different email address, then confirm it from the email you receive."),
        join(
          bold("**Share your link.** "),
          "Add it to your Instagram bio, Facebook page and Google Business Profile (",
          link("free guide", `${SITE}/guide/google-business`),
          ")."
        ),
        bold("**Collect reviews.** Add your Google review link in the editor and clients get a review request after each appointment."),
      ];
  e.steps(steps);

  e.callout(
    join(
      "Booking requests come from ",
      bold("**booking@simplebookme.com**"),
      ". Add it to your contacts so they always reach your inbox. If one lands in Spam, mark it as Not spam."
    ),
    "info",
    "Make sure you see every booking"
  );

  e.paragraph(
    join(
      "Questions? Just reply to this email or write to ",
      link("support@simplebookme.com", "mailto:support@simplebookme.com"),
      ". We read every message."
    )
  );
  e.paragraph("Welcome aboard,\nThe SimpleBookMe team");

  return {
    subject: pet
      ? `${business} is ready for bookings – your first ${FREE_BOOKINGS} grooms are free`
      : `Your booking website is live – ${business}`,
    ...e.build({
      footer: [
        "You're receiving this because you created a booking website on SimpleBookMe.",
        { html: `SimpleBookMe · <a href="${SITE}" style="color:#9ca3af;">simplebookme.com</a>`, text: `SimpleBookMe · ${SITE}` },
      ],
    }),
  };
}
