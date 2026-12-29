"use client";

import { useEffect, useState } from "react";
import { getCustomerConfigFromHost } from "@/app/lib/getCustomer";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import type { LandingConfig } from "@/app/lib/landingConfig";
import TimePicker from "@/components/booking/TimePicker";
import DepositNotice from "@/components/booking/DepositNotice";
import AgreementCheckbox from "@/components/booking/AgreementCheckbox";
import WaitlistForm from "@/components/booking/WaitlistForm";
import MobileLocationField, {
  MobileBanner,
  serviceOptionLabel,
  type ClientLocation,
} from "@/components/booking/MobileLocationField";
import { isMobileService } from "@/app/lib/mobileService";
import { activeDeposit } from "@/app/lib/deposit";

type BookingService = {
  label: string;
};

export default function BookingPage() {
  const [customer, setCustomer] = useState<
    CustomerConfig | LandingConfig | null
  >(null);

  const [mode, setMode] = useState<"sales" | "client">("sales");
  const [customerKey, setCustomerKey] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedService, setSelectedService] = useState("");
  const [driveMinutes, setDriveMinutes] = useState(0);
  const [clientLocation, setClientLocation] = useState<ClientLocation | null>(null);
  const [slotRefresh, setSlotRefresh] = useState(0);

  useEffect(() => {
    async function load() {
      const hostname = window.location.hostname;
      const result = await getCustomerConfigFromHost(hostname);

      setCustomer(result.config);
      setMode(result.mode);
      setCustomerKey(result.key);
    }

    load();
  }, []);

  if (!customer) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading…</p>
      </main>
    );
  }

  if (mode !== "client") return null;

  const customerConfig = customer as CustomerConfig;

  // 🔁 NORMALIZE SERVICES FOR BOOKING DROPDOWN
	const bookingServices: BookingService[] = Array.from(
	  new Map<string, BookingService>(
		[
		  // 1️⃣ Default services
		  ...(customerConfig.services ?? []).map(
			(s): [string, BookingService] => [s, { label: s }]
		  ),

		  // 2️⃣ Legacy pricing rows
		  ...(customerConfig.pricing?.rows ?? []).map(
			(row): [string, BookingService] => [
			  row.name,
			  { label: row.name },
			]
		  ),

		  // 3️⃣ New editor services
		  ...(customerConfig.pricing?.items ?? []).map(
			(item): [string, BookingService] => [
			  item.label,
			  { label: item.label },
			]
		  ),
		]
	  ).values()
	);



  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!customerKey) return;

    setLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const payload = {
      customerKey,
      service: formData.get("service"),
      preferred_date: formData.get("preferred_date"),
      preferred_time: formData.get("preferred_time"),
      customer_email: formData.get("email"),
      client_location: formData.get("client_location"),
      agreement: formData.get("agreement"),
      agreement_version: formData.get("agreement_version"),
      company: formData.get("company"),
    };

    try {
      const res = await fetch("/api/send-booking-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const result = await res.json().catch(() => null);
        throw new Error(result?.error || "Something went wrong. Please try again.");
      }

      // A deposit (if any) is paid after confirmation, via the email link.
      setSubmitted(true);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setSlotRefresh((n) => n + 1);
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="bg-white rounded-2xl shadow-md p-8 text-center max-w-md">
          <h1 className="text-2xl font-bold">Request sent</h1>
          <p className="mt-3 text-gray-600">
            Check your email for confirmation and calendar invite.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center px-6">
      <div className="bg-white rounded-3xl shadow-xl p-10 max-w-xl w-full">
        <h1 className="text-3xl font-bold text-center">
          Book an appointment
        </h1>

        <p className="mt-3 text-center text-gray-600">
          Request an appointment with {customerConfig.businessName}
        </p>

        {activeDeposit(customerConfig) && (
          <DepositNotice
            deposit={activeDeposit(customerConfig)!}
            businessName={customerConfig.businessName}
          />
        )}

        {customerConfig.entitlements?.bookingOpen === false && (
          <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Online booking is paused because your free period has ended. Clients see your phone and email
            instead of this form. Choose a plan in your editor (Billing) to turn booking back on.
          </p>
        )}

        <MobileBanner customer={customerConfig} service={selectedService} />

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
          />

          <select
            name="service"
            required
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="select-chevron w-full border rounded-xl p-3 pr-10"
          >
            <option value="">Select service</option>

            {bookingServices.map((service) => (
              <option key={service.label} value={service.label}>
                {serviceOptionLabel(customerConfig, service.label)}
              </option>
            ))}
          </select>

          {/* Only when the chosen service is done at the client's place (salon services: no location). */}
          {isMobileService(customerConfig, selectedService) && (
            <MobileLocationField
              siteId={customerKey}
              customer={customerConfig}
              onDriveMinutes={setDriveMinutes}
              onLocation={setClientLocation}
            />
          )}
          <TimePicker
            siteId={customerKey}
            service={selectedService}
            refreshKey={slotRefresh}
            travelMinutes={isMobileService(customerConfig, selectedService) ? driveMinutes : 0}
            location={isMobileService(customerConfig, selectedService) ? clientLocation : null}
          />

          {/* Pro: no time that works? Join the waitlist */}
          <WaitlistForm siteId={customerKey} customer={customerConfig} service={selectedService} />

          <input
            type="email"
            name="email"
            required
            placeholder="Your email"
            className="w-full border rounded-xl p-3"
          />

          <AgreementCheckbox customer={customerConfig} />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-50"
          >
            {loading ? "Sending..." : "Request appointment"}
          </button>
        </form>
      </div>
    </main>
  );
}
