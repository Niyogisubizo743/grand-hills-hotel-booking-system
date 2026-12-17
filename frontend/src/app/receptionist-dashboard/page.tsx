
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CurrencySwitcher, useCurrency } from "@/components/currency";

const API_URL =
  process.env.NEXT_PUBLIC_DJANGO_API_URL || "https://grand-hills-hotel-backend.onrender.com";

type Row = Record<string, any>;

type Section =
  | "overview"
  | "bookings"
  | "checkin"
  | "checkout"
  | "guests"
  | "rooms"
  | "payments";

type ModalType = "new-booking" | "edit-booking" | "edit-guest" | null;

const NAV: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "bookings", label: "Bookings", icon: "▤" },
  { id: "checkin", label: "Guest check-in", icon: "↘" },
  { id: "checkout", label: "Guest check-out", icon: "↗" },
  { id: "guests", label: "Guests", icon: "♙" },
  { id: "rooms", label: "Rooms", icon: "▣" },
  { id: "payments", label: "Payments", icon: "＄" },
];

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

const dateText = (value: any) => {
  if (!value) return "—";
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const titleCase = (value: any) =>
  String(value || "—")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const statusStyle = (value: any) => {
  const status = String(value || "").toLowerCase();

  if (
    ["confirmed", "paid", "available", "checked_in"].includes(status)
  ) {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (["pending", "maintenance"].includes(status)) {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }

  if (["cancelled", "failed", "checked_out", "unavailable"].includes(status)) {
    return "bg-rose-50 text-rose-700 ring-rose-200";
  }

  return "bg-slate-100 text-slate-700 ring-slate-200";
};

function Status({ value }: { value: any }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyle(
        value
      )}`}
    >
      {titleCase(value)}
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-7 text-center text-sm text-slate-500">
      <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-xl text-slate-400">
        ◇
      </div>
      {text}
    </div>
  );
}

function getArray(result: any, key: string): Row[] {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.[key])) return result[key];
  return [];
}

function getImageUrl(path: any): string {
  if (!path) return "";
  const value = String(path);

  if (/^(https?:\/\/|data:)/i.test(value)) return value;

  return `${API_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}

export default function ReceptionistDashboardPage() {
  const { formatMoney } = useCurrency();

  const [section, setSection] = useState<Section>("overview");
  const [account, setAccount] = useState<Row | null>(null);
  const [data, setData] = useState<Row>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<Record<string, string>>(
    {}
  );

  const [modal, setModal] = useState<ModalType>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const [guestOptions, setGuestOptions] = useState<Row[]>([]);
  const [roomOptions, setRoomOptions] = useState<Row[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Row | null>(null);
  const [selectedGuest, setSelectedGuest] = useState<Row | null>(null);

  const [bookingForm, setBookingForm] = useState({
    guest_id: "",
    room_id: "",
    check_in: "",
    check_out: "",
  });

  const [guestForm, setGuestForm] = useState({
    full_name: "",
    phone: "",
  });

  const getToken = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) {
      window.location.href = "/login";
      throw new Error("Your session has expired. Please sign in again.");
    }

    return token;
  }, []);

  const apiRequest = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const token = await getToken();

      const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      const payload = await response.json().catch(() => ({}));

      if (response.status === 401) {
        await supabase.auth.signOut();
        window.location.href = "/login";
        throw new Error("Your session is no longer valid. Please sign in again.");
      }

      if (!response.ok) {
        const detail =
          payload.message ||
          payload.detail ||
          payload.error ||
          (typeof payload === "object"
            ? Object.values(payload).flat().join(" ")
            : "");

        throw new Error(detail || `Request failed (${response.status}).`);
      }

      return payload;
    },
    [getToken]
  );

  const loadSection = useCallback(
    async (target: Section) => {
      const paths: Record<Section, string> = {
        overview: "/api/hotel/receptionist/overview/",
        bookings: "/api/hotel/receptionist/bookings/",
        checkin: "/api/hotel/receptionist/bookings/",
        checkout: "/api/hotel/receptionist/bookings/",
        guests: "/api/hotel/receptionist/guests/",
        rooms: "/api/hotel/receptionist/rooms/",
        payments: "/api/hotel/receptionist/payments/",
      };

      const result = await apiRequest(paths[target]);
      setData((previous) => ({ ...previous, [target]: result }));
      return result;
    },
    [apiRequest]
  );

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const profileResponse = await apiRequest("/api/accounts/me/");
        const current = profileResponse.account ?? profileResponse;
        const role = String(current.role || "").toUpperCase();

        if (role !== "RECEPTIONIST") {
          window.location.href =
            role === "ADMIN" ? "/admin-dashboard" : "/guest-dashboard";
          return;
        }

        if (active) setAccount(current);
        await loadSection("overview");
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load receptionist dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [apiRequest, loadSection]);

  async function changeSection(next: Section) {
    setSection(next);
    setMobileNav(false);
    setSearch("");
    setError("");
    setNotice("");
    setLoading(true);

    try {
      await loadSection(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load this section.");
    } finally {
      setLoading(false);
    }
  }

  async function refreshCurrent() {
    setLoading(true);
    setError("");

    try {
      await loadSection(section);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh data.");
    } finally {
      setLoading(false);
    }
  }

  async function updateBooking(id: string | number, status: string) {
    setSavingId(id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `/api/hotel/receptionist/bookings/${id}/status/`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setNotice(result.message || "Reservation updated successfully.");
      await Promise.all([loadSection(section), loadSection("overview")]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update reservation.");
    } finally {
      setSavingId(null);
    }
  }

  async function recordPayment(id: string | number) {
    setSavingId(id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `/api/hotel/receptionist/bookings/${id}/payment/`,
        {
          method: "POST",
          body: JSON.stringify({
            method: paymentMethod[String(id)] || "Cash",
          }),
        }
      );

      setNotice(result.message || "Payment recorded successfully.");

      await Promise.all([
        loadSection("payments"),
        loadSection("bookings"),
        loadSection("overview"),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to record payment.");
    } finally {
      setSavingId(null);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function loadBookingFormOptions() {
    setModalLoading(true);
    setModalError("");

    try {
      const [guestResult, roomResult] = await Promise.all([
        apiRequest("/api/hotel/receptionist/guests/"),
        apiRequest("/api/hotel/receptionist/rooms/"),
      ]);

      setGuestOptions(getArray(guestResult, "guests"));
      setRoomOptions(getArray(roomResult, "rooms"));
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Unable to load guests and rooms."
      );
    } finally {
      setModalLoading(false);
    }
  }

  async function openNewBooking() {
    setModal("new-booking");
    setSelectedBooking(null);
    setSelectedGuest(null);
    setBookingForm({
      guest_id: "",
      room_id: "",
      check_in: "",
      check_out: "",
    });

    await loadBookingFormOptions();
  }

  async function openEditBooking(booking: Row) {
    setModal("edit-booking");
    setSelectedBooking(booking);
    setSelectedGuest(null);
    setBookingForm({
      guest_id: String(booking.guest_id || booking.guest?.id || ""),
      room_id: String(booking.room_id || booking.room?.id || ""),
      check_in: String(booking.check_in || "").slice(0, 10),
      check_out: String(booking.check_out || "").slice(0, 10),
    });

    await loadBookingFormOptions();
  }

  function openEditGuest(guest: Row) {
    setSelectedGuest(guest);
    setSelectedBooking(null);
    setGuestForm({
      full_name: guest.full_name || "",
      phone: guest.phone || "",
    });
    setModalError("");
    setModal("edit-guest");
  }

  function closeModal() {
    if (modalSaving) return;
    setModal(null);
    setModalError("");
    setSelectedBooking(null);
    setSelectedGuest(null);
  }

  async function saveBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setModalError("");

    if (!bookingForm.room_id || !bookingForm.check_in || !bookingForm.check_out) {
      setModalError("Please complete all reservation fields.");
      return;
    }

    if (modal === "new-booking" && !bookingForm.guest_id) {
      setModalError("Please select an existing registered guest.");
      return;
    }

    if (modal === "edit-booking" && !selectedBooking?.id) {
      setModalError(
        "The reservation could not be identified. Please close this form and try again."
      );
      return;
    }

    if (bookingForm.check_in < todayISO()) {
      setModalError("Check-in date cannot be in the past.");
      return;
    }

    if (bookingForm.check_out <= bookingForm.check_in) {
      setModalError("Check-out must be after check-in.");
      return;
    }

    setModalSaving(true);

    try {
      const body: Row = {
        room_id: Number(bookingForm.room_id),
        check_in: bookingForm.check_in,
        check_out: bookingForm.check_out,
      };

      let result: Row;

      if (modal === "new-booking") {
        result = await apiRequest("/api/hotel/receptionist/bookings/", {
          method: "POST",
          body: JSON.stringify({
            ...body,
            guest_id: bookingForm.guest_id,
          }),
        });
      } else {
        result = await apiRequest(
          `/api/hotel/receptionist/bookings/${selectedBooking!.id}/`,
          {
            method: "PATCH",
            body: JSON.stringify(body),
          }
        );
      }

      setNotice(
        result.message ||
          (modal === "new-booking"
            ? "New reservation created successfully."
            : "Reservation updated successfully.")
      );

      setModal(null);
      setSelectedBooking(null);

      await Promise.all([loadSection("bookings"), loadSection("overview")]);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Unable to save this reservation."
      );
    } finally {
      setModalSaving(false);
    }
  }

  async function saveGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setModalError("");

    if (!selectedGuest?.id) {
      setModalError("Guest record could not be identified.");
      return;
    }

    if (!guestForm.full_name.trim()) {
      setModalError("Guest name is required.");
      return;
    }

    setModalSaving(true);

    try {
      const result = await apiRequest(
        `/api/hotel/receptionist/guests/${selectedGuest.id}/`,
        {
          method: "PATCH",
          body: JSON.stringify({
            full_name: guestForm.full_name.trim(),
            phone: guestForm.phone.trim(),
          }),
        }
      );

      setNotice(result.message || "Guest details updated successfully.");
      setModal(null);
      setSelectedGuest(null);
      await loadSection("guests");
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Unable to update guest details."
      );
    } finally {
      setModalSaving(false);
    }
  }

  async function cancelBooking(booking: Row) {
    const confirmed = window.confirm(
      `Cancel reservation #${booking.id}? This will change its status to cancelled. The reservation record will not be deleted.`
    );

    if (!confirmed) return;

    setSavingId(booking.id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `/api/hotel/receptionist/bookings/${booking.id}/cancel/`,
        { method: "POST" }
      );

      setNotice(result.message || "Reservation cancelled successfully.");
      await Promise.all([loadSection("bookings"), loadSection("overview")]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to cancel this reservation.");
    } finally {
      setSavingId(null);
    }
  }

  const rows: Row[] = useMemo((): Row[] => {
    const value = data[section];

    if (Array.isArray(value)) return value as Row[];
    if (Array.isArray(value?.bookings)) return value.bookings as Row[];
    if (Array.isArray(value?.rooms)) return value.rooms as Row[];
    if (Array.isArray(value?.guests)) return value.guests as Row[];
    if (Array.isArray(value?.payments)) return value.payments as Row[];
    if (Array.isArray(value?.arrivals)) return value.arrivals as Row[];
    if (Array.isArray(value?.departures)) return value.departures as Row[];

    return [];
  }, [data, section]);

  const filteredRows: Row[] = rows.filter((row: Row) =>
    JSON.stringify(row).toLowerCase().includes(search.toLowerCase())
  );

  const overview = data.overview?.overview ?? data.overview ?? {};

  const bookingRows: Row[] = Array.isArray(data.bookings?.bookings)
    ? data.bookings.bookings
    : Array.isArray(data.bookings)
      ? data.bookings
      : [];

  const arrivals: Row[] = Array.isArray(data.overview?.arrivals)
    ? data.overview.arrivals
    : bookingRows.filter(
        (booking: Row) =>
          booking.check_in === todayISO() &&
          String(booking.status).toLowerCase() === "confirmed"
      );

  const departures: Row[] = Array.isArray(data.overview?.departures)
    ? data.overview.departures
    : bookingRows.filter(
        (booking: Row) =>
          booking.check_out === todayISO() &&
          String(booking.status).toLowerCase() === "checked_in"
      );

  const sectionTitle =
    NAV.find((item) => item.id === section)?.label || "Overview";

  function renderOverview() {
    const metrics = [
      {
        label: "Total rooms",
        value: overview.total_rooms ?? "—",
        icon: "▣",
        tone: "bg-slate-100 text-slate-700",
      },
      {
        label: "Available rooms",
        value: overview.available_rooms ?? "—",
        icon: "✓",
        tone: "bg-emerald-50 text-emerald-700",
      },
      {
        label: "Today's arrivals",
        value: overview.arrivals_today ?? arrivals.length,
        icon: "↘",
        tone: "bg-sky-50 text-sky-700",
      },
      {
        label: "Today's departures",
        value: overview.departures_today ?? departures.length,
        icon: "↗",
        tone: "bg-amber-50 text-amber-700",
      },
    ];

    return (
      <div className="space-y-4">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071b3a] via-[#0b2b52] to-[#16416b] p-4 text-white shadow-lg sm:p-5">
          <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border-[28px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-24 right-36 h-48 w-48 rounded-full border-[28px] border-white/5" />

          <div className="relative z-10 max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#e3bd69]">
              Grand Hills Hotel · Front desk
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Welcome back
              {account?.full_name
                ? `, ${String(account.full_name).split(" ")[0]}`
                : ""}
              .
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-5 text-slate-200">
              Manage reservations, welcome arriving guests, coordinate
              departures and keep front desk operations running smoothly.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => changeSection("bookings")}
                className="rounded-lg bg-[#d5ad55] px-4 py-2.5 text-xs font-bold text-[#071b3a] shadow transition hover:bg-[#e8c879]"
              >
                Manage bookings
              </button>
              <button
                onClick={openNewBooking}
                className="rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                + New reservation
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b58a32]">
                Hotel at a glance
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#071b3a]">
                Today's operations
              </h3>
            </div>
            <button
              onClick={refreshCurrent}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Refresh data
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {metric.label}
                  </span>
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-lg text-base font-bold ${metric.tone}`}
                  >
                    {metric.icon}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-[#071b3a]">
                  {metric.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-3 xl:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#b58a32]">
                  Front desk schedule
                </p>
                <h3 className="mt-1 text-sm font-bold text-[#071b3a]">
                  Today's arrivals
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Guests expected to check in
                </p>
              </div>
              <button
                onClick={() => changeSection("checkin")}
                className="text-xs font-semibold text-[#0b2b52] hover:underline"
              >
                View all
              </button>
            </div>

            {arrivals.length ? (
              <div className="space-y-2">
                {arrivals.slice(0, 5).map((booking: Row) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {booking.guest_name ||
                          booking.guest?.full_name ||
                          booking.guest?.email ||
                          "Guest"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Room{" "}
                        {booking.room_number ||
                          booking.room?.room_number ||
                          "—"}{" "}
                        · Booking #{booking.id}
                      </p>
                    </div>
                    <Status value={booking.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm text-slate-500">
                No arrivals are scheduled for today.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#b58a32]">
                  Front desk schedule
                </p>
                <h3 className="mt-1 text-sm font-bold text-[#071b3a]">
                  Today's departures
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Guests expected to check out
                </p>
              </div>
              <button
                onClick={() => changeSection("checkout")}
                className="text-xs font-semibold text-[#0b2b52] hover:underline"
              >
                View all
              </button>
            </div>

            {departures.length ? (
              <div className="space-y-2">
                {departures.slice(0, 5).map((booking: Row) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {booking.guest_name ||
                          booking.guest?.full_name ||
                          booking.guest?.email ||
                          "Guest"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Room{" "}
                        {booking.room_number ||
                          booking.room?.room_number ||
                          "—"}{" "}
                        · Booking #{booking.id}
                      </p>
                    </div>
                    <Status value={booking.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm text-slate-500">
                No departures are scheduled for today.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[#e6d8b8] bg-gradient-to-r from-[#fffdf7] to-white p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b58a32]">
                Guest experience
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#071b3a]">
                Make every arrival feel special.
              </h3>
              <p className="mt-1 max-w-2xl text-xs text-slate-600">
                Keep reservations updated, prepare rooms before arrival and
                complete guest check-outs promptly.
              </p>
            </div>
            <button
              onClick={() => changeSection("rooms")}
              className="shrink-0 rounded-lg bg-[#0b2b52] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#16416b]"
            >
              View room inventory
            </button>
          </div>
        </section>
      </div>
    );
  }

  function renderBookingTable() {
    let list: Row[] = filteredRows;

    if (section === "checkin") {
      list = list.filter(
        (booking: Row) =>
          String(booking.status).toLowerCase() === "confirmed" &&
          booking.check_in <= todayISO()
      );
    }

    if (section === "checkout") {
      list = list.filter(
        (booking: Row) =>
          String(booking.status).toLowerCase() === "checked_in" &&
          booking.check_out <= todayISO()
      );
    }

    if (!list.length) {
      return (
        <Empty
          text={
            section === "checkin"
              ? "No guests are currently due to check in."
              : section === "checkout"
                ? "No guests are currently due to check out."
                : "No reservations found."
          }
        />
      );
    }

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-[#f5f7fa] text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              {[
                "Booking",
                "Guest",
                "Room",
                "Check-in",
                "Check-out",
                "Total",
                "Status",
                "Action",
              ].map((heading) => (
                <th key={heading} className="px-3 py-3 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((booking: Row) => {
              const bookingStatus = String(booking.status || "").toLowerCase();
              const canManage =
                section === "bookings" &&
                ["pending", "confirmed"].includes(bookingStatus);

              return (
                <tr key={booking.id} className="transition hover:bg-slate-50">
                  <td className="px-3 py-3 font-semibold text-[#0b2b52]">
                    #{booking.id}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-800">
                      {booking.guest_name ||
                        booking.guest?.full_name ||
                        booking.guest?.email ||
                        "Guest"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {booking.guest_email || booking.guest?.email || ""}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    {booking.room_number ||
                      booking.room?.room_number ||
                      "—"}
                  </td>
                  <td className="px-3 py-3">{dateText(booking.check_in)}</td>
                  <td className="px-3 py-3">{dateText(booking.check_out)}</td>
                  <td className="px-3 py-3 font-semibold">
                    {formatMoney(booking.total_price)}
                  </td>
                  <td className="px-3 py-3">
                    <Status value={booking.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {section === "checkin" && (
                        <button
                          disabled={savingId === booking.id}
                          onClick={() => updateBooking(booking.id, "checked_in")}
                          className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {savingId === booking.id ? "Saving…" : "Check in"}
                        </button>
                      )}

                      {section === "checkout" && (
                        <button
                          disabled={savingId === booking.id}
                          onClick={() =>
                            updateBooking(booking.id, "checked_out")
                          }
                          className="rounded-md bg-[#b58a32] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#9c7528] disabled:opacity-50"
                        >
                          {savingId === booking.id ? "Saving…" : "Check out"}
                        </button>
                      )}

                      {section === "bookings" && bookingStatus === "pending" && (
                        <button
                          disabled={savingId === booking.id}
                          onClick={() => updateBooking(booking.id, "confirmed")}
                          className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {savingId === booking.id ? "Saving…" : "Confirm"}
                        </button>
                      )}

                      {section === "bookings" &&
                        bookingStatus === "confirmed" && (
                          <button
                            onClick={() => changeSection("checkin")}
                            className="rounded-md border border-[#c49a42] px-2.5 py-1.5 text-[11px] font-semibold text-[#0b2b52] hover:bg-amber-50"
                          >
                            Check-in list
                          </button>
                        )}

                      {canManage && (
                        <>
                          <button
                            onClick={() => openEditBooking(booking)}
                            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            disabled={savingId === booking.id}
                            onClick={() => cancelBooking(booking)}
                            className="rounded-md border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function renderRooms() {
    if (!filteredRows.length) return <Empty text="No rooms found." />;

    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filteredRows.map((room: Row) => {
          const gallery: Row[] = Array.isArray(room.gallery_images)
            ? room.gallery_images
            : [];
          const firstGalleryImage =
            gallery.find((image: Row) => image.image || image.image_url)?.image ||
            gallery.find((image: Row) => image.image_url)?.image_url ||
            "";
          const imagePath =
            room.image || room.image_url || room.image_path || firstGalleryImage;
          const imageUrl = getImageUrl(imagePath);

          return (
            <article
              key={room.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="relative h-36 bg-slate-100">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={`Grand Hills Hotel Room ${room.room_number}`}
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-5xl text-slate-300">
                    🛏
                  </div>
                )}

                <div className="absolute left-2 top-2 rounded-full bg-[#071b3a]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {room.type || "Room"}
                </div>
                <div className="absolute right-2 top-2">
                  <Status value={room.status} />
                </div>
                {gallery.length > 0 && (
                  <div className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {gallery.length + (room.image ? 1 : 0)} photos
                  </div>
                )}
              </div>

              <div className="p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#b58a32]">
                  Accommodation
                </p>
                <h3 className="mt-1 text-xl font-bold text-[#071b3a]">
                  Room {room.room_number}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Capacity: {room.capacity ?? "—"} guest(s)
                </p>
                {room.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                    {room.description}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-base font-bold text-[#0b2b52]">
                      {formatMoney(room.price_per_night)}
                    </p>
                    <p className="text-[11px] text-slate-400">Per night</p>
                  </div>
                  <span className="rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
                    Room inventory
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  function renderGuests() {
    if (!filteredRows.length) return <Empty text="No guest records found." />;

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-[#f5f7fa] text-[11px] uppercase text-slate-500">
            <tr>
              {["Guest", "Email", "Phone", "Reservations", "Action"].map(
                (heading) => (
                  <th key={heading} className="px-3 py-3 font-semibold">
                    {heading}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.map((guest: Row) => (
              <tr key={guest.id} className="hover:bg-slate-50">
                <td className="px-3 py-3 font-semibold text-slate-800">
                  {guest.full_name || "—"}
                </td>
                <td className="px-3 py-3">{guest.email || "—"}</td>
                <td className="px-3 py-3">{guest.phone || "—"}</td>
                <td className="px-3 py-3">{guest.booking_count ?? 0}</td>
                <td className="px-3 py-3">
                  <button
                    onClick={() => openEditGuest(guest)}
                    className="rounded-md border border-[#c49a42] px-2.5 py-1.5 text-[11px] font-semibold text-[#0b2b52] hover:bg-amber-50"
                  >
                    Edit details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function renderPayments() {
    if (!filteredRows.length) return <Empty text="No payment records found." />;

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-[#f5f7fa] text-[11px] uppercase text-slate-500">
            <tr>
              {[
                "Booking",
                "Guest",
                "Room",
                "Amount",
                "Method",
                "Payment status",
                "Action",
              ].map((heading) => (
                <th key={heading} className="px-3 py-3 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.map((payment: Row) => {
              const paymentId = payment.booking_id || payment.id;

              return (
                <tr key={paymentId} className="hover:bg-slate-50">
                  <td className="px-3 py-3 font-semibold text-[#0b2b52]">
                    #{payment.booking_id || payment.booking?.id}
                  </td>
                  <td className="px-3 py-3">
                    {payment.guest_name ||
                      payment.booking?.guest_name ||
                      payment.booking?.guest?.full_name ||
                      "Guest"}
                  </td>
                  <td className="px-3 py-3">
                    {payment.room_number ||
                      payment.booking?.room_number ||
                      "—"}
                  </td>
                  <td className="px-3 py-3 font-semibold">
                    {formatMoney(payment.amount ?? payment.booking?.total_price)}
                  </td>
                  <td className="px-3 py-3">{payment.method || "—"}</td>
                  <td className="px-3 py-3">
                    <Status value={payment.status || "pending"} />
                  </td>
                  <td className="px-3 py-3">
                    {String(payment.status).toLowerCase() === "paid" ? (
                      <span className="text-[11px] font-medium text-emerald-700">
                        Payment received
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <select
                          value={paymentMethod[String(paymentId)] || "Cash"}
                          onChange={(event) =>
                            setPaymentMethod((previous) => ({
                              ...previous,
                              [String(paymentId)]: event.target.value,
                            }))
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] outline-none focus:border-[#b58a32]"
                        >
                          <option>Cash</option>
                          <option>Card</option>
                          <option>MoMo</option>
                        </select>
                        <button
                          disabled={savingId === paymentId}
                          onClick={() => recordPayment(paymentId)}
                          className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {savingId === paymentId ? "Saving…" : "Mark paid"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function renderTable() {
    if (
      section === "bookings" ||
      section === "checkin" ||
      section === "checkout"
    ) {
      return renderBookingTable();
    }

    if (section === "rooms") return renderRooms();
    if (section === "guests") return renderGuests();
    if (section === "payments") return renderPayments();

    return null;
  }

  return (
    <div className="min-h-screen bg-[#f7f8fb] text-slate-800">
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col bg-[#071b3a] text-white shadow-2xl transition-transform duration-300 lg:static lg:translate-x-0 ${
            mobileNav ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="border-b border-white/10 px-4 py-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/branding/grand-hills-hotel-logo.png"
                alt="Grand Hills Hotel"
                width={240}
                height={76}
                className="h-11 w-auto max-w-[190px] object-contain"
                priority
              />
            </Link>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#d5ad55]" />
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#e3bd69]">
                Reception desk
              </p>
            </div>
          </div>

          <div className="px-3 pt-3">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">
              Workspace
            </p>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
            {NAV.map((item) => (
              <button
                key={item.id}
                onClick={() => changeSection(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                  section === item.id
                    ? "bg-[#d5ad55] text-[#071b3a] shadow-lg"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="grid h-6 w-6 place-items-center rounded-md bg-white/10 text-sm">
                  {item.icon}
                </span>
                {item.label}
                {section === item.id && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#071b3a]" />
                )}
              </button>
            ))}
          </nav>

          <div className="border-t border-white/10 p-3">
            <Link
              href="/"
              className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              <span className="text-base">←</span>
              Back to hotel website
            </Link>
            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              <span className="text-base">↪</span>
              Sign out
            </button>
            <p className="mt-2 px-3 text-[10px] text-slate-500">
              Grand Hills Hotel · Staff workspace
            </p>
          </div>
        </aside>

        {mobileNav && (
          <button
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
            className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          />
        )}

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-3 backdrop-blur sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setMobileNav(true)}
                aria-label="Open navigation"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-lg text-[#071b3a] hover:bg-slate-50 lg:hidden"
              >
                ☰
              </button>
              <div className="min-w-0">
                <p className="hidden text-[10px] font-bold uppercase tracking-[.2em] text-[#b58a32] sm:block">
                  Grand Hills Hotel
                </p>
                <h1 className="truncate text-base font-bold text-[#071b3a] sm:text-lg">
                  {sectionTitle}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden text-right sm:block">
                <p className="max-w-[170px] truncate text-xs font-semibold text-slate-800">
                  {account?.full_name || "Receptionist"}
                </p>
                <p className="text-[11px] text-slate-500">Receptionist account</p>
              </div>
              <div className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#e6d8b8] bg-[#071b3a] text-sm font-bold text-[#e3bd69]">
                {String(account?.full_name || "R").slice(0, 1).toUpperCase()}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] p-3 sm:p-4 lg:p-5">
            {error && (
              <div className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                <span>{error}</span>
                <button
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  className="text-lg leading-none"
                >
                  ×
                </button>
              </div>
            )}

            {notice && (
              <div className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
                <span>{notice}</span>
                <button
                  onClick={() => setNotice("")}
                  aria-label="Dismiss notification"
                  className="text-lg leading-none"
                >
                  ×
                </button>
              </div>
            )}

            {section !== "overview" && (
              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b58a32]">
                    Reception management
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-[#071b3a]">
                    {sectionTitle}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Manage front desk{" "}
                    {section === "checkin" || section === "checkout"
                      ? "guest movements"
                      : section}
                    .
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {section === "bookings" && (
                    <button
                      onClick={openNewBooking}
                      className="rounded-lg bg-[#0b2b52] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#16416b]"
                    >
                      + New reservation
                    </button>
                  )}

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search records…"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none transition focus:border-[#b58a32] focus:ring-2 focus:ring-[#d5ad55]/20 sm:w-56"
                  />

                  <button
                    onClick={refreshCurrent}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Refresh
                  </button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#0b2b52] border-t-transparent" />
                <p className="mt-3 text-xs text-slate-500">
                  Loading receptionist workspace…
                </p>
              </div>
            ) : section === "overview" ? (
              renderOverview()
            ) : (
              renderTable()
            )}

            <p className="mt-5 text-center text-[10px] text-slate-400">
              Grand Hills Hotel · Comfort • Elegance • Excellence
            </p>
          </div>
        </main>
      </div>

      {modal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-[2px]">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 bg-[#f8f9fb] px-4 py-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b58a32]">
                  Grand Hills Hotel · Reception
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#071b3a]">
                  {modal === "new-booking"
                    ? "Create new reservation"
                    : modal === "edit-booking"
                      ? `Edit reservation #${selectedBooking?.id ?? ""}`
                      : "Edit guest details"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {modal === "edit-guest"
                    ? "Update the guest's name and phone number."
                    : "Reservation totals and availability are validated by the server."}
                </p>
              </div>
              <button
                onClick={closeModal}
                disabled={modalSaving}
                aria-label="Close form"
                className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            {modalLoading ? (
              <div className="p-8 text-center">
                <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-[#0b2b52] border-t-transparent" />
                <p className="mt-3 text-xs text-slate-500">
                  Loading guests and rooms…
                </p>
              </div>
            ) : (
              <form
                onSubmit={modal === "edit-guest" ? saveGuest : saveBooking}
                className="space-y-3 p-4"
              >
                {modalError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                    {modalError}
                  </div>
                )}

                {modal === "edit-guest" ? (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Guest name
                      </label>
                      <input
                        value={guestForm.full_name}
                        onChange={(event) =>
                          setGuestForm((previous) => ({
                            ...previous,
                            full_name: event.target.value,
                          }))
                        }
                        maxLength={150}
                        required
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#b58a32]"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Email address
                      </label>
                      <input
                        value={selectedGuest?.email || ""}
                        disabled
                        className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500"
                      />
                      <p className="mt-1 text-[11px] text-slate-400">
                        Email and login credentials cannot be changed here.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Phone number
                      </label>
                      <input
                        value={guestForm.phone}
                        onChange={(event) =>
                          setGuestForm((previous) => ({
                            ...previous,
                            phone: event.target.value,
                          }))
                        }
                        maxLength={30}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#b58a32]"
                        placeholder="Guest phone number"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {modal === "new-booking" && (
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Select registered guest
                        </label>
                        <select
                          value={bookingForm.guest_id}
                          onChange={(event) =>
                            setBookingForm((previous) => ({
                              ...previous,
                              guest_id: event.target.value,
                            }))
                          }
                          required
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b58a32]"
                        >
                          <option value="">Choose an existing guest</option>
                          {guestOptions.map((guest: Row) => (
                            <option key={guest.id} value={guest.id}>
                              {guest.full_name || guest.email} — {guest.email}
                            </option>
                          ))}
                        </select>

                        {!guestOptions.length && (
                          <p className="mt-2 text-[11px] text-amber-700">
                            No registered guests were returned. Check the
                            receptionist guest-list API.
                          </p>
                        )}
                      </div>
                    )}

                    {modal === "edit-booking" && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                        <p className="font-semibold text-slate-800">
                          {selectedBooking?.guest_name ||
                            selectedBooking?.guest?.full_name ||
                            "Guest"}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          The guest attached to this reservation cannot be
                          changed here.
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Select room
                      </label>
                      <select
                        value={bookingForm.room_id}
                        onChange={(event) =>
                          setBookingForm((previous) => ({
                            ...previous,
                            room_id: event.target.value,
                          }))
                        }
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b58a32]"
                      >
                        <option value="">Choose a room</option>
                        {roomOptions.map((room: Row) => (
                          <option key={room.id} value={room.id}>
                            Room {room.room_number} — {room.type} · Capacity{" "}
                            {room.capacity} · {formatMoney(room.price_per_night)}
                            /night
                            {String(room.status).toLowerCase() === "maintenance"
                              ? " (Maintenance)"
                              : ""}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Room availability for the selected dates is checked
                        when you save.
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Check-in
                        </label>
                        <input
                          type="date"
                          value={bookingForm.check_in}
                          min={todayISO()}
                          onChange={(event) =>
                            setBookingForm((previous) => ({
                              ...previous,
                              check_in: event.target.value,
                            }))
                          }
                          required
                          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#b58a32]"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Check-out
                        </label>
                        <input
                          type="date"
                          value={bookingForm.check_out}
                          min={bookingForm.check_in || todayISO()}
                          onChange={(event) =>
                            setBookingForm((previous) => ({
                              ...previous,
                              check_out: event.target.value,
                            }))
                          }
                          required
                          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#b58a32]"
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#e6d8b8] bg-[#fffdf7] p-3 text-sm text-[#0b2b52]">
                      <p className="text-xs font-semibold">
                        Reservation calculation
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-600">
                        The server calculates the number of nights and total
                        price using the selected room's current price. Booking
                        overlap and hotel date rules are also checked by the
                        server.
                      </p>
                    </div>
                  </>
                )}

                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={modalSaving}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalSaving}
                    className="rounded-lg bg-[#0b2b52] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#16416b] disabled:opacity-50"
                  >
                    {modalSaving
                      ? "Saving…"
                      : modal === "new-booking"
                        ? "Create reservation"
                        : modal === "edit-booking"
                          ? "Save reservation"
                          : "Save guest details"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <CurrencySwitcher />
    </div>
  );
}
