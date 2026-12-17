
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

const API_URL =
  process.env.NEXT_PUBLIC_DJANGO_API_URL || "https://grand-hills-hotel-backend.onrender.com";

type Booking = {
  id: number;
  guest_name?: string;
  guest_email?: string;
  room_number?: string | number;
  room_type?: string;
  check_in?: string;
  check_out?: string;
  nights?: number;
  total_price?: number | string;
  status: string;
  created_at?: string;
};

const STATUSES = [
  "pending",
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
];

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatMoney(value?: number | string) {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) return "—";

  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "confirmed":
      return "bg-blue-50 text-blue-700";
    case "checked_in":
      return "bg-emerald-50 text-emerald-700";
    case "checked_out":
      return "bg-gray-100 text-gray-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function displayStatus(status: string) {
  return status.replaceAll("_", " ");
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [draftStatuses, setDraftStatuses] = useState<Record<number, string>>(
    {}
  );
  const [savingId, setSavingId] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session?.access_token) {
        window.location.href = "/login";
        return;
      }

      const token = sessionData.session.access_token;

      const accountResponse = await fetch(`${API_URL}/api/accounts/me/`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (accountResponse.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (!accountResponse.ok) {
        throw new Error("Unable to verify your administrator account.");
      }

      const accountData = await accountResponse.json();
      const account = accountData.account ?? accountData;

      if (account.role !== "ADMIN") {
        window.location.href = "/";
        return;
      }

      const response = await fetch(`${API_URL}/api/hotel/admin/bookings/`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          "You do not have permission to view bookings. Please sign in with an administrator account."
        );
      }

      if (!response.ok) {
        throw new Error(`Could not load bookings. Server error: ${response.status}`);
      }

      const result = await response.json();
      const rows = Array.isArray(result) ? result : result.results ?? [];

      setBookings(rows);
      setDraftStatuses(
        Object.fromEntries(
          rows.map((booking: Booking) => [booking.id, booking.status])
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === "all" || booking.status === statusFilter;

      const searchableText = [
        booking.id,
        booking.guest_name,
        booking.guest_email,
        booking.room_number,
        booking.room_type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && searchableText.includes(query);
    });
  }, [bookings, search, statusFilter]);

  async function updateBooking(bookingId: number) {
    const newStatus = draftStatuses[bookingId];

    if (!newStatus) return;

    setSavingId(bookingId);
    setError("");
    setSuccessMessage("");

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        window.location.href = "/login";
        return;
      }

      const response = await fetch(
        `${API_URL}/api/hotel/admin/bookings/${bookingId}/`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.detail ||
            result.error ||
            `Could not update booking. Server error: ${response.status}`
        );
      }

      setSuccessMessage(`Booking #${bookingId} was updated successfully.`);
      await loadBookings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update booking."
      );
    } finally {
      setSavingId(null);
    }
  }

  const pendingCount = bookings.filter(
    (booking) => booking.status === "pending"
  ).length;

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "confirmed"
  ).length;

  const checkedInCount = bookings.filter(
    (booking) => booking.status === "checked_in"
  ).length;

  return (
    <div className="min-h-screen bg-[#F7F8F5]">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/admin-dashboard" className="flex items-center gap-3">
            <Image
              src="/branding/grand-hills-hotel-logo.png"
              alt="Grand Hills Hotel"
              width={48}
              height={48}
              className="h-11 w-11 object-contain"
            />
            <div>
              <p className="font-bold text-emerald-950">Grand Hills Hotel</p>
              <p className="text-xs text-gray-500">Administration</p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin-dashboard"
              className="text-sm font-semibold text-emerald-900 hover:text-yellow-600"
            >
              ← Dashboard
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Back to Website
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-yellow-700">
              Hotel Operations
            </p>
            <h1 className="mt-2 text-3xl font-bold text-emerald-950">
              Booking Management
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Manage reservations, guest stays, and booking statuses.
            </p>
          </div>

          <button
            onClick={loadBookings}
            disabled={loading}
            className="rounded-lg border border-emerald-900 px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "↻ Refresh Bookings"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {successMessage}
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Bookings", value: bookings.length },
            { label: "Pending", value: pendingCount },
            { label: "Confirmed", value: confirmedCount },
            { label: "Currently Checked In", value: checkedInCount },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="mt-3 text-3xl font-bold text-emerald-950">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-emerald-950">
              All Reservations
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Search reservations and manage their current status.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by guest, email, room or booking ID..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-100"
              />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-800"
              >
                <option value="all">All booking statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {displayStatus(status)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">
              Loading reservations...
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-semibold text-emerald-950">
                No bookings found
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-[#F7F8F5] text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Booking</th>
                    <th className="px-5 py-4">Guest</th>
                    <th className="px-5 py-4">Room</th>
                    <th className="px-5 py-4">Stay</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Current Status</th>
                    <th className="px-5 py-4">Update Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="px-5 py-5 font-semibold text-emerald-950">
                        #{booking.id}
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold text-gray-800">
                          {booking.guest_name || "Guest"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {booking.guest_email || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold text-gray-800">
                          Room {booking.room_number ?? "—"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {booking.room_type || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="text-gray-800">
                          {formatDate(booking.check_in)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          to {formatDate(booking.check_out)}
                        </p>
                      </td>

                      <td className="px-5 py-5 font-semibold text-gray-800">
                        {formatMoney(booking.total_price)}
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(
                            booking.status
                          )}`}
                        >
                          {displayStatus(booking.status)}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-center gap-2">
                          <select
                            value={
                              draftStatuses[booking.id] ?? booking.status
                            }
                            onChange={(event) =>
                              setDraftStatuses((previous) => ({
                                ...previous,
                                [booking.id]: event.target.value,
                              }))
                            }
                            disabled={savingId === booking.id}
                            className="rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs capitalize"
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {displayStatus(status)}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => updateBooking(booking.id)}
                            disabled={
                              savingId === booking.id ||
                              draftStatuses[booking.id] === booking.status
                            }
                            className="rounded-lg bg-emerald-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {savingId === booking.id ? "Saving..." : "Save"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-gray-100 px-5 py-4 text-xs text-gray-500">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </div>
        </section>
      </main>
    </div>
  );
}
