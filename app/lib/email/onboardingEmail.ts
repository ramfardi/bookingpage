import type { CustomerConfig } from "@/app/lib/customerConfig";
import { INDUSTRIES, formatMonthly } from "@/app/lib/industries";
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
 * Pet grooming sites get the 14-day trial, a full feature list and a
 * grooming checklist; everyone else the general version.
 *
 * The private edit link is only behind the "Edit my website" button,
 * never written out: a long token URL in the body looks like phishing
 * to people and spam filters.
 */

const SITE = "https://simplebookme.com";

/* What a pet grooming site includes. Keep in step with the editor's Pet grooming tools. */
const PET_FEATURES: Rich[] = [
  bold("**Online booking.** Clients pick a service and an open time, and you confirm with one tap from your email."),
  bold("**Smart calendar.** Set how long each service takes and your weekly hours. Booked times are blocked automatically, so no double-bookings."),
  bold("**Automatic emails.** Booking confirmations with a calendar invite, a reminder the day before, and a review request after the visit."),
  bold("**Rebook reminders.** Owners get an email a week before their pet is due for the next groom, with a button to book again."),
  bold("**Instant price estimate.** Owners choose size, coat and add-ons to see a price before they book."),
  bold("**Client profiles.** Each client's pets, notes (breed, temperament, allergies, preferred cut) and full visit history, private to you."),
  bold("**Deposits (optional).** Ask for a deposit with your own Stripe, Square or PayPal link to cut no-shows."),
  bold("**Mobile grooming (optional).** Clients enter their address, see your travel fee, and your calendar leaves room for the drive."),
  bold("**Route map (with mobile grooming).** See the day's appointments on a map with 🐶 and 🐱 pins, and get a \"time to leave\" email before each mobile visit."),
  bold("**Gallery.** Show off your work with photos and before-and-after sliders."),
  bold("**Easy cancellations.** Cancel an appointment from your confirmation email and the time opens up again."),
];

export function onboardingEmail(info: {
  customer: CustomerConfig;
  publicUrl: string;
  editUrl: string;
}) {
  const { customer, publicUrl, editUrl } = info;
  const business = customer.businessName?.trim() || "your business";
  const pet = isPetSite(customer);
  const plan = INDUSTRIES["pet-grooming"].plan;

  const e = new EmailBuilder(
    { ...SIMPLEBOOKME_THEME, accent: pet ? ACCENTS.pet : ACCENTS.default },
    pet
      ? `${business} can take bookings now. Your ${plan.trialDays}-day free trial has started.`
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
  e.small(
    "The Edit my website button is your private way into the editor. Keep this email and don't forward it. Share only your website with clients."
  );

  if (pet) {
    e.callout(
      bold(
        `You have **${plan.trialDays} days free** to try every feature, no card needed. After your trial it's just **${formatMonthly(plan)}/month** to keep your page taking bookings.`
      ),
      "success",
      `Your ${plan.trialDays}-day free trial has started`
    );

    e.subheading("Everything included");
    e.steps(PET_FEATURES);
    e.small("Optional features are off until you turn them on in the editor under Pet grooming tools.");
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
      ? `${business} is ready for bookings – your ${plan.trialDays}-day free trial has started`
      : `Your booking website is live – ${business}`,
    ...e.build({
      footer: [
        "You're receiving this because you created a booking website on SimpleBookMe.",
        { html: `SimpleBookMe · <a href="${SITE}" style="color:#9ca3af;">simplebookme.com</a>`, text: `SimpleBookMe · ${SITE}` },
      ],
    }),
  };
}
