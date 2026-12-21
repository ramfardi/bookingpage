"use client";

import { useState } from "react";

import { NumberField, money, toolCard } from "./toolUi";

/*
 * Mobile grooming travel fee calculator. Cost of each km (or mile) driven
 * to a client = vehicle cost (fuel + wear) + the groomer's time behind the
 * wheel, optionally counting the drive back. Suggests a "free within X,
 * then $Y per km" fee and shows what each distance costs.
 */

type Unit = "km" | "mi";

const DISTANCES: Record<Unit, number[]> = {
  km: [5, 10, 15, 20, 25, 30, 40, 50],
  mi: [3, 5, 10, 15, 20, 25, 30],
};

export default function TravelFeeCalculator() {
  const [unit, setUnit] = useState<Unit>("km");
  // km mode: $/L and L/100 km. mi mode: $/gallon and mpg.
  const [fuelPrice, setFuelPrice] = useState(1.85);
  const [consumption, setConsumption] = useState(14);
  const [fuelPriceMi, setFuelPriceMi] = useState(3.5);
  const [mpg, setMpg] = useState(16);
  const [wear, setWear] = useState(0.12);
  const [wearMi, setWearMi] = useState(0.2);
  const [pay, setPay] = useState(35);
  const [speed, setSpeed] = useState(40);
  const [speedMi, setSpeedMi] = useState(25);
  const [bothWays, setBothWays] = useState(false);
  const [free, setFree] = useState(5);
  const [freeMi, setFreeMi] = useState(3);

  const km = unit === "km";
  const vehiclePerUnit = km ? (fuelPrice * consumption) / 100 + wear : (mpg > 0 ? fuelPriceMi / mpg : 0) + wearMi;
  const timePerUnit = (km ? speed : speedMi) > 0 ? pay / (km ? speed : speedMi) : 0;
  const perUnit = (vehiclePerUnit + timePerUnit) * (bothWays ? 2 : 1);
  const suggested = Math.ceil(perUnit * 20) / 20; // round up to 5 cents
  const freeZone = km ? free : freeMi;
  const rows = DISTANCES[unit].map((d) => ({
    d,
    cost: d * perUnit,
    fee: Math.max(0, d - freeZone) * suggested,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className={toolCard}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Your van and your time</h2>
          <div className="flex rounded-xl border border-slate-300 p-1 text-sm" role="group" aria-label="Distance unit">
            {(["km", "mi"] as Unit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`rounded-lg px-3 py-1 font-semibold ${unit === u ? "bg-teal-700 text-white" : "text-slate-600"}`}
              >
                {u === "km" ? "km" : "miles"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {km ? (
            <>
              <NumberField key="fp" label="Fuel price" value={fuelPrice} onChange={setFuelPrice} prefix="$" suffix="per litre" />
              <NumberField key="cons" label="Fuel use" value={consumption} onChange={setConsumption} suffix="L / 100 km" hint="Grooming vans: often 12–18." />
              <NumberField key="wear" label="Wear & maintenance" value={wear} onChange={setWear} prefix="$" suffix="per km" hint="Tires, oil, repairs, depreciation." />
              <NumberField key="spd" label="Average speed in town" value={speed} onChange={setSpeed} suffix="km/h" />
            </>
          ) : (
            <>
              <NumberField key="fpm" label="Fuel price" value={fuelPriceMi} onChange={setFuelPriceMi} prefix="$" suffix="per gallon" />
              <NumberField key="mpg" label="Fuel economy" value={mpg} onChange={setMpg} suffix="mpg" hint="Grooming vans: often 12–20." />
              <NumberField key="wearm" label="Wear & maintenance" value={wearMi} onChange={setWearMi} prefix="$" suffix="per mile" hint="Tires, oil, repairs, depreciation." />
              <NumberField key="spdm" label="Average speed in town" value={speedMi} onChange={setSpeedMi} suffix="mph" />
            </>
          )}
          <NumberField label="Your pay per hour" value={pay} onChange={setPay} prefix="$" hint="Driving time is working time." />
          {km ? (
            <NumberField key="free" label="Free travel zone" value={free} onChange={setFree} suffix="km" hint="No fee for clients this close." />
          ) : (
            <NumberField key="freem" label="Free travel zone" value={freeMi} onChange={setFreeMi} suffix="miles" hint="No fee for clients this close." />
          )}
        </div>
        <label className="mt-5 flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={bothWays} onChange={(e) => setBothWays(e.target.checked)} />
          <span>
            <span className="font-medium text-slate-800">Count the drive back too</span>
            <span className="block text-slate-500">Tick it for one-off trips to far clients. Leave it off if you usually drive on to your next client.</span>
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-6">
        <div className={`${toolCard} border-teal-200`}>
          <h2 className="text-xl font-bold">Your travel fee</h2>
          <p className="mt-3 text-slate-600">Each {km ? "km" : "mile"} to a client really costs you</p>
          <p className="text-4xl font-extrabold text-teal-800">{money(Math.round(perUnit * 100) / 100)}</p>
          <p className="mt-1 text-sm text-slate-500">
            {money(Math.round(vehiclePerUnit * 100) / 100)} van + {money(Math.round(timePerUnit * 100) / 100)} your time
            {bothWays ? ", both ways" : ""}
          </p>
          <div className="mt-5 rounded-2xl bg-teal-50 p-4 text-teal-900">
            <p className="text-sm font-semibold uppercase tracking-wide">Suggested fee</p>
            <p className="mt-1 text-xl font-bold">
              Free within {freeZone} {km ? "km" : "miles"}, then {money(suggested)} per {km ? "km" : "mile"}
            </p>
          </div>
        </div>

        <div className={toolCard}>
          <h2 className="text-xl font-bold">What each trip costs you, and what the client pays</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-slate-500">
                  <th className="py-2 pr-3 font-medium">Distance</th>
                  <th className="py-2 pr-3 font-medium">Your cost</th>
                  <th className="py-2 font-medium">Travel fee</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.d} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 pr-3">
                      {r.d} {km ? "km" : "mi"}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{money(Math.round(r.cost * 100) / 100)}</td>
                    <td className="py-2.5 font-bold text-teal-800">{r.fee > 0 ? money(Math.round(r.fee * 100) / 100) : "Free"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            The free zone is a cost you choose to absorb: build it into your groom prices, or keep it small.
          </p>
        </div>
      </div>
    </div>
  );
}
