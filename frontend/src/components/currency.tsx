"use client";

import { useEffect, useState } from "react";

export type CurrencyCode = "USD" | "RWF";

const CURRENCY_KEY = "grand-hills-currency";
const RATE_KEY = "grand-hills-usd-rwf-rate";
const DEFAULT_RATE = 1500;

export function useCurrency() {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [rate, setRate] = useState(DEFAULT_RATE);

  useEffect(() => {
    const sync = () => {
      const savedCurrency = window.localStorage.getItem(CURRENCY_KEY);
      const savedRate = Number(window.localStorage.getItem(RATE_KEY));

      if (savedCurrency === "USD" || savedCurrency === "RWF") {
        setCurrency(savedCurrency);
      }
      if (Number.isFinite(savedRate) && savedRate > 0) {
        setRate(savedRate);
      }
    };

    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("grand-hills-currency-change", sync);

    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("grand-hills-currency-change", sync);
    };
  }, []);

  const update = (nextCurrency: CurrencyCode, nextRate = rate) => {
    const safeRate =
      Number.isFinite(nextRate) && nextRate > 0 ? nextRate : DEFAULT_RATE;

    window.localStorage.setItem(CURRENCY_KEY, nextCurrency);
    window.localStorage.setItem(RATE_KEY, String(safeRate));
    setCurrency(nextCurrency);
    setRate(safeRate);
    window.dispatchEvent(new Event("grand-hills-currency-change"));
  };

  const formatMoney = (value: number | string | null | undefined) => {
    const amount = Number(value || 0);
    const converted = currency === "RWF" ? amount * rate : amount;

    return new Intl.NumberFormat(currency === "RWF" ? "en-RW" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "RWF" ? 0 : 2,
    }).format(converted);
  };

  return { currency, rate, update, formatMoney };
}

export function CurrencySwitcher() {
  const { currency, update } = useCurrency();
  const [open, setOpen] = useState(false);

  const chooseCurrency = (nextCurrency: CurrencyCode) => {
    update(nextCurrency);
    setOpen(false);
  };

  return (
    <div className="relative z-[60]">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Display currency: ${currency}. Click to change currency.`}
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#d4ad62]/70 bg-white/5 px-3 py-2 text-xs font-bold text-[#f0d28e] shadow-sm transition hover:border-[#e5c47e] hover:bg-white/10 hover:text-white sm:text-sm"
      >
        <span aria-hidden="true">◎</span>
        {currency}
        <span className={`text-[10px] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose display currency"
          className="absolute right-0 top-full mt-2 min-w-[150px] overflow-hidden rounded-xl border border-[#e7dfcf] bg-white p-1.5 text-[#173b2e] shadow-[0_16px_40px_rgba(0,0,0,0.22)]"
        >
          <button
            type="button"
            role="menuitemradio"
            aria-checked={currency === "USD"}
            onClick={() => chooseCurrency("USD")}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#f5efdf] ${
              currency === "USD" ? "bg-[#f5efdf] text-[#8b6728]" : ""
            }`}
          >
            <span>🇺🇸 USD ($)</span>
            {currency === "USD" && <span aria-hidden="true">✓</span>}
          </button>
          <button
            type="button"
            role="menuitemradio"
            aria-checked={currency === "RWF"}
            onClick={() => chooseCurrency("RWF")}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#f5efdf] ${
              currency === "RWF" ? "bg-[#f5efdf] text-[#8b6728]" : ""
            }`}
          >
            <span>🇷🇼 RWF (Fr)</span>
            {currency === "RWF" && <span aria-hidden="true">✓</span>}
          </button>
        </div>
      )}
    </div>
  );
}
