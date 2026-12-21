import type { Metadata } from "next";

import ConsentFormGenerator from "@/components/pet/tools/ConsentFormGenerator";
import ToolPage from "@/components/pet/tools/ToolPage";

const PATH = "/pet-grooming/grooming-consent-form";
const URL = `https://simplebookme.com${PATH}`;
const TITLE = "Free Dog Grooming Consent Form & Policy Template | SimpleBookMe";
const DESCRIPTION =
  "Free dog grooming consent form and grooming policy template. Choose the sections (matting, health, behaviour, vaccinations, emergency vet care, cancellations, photos), add your details, then copy it or print it as a PDF.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: "SimpleBookMe", type: "website",
    images: [{ url: "https://simplebookme.com/images/pet/og-client-history.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Dog grooming consent form generator"
      h1="Dog grooming consent form & policy template"
      intro="Make a clear grooming policy and consent form in two minutes: pick the sections you need, add your fees, then copy it or print it as a PDF for clients to sign. Made for mobile groomers and salons."
      cta={{
        title: "Have clients agree to your policy when they book",
        text: "With SimpleBookMe, clients read and accept your grooming policy before booking online, and you can see who agreed to which version. No paper forms to chase.",
      }}
      guide={
        <>
          <h2>Why every groomer needs a consent form</h2>
          <p>
            A written policy sets expectations before the first groom: what happens with matted coats, who pays for a vet if
            something goes wrong, and what late cancellations cost. It protects you, and owners appreciate knowing the rules
            upfront.
          </p>
          <h2>What to include</h2>
          <p>
            Most grooming consent forms cover <strong>matting and shaving</strong>, <strong>health and age</strong>,{" "}
            <strong>behaviour and muzzles</strong>, <strong>fleas and ticks</strong>, <strong>vaccinations</strong>,{" "}
            <strong>emergency veterinary care</strong>, <strong>cancellations and no-shows</strong>, payment, and permission to
            share photos. Mobile groomers add access and parking; salons add pick-up times.
          </p>
          <p>
            Ask new clients to sign it before their first visit, keep a copy, and update it when your fees change.
          </p>
        </>
      }
      faq={[
        {
          q: "What should a dog grooming consent form include?",
          a: "Matting and shaving, health and age risks, behaviour (and when you may stop a groom), fleas and ticks, vaccinations, emergency vet care, cancellations and no-shows, payment and photo permission. This generator includes all of them; switch off what you don't need.",
        },
        {
          q: "Do clients need to sign it every time?",
          a: "Usually once, before the first groom, and again when you change your policy. Keep the signed copy with the client's records.",
        },
        {
          q: "Can I use this form digitally?",
          a: "Yes. Copy the text into your booking system or email. With SimpleBookMe, clients accept your policy as part of booking online, so you don't need paper forms.",
        },
        {
          q: "Is this form legally binding?",
          a: "It's a starting template, not legal advice. Rules differ by province, state and country, so have it checked if you need certainty.",
        },
      ]}
    >
      <ConsentFormGenerator />
    </ToolPage>
  );
}
