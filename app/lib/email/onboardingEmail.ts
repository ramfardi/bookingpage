import type { CustomerConfig } from "@/app/lib/customerConfig";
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
 * Pet grooming sites get a grooming checklist; everyone else the
 * general one.
 */

const SITE = "https://simplebookme.com";

export function onboardingEmail(info: {
  customer: CustomerConfig;
  publicUrl: string;
  editUrl: string;
}) {
  const { customer, publicUrl, editUrl } = info;
  const business = customer.businessName?.trim() || "your business";
  const pet = isPetSite(customer);

  const e = new EmailBuilder(
    { ...SIMPLEBOOKME_THEME, accent: pet ? ACCENTS.pet : ACCENTS.default },
    pet
      ? `${business} can take bookings now. Here's how to get your first groom booked.`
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

  e.details([
    ["Your website", publicUrl],
    ["Private edit link", editUrl],
  ]);
  e.callout(
    "Keep the edit link to yourself: anyone with it can change your website. Share only your website link with customers.",
    "warning",
    "Keep your edit link private"
  );

  e.subheading(pet ? "Get your first groom booked" : "Get your first booking");

  const steps: Rich[] = pet
    ? [
        bold("**Check your services and times.** In the editor, set a price and how long each service takes (a full groom might be 2 hours). Booked times are blocked automatically."),
        bold("**Rebook reminders are on.** After you confirm an appointment, the owner gets an email a week before their pet is due again. You can change the interval anytime."),
        bold("**Try your price estimate.** Owners pick size, coat and add-ons to see a price. Adjust your prices in the editor."),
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
      ? `${business} is ready for bookings – your next steps`
      : `Your booking website is live – ${business}`,
    ...e.build({
      footer: [
        "You're receiving this because you created a booking website on SimpleBookMe.",
        { html: `SimpleBookMe · <a href="${SITE}" style="color:#9ca3af;">simplebookme.com</a>`, text: `SimpleBookMe · ${SITE}` },
      ],
    }),
  };
}
