import type { LegalDoc, LegalKind } from "./index";

const EMAIL = "support@simplebookme.com";

export const en: Record<LegalKind, LegalDoc> = {
  terms: {
    title: "Terms of Service",
    description: "The terms for using SimpleBookMe: your account, your content and your clients' data, plans and payments, and our responsibilities.",
    intro: [
      `These terms apply when you use SimpleBookMe: our website builder, booking tools, free tools and related services (the "Service"). SimpleBookMe is operated by its founder from British Columbia, Canada ("SimpleBookMe", "we", "us"). By creating a site or using the Service, you agree to these terms. If you use it for a business, you agree on behalf of that business.`,
    ],
    sections: [
      {
        h: "1. The Service",
        p: [
          "SimpleBookMe lets businesses create a website, show their services and prices, take booking requests, and manage appointments, clients, payments, reminders and related tools. Some features depend on your plan. Free tools (calculators, QR codes, flyers and similar) can be used without an account.",
        ],
      },
      {
        h: "2. Your account and edit link",
        list: [
          "You must be at least 18 and use the Service for a real business or professional activity.",
          "Your private edit link works like a password. Keep it safe and don't share it with anyone you don't trust. Some private data (such as your clients) also needs a code we email to you.",
          "You're responsible for what happens through your edit link and for keeping your contact email up to date.",
          "If you think someone else has your link, contact us and we'll help you secure your account.",
        ],
      },
      {
        h: "3. Your content and your clients' data",
        p: [
          "You keep ownership of everything you add: text, photos, prices, and the information about your clients and their pets. You give us permission to store, display and process it only as needed to run the Service for you (for example, to show your website, send your booking emails and reminders, and keep backups).",
          "You are responsible for your relationship with your clients. In particular, you confirm that you have the right to collect and use their information, that you'll tell them how you use it (your own privacy notice), that you have their consent where the law requires it (for example, before texting them), and that your services, prices and policies are lawful.",
          "We handle your clients' information on your behalf and according to our Privacy Policy. We don't sell it and don't use it to advertise to them.",
        ],
      },
      {
        h: "4. Acceptable use",
        p: ["You agree not to use the Service to:"],
        list: [
          "break any law, or infringe anyone's rights (including copyright and privacy);",
          "send spam or messages people didn't agree to receive;",
          "impersonate another person or business, or mislead clients;",
          "upload malware, or try to access accounts or data that aren't yours;",
          "overload, scrape or disrupt the Service, or get around its limits.",
        ],
      },
      {
        h: "5. Plans, billing and cancellation",
        list: [
          "New sites get a free start (currently your first 100 bookings, for up to 90 days). After that, online booking pauses until you choose a paid plan. Your website stays online.",
          "Paid plans (and add-ons such as extra team members) are billed monthly in advance in USD or CAD, plus applicable taxes, through our payment processor, Stripe. Current prices are on our pricing page.",
          "You can cancel anytime from Subscription in your editor. Your plan stays on until the end of the period you paid for. We don't refund partial months, except where the law requires it.",
          "Changes to your plan or team seats are prorated by Stripe.",
          "We may change prices. We'll tell you at least 30 days before a change affects your plan.",
        ],
      },
      {
        h: "6. Payments from your clients",
        p: [
          "If you take card payments, deposits or tips, the money goes to your own Stripe account, under Stripe's terms between you and Stripe. SimpleBookMe is not a party to those payments and doesn't hold your funds. Refunds, disputes and taxes on those payments are your responsibility.",
        ],
      },
      {
        h: "7. Emails and text messages",
        p: [
          "We send booking emails and, on plans that include it, text messages on your behalf. Monthly limits apply. Delivery depends on email and phone carriers, so we can't guarantee that every message arrives or arrives on time.",
        ],
      },
      {
        h: "8. Availability and backups",
        p: [
          'We work to keep the Service available and your data safe, but it is provided "as is" and "as available", without guarantees of uninterrupted or error-free operation. Pet grooming sites can download their data at any time (Account & data), and we recommend doing so regularly.',
        ],
      },
      {
        h: "9. Deleting your account; suspension",
        list: [
          "You can delete your account anytime in your editor (Account & data). You have 7 days to change your mind; after that, your site and its data are deleted, as described in our Privacy Policy.",
          "We may suspend or close an account that breaks these terms, puts others at risk, or remains unpaid. Where reasonable, we'll warn you first and give you a chance to download your data.",
        ],
      },
      {
        h: "10. Limitation of liability",
        p: [
          "To the extent the law allows, SimpleBookMe is not liable for indirect or consequential losses (such as lost profits, lost bookings or lost data), and our total liability for any claim relating to the Service is limited to the amount you paid us in the 12 months before the claim, or CAD $100 if that is more. Nothing in these terms limits liability that cannot be limited by law.",
        ],
      },
      {
        h: "11. Indemnity",
        p: [
          "You agree to cover SimpleBookMe's reasonable costs if a claim is made against us because of your content, your services, how you used your clients' information, or your breach of these terms.",
        ],
      },
      {
        h: "12. Changes to these terms",
        p: [
          "We may update these terms. If a change is important, we'll tell you by email or in your editor before it takes effect. Continuing to use the Service after that means you accept the updated terms.",
        ],
      },
      {
        h: "13. Governing law",
        p: [
          "These terms are governed by the laws of British Columbia and the federal laws of Canada that apply there. Any dispute will be handled by the courts of British Columbia, unless the law where you live gives you the right to go to your local courts.",
        ],
      },
      {
        h: "14. Contact",
        p: [`Questions about these terms: ${EMAIL}.`],
      },
    ],
  },

  privacy: {
    title: "Privacy Policy",
    description: "What personal information SimpleBookMe collects, why, who processes it, how long we keep it, and how to access, export or delete it.",
    intro: [
      "This policy explains how SimpleBookMe handles personal information: what we collect, why, who helps us process it, how long we keep it, and your choices. SimpleBookMe is operated by its founder from British Columbia, Canada.",
      `The person responsible for the protection of personal information is the founder of SimpleBookMe. You can reach them at ${EMAIL}.`,
    ],
    sections: [
      {
        h: "1. Two kinds of information, two roles",
        list: [
          "Business owners (our customers): when you create and run a site, we are responsible for your information.",
          "Your clients (for example, pet owners who book with you): when they book through your site, or when you add them, we store and process their information on your behalf, following your instructions. You decide what to collect and how to use it, and you're responsible to them for it. If a client asks us about their data, we'll refer them to you and help you respond.",
        ],
      },
      {
        h: "2. What we collect",
        p: ["About business owners:"],
        list: [
          "account and website details: business name, contact email and phone, address or service area, logo, photos, services, prices, hours and settings;",
          "team members you add: names, photos, email addresses, hours and commission rates;",
          "billing details: your plan, billing country and status. Card numbers are handled by Stripe; we never see or store them;",
          "messages you send us, and technical information such as IP address, browser and logs, used for security and to fix problems.",
        ],
      },
      {
        h: "",
        p: ["About your clients (stored for you):"],
        list: [
          "name, email, phone and, for mobile visits, address and approximate location;",
          "pet details you or they provide: name, type, breed, size, coat, preferences, vaccination records, health, behaviour and care notes;",
          "booking history, messages, report cards, invoices, payments and tips, waitlist entries, and text message history;",
          "consents they give, such as agreeing to your grooming policy or asking for text reminders.",
        ],
      },
      {
        h: "3. Why we use it",
        list: [
          "to run the Service: show your website, take bookings, and send confirmations, reminders, invoices and other messages on your behalf;",
          "to bill your plan and give you support;",
          "to keep the Service secure, prevent abuse and fix problems;",
          "to improve the Service using aggregated, non-identifying statistics;",
          "to send you (business owners) important account notices and, occasionally, product news. You can opt out of news anytime.",
        ],
        p: ["We do not sell personal information, and we do not use your clients' information to advertise to them."],
      },
      {
        h: "4. Cookies and analytics",
        list: [
          "On SimpleBookMe's own pages (for example, our home and pricing pages), we use the Google Ads tag to measure whether our ads lead to sign-ups. It may set cookies. It is not loaded on your website for your clients, or on private pages such as your editor.",
          "We use Vercel Web Analytics and Speed Insights for aggregated visit and performance statistics. They don't use cookies.",
          "Your browser may store small items locally (for example, an unfinished setup or your chosen groomer) so pages work as you expect.",
        ],
      },
      {
        h: "5. Who processes data for us",
        p: [
          "We use trusted service providers to run the Service. They process data only to provide their service to us:",
        ],
        list: [
          "Supabase: database and photo storage;",
          "Vercel: website hosting;",
          "Resend: sending emails;",
          "Twilio: sending and receiving text messages;",
          "Stripe: subscription billing, and card payments to businesses that connect their own Stripe account;",
          "Google: ad measurement on our own pages;",
          "OpenStreetMap services (Nominatim, Photon and map tiles): finding addresses and showing maps.",
        ],
      },
      {
        h: "",
        p: [
          "Some of these providers store or process information outside Canada, including in the United States, where it may be subject to the laws of that country. We choose providers with strong security practices.",
        ],
      },
      {
        h: "6. How long we keep it",
        list: [
          "While your account is open, we keep your site's data so the Service works.",
          "When you delete your account, you have 7 days to change your mind. Then your website, bookings, clients, pets, photos and settings are deleted from our database and storage. Copies in backups are overwritten within 30 days.",
          "Stripe keeps its own billing and payment records as required by law. Emails and texts already delivered stay in the recipients' inboxes.",
          "Security logs are kept for a limited time.",
        ],
      },
      {
        h: "7. Security",
        p: [
          "Data is encrypted in transit (HTTPS). Only our servers can read the database: the public parts of our website can't access it. Private pages need your private link, and client data also needs a code sent to your email. No system is perfectly secure; if a breach creates a real risk of significant harm, we'll notify you and the authorities as the law requires.",
        ],
      },
      {
        h: "8. Your rights and choices",
        list: [
          `Access and correction: you can see and edit your information in your editor, or ask us at ${EMAIL}.`,
          "Export: pet grooming sites can download all their data as CSV files (Account & data → Download my data).",
          "Deletion: delete your account in Account & data, or ask us.",
          "Withdrawing consent: you can stop optional emails anytime; some processing is needed to run the Service.",
          "Your clients: they can ask you, the business, to access, correct or delete their information. You can do this in Clients, and we'll help if needed.",
        ],
        p: [
          "We answer requests within 30 days. If you're not satisfied, you can contact the Office of the Information and Privacy Commissioner for British Columbia, the Office of the Privacy Commissioner of Canada or, in Quebec, the Commission d'accès à l'information.",
        ],
      },
      {
        h: "9. Children",
        p: ["The Service is for businesses and is not directed to children. We don't knowingly collect information from children under 16 except where a business enters it for its own clients."],
      },
      {
        h: "10. Changes",
        p: ["We may update this policy. If a change is important, we'll tell business owners by email or in the editor before it applies. The date at the top shows the latest version."],
      },
      {
        h: "11. Contact",
        p: [`Privacy questions or requests: ${EMAIL}.`],
      },
    ],
  },

  security: {
    title: "Responsible disclosure",
    description: "How to report a security vulnerability in SimpleBookMe, what's in scope, and our safe harbour for good-faith research.",
    intro: [
      `Keeping our customers' and their clients' data safe matters to us. If you believe you've found a security vulnerability in SimpleBookMe, please tell us at ${EMAIL} with "Security" in the subject. We appreciate your help.`,
    ],
    sections: [
      {
        h: "How to report",
        list: [
          "Describe the issue, where it is (URL or feature) and the steps to reproduce it. Screenshots or a short video help.",
          "Tell us the impact you think it has.",
          "Include how to contact you, and whether you'd like to be thanked publicly.",
        ],
      },
      {
        h: "What we'll do",
        list: [
          "Confirm we received your report within 3 business days.",
          "Investigate, keep you informed, and fix confirmed issues as quickly as we can based on their severity.",
          "Let you know when it's fixed, and credit you if you'd like.",
        ],
      },
      {
        h: "Please",
        list: [
          "Only test against a site you created yourself. Never access, change or delete other people's data beyond the minimum needed to show the problem. If you reach someone else's data, stop and tell us.",
          "Don't run denial-of-service tests, send spam, or use social engineering or physical attacks.",
          "Give us reasonable time to fix the issue (up to 90 days) before sharing any details publicly.",
        ],
      },
      {
        h: "Safe harbour",
        p: [
          "If you act in good faith and follow this policy, we won't take legal action against you or ask others to, and we'll consider your research authorized.",
        ],
      },
      {
        h: "Out of scope",
        list: [
          "reports from automated scanners without a demonstrated impact;",
          "missing security headers, SPF/DKIM/DMARC settings or best-practice suggestions without a real risk;",
          "clickjacking on pages with no sensitive actions, self-XSS, or logout CSRF;",
          "rate limiting on non-sensitive actions;",
          "issues in third-party services we use (please report those to them directly);",
          "the public sharing links that businesses intentionally send to their clients (for example, pet profile links), unless you can show a way to guess or misuse them.",
        ],
      },
      {
        h: "Rewards",
        p: ["We're a small company and don't run a paid bug bounty right now, but we're grateful and happy to thank you publicly."],
      },
    ],
  },
};
