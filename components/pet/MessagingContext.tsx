"use client";

import { createContext, useContext } from "react";
import type { ClientLanguage } from "@/app/lib/i18n";

/*
 * How the groomer's one-tap messages to clients go out (components/pet/TextButtons.tsx):
 * the site's client language and WhatsApp instead of texts. Provided by the
 * editor (app/site/[siteId]/page.tsx) around Clients, Upcoming and Route.
 */
export type Messaging = { lang: ClientLanguage; whatsapp: boolean; callingCode?: string };

const MessagingContext = createContext<Messaging>({ lang: "en", whatsapp: false });

export const MessagingProvider = MessagingContext.Provider;
export const useMessaging = () => useContext(MessagingContext);
