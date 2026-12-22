"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import {
  getCustomerConfigFromHost,
  SALES_CONFIG,
} from "@/app/lib/getCustomer";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import type { LandingConfig } from "@/app/lib/landingConfig";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Instagram,
  CalendarDays,
  CheckCircle2,
  MailCheck,
  BellRing,
  CalendarCheck,
  Star,
  RefreshCw,
  Clock3,
} from "lucide-react";

import { FaInstagram, FaTiktok, FaLinkedin } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

import LandingBeforeAfter from "@/components/LandingBeforeAfter";
import PetGroomingPromo from "@/components/PetGroomingPromo";
import PetQuoteModal from "@/components/pet/PetQuoteModal";
import PriceList from "@/components/pet/PriceList";
import RecentWork from "@/components/pet/RecentWork";
import ContactRow from "@/components/pet/ContactRow";
import AboutRow from "@/components/pet/AboutRow";
import QuickActions from "@/components/pet/QuickActions";
import AmenitiesSection from "@/components/pet/AmenitiesSection";
import ServiceAreaSection from "@/components/pet/ServiceAreaSection";
import SectionTitle from "@/components/pet/SectionTitle";

type InstantQuoteContact = {
  businessName: string | null;
  phone: string | null;
  email: string | null;
};

export default function HomePage({
  activeCustomer,
}: {
  activeCustomer?: CustomerConfig;
}) {
  const router = useRouter();

  /*
   * SEO: start with real content so the server-rendered HTML
   * contains the full page. Previously this started as null and
   * was only filled in by a client-side fetch, so the server
   * sent an empty <main>.
   * - activeCustomer is resolved on the server (subdomain sites)
   *   or passed live by the /site/[siteId] editor preview.
   * - Otherwise this is the main SimpleBookMe sales page.
   */
  const initialCustomer: CustomerConfig | LandingConfig =
    activeCustomer ?? SALES_CONFIG;

  const [customer, setCustomer] = useState<
    CustomerConfig | LandingConfig
  >(initialCustomer);

  const [customerKey, setCustomerKey] = useState<string | null>(null);
  const [mode, setMode] = useState<"sales" | "client">(
    activeCustomer ? "client" : "sales"
  );
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [petQuoteOpen, setPetQuoteOpen] = useState(false);
  // Pet grooming, phones: a Book Now bar stays at the bottom of the screen
  // once the hero's Book Now button has scrolled away.
  const [showStickyBook, setShowStickyBook] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowStickyBook(window.scrollY > 450);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [quoteSubmitting, setQuoteSubmitting] =
    useState(false);

  const [quoteSent, setQuoteSent] =
    useState(false);

  const [quoteError, setQuoteError] =
    useState("");

  const [
    quoteUnavailableMessage,
    setQuoteUnavailableMessage,
  ] = useState("");

  const [
    quoteDirectContact,
    setQuoteDirectContact,
  ] = useState<InstantQuoteContact | null>(
    null
  );

  /*
   * Reused if the same form submission is retried.
   * This prevents accidental duplicate emails.
   */
  const [
    quoteRequestId,
    setQuoteRequestId,
  ] = useState<string | null>(null);

  const [quoteForm, setQuoteForm] = useState({
    name: "",
    contact: "",
    message: "",
  });
  
  /*
   * SEO: the typewriter text starts as the FULL text so the
   * server HTML has a complete <h1> and subheaders. The effects
   * below reset it and type it out after mount. The hero starts
   * at opacity 0 (framer-motion) until hydration, so visitors
   * don't see the full text flash before the typing begins.
   */
  const [typedSubheader1, setTypedSubheader1] = useState(
    initialCustomer.landing?.subheader1 || ""
  );
  const [typedSubheader2, setTypedSubheader2] = useState(
    initialCustomer.landing?.subheader2 || ""
  );

  const [typedHeader1, setTypedHeader1] = useState(
    initialCustomer.landing?.header1 || ""
  );
  const [typedHeader2, setTypedHeader2] = useState(
    initialCustomer.landing?.header2 || ""
  );
  
useEffect(() => {
  if (!customer) return;

  const text1 = customer.landing.header1 || "";
  const text2 = customer.landing.header2 || "";

  setTypedHeader1("");
  setTypedHeader2("");

  let i = 0;
  let j = 0;

  const interval1 = setInterval(() => {
    i++;
    setTypedHeader1(text1.slice(0, i));

    if (i >= text1.length) {
      clearInterval(interval1);

      const interval2 = setInterval(() => {
        j++;
        setTypedHeader2(text2.slice(0, j));

        if (j >= text2.length) {
          clearInterval(interval2);
        }
      }, 100);
    }
  }, 80);

  return () => clearInterval(interval1);
}, [customer]);

  useEffect(() => {
    if (activeCustomer) {
      setCustomer(activeCustomer);
      setMode("client");
    }
  }, [activeCustomer]);

  useEffect(() => {
    // The server (or the editor) already supplied the customer.
    // Re-fetching would overwrite live editor changes with the
    // saved version, so only look up the host when nothing was passed.
    if (activeCustomer) return;

    async function load() {
      const hostname = window.location.hostname;
      const result = await getCustomerConfigFromHost(hostname);

      setCustomerKey(result.key);

      // On the main domain this resolves to the sales config that
      // is already shown; replacing it with an identical new object
      // would only restart the typing animation. Switch only when the
      // host turns out to be a client site (e.g. qq.localhost in dev).
      if (result.mode === "client") {
        setCustomer(result.config);
        setMode("client");
      }
    }

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  

  
  useEffect(() => {
  if (!customer) return;

  const landing = customer.landing;
  const text1 = landing.subheader1 || "";
  const text2 = landing.subheader2 || "";

  setTypedSubheader1("");
  setTypedSubheader2("");

  let i = 0;
  let j = 0;

  const interval1 = setInterval(() => {
    i++;

    setTypedSubheader1(text1.slice(0, i));

    if (i >= text1.length) {
      clearInterval(interval1);

      const interval2 = setInterval(() => {
        j++;

        setTypedSubheader2(text2.slice(0, j));

        if (j >= text2.length) {
          clearInterval(interval2);
        }
      }, 35);
    }
  }, 30);

  return () => {
    clearInterval(interval1);
  };
}, [customer, mode]);

const landing = customer.landing;

const customerConfig =
  mode === "client" ? (customer as CustomerConfig) : null;

const instantQuoteEnabled =
  customerConfig?.instantQuote?.enabled === true;

const isPetSite = customerConfig?.templateId === "pet";
// Pet grooming: the subheader types itself out only if the owner turns it on.
const typeSubheader = mode === "sales" || !isPetSite || customerConfig?.landing?.typeSubheader === true;
// "Don't show my address": no street address or map (editor preview too).
const shownAddress = customerConfig?.contact?.hideAddress ? "" : customerConfig?.contact?.address?.trim() || "";

// Example request in the quote form, matching the kind of business.
const QUOTE_EXAMPLES: Record<string, string> = {
  pet: "Example: I have a 40 lb doodle with some matting. How much would a full groom cost?",
  cleaning: "Example: I need a deep cleaning for a 2-bedroom apartment. How much would it cost?",
  hairsalon: "Example: I'd like a balayage on shoulder-length hair. How much would it cost?",
  beauty: "Example: How much is a full set of gel nails with art?",
  fitness: "Example: How much would 10 personal training sessions cost?",
  home: "Example: My kitchen faucet is leaking. How much would it cost to fix?",
  accounting: "Example: I need my personal tax return done. How much would it cost?",
  auto: "Example: How much for a full interior and exterior detail on an SUV?",
  photo: "Example: How much for a 1-hour family photo session in a park?",
};
const quoteExample =
  QUOTE_EXAMPLES[customerConfig?.templateId ?? ""] ??
  "Example: Tell us what you need and we'll send you a price.";

// Pet grooming sites: price estimate by size, coat and add-ons.
const petQuote =
  customerConfig?.petQuote?.enabled &&
  customerConfig.petQuote.sizes?.length &&
  customerConfig.petQuote.services?.length &&
  customerConfig.petQuote.coats?.length
    ? customerConfig.petQuote
    : null;


function handleBookAppointment() {
    if (mode !== "client") {
      router.push("/setup");
      return;
    }

    const customerConfig = customer as CustomerConfig;
    const booking = customerConfig.booking;

    if (booking?.is_external && booking.bookingLink) {
      window.location.href = booking.bookingLink;
      return;
    }
	// Pet grooming: bookings start on the Services page (pick services first).
	router.push(customerConfig.templateId === "pet" ? "/pricing" : "/booking");
  }

  // Opens the "Ask the groomer" / Instant Quote message box.
  function openQuoteBox() {
    setQuoteOpen(true);
    setQuoteSent(false);
    setQuoteError("");
    setQuoteUnavailableMessage("");
    setQuoteDirectContact(null);
    setQuoteRequestId(window.crypto.randomUUID());
  }
  
  async function handleInstantQuoteSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!customerConfig) {
      return;
    }

    const name =
      quoteForm.name.trim();

    const contact =
      quoteForm.contact.trim();

    const message =
      quoteForm.message.trim();

    if (
      !name ||
      !contact ||
      !message
    ) {
      setQuoteError(
        "Please fill in your name, contact info, and message."
      );

      return;
    }

    if (message.length < 10) {
      setQuoteError(
        "Please add a little more detail to your message."
      );

      return;
    }

    /*
     * Keep the same request ID when a failed request is retried.
     */
    const requestId =
      quoteRequestId ||
      window.crypto.randomUUID();

    if (!quoteRequestId) {
      setQuoteRequestId(requestId);
    }

    try {
      setQuoteSubmitting(true);
      setQuoteError("");

      const response = await fetch(
        "/api/instant-quote",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            requestId,

            businessName:
              customerConfig.businessName,

            siteId:
              customerConfig.siteId,

            subdomain:
              customerConfig.subdomain,

            customerName:
              name,

            customerContact:
              contact,

            message,

            pageUrl:
              window.location.href,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      /* =====================
         Email limit reached
      ===================== */

      if (
        data?.code ===
          "EMAIL_LIMIT_REACHED" ||
        data?.code ===
          "EMAIL_QUOTA_UNAVAILABLE"
      ) {
        setQuoteUnavailableMessage(
          data.error ||
            "Online quote requests are temporarily unavailable. Please contact the business directly."
        );

        setQuoteDirectContact({
          businessName:
            data.contact?.businessName ??
            customerConfig.businessName ??
            null,

          phone:
            data.contact?.phone ??
            customerConfig.contact?.phone ??
            null,

          email:
            data.contact?.email ??
            customerConfig.contact?.email ??
            null,
        });

        return;
      }

      /* =====================
         Other API failure
      ===================== */

      if (
        !response.ok ||
        !data?.ok
      ) {
        throw new Error(
          data?.error ||
            "Unable to send quote request."
        );
      }

      setQuoteSent(true);

      setQuoteRequestId(null);

      setQuoteForm({
        name: "",
        contact: "",
        message: "",
      });
    } catch (error) {
      console.error(
        "Instant quote error:",
        error
      );

      setQuoteError(
        error instanceof Error
          ? error.message
          : "Unable to send quote request."
      );
    } finally {
      setQuoteSubmitting(false);
    }
  }

return (
  <>
{/* Structured data is rendered on the server: SimpleBookMe's in
    app/layout.tsx, a customer's LocalBusiness in app/page.tsx. */}

    <main className="min-h-screen w-full flex flex-col">
      {/* ================= HERO ================= */}
      {/*<section
        className="relative min-h-[90vh] pt-20 flex items-center justify-center text-center text-white"
        style={{
          backgroundImage: `url(${
            mode === "sales"
              ? (customer as LandingConfig).heroImage
              : (customer as CustomerConfig).heroImage
          })`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >*/}
	  
	  <section className="relative min-h-[90vh] pt-20 flex items-center justify-center text-center text-white overflow-hidden">
		  {mode === "sales" ? (
			<video
			  autoPlay
			  muted
			  loop
			  playsInline
			  // Performance: 720p re-encode (0.95 MB, was 10.4 MB at 1080p;
			  // it sits under a dark blurred overlay) + an instant poster frame.
			  poster="/images/landing_page_clip-poster.webp"
			  preload="metadata"
			  className="absolute inset-0 w-full h-full object-cover"
			>
			  <source src="/videos/landing_page_clip-720p.mp4" type="video/mp4" />
			</video>
		  ) : (
			<div
			  className="absolute inset-0 bg-cover bg-center"
			  style={{
				backgroundImage: `url(${(customer as CustomerConfig).heroImage})`,
			  }}
			/>
		  )}
        <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 max-w-4xl px-6"
        >
          {landing && (
<>

{mode === "client" && isPetSite && (
  <div className="mb-6 flex flex-col items-center justify-center">
    <div className="mb-5 flex items-center justify-center gap-4">
      {customerConfig?.branding?.showLogoInHero !== false && customerConfig?.branding?.logoUrl && (
        <div className="shrink-0 rounded-2xl bg-white/15 p-2.5 backdrop-blur-md border border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
          <img
            src={customerConfig.branding.logoUrl}
            alt={`${customerConfig.businessName || "Business"} logo`}
            className="h-14 sm:h-20 max-w-[160px] object-contain rounded-xl"
          />
        </div>
      )}
      {customerConfig?.businessName?.trim() && (
        <p className="text-left text-2xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow">
          {customerConfig.businessName.trim()}
        </p>
      )}
    </div>

    {customerConfig?.branding?.servingCity && (
      <p className="inline-flex items-center rounded-full bg-white/15 px-4 py-2 text-sm sm:text-base font-semibold text-white border border-white/20 backdrop-blur-md">
        Serving {customerConfig.branding.servingCity}
      </p>
    )}
  </div>
)}

{mode === "client" && !isPetSite && (
  <div className="mb-6 flex flex-col items-center justify-center">
    {(customer as CustomerConfig).branding?.showLogoInHero !== false &&
      (customer as CustomerConfig).branding?.logoUrl && (
<div className="mb-5 flex justify-center">
  <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-md border border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
    <img
      src={(customer as CustomerConfig).branding?.logoUrl}
      alt={`${(customer as CustomerConfig).businessName || "Business"} logo`}
      className="h-20 sm:h-24 max-w-[220px] object-contain rounded-xl"
    />
  </div>
</div>
      )}

    {(customer as CustomerConfig).branding?.servingCity && (
      <p className="inline-flex items-center rounded-full bg-white/15 px-4 py-2 text-sm sm:text-base font-semibold text-white border border-white/20 backdrop-blur-md">
        Serving {(customer as CustomerConfig).branding?.servingCity}
      </p>
    )}
  </div>
)}

  {/* OVERLAY WRAPPER (important for readability) */}
<div className="relative z-10 max-w-5xl px-6 text-center">
  <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1] text-white min-h-[130px] md:min-h-[180px]">
    
{mode === "sales" ? (
  <>
    <span>{typedHeader1}</span>{" "}
    <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">
      {typedHeader2}
    </span>
    <span className="animate-pulse text-white">|</span>
  </>
) : (
  <>
    <span>{landing.header1}</span>{" "}
    <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">
      {landing.header2}
    </span>
  </>
)}
  </h1>
</div>

<div className="mt-6 max-w-3xl mx-auto text-center">
  <p className="text-lg md:text-xl text-gray-100 leading-relaxed min-h-[32px]">
    {typeSubheader ? (
      <>
        {typedSubheader1}
        <span className="animate-pulse">|</span>
      </>
    ) : (
      landing.subheader1
    )}
  </p>

  <p className="mt-3 text-base md:text-lg text-indigo-200 font-semibold min-h-[28px]">
    {typeSubheader ? typedSubheader2 : landing.subheader2}
  </p>
</div>

</>
          )}

          <div className="mt-10 flex justify-center">
{mode === "client" ? (
  <div className="flex flex-col items-center gap-3">
    <button
      onClick={handleBookAppointment}
      className={
        isPetSite
          ? "bg-indigo-600 text-white px-12 py-5 rounded-2xl text-xl font-bold hover:bg-indigo-700 hover:scale-[1.03] transition shadow-[0_12px_40px_rgba(79,70,229,0.5)]"
          : "bg-indigo-600 text-white px-7 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition shadow-lg"
      }
    >
      {isPetSite ? "Book Now" : "Book appointment"}
    </button>

    {/* Pet grooming: estimate and message live in the Call / Message / Hours row. */}
    {!isPetSite && petQuote && (
      <button
        type="button"
        onClick={() => setPetQuoteOpen(true)}
        className="bg-white text-indigo-700 border border-indigo-200 px-7 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-50 transition shadow-lg"
      >
        Get a price estimate
      </button>
    )}

    {!isPetSite && instantQuoteEnabled && (
      <button
        type="button"
        onClick={openQuoteBox}
        className={`${
          isPetSite ? "bg-teal-600 hover:bg-teal-700" : "bg-amber-500 hover:bg-amber-600"
        } text-white px-7 py-3 rounded-xl text-sm font-semibold transition shadow-lg`}
      >
        {isPetSite ? "Ask the groomer" : "Instant Quote"}
      </button>
    )}
  </div>
) : (
<div className="flex flex-col items-center gap-5">

  {/* PRIMARY CTA */}
<button
  onClick={() => router.push("/setup")}
  className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 px-10 py-4 font-semibold text-white shadow-[0_10px_40px_rgba(99,102,241,0.45)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_15px_50px_rgba(99,102,241,0.6)]"
>
  {/* Glow effect */}
  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500 bg-white/10" />

  {/* Shine animation */}
  <div className="absolute -left-20 top-0 h-full w-16 rotate-12 bg-white/20 blur-xl transition-all duration-700 group-hover:left-[120%]" />

  {/* Content */}
  <div className="relative flex items-center gap-3">
    <span className="text-lg">
      Create Yours Now
    </span>

    <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
  </div>
</button>

  {/* SECONDARY CTA */}
  {/*<button
    onClick={() => router.push("/instagram_setup")}
    className="flex items-center gap-2 rounded-2xl bg-white text-gray-900 px-10 py-4 font-semibold border shadow-sm hover:bg-gray-50 hover:shadow-md transition-all"
  >
    <Instagram className="w-5 h-5 text-pink-500" />
    Create your Instagram bio link
  </button>*/}
  
    {/* FREE TOOL CTA */}
  {/*<button
    onClick={() => router.push("/availability")}
    className="flex items-center gap-2 rounded-2xl bg-indigo-50 text-indigo-700 px-10 py-4 font-semibold border border-indigo-200 shadow-sm hover:bg-indigo-100 hover:shadow-md transition-all"
  >
    <ArrowRight className="w-5 h-5" />
    Create availability page

    <span className="ml-2 text-xs bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-2 py-0.5 rounded-full">
      FREE
    </span>
  </button>*/}

</div>
)}
          </div>
        </motion.div>

        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white to-transparent" />
      </section>

{/* Pet grooming, under the booking button: About (optional), Call /
    Message / Hours, the price list (Select opens the Services page; the
    owner can switch it off), amenities (optional), recent work, the
    service area, reviews, then contact details and social links last. */}
{mode === "client" && isPetSite && customerConfig && (
  <div className="[&>section:nth-of-type(odd)]:bg-[#eef0fd] [&>section:nth-of-type(even)]:bg-[#fcfbff]">
    <AboutRow customer={customerConfig} />
    <QuickActions
      customer={customerConfig}
      onMessage={instantQuoteEnabled ? openQuoteBox : undefined}
      onEstimate={petQuote ? () => setPetQuoteOpen(true) : undefined}
    />
    {customerConfig.homepage?.showPriceList !== false && <PriceList customer={customerConfig} />}
    <AmenitiesSection customer={customerConfig} />
    <RecentWork customer={customerConfig} />
    {/* Pro, mobile groomers: service area + travel fee check (can be switched off) */}
    <ServiceAreaSection customer={customerConfig} />
    <Testimonials config={customerConfig} pet />
    <ContactRow customer={customerConfig} />
  </div>
)}

{mode === "client" && !isPetSite && customerConfig && (
  <Testimonials config={customerConfig} pet={false} />
)}
  
  
  {mode === "client" && !isPetSite &&
  (shownAddress ||
    (customer as CustomerConfig).contact?.email ||
    (customer as CustomerConfig).contact?.phone) && (
    <section className="bg-white px-6 py-20 border-t">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 items-stretch">
        {shownAddress && (
          <div className="rounded-3xl overflow-hidden border shadow-sm min-h-[320px]">
            <iframe
              title="Business location"
              src={`https://www.google.com/maps?q=${encodeURIComponent(shownAddress)}&output=embed`}
              className="w-full h-full min-h-[320px]"
              loading="lazy"
            />
          </div>
        )}

        <div className="rounded-3xl border shadow-sm p-8 bg-gray-50 flex flex-col justify-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Contact us
          </h2>

          {shownAddress && (
            <p className="text-gray-700 mb-4">
              <strong>Address:</strong><br />
              {shownAddress}
            </p>
          )}

          {(customer as CustomerConfig).contact?.email && (
            <p className="text-gray-700 mb-4">
              <strong>Email:</strong><br />
              <a
                href={`mailto:${(customer as CustomerConfig).contact?.email}`}
                className="text-indigo-600"
              >
                {(customer as CustomerConfig).contact?.email}
              </a>
            </p>
          )}

          {(customer as CustomerConfig).contact?.phone && (
            <p className="text-gray-700">
              <strong>Phone:</strong><br />
              <a
                href={`tel:${(customer as CustomerConfig).contact?.phone}`}
                className="text-indigo-600"
              >
                {(customer as CustomerConfig).contact?.phone}
              </a>
            </p>
          )}
        </div>
      </div>
    </section>
  )}
  
  
  {/* SOCIAL LINKS */}
{mode === "client" && !isPetSite &&
  (
    (customer as CustomerConfig).socialLinks?.instagram ||
    (customer as CustomerConfig).socialLinks?.tiktok ||
    (customer as CustomerConfig).socialLinks?.x ||
    (customer as CustomerConfig).socialLinks?.linkedin
  ) && (
    <div className="mt-8 pt-6 pb-16 border-t">
      <h3 className="font-semibold text-gray-900 mb-4 text-center">
        Follow us
      </h3>

      <div className="flex flex-wrap gap-3 justify-center">
        {(customer as CustomerConfig).socialLinks?.instagram && (
          <a
            href={(customer as CustomerConfig).socialLinks?.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-pink-50 text-pink-600 px-4 py-2 font-medium hover:bg-pink-100 transition"
          >
            <FaInstagram className="text-xl" />
            Instagram
          </a>
        )}

        {(customer as CustomerConfig).socialLinks?.tiktok && (
          <a
            href={(customer as CustomerConfig).socialLinks?.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-gray-100 text-black px-4 py-2 font-medium hover:bg-gray-200 transition"
          >
            <FaTiktok className="text-xl" />
            TikTok
          </a>
        )}

        {(customer as CustomerConfig).socialLinks?.x && (
          <a
            href={(customer as CustomerConfig).socialLinks?.x}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-black text-white px-4 py-2 font-medium hover:bg-gray-900 transition"
          >
            <FaXTwitter className="text-xl" />
            X
          </a>
        )}

        {(customer as CustomerConfig).socialLinks?.linkedin && (
          <a
            href={(customer as CustomerConfig).socialLinks?.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-50 text-blue-700 px-4 py-2 font-medium hover:bg-blue-100 transition"
          >
            <FaLinkedin className="text-xl" />
            LinkedIn
          </a>
        )}
      </div>
    </div>
)}
  
  
  {/* CLIENT FOOTER (Pro removes the SimpleBookMe credit) */}
{mode === "client" && !customerConfig?.entitlements?.removeBranding && (
  <footer className="border-t bg-white py-8">
    <div className="max-w-6xl mx-auto px-6 text-center">
      <p className="text-xs uppercase tracking-wider text-gray-400">
        Website powered by
      </p>

      <a
        href="https://simplebookme.com"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-block text-base font-semibold text-indigo-600 hover:text-indigo-700"
      >
        SimpleBookMe.com
      </a>
    </div>
  </footer>
)}

{/* PET GROOMING: BOOK NOW STAYS ON SCREEN (phones) */}
{/* Room at the bottom so the bar never covers the footer. */}
{mode === "client" && isPetSite && <div aria-hidden="true" className="h-24 md:hidden" />}
{mode === "client" && isPetSite && (
  <div
    className={`fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur transition-transform duration-300 md:hidden ${
      showStickyBook ? "translate-y-0" : "pointer-events-none translate-y-full"
    }`}
    aria-hidden={!showStickyBook}
  >
    <button
      type="button"
      onClick={handleBookAppointment}
      tabIndex={showStickyBook ? 0 : -1}
      className="w-full rounded-2xl bg-indigo-600 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-indigo-700"
    >
      Book Now
    </button>
  </div>
)}

{/* PET GROOMING PRICE ESTIMATE */}
{mode === "client" && petQuoteOpen && petQuote && customerConfig && (
  <PetQuoteModal
    customer={customerConfig}
    quote={petQuote}
    onClose={() => setPetQuoteOpen(false)}
    onBook={() => {
      setPetQuoteOpen(false);
      handleBookAppointment();
    }}
  />
)}

{/* INSTANT QUOTE MODAL */}
{mode === "client" && quoteOpen && instantQuoteEnabled && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
    <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isPetSite ? "Ask the groomer" : "Instant Quote"}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {isPetSite
              ? "Ask about prices, your pet's coat or temperament, or availability. The groomer will reply directly to you."
              : "Send a quick message about pricing, availability, or service details. The business will reply directly to you."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setQuoteOpen(false);
            setQuoteError("");
            setQuoteDirectContact(null);
            setQuoteUnavailableMessage("");
            setQuoteRequestId(null);
          }}
          className="rounded-full bg-gray-100 px-3 py-1 text-gray-600 hover:bg-gray-200"
          aria-label="Close instant quote form"
        >
          ×
        </button>
      </div>

            {quoteDirectContact ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="font-semibold text-amber-900">
            Contact the business directly
          </p>

          <p className="mt-2 text-sm leading-6 text-amber-800">
            {quoteUnavailableMessage}
          </p>

          {quoteDirectContact.businessName && (
            <p className="mt-4 font-semibold text-gray-900">
              {
                quoteDirectContact.businessName
              }
            </p>
          )}

          <div className="mt-4 flex flex-col gap-3">
            {quoteDirectContact.phone && (
              <a
                href={`tel:${quoteDirectContact.phone.replace(
                  /[^\d+]/g,
                  ""
                )}`}
                className="inline-flex items-center justify-center rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
              >
                Call{" "}
                {quoteDirectContact.phone}
              </a>
            )}

            {quoteDirectContact.email && (
              <a
                href={`mailto:${quoteDirectContact.email}`}
                className="inline-flex items-center justify-center rounded-xl border border-amber-300 bg-white px-5 py-3 text-sm font-semibold text-gray-900 transition hover:bg-amber-100"
              >
                Email{" "}
                {quoteDirectContact.email}
              </a>
            )}
          </div>

          {!quoteDirectContact.phone &&
            !quoteDirectContact.email && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                This business has not provided
                public phone or email contact
                information.
              </p>
            )}

          <button
            type="button"
            onClick={() =>
              setQuoteOpen(false)
            }
            className="mt-5 rounded-xl border border-amber-300 bg-white px-5 py-3 text-sm font-semibold text-gray-800 transition hover:bg-amber-100"
          >
            Close
          </button>
        </div>
      ) : quoteSent ? (
        <div className="mt-6 rounded-2xl bg-emerald-50 p-5 text-emerald-800">
          <p className="font-semibold">
            Your quote request was sent.
          </p>

          <p className="mt-2 text-sm">
            The business will contact you soon.
          </p>

          <button
            type="button"
            onClick={() => setQuoteOpen(false)}
            className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition"
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleInstantQuoteSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Your name
            </label>

            <input
              className="w-full rounded-xl border p-3 text-sm"
              placeholder="Jane Smith"
              value={quoteForm.name}
              onChange={(e) =>
                setQuoteForm({
                  ...quoteForm,
                  name: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Phone or email
            </label>

            <input
              className="w-full rounded-xl border p-3 text-sm"
              placeholder="Your phone number or email"
              value={quoteForm.contact}
              onChange={(e) =>
                setQuoteForm({
                  ...quoteForm,
                  contact: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              What do you need?
            </label>

            <textarea
              className="w-full rounded-xl border p-3 text-sm"
              rows={5}
              placeholder={quoteExample}
              value={quoteForm.message}
              onChange={(e) =>
                setQuoteForm({
                  ...quoteForm,
                  message: e.target.value,
                })
              }
            />
          </div>

          {quoteError && (
            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {quoteError}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                setQuoteOpen(false);
                setQuoteError("");
                setQuoteDirectContact(null);
                setQuoteUnavailableMessage("");
                setQuoteRequestId(null);
              }}
              className="rounded-xl border px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={quoteSubmitting}
              className={`rounded-xl ${isPetSite ? "bg-teal-600 hover:bg-teal-700" : "bg-amber-500 hover:bg-amber-600"} px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {quoteSubmitting ? "Sending..." : "Send quote request"}
            </button>
          </div>
        </form>
      )}
    </div>
  </div>
)}
  
      {/* ================= SALES ONLY ================= */}
      {mode === "sales" && (
        <>
{/* -------- PET GROOMING (links to /pet-grooming) -------- */}
<PetGroomingPromo />

{/* -------- EVERYTHING INCLUDED -------- */}
<section className="bg-white py-28 border-b">
  <div className="max-w-7xl mx-auto px-6">

    {/* Heading */}
    <div className="text-center max-w-4xl mx-auto">
      <span className="inline-flex rounded-full bg-indigo-100 text-indigo-700 px-4 py-1 text-sm font-semibold">
        Everything you need
      </span>

      <h2 className="mt-6 text-5xl font-bold tracking-tight text-gray-900">
        One website for every service business
      </h2>

      <p className="mt-6 text-xl text-gray-600 leading-relaxed">
        Whether you're a cleaner, mobile car detailer, pet groomer,
        accountant, handyman, landscaper, barber, hair stylist,
        beauty salon, nail salon or any appointment-based business,
        SimpleBookMe helps you launch a beautiful website in minutes.
      </p>
    </div>

    {/* Features + Screenshots */}
    <div className="mt-20 grid lg:grid-cols-2 gap-16 items-center">

      {/* LEFT */}
      <div>

        <h3 className="text-2xl font-bold text-gray-900 mb-8">
          Everything included
        </h3>

        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-5 text-lg">

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Online appointment booking</span>
          </div>
		  
		  <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Instant Quote</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Portfolio gallery</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Before & After slider</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Weekly availability calendar</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Service & pricing list</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Google Maps integration</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Custom logo & branding</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Automatic SEO optimization</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Google Reviews support</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Works on desktop & mobile</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Email & contact page</span>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-green-500 text-xl">✓</span>
            <span>Use your own booking system</span>
          </div>

        </div>

      </div>

      {/* RIGHT */}
      <div className="relative">

        <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative">

          <div className="grid grid-cols-2 gap-5">

            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border">
              <img
                src="/images/summary-home.webp"
                alt="Example booking website for a car detailing business"
                width={1200}
                height={703}
                loading="lazy"
                decoding="async"
                className="w-full aspect-[16/14] object-cover"
              />

              <div className="p-4 text-center">
                <p className="font-semibold text-gray-900">
                  Car Detailing
                </p>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border mt-12">
              <img
                src="/images/summary-booking.webp"
                alt="Example booking website for a pet grooming business"
                width={1200}
                height={710}
                loading="lazy"
                decoding="async"
                className="w-full aspect-[16/12] object-cover"
              />

              <div className="p-4 text-center">
                <p className="font-semibold text-gray-900">
                  Pet Grooming
                </p>
              </div>
            </div>

          </div>

          <div className="mt-5 bg-white rounded-3xl shadow-2xl overflow-hidden border max-w-sm mx-auto">

            <img
              src="/images/summary-portfolio.webp"
              alt="Example booking website for a cleaning service"
              width={1200}
              height={706}
              loading="lazy"
              decoding="async"
              className="w-full"
            />

            <div className="p-4 text-center">
              <p className="font-semibold text-gray-900">
                Cleaning Service
              </p>
            </div>

          </div>

        </div>

      </div>

    </div>

    {/* Bottom CTA */}

    <div className="mt-24 text-center">

      <p className="text-2xl font-semibold text-gray-900">
        Everything your business needs — in one beautiful website.
      </p>

      <button
        onClick={() => router.push("/setup")}
        className="mt-8 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 px-10 py-4 text-lg font-semibold text-white shadow-xl hover:scale-105 transition"
      >
        Create Your Website Free
      </button>

    </div>

  </div>
</section>


{/* -------- COMPLETE BOOKING WORKFLOW -------- */}
<section className="relative overflow-hidden border-b bg-white py-28">
  {/* Background decoration */}
  <div className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-100/60 blur-3xl" />
  <div className="pointer-events-none absolute -bottom-40 -right-40 h-[420px] w-[420px] rounded-full bg-purple-100 blur-3xl" />

  <div className="relative mx-auto max-w-7xl px-6">

    {/* Heading */}
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="mx-auto max-w-4xl text-center"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
        <CalendarCheck className="h-4 w-4" />
        Built-in booking automation
      </span>

<h2 className="mt-6 text-4xl font-bold tracking-tight leading-[1.15] text-gray-900 md:text-5xl lg:text-6xl">
  From booking to review,

  <span className="block">
    <span className="inline-block pb-3 leading-[1.25] bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
      the whole journey is handled.
    </span>
  </span>
</h2>

      <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-gray-600 md:text-xl">
        Customers request appointments, you stay in control of the schedule,
        and SimpleBookMe automatically keeps everyone informed before and
        after the appointment.
      </p>
    </motion.div>


    {/* Main workflow */}
    <div className="relative mt-20">

      {/* Desktop connecting line */}
      <div className="absolute left-[8%] right-[8%] top-12 hidden h-px bg-gradient-to-r from-indigo-200 via-purple-300 to-indigo-200 lg:block" />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">

        {/* STEP 1 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="group relative rounded-3xl border border-gray-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
            <CalendarDays className="h-7 w-7" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Step 1
            </span>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              Customer
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-bold text-gray-900">
            Customer requests a time
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            Your customer chooses a service, date and time and can include
            their name, questions or special requests.
          </p>
        </motion.div>


        {/* STEP 2 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="group relative rounded-3xl border border-gray-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-lg shadow-purple-200">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600">
              Step 2
            </span>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              Business
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-bold text-gray-900">
            Confirm or change the time
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            Approve the appointment directly from the email, or propose a
            different date and time for the customer to accept.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-purple-700">
            <RefreshCw className="h-4 w-4" />
            Two-way rescheduling
          </div>
        </motion.div>


        {/* STEP 3 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.16 }}
          className="group relative rounded-3xl border border-gray-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-200">
            <MailCheck className="h-7 w-7" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Step 3
            </span>

            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Automatic
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-bold text-gray-900">
            Confirmation is sent
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            Once confirmed, both sides receive an email update and a calendar
            file that works with Google Calendar, Apple Calendar, Outlook and
            other calendar apps.
          </p>
        </motion.div>


        {/* STEP 4 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.24 }}
          className="group relative overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div className="absolute right-0 top-0 rounded-bl-3xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
            NEW
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
            <BellRing className="h-7 w-7" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Step 4
            </span>

            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
              Automatic
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-bold text-gray-900">
            Reminder before the appointment
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            The customer automatically receives an appointment reminder
            24 hours before the scheduled time.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm">
            <Clock3 className="h-4 w-4" />
            24-hour reminder
          </div>
        </motion.div>


        {/* STEP 5 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.32 }}
          className="group relative rounded-3xl border border-gray-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-900 text-white shadow-lg">
            <CalendarCheck className="h-7 w-7" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-600">
              Step 5
            </span>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              Appointment
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-bold text-gray-900">
            Serve your customer
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            The booking is handled. You can focus on the actual service instead
            of manually sending confirmation and reminder messages.
          </p>
        </motion.div>


        {/* STEP 6 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="group relative overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div className="absolute right-0 top-0 rounded-bl-3xl bg-amber-500 px-4 py-2 text-xs font-bold text-white">
            NEW
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-200">
            <Star className="h-7 w-7" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
              Step 6
            </span>

            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
              Automatic
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-bold text-gray-900">
            Ask for a review
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            After the appointment, your customer automatically receives a
            friendly feedback request with your Google Review link when
            available.
          </p>

          <div className="mt-5 flex items-center gap-1 text-amber-400">
            ★ ★ ★ ★ ★
          </div>
        </motion.div>

      </div>
    </div>


    {/* Automation summary */}
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="mt-16 overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 p-[1px] shadow-xl"
    >
      <div className="rounded-[23px] bg-white px-6 py-8 md:px-10">
        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">

          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">
              Less manual follow-up
            </p>

            <h3 className="mt-2 text-2xl font-bold text-gray-900 md:text-3xl">
              Your booking doesn't end when the customer clicks “Book”.
            </h3>

            <p className="mt-3 max-w-3xl leading-7 text-gray-600">
              SimpleBookMe keeps the process moving with confirmation emails,
              rescheduling, calendar invitations, appointment reminders and
              review requests.
            </p>
          </div>

          <button
            onClick={() => router.push("/setup")}
            className="group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-indigo-600 px-7 py-4 font-semibold text-white shadow-lg transition hover:bg-indigo-700 hover:shadow-xl"
          >
            Create Your Website
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </button>

        </div>
      </div>
    </motion.div>


    {/* Small benefits */}
    <div className="mt-10 flex flex-wrap justify-center gap-3">
      {[
        "No customer account required",
        "Email confirmation",
        "Two-way rescheduling",
        "Calendar invitation",
        "24-hour reminder",
        "Automatic review request",
      ].map((item) => (
        <div
          key={item}
          className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          {item}
        </div>
      ))}
    </div>

  </div>
</section>	  
		  
		  {/* -------- FEATURE SHOWCASE -------- */}
<section className="w-full bg-gradient-to-b from-white to-indigo-50 py-32 overflow-hidden">
  <div className="mx-auto max-w-7xl px-6 space-y-32">


    {/* booking */}
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
    >

      {/* TEXT FIRST */}
      <div className="order-2 lg:order-1">
        <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
          EASY BOOKING
        </p>

        <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
          “Let customers book with you and choose your services.”
        </blockquote>

        <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
          Your clients can select the service and time and book via email,
          you can confirm or modify the booking. Alternatively, you can use other booking systems like Fresha or Vagaro. 
        </p>
      </div>

      {/* IMAGE */}
      <div className="relative order-1 lg:order-2">
        <div className="absolute inset-0 bg-purple-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/book.webp"
            alt="Online booking form where customers choose a service and time"
            width={889}
            height={1084}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      </div>
    </motion.div>


    {/* schedule */}
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
    >

      {/* LEFT IMAGE */}
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/schedule.webp"
            alt="Live weekly availability schedule"
            width={1200}
            height={626}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      </div>

      {/* RIGHT TEXT */}
      <div>
        <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
          LIVE AVAILABILITY
        </p>

        <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
          “Share your weekly schedule with customers instantly.”
        </blockquote>

        <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
          Create a beautiful public availability page that updates in real time (update it anytime).
          Perfect for cleaners, stylists, handymen, and independent service businesses.
        </p>
      </div>
    </motion.div>


    {/* Pricing */}
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
    >

      {/* TEXT FIRST */}
      <div className="order-2 lg:order-1">
        <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
          CLEAR PRICING
        </p>

        <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
          “Share your pricing with the custmers, update it anytime”
        </blockquote>

        <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
          Add services from an extensive list based on your service catagory or add yours, share your pricing with the clients and adjust it anytime.
        </p>
      </div>

      {/* IMAGE */}
      <div className="relative order-1 lg:order-2">
        <div className="absolute inset-0 bg-purple-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/price.webp"
            alt="Services and pricing list on a booking website"
            width={1200}
            height={893}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      </div>
    </motion.div>



    {/* Testimonial */}
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
    >

      {/* LEFT IMAGE */}
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/testi.webp"
            alt="Customer testimonials and Google reviews section"
            width={1200}
            height={1428}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      </div>

      {/* RIGHT TEXT */}
      <div>
        <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
          INSTANT TRUST
        </p>

        <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
          “Let customers see your testimonials —
          build trust instantly.”
        </blockquote>

        <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
          Your clients can see the link and QR code for your Google Review,
          or any other review link that you have.
        </p>
      </div>
    </motion.div>
	
{/* PORTFOLIO */}
<motion.div
  initial={{ opacity: 0, y: 40 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true }}
  transition={{ duration: 0.7 }}
  className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
>
  {/* TEXT */}
  <div className="order-2 lg:order-1">
    <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
      PORTFOLIO
    </p>

    <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
      “Showcase your best work!”
    </blockquote>

    <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
      Upload images or clips of your work and they will be organized in a beautiful gallery.
    </p>

    <div className="mt-8 space-y-3 text-gray-700">
      <div>✓ Unlimited portfolio projects</div>
      <div>✓ Interactive before & after comparison</div>
      <div>✓ Mobile friendly experience</div>
      <div>✓ Builds trust and increases bookings</div>
    </div>
  </div>

  {/* SLIDER DEMO */}
  <div className="relative order-1 lg:order-2">
    <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/portfolio.webp"
            alt="Portfolio gallery of past work"
            width={1200}
            height={1390}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
  </div>
</motion.div>


    {/* contact */}
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
    >

      {/* LEFT IMAGE */}
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/contact.webp"
            alt="Business contact information and location"
            width={1200}
            height={764}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      </div>

      {/* RIGHT TEXT */}
      <div>
        <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
          Contact info
        </p>

        <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
          “Be Connected to the Clients”
        </blockquote>

        <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
          Show your location on Google map and share your contact info —
          make it easy for clients to find you.
        </p>
      </div>
    </motion.div>


{/* BEFORE & AFTER PORTFOLIO */}
<motion.div
  initial={{ opacity: 0, y: 40 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true }}
  transition={{ duration: 0.7 }}
  className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
>
  {/* TEXT */}
  <div className="order-2 lg:order-1">
    <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
      BEFORE & AFTER PORTFOLIO
    </p>

    <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
      “Show your best work with an interactive slider.”
    </blockquote>

    <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
      Perfect for cleaners, hair stylists, nail artists,
      painters, landscapers, detailers and home service
      professionals. Let visitors compare before and after
      results by dragging the slider.
    </p>

  </div>

  {/* SLIDER DEMO */}
  <div className="relative order-1 lg:order-2">
    <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

    <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white p-4">
      <LandingBeforeAfter
        beforeImage="/images/before.webp"
        afterImage="/images/after.webp"
      />
    </div>
  </div>
</motion.div>


    {/* Instant Quote */}
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
    >

      {/* LEFT IMAGE */}
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-200 blur-3xl opacity-30 rounded-full"></div>

        <div className="relative rounded-3xl overflow-hidden border border-white/40 shadow-2xl bg-white">
          <img
            src="/images/quote.webp"
            alt="Instant cleaning quote generator"
            width={864}
            height={931}
            loading="lazy"
            decoding="async"
            className="w-full object-cover"
          />
        </div>
      </div>

      {/* RIGHT TEXT */}
      <div>
        <p className="text-indigo-600 font-semibold uppercase tracking-[0.25em] mb-6">
          Instant Quote
        </p>

        <blockquote className="text-4xl md:text-5xl leading-tight font-light italic text-gray-900">
          “Let customers quickly ask what they want”
        </blockquote>

        <p className="mt-8 text-lg text-gray-600 leading-relaxed max-w-xl">
Add optional instant quote button for better communication with the potential clients.
        </p>
      </div>
    </motion.div>


  </div>
</section>
		  
	          {/* -------- FEATURES -------- */}
          <section className="w-full bg-gradient-to-b from-white to-indigo-50 py-32">
            <div className="mx-auto max-w-6xl px-8">
              <div className="text-center mb-16">
                <h2 className="text-4xl font-bold text-gray-900">
                  Everything you need to book smarter
                </h2>
                <p className="mt-4 text-lg text-gray-600">
                  Launch a professional booking website in seconds — no setup required.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  {
                    title: "Use your existing booking system",
                    desc: "Connect Vagaro, Fresha, or any booking system you already use.",
                  },
                  {
                    title: "Built-in email booking",
                    desc: "Clients book via email with automatic confirmation and calendar invites (.ics).",
                  },
                  {
                    title: "Easy One-time setup",
                    desc: "Choose from pre-built templates tailored for each service catagory",
                  },
                ].map((f) => (
                  <motion.div
                    key={f.title}
                    whileHover={{ y: -8, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="rounded-2xl bg-white p-8 shadow-md border hover:shadow-xl"
                  >
                    <h3 className="text-xl font-semibold text-gray-900">
                      {f.title}
                    </h3>
                    <p className="mt-3 text-gray-600">
                      {f.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>	  
		  

			{/*
			<section className="bg-white py-28">
			  <div className="mx-auto max-w-5xl px-8 text-center">
				<h2 className="text-3xl font-bold text-gray-900">
				  How to use SimpleBookMe
				</h2>
				<p className="mt-4 text-lg text-gray-600">
				  A quick walkthrough showing how to create your site and accept bookings.
				</p>

				<div className="mt-12 aspect-video rounded-2xl bg-gray-100 border flex items-center justify-center text-gray-400 text-sm">
				  Demo video coming soon

				  <iframe
					className="absolute inset-0 w-full h-full"
					src="https://www.youtube.com/embed/VIDEO_ID"
					title="How to use SimpleBookMe"
					frameBorder="0"
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
					allowFullScreen
				  />
				</div>
			  </div>
			</section>
			*/}


          {/* -------- FAQ -------- */}
          <section className="bg-gray-50 py-28">
            <div className="mx-auto max-w-4xl px-8">
              <h2 className="text-3xl font-bold text-center text-gray-900 mb-16">
                Frequently asked questions
              </h2>

              <div className="space-y-4">
                {[
                  {
                    q: "Is there any recurring monthly fee?",
                    a: "The current tier is completely free",
                  },
                  {
                    q: "Can I use my existing booking system?",
                    a: "Yes. You can link any external booking system or use the built-in email booking.",
                  },
                  {
                    q: "Do my clients need to create an account?",
                    a: "No. Clients book using email only.",
                  },
				  {
					  q: "Can I customize my website later?",
					  a: "Yes. You can edit your website content, services, pricing, and booking options at any time.",
					},
					{
					  q: "Do I get my own booking website link?",
					  a: "Yes. You get a unique booking website link that you can share with your clients.",
					},
					{
				  q: "Can I use pre-built services based on my category?",
				  a: "Yes. You can start with pre-built services based on your business category and customize them anytime.",
				},

                ].map((item, i) => (
                  <div
                    key={item.q}
                    className="rounded-xl bg-white border"
                  >
                    <button
                      onClick={() =>
                        setOpenFaq(openFaq === i ? null : i)
                      }
                      className="w-full flex items-center justify-between p-6 text-left"
                    >
                      <span className="font-semibold text-gray-900">
                        {item.q}
                      </span>
                      <span className="text-2xl font-light">
                        {openFaq === i ? "−" : "+"}
                      </span>
                    </button>

                    <AnimatePresence>
                      {openFaq === i && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="px-6 pb-6 text-gray-600"
                        >
                          {item.a}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  </>
);
}


/* Google's "G" logo (brand colours). */
function GoogleG({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/* Testimonials: one row of review cards (swipe on phones), with a small
 * "Review us on Google" card (QR + button) at the end of the same row.
 * Pet grooming: titled, background from the homepage's alternating sections. */
function Testimonials({ config, pet }: { config: CustomerConfig; pet: boolean }) {
  if (!config.testimonials?.enabled) return null;
  const reviews = (config.testimonials.reviews || []).filter((r) => r.name?.trim() || r.text?.trim()).slice(0, 3);
  const link = config.testimonials.googleReviewLink?.trim() || "";
  if (!reviews.length && !link) return null;
  const card = "w-[85%] shrink-0 snap-center sm:w-[60%] lg:w-auto lg:min-w-0 lg:flex-1 lg:shrink";

  return (
    <section className={pet ? "px-6 py-20" : "bg-white px-6 py-20 border-t"}>
      <div className="mx-auto max-w-6xl">
        {pet ? (
          <div className="mb-12">
            <SectionTitle>What Our Clients Say About Us</SectionTitle>
          </div>
        ) : (
          <div className="mb-14 h-px bg-gray-200" />
        )}

        <div className="-mx-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-2 lg:mx-0 lg:overflow-visible lg:px-0">
          {reviews.map((r, i) => (
            <figure key={i} className={`${card} flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm`}>
              <div className="text-lg tracking-wider text-amber-400" aria-label="5 stars">★★★★★</div>
              <blockquote className="mt-3 flex-1 text-base font-medium italic leading-relaxed text-gray-700">
                “{r.text}”
              </blockquote>
              {r.name && <figcaption className="mt-4 text-sm font-semibold text-gray-900">{r.name}</figcaption>}
            </figure>
          ))}

          {link && (
            <div className={`${card} flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm lg:max-w-[16rem]`}>
              <GoogleG className="h-7 w-7" />
              <p className="mt-2 text-sm font-semibold text-gray-900">Enjoyed your visit?</p>
              <p className="text-xs text-gray-500">We&apos;d love to hear about it.</p>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=${encodeURIComponent(link)}`}
                alt="QR code to review us on Google"
                width={96}
                height={96}
                loading="lazy"
                className="mt-4 h-24 w-24"
              />
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 shadow-sm transition hover:border-gray-400 hover:bg-gray-50"
              >
                <GoogleG className="h-4 w-4" />
                Review us on Google
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
