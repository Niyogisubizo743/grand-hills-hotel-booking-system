
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const API_URL =
  process.env.NEXT_PUBLIC_DJANGO_API_URL || "https://grand-hills-hotel-backend.onrender.com";

type Data = Record<string, any>;

type Section =
  | "overview"
  | "bookings"
  | "rooms"
  | "guests"
  | "staff"
  | "payments"
  | "reports"
  | "settings";

const NAV: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "bookings", label: "Bookings", icon: "▤" },
  { id: "rooms", label: "Rooms & Gallery", icon: "▣" },
  { id: "guests", label: "Guests", icon: "♙" },
  { id: "staff", label: "Staff Management", icon: "♧" },
  { id: "payments", label: "Payments", icon: "＄" },
  { id: "reports", label: "Reports & Analytics", icon: "▥" },
  { id: "settings", label: "Hotel Settings", icon: "⚙" },
];

const money = (value: any) =>
  `RWF ${Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  })}`;

const dateLabel = (value: any) => {
  if (!value) return "—";
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB", {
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

const statusClass = (value: any) => {
  const status = String(value || "").toLowerCase();

  if (
    ["confirmed", "paid", "available", "completed", "active"].includes(
      status
    )
  ) {
    return "bg-emerald-100 text-[#0F3D2E]";
  }

  if (["pending", "partial", "maintenance"].includes(status)) {
    return "bg-amber-100 text-amber-800";
  }

  if (
    ["cancelled", "canceled", "failed", "rejected", "inactive"].includes(
      status
    )
  ) {
    return "bg-rose-100 text-rose-700";
  }

  return "bg-slate-100 text-slate-700";
};

function getHotelImageUrl(path: any): string {
  if (!path) return "";

  const value = String(path).trim();
  if (!value) return "";

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("//") ||
    value.startsWith("data:")
  ) {
    return value;
  }

  return `${API_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

function Status({ value }: { value: any }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass(
        value
      )}`}
    >
      {titleCase(value)}
    </span>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#e7eee9]"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0F3D2E]"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {titleCase(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-[#eee8df] bg-white p-3 shadow-[0_5px_18px_rgba(35,32,25,0.04)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-[#202521]">
            {value}
          </p>
          {detail && (
            <p className="mt-1 text-[11px] text-slate-400">{detail}</p>
          )}
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-lg text-[#9B7A45]">
          {icon}
        </span>
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9B7A45]">
          {eyebrow}
        </p>
        <h2 className="mt-0.5 text-xl font-bold text-[#202521]">{title}</h2>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [activeSection, setActiveSection] = useState<Section>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [data, setData] = useState<Record<string, Data>>({});
  const [account, setAccount] = useState<Data | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [managementModal, setManagementModal] = useState<
    "staff" | "guest" | null
  >(null);

  const [roomForm, setRoomForm] = useState<Data>({
    id: "",
    room_number: "",
    type: "Single",
    capacity: "1",
    price_per_night: "",
    status: "AVAILABLE",
    description: "",
    image: "",
  });

  const [galleryForm, setGalleryForm] = useState({
    room_id: "",
    image_path: "",
    display_order: "0",
  });

  const [staffForm, setStaffForm] = useState({
    id: "",
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [guestForm, setGuestForm] = useState({
    id: "",
    full_name: "",
    phone: "",
  });

  const [bookingDrafts, setBookingDrafts] = useState<
    Record<string, string>
  >({});

  const [paymentDrafts, setPaymentDrafts] = useState<
    Record<string, string>
  >({});

  const [settingsForm, setSettingsForm] = useState<Data>({
    allow_same_day: false,
    max_nights: 25,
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
        throw new Error(
          "Your session is no longer valid. Please sign in again."
        );
      }

      if (!response.ok) {
        throw new Error(
          payload.detail ||
            payload.message ||
            payload.error ||
            Object.values(payload).flat().join(" ") ||
            `Request failed (${response.status}).`
        );
      }

      return payload;
    },
    [getToken]
  );

  const loadSection = useCallback(
    async (section: Section) => {
      const endpoints: Record<Section, string> = {
        overview: "/api/hotel/admin/overview/",
        bookings: "/api/hotel/admin/bookings/",
        rooms: "/api/hotel/admin/rooms/",
        guests: "/api/hotel/admin/guests/",
        staff: "/api/hotel/admin/staff/",
        payments: "/api/hotel/admin/payments/",
        reports: "/api/hotel/admin/reports/",
        settings: "/api/hotel/admin/settings/",
      };

      const result = await apiRequest(endpoints[section]);

      setData((previous) => ({
        ...previous,
        [section]: result,
      }));

      if (section === "settings" && result.settings) {
        setSettingsForm((previous) => ({
          ...previous,
          ...result.settings,
        }));
      }

      if (section === "bookings") {
        const rows = result.bookings || [];
        setBookingDrafts(
          Object.fromEntries(
            rows.map((row: Data) => [
              String(row.id),
              row.status || "PENDING",
            ])
          )
        );
      }

      if (section === "payments") {
        const rows = result.payments || [];
        setPaymentDrafts(
          Object.fromEntries(
            rows.map((row: Data) => [
              String(row.id),
              row.status || "PENDING",
            ])
          )
        );
      }

      return result;
    },
    [apiRequest]
  );

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const profileResponse = await apiRequest("/api/accounts/me/");
        const currentAccount = profileResponse.account ?? profileResponse;

        if (mounted) setAccount(currentAccount);

        const role = String(currentAccount.role ?? "")
          .trim()
          .toUpperCase();

        if (role !== "ADMIN") {
          if (!role) {
            throw new Error(
              "Your account role could not be verified. Please check the role in Supabase profiles."
            );
          }

          window.location.href =
            role === "RECEPTIONIST"
              ? "/receptionist-dashboard"
              : "/guest-dashboard";
          return;
        }

        await loadSection("overview");
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load admin dashboard."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [apiRequest, loadSection]);

  async function changeSection(section: Section) {
    setActiveSection(section);
    setSidebarOpen(false);
    setSearch("");
    setStatusFilter("all");
    setError("");
    setNotice("");
    setLoading(true);

    try {
      await loadSection(section);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load this section."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function saveBooking(id: string) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest(`/api/hotel/admin/bookings/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status: bookingDrafts[id] }),
      });

      await loadSection("bookings");
      setNotice("Booking updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update booking.");
    } finally {
      setSaving(false);
    }
  }

  function openNewRoom() {
    setRoomForm({
      id: "",
      room_number: "",
      type: "Single",
      capacity: "1",
      price_per_night: "",
      status: "AVAILABLE",
      description: "",
      image: "",
    });
    setRoomModalOpen(true);
  }

  function openEditRoom(room: Data) {
    setRoomForm({
      id: String(room.id),
      room_number: String(room.room_number ?? ""),
      type: room.type || "Single",
      capacity: String(room.capacity ?? 1),
      price_per_night: String(room.price_per_night ?? room.price ?? ""),
      status: room.status || "AVAILABLE",
      description: room.description || "",
      image: room.image || room.image_path || "",
    });
    setRoomModalOpen(true);
  }

  async function saveRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const editing = Boolean(roomForm.id);
      const payload = {
        room_number: roomForm.room_number,
        type: roomForm.type,
        capacity: Number(roomForm.capacity),
        price_per_night: Number(roomForm.price_per_night),
        status: roomForm.status,
        description: roomForm.description,
        image: roomForm.image,
      };

      await apiRequest(
        editing
          ? `/api/hotel/admin/rooms/${roomForm.id}/`
          : "/api/hotel/admin/rooms/",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setRoomModalOpen(false);
      await loadSection("rooms");
      setNotice(
        editing ? "Room updated successfully." : "Room created successfully."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save room.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRoom(room: Data) {
    if (!window.confirm(`Delete room ${room.room_number}?`)) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest(`/api/hotel/admin/rooms/${room.id}/`, {
        method: "DELETE",
      });
      await loadSection("rooms");
      setNotice("Room deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete room.");
    } finally {
      setSaving(false);
    }
  }

  async function addGalleryImage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest("/api/hotel/admin/gallery/", {
        method: "POST",
        body: JSON.stringify({
          room: Number(galleryForm.room_id),
          image_path: galleryForm.image_path,
          display_order: Number(galleryForm.display_order),
        }),
      });

      setGalleryForm({
        room_id: "",
        image_path: "",
        display_order: "0",
      });

      await loadSection("rooms");
      setNotice("Gallery image added.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add gallery image.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteGalleryImage(id: string | number) {
    if (!window.confirm("Remove this gallery image?")) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest(`/api/hotel/admin/gallery/${id}/`, {
        method: "DELETE",
      });
      await loadSection("rooms");
      setNotice("Gallery image removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove gallery image."
      );
    } finally {
      setSaving(false);
    }
  }

  async function savePayment(id: string) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest(`/api/hotel/admin/payments/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status: paymentDrafts[id] }),
      });

      await loadSection("payments");
      setNotice("Payment updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update payment.");
    } finally {
      setSaving(false);
    }
  }

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest("/api/hotel/admin/settings/", {
        method: "PATCH",
        body: JSON.stringify({
          allow_same_day: Boolean(settingsForm.allow_same_day),
          max_nights: Number(settingsForm.max_nights),
        }),
      });

      await loadSection("settings");
      setNotice("Hotel settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  function openNewStaff() {
    setStaffForm({
      id: "",
      full_name: "",
      email: "",
      phone: "",
      password: "",
    });
    setManagementModal("staff");
  }

  function openEditStaff(member: Data) {
    setStaffForm({
      id: String(member.id),
      full_name: member.full_name || "",
      email: member.email || "",
      phone: member.phone || "",
      password: "",
    });
    setManagementModal("staff");
  }

  async function saveStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const editing = Boolean(staffForm.id);
      const payload: Data = {
        full_name: staffForm.full_name.trim(),
        email: staffForm.email.trim(),
        phone: staffForm.phone.trim(),
      };

      if (!editing || staffForm.password.trim()) {
        payload.password = staffForm.password;
      }

      const result = await apiRequest(
        editing
          ? `/api/hotel/admin/staff/${staffForm.id}/`
          : "/api/hotel/admin/staff/",
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );

      setManagementModal(null);
      await loadSection("staff");
      setNotice(
        result.message ||
          (editing
            ? "Receptionist account updated."
            : "Receptionist account created.")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save staff account."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteStaff(member: Data) {
    if (
      !window.confirm(
        `Are you sure you want to remove ${member.full_name}'s receptionist account?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `/api/hotel/admin/staff/${member.id}/`,
        { method: "DELETE" }
      );

      await loadSection("staff");
      setNotice(result.message || "Receptionist account removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove receptionist."
      );
    } finally {
      setSaving(false);
    }
  }

  function openEditGuest(guest: Data) {
    setGuestForm({
      id: String(guest.id),
      full_name: guest.full_name || "",
      phone: guest.phone || "",
    });
    setManagementModal("guest");
  }

  async function saveGuest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `/api/hotel/admin/guests/${guestForm.id}/`,
        {
          method: "PATCH",
          body: JSON.stringify({
            full_name: guestForm.full_name.trim(),
            phone: guestForm.phone.trim(),
          }),
        }
      );

      setManagementModal(null);
      await loadSection("guests");
      setNotice(result.message || "Guest details updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update guest details."
      );
    } finally {
      setSaving(false);
    }
  }

  const overview = data.overview?.overview ?? data.overview ?? {};
  const bookings: Data[] = data.bookings?.bookings ?? [];
  const rooms: Data[] = data.rooms?.rooms ?? [];
  const guests: Data[] = data.guests?.guests ?? [];
  const staff: Data[] = data.staff?.staff ?? [];
  const payments: Data[] = data.payments?.payments ?? [];
  const report = data.reports?.report ?? data.reports ?? {};
  const hotelSettings = data.settings?.settings ?? {};

  const filterRows = (rows: Data[]) =>
    rows.filter((row) => {
      const text = Object.values(row).join(" ").toLowerCase();
      const matchesSearch = !search || text.includes(search.toLowerCase());
      const status = String(row.status || "").toLowerCase();
      const matchesStatus =
        statusFilter === "all" || status === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });

  const visibleBookings = useMemo(
    () => filterRows(bookings),
    [bookings, search, statusFilter]
  );

  const visibleRooms = useMemo(
    () => filterRows(rooms),
    [rooms, search, statusFilter]
  );

  const visibleGuests = useMemo(
    () => filterRows(guests),
    [guests, search, statusFilter]
  );

  const visibleStaff = useMemo(
    () => filterRows(staff),
    [staff, search, statusFilter]
  );

  const visiblePayments = useMemo(
    () => filterRows(payments),
    [payments, search, statusFilter]
  );

  const buttonClass =
    "rounded-lg bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0F3D2E] disabled:opacity-50";

  const secondaryButton =
    "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#FAF8F5]";

  const tableHead =
    "bg-[#FAF8F5] text-left text-[10px] font-bold uppercase tracking-wide text-slate-500";

  const tableCell =
    "whitespace-nowrap px-3 py-2.5 text-xs text-slate-700";

  function renderOverview() {
    const recentBookings: Data[] =
      data.overview?.recent_bookings ??
      data.overview?.overview?.recent_bookings ??
      overview.recent_bookings ??
      [];

    const occupancy = overview.occupancy ?? overview.room_occupancy ?? [];

    return (
      <>
        <SectionHeading
          eyebrow="Hotel operations"
          title="Dashboard Overview"
          description="A quick view of your hotel's performance and daily operations."
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Bookings"
            value={overview.total_bookings ?? overview.bookings_count ?? 0}
            icon="▤"
            detail="All recorded reservations"
          />
          <StatCard
            label="Total Rooms"
            value={overview.total_rooms ?? rooms.length ?? 0}
            icon="▣"
            detail="Rooms in the hotel"
          />
          <StatCard
            label="Registered Guests"
            value={overview.total_guests ?? overview.guests_count ?? 0}
            icon="♙"
            detail="Guest accounts"
          />
          <StatCard
            label="Revenue"
            value={money(overview.total_revenue ?? overview.revenue)}
            icon="＄"
            detail="Recorded booking revenue"
          />
        </div>

        <div className="mt-4 grid gap-3 xl:grid-cols-3">
          <div className="rounded-2xl border border-[#eee8df] bg-white p-4 shadow-sm xl:col-span-2">
            <h3 className="text-sm font-bold text-[#202521]">Room Occupancy</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Current room availability overview.
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {[
                ["Available", overview.available_rooms ?? 0, "bg-emerald-600"],
                ["Occupied", overview.occupied_rooms ?? 0, "bg-[#C5A880]"],
                ["Maintenance", overview.maintenance_rooms ?? 0, "bg-rose-500"],
              ].map(([label, value, color]) => (
                <div
                  key={String(label)}
                  className="rounded-xl bg-[#FAF8F5] p-3"
                >
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 text-xl font-bold text-[#202521]">
                    {value}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${color}`}
                      style={{
                        width: `${
                          Math.min(
                            100,
                            (Number(value) /
                              Math.max(
                                1,
                                Number(
                                  overview.total_rooms || rooms.length || 1
                                )
                              )) *
                              100
                          )
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {Array.isArray(occupancy) && occupancy.length > 0 && (
              <div className="mt-3 space-y-2">
                {occupancy.slice(0, 6).map((item: Data, index: number) => (
                  <div
                    key={item.type || index}
                    className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-xs"
                  >
                    <span className="text-slate-600">
                      {titleCase(item.type || item.label)}
                    </span>
                    <span className="font-semibold text-[#202521]">
                      {item.count ?? item.value ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-emerald-950 p-4 text-white shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A98B5D]">
              Grand Hills Hotel
            </p>
            <h3 className="mt-2 text-lg font-bold">
              Comfort • Elegance • Excellence.
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-[#d0d7d2]">
              Manage reservations, rooms, guests and hotel operations from one
              place.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-[#202521] hover:bg-amber-300"
            >
              Visit Hotel Website ↗
            </Link>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-[#eee8df] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-[#202521]">
                Recent Bookings
              </h3>
              <p className="text-[11px] text-slate-500">
                Latest reservations received
              </p>
            </div>
            <button
              onClick={() => changeSection("bookings")}
              className="text-xs font-semibold text-[#0F3D2E] hover:underline"
            >
              View all
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={tableHead}>
                <tr>
                  {["Guest", "Room", "Check in", "Check out", "Status"].map(
                    (heading) => (
                      <th key={heading} className="px-3 py-2.5">
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.slice(0, 6).map((booking: Data) => (
                  <tr key={booking.id}>
                    <td className={tableCell}>
                      {booking.guest_name ||
                        booking.guest?.full_name ||
                        booking.guest?.email ||
                        "Guest"}
                    </td>
                    <td className={tableCell}>
                      {booking.room_number || booking.room?.room_number || "—"}
                    </td>
                    <td className={tableCell}>{dateLabel(booking.check_in)}</td>
                    <td className={tableCell}>
                      {dateLabel(booking.check_out)}
                    </td>
                    <td className={tableCell}>
                      <Status value={booking.status} />
                    </td>
                  </tr>
                ))}
                {!recentBookings.length && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-7 text-center text-xs text-slate-400"
                    >
                      No recent bookings to display.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  function renderBookings() {
    return (
      <>
        <SectionHeading
          eyebrow="Reservations"
          title="Booking Management"
          description="Review reservations and update their booking status."
        />

        <div className="mb-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bookings..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0F3D2E] sm:max-w-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="all">All statuses</option>
            {["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].map((s) => (
              <option key={s} value={s.toLowerCase()}>
                {titleCase(s)}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#eee8df] bg-white shadow-sm">
          <table className="w-full">
            <thead className={tableHead}>
              <tr>
                {[
                  "Booking",
                  "Guest",
                  "Room",
                  "Check In",
                  "Check Out",
                  "Total",
                  "Status",
                  "Action",
                ].map((x) => (
                  <th key={x} className="px-3 py-2.5">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBookings.map((b) => (
                <tr key={b.id}>
                  <td className={tableCell}>#{b.id}</td>
                  <td className={tableCell}>
                    {b.guest_name ||
                      b.guest?.full_name ||
                      b.guest?.email ||
                      "—"}
                  </td>
                  <td className={tableCell}>
                    {b.room_number || b.room?.room_number || "—"}
                  </td>
                  <td className={tableCell}>{dateLabel(b.check_in)}</td>
                  <td className={tableCell}>{dateLabel(b.check_out)}</td>
                  <td className={tableCell}>
                    {money(b.total_price ?? b.total_amount)}
                  </td>
                  <td className={tableCell}>
                    <select
                      value={
                        bookingDrafts[String(b.id)] || b.status || "PENDING"
                      }
                      onChange={(e) =>
                        setBookingDrafts((p) => ({
                          ...p,
                          [String(b.id)]: e.target.value,
                        }))
                      }
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="CANCELLED">Cancelled</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </td>
                  <td className={tableCell}>
                    <button
                      disabled={saving}
                      onClick={() => saveBooking(String(b.id))}
                      className={secondaryButton}
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
              {!visibleBookings.length && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3 py-7 text-center text-xs text-slate-400"
                  >
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  function renderRooms() {
    const allGallery = rooms.flatMap((room: Data) =>
      (room.gallery_images || []).map((image: Data) => ({
        ...image,
        room_number: room.room_number,
      }))
    );

    return (
      <>
        <SectionHeading
          eyebrow="Accommodation"
          title="Rooms & Gallery"
          description="Create rooms, update room information and manage room photos."
          action={
            <button onClick={openNewRoom} className={buttonClass}>
              ＋ Add Room
            </button>
          }
        />

        <div className="mb-3 flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rooms..."
            className="w-full max-w-sm rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleRooms.map((room) => {
            const mainImage =
              room.image ||
              room.image_path ||
              room.main_image ||
              room.gallery_images?.[0]?.image_path;

            const galleryImages: Data[] = room.gallery_images || [];

            return (
              <article
                key={room.id}
                className="overflow-hidden rounded-2xl border border-[#eee8df] bg-white shadow-sm"
              >
                <div className="relative h-36 overflow-hidden bg-emerald-950">
                  {mainImage ? (
                    <Image
                      src={getHotelImageUrl(mainImage)}
                      alt={`Grand Hills Hotel room ${room.room_number}`}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover transition duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#A98B5D]">
                      <div className="text-center">
                        <span className="text-4xl">⌂</span>
                        <p className="mt-1 text-xs text-[#7b817c]">
                          Room image not available
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="absolute left-2 top-2">
                    <Status value={room.status} />
                  </div>
                </div>

                <div className="p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9B7A45]">
                    {titleCase(room.type)}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-[#202521]">
                    Room {room.room_number}
                  </h3>

                  <div className="mt-2 flex justify-between gap-2 text-xs text-slate-500">
                    <span>Capacity: {room.capacity ?? "—"}</span>
                    <strong className="text-[#0F3D2E]">
                      {money(room.price_per_night ?? room.price)}/night
                    </strong>
                  </div>

                  {room.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                      {room.description}
                    </p>
                  )}

                  {galleryImages.length > 0 && (
                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      {galleryImages.slice(0, 4).map((img: Data) => (
                        <div
                          key={img.id}
                          className="group relative h-14 overflow-hidden rounded-md bg-slate-100"
                        >
                          {img.image_path && (
                            <Image
                              src={getHotelImageUrl(img.image_path)}
                              alt={`Room ${room.room_number} gallery`}
                              fill
                              unoptimized
                              sizes="100px"
                              className="object-cover"
                            />
                          )}
                          <button
                            type="button"
                            aria-label="Remove gallery image"
                            onClick={() => deleteGalleryImage(img.id)}
                            className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => openEditRoom(room)}
                      className={secondaryButton}
                    >
                      Edit Room
                    </button>
                    <button
                      onClick={() => deleteRoom(room)}
                      className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {!visibleRooms.length && (
            <p className="col-span-full rounded-xl bg-white p-6 text-center text-xs text-slate-400">
              No rooms found.
            </p>
          )}
        </div>

        <div className="mt-4 rounded-2xl border border-[#eee8df] bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-[#202521]">
            Add Room Gallery Image
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Add an existing image path to a room gallery.
          </p>

          <form
            onSubmit={addGalleryImage}
            className="mt-3 grid gap-3 sm:grid-cols-4"
          >
            <label className="text-xs font-semibold text-slate-700">
              Room
              <select
                required
                value={galleryForm.room_id}
                onChange={(e) =>
                  setGalleryForm((p) => ({
                    ...p,
                    room_id: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Choose room</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.room_number}
                  </option>
                ))}
              </select>
            </label>

            <div className="sm:col-span-2">
              <Field
                label="Image Path / URL"
                value={galleryForm.image_path}
                onChange={(v) =>
                  setGalleryForm((p) => ({ ...p, image_path: v }))
                }
                required
                placeholder="/media/room-image.jpg"
              />
            </div>

            <Field
              label="Display Order"
              type="number"
              value={galleryForm.display_order}
              onChange={(v) =>
                setGalleryForm((p) => ({ ...p, display_order: v }))
              }
            />

            <div className="sm:col-span-4">
              <button disabled={saving} className={buttonClass}>
                Add Gallery Image
              </button>
            </div>
          </form>

          {allGallery.length > 0 && (
            <p className="mt-2 text-[11px] text-slate-400">
              {allGallery.length} gallery images currently linked to rooms.
            </p>
          )}
        </div>
      </>
    );
  }

  function renderGuests() {
    return (
      <>
        <SectionHeading
          eyebrow="Guest directory"
          title="Guest Management"
          description="View registered guests and update their contact details."
        />

        <div className="mb-3 flex flex-col gap-2 sm:flex-row">
          <div className="w-full sm:max-w-[220px]">
            <StatCard label="Registered Guests" value={guests.length} icon="♙" />
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests..."
            className="w-full self-end rounded-lg border border-slate-200 px-3 py-2 text-xs sm:max-w-sm"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#eee8df] bg-white shadow-sm">
          <table className="w-full">
            <thead className={tableHead}>
              <tr>
                {["Guest", "Email", "Phone", "Bookings", "Actions"].map((x) => (
                  <th key={x} className="px-3 py-2.5">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleGuests.map((g) => (
                <tr key={g.id}>
                  <td className={tableCell}>
                    <strong>{g.full_name || "—"}</strong>
                  </td>
                  <td className={tableCell}>{g.email || "—"}</td>
                  <td className={tableCell}>{g.phone || "—"}</td>
                  <td className={tableCell}>
                    {g.booking_count ?? g.total_bookings ?? 0}
                  </td>
                  <td className={tableCell}>
                    <button
                      onClick={() => openEditGuest(g)}
                      className={secondaryButton}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {!visibleGuests.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-7 text-center text-xs text-slate-400"
                  >
                    No guests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  function renderStaff() {
    return (
      <>
        <SectionHeading
          eyebrow="Team accounts"
          title="Staff Management"
          description="Create and manage receptionist accounts."
          action={
            <button onClick={openNewStaff} className={buttonClass}>
              ＋ Add Receptionist
            </button>
          }
        />

        <div className="mb-3 flex flex-col gap-2 sm:flex-row">
          <div className="w-full sm:max-w-[220px]">
            <StatCard label="Receptionists" value={staff.length} icon="♧" />
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff..."
            className="w-full self-end rounded-lg border border-slate-200 px-3 py-2 text-xs sm:max-w-sm"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#eee8df] bg-white shadow-sm">
          <table className="w-full">
            <thead className={tableHead}>
              <tr>
                {["Staff Member", "Email", "Phone", "Role", "Actions"].map(
                  (x) => (
                    <th key={x} className="px-3 py-2.5">
                      {x}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStaff.map((member) => (
                <tr key={member.id}>
                  <td className={tableCell}>
                    <strong>{member.full_name || "—"}</strong>
                  </td>
                  <td className={tableCell}>{member.email || "—"}</td>
                  <td className={tableCell}>{member.phone || "—"}</td>
                  <td className={tableCell}>
                    <Status value={member.role || "RECEPTIONIST"} />
                  </td>
                  <td className={tableCell}>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => openEditStaff(member)}
                        className={secondaryButton}
                      >
                        Edit
                      </button>
                      <button
                        disabled={saving}
                        onClick={() => deleteStaff(member)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!visibleStaff.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-7 text-center text-xs text-slate-400"
                  >
                    No receptionist accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  function renderPayments() {
    return (
      <>
        <SectionHeading
          eyebrow="Finance"
          title="Payment Management"
          description="Review payment records and update payment status."
        />

        <div className="mb-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search payments..."
            className="w-full max-w-sm rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#eee8df] bg-white shadow-sm">
          <table className="w-full">
            <thead className={tableHead}>
              <tr>
                {[
                  "Payment",
                  "Booking",
                  "Amount",
                  "Method",
                  "Date",
                  "Status",
                  "Action",
                ].map((x) => (
                  <th key={x} className="px-3 py-2.5">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visiblePayments.map((p) => (
                <tr key={p.id}>
                  <td className={tableCell}>#{p.id}</td>
                  <td className={tableCell}>
                    #{p.booking_id ?? p.booking?.id ?? "—"}
                  </td>
                  <td className={tableCell}>{money(p.amount)}</td>
                  <td className={tableCell}>
                    {titleCase(p.payment_method || p.method)}
                  </td>
                  <td className={tableCell}>
                    {dateLabel(p.created_at || p.payment_date)}
                  </td>
                  <td className={tableCell}>
                    <select
                      value={
                        paymentDrafts[String(p.id)] || p.status || "PENDING"
                      }
                      onChange={(e) =>
                        setPaymentDrafts((d) => ({
                          ...d,
                          [String(p.id)]: e.target.value,
                        }))
                      }
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="PAID">Paid</option>
                      <option value="FAILED">Failed</option>
                      <option value="REFUNDED">Refunded</option>
                    </select>
                  </td>
                  <td className={tableCell}>
                    <button
                      disabled={saving}
                      onClick={() => savePayment(String(p.id))}
                      className={secondaryButton}
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
              {!visiblePayments.length && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-7 text-center text-xs text-slate-400"
                  >
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  function renderReports() {
    const stats = [
      [
        "Total Revenue",
        money(report.total_revenue ?? overview.total_revenue),
      ],
      [
        "Total Bookings",
        report.total_bookings ??
          overview.total_bookings ??
          bookings.length,
      ],
      [
        "Occupancy Rate",
        `${report.occupancy_rate ?? overview.occupancy_rate ?? 0}%`,
      ],
      ["Average Booking Value", money(report.average_booking_value ?? 0)],
    ];

    return (
      <>
        <SectionHeading
          eyebrow="Performance"
          title="Reports & Analytics"
          description="Summary of hotel booking and revenue performance."
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(([label, value]) => (
            <StatCard
              key={String(label)}
              label={String(label)}
              value={value}
              icon="▥"
            />
          ))}
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#eee8df] bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-[#202521]">
              Booking Summary
            </h3>
            <div className="mt-3 space-y-2">
              {Object.entries(
                report.booking_status_counts ||
                  report.bookings_by_status ||
                  {}
              ).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs"
                >
                  <span className="text-slate-500">{titleCase(key)}</span>
                  <strong className="text-[#202521]">{String(value)}</strong>
                </div>
              ))}
              {!Object.keys(
                report.booking_status_counts ||
                  report.bookings_by_status ||
                  {}
              ).length && (
                <p className="text-xs text-slate-400">
                  No booking breakdown is available yet.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#eee8df] bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-[#202521]">
              Revenue Summary
            </h3>
            <p className="mt-2 text-2xl font-bold text-[#0F3D2E]">
              {money(report.total_revenue ?? overview.total_revenue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Total revenue recorded by the hotel.
            </p>
          </div>
        </div>
      </>
    );
  }

  function renderSettings() {
    return (
      <>
        <SectionHeading
          eyebrow="Configuration"
          title="Hotel Settings"
          description="Configure booking rules for Grand Hills Hotel."
        />

        <form
          onSubmit={saveSettings}
          className="max-w-2xl rounded-2xl border border-[#eee8df] bg-white p-4 shadow-sm"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Maximum Nights Per Booking"
              type="number"
              value={String(
                settingsForm.max_nights ?? hotelSettings.max_nights ?? 25
              )}
              onChange={(v) =>
                setSettingsForm((p) => ({ ...p, max_nights: v }))
              }
              required
            />

            <div className="flex items-center justify-between rounded-xl bg-[#FAF8F5] p-3">
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Allow Same-Day Booking
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Allow check-in on the current date.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(
                  settingsForm.allow_same_day ?? hotelSettings.allow_same_day
                )}
                onChange={(e) =>
                  setSettingsForm((p) => ({
                    ...p,
                    allow_same_day: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-emerald-800"
              />
            </div>
          </div>

          <button disabled={saving} className={`${buttonClass} mt-4`}>
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>
      </>
    );
  }

  const renderActiveSection = () => {
    switch (activeSection) {
      case "overview":
        return renderOverview();
      case "bookings":
        return renderBookings();
      case "rooms":
        return renderRooms();
      case "guests":
        return renderGuests();
      case "staff":
        return renderStaff();
      case "payments":
        return renderPayments();
      case "reports":
        return renderReports();
      case "settings":
        return renderSettings();
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F6F2] text-slate-800">
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-[#eee8df] bg-white text-[#202521] shadow-sm transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="border-b border-[#eee8df] px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/branding/grand-hills-hotel-logo.png"
              alt="Grand Hills Hotel"
              width={48}
              height={48}
              className="h-11 w-11 rounded-full bg-white object-contain p-1"
              priority
            />
            <div>
              <p className="font-serif text-base font-bold tracking-wide">
                GRAND HILLS
              </p>
              <p className="text-[9px] tracking-[0.2em] text-[#A98B5D]">
                HOTEL
              </p>
              <p className="mt-0.5 text-[9px] text-[#7b817c]">
                Comfort • Elegance • Excellence.
              </p>
            </div>
          </Link>
        </div>

        <div className="px-4 pb-1 pt-4 text-[9px] font-bold uppercase tracking-[0.2em] text-[#A98B5D]">
          Administration
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-3">
          {NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => changeSection(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition ${
                activeSection === item.id
                  ? "border-l-4 border-[#C5A880] bg-[#F3EBDD] text-[#0F3D2E]"
                  : "text-[#555e57] hover:bg-[#F9F6F2] hover:text-[#0F3D2E]"
              }`}
            >
              <span className="w-5 text-center text-base">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="space-y-1.5 border-t border-[#eee8df] p-3">
          <div className="mb-1 flex items-center gap-2.5 rounded-xl bg-[#F9F6F2] p-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0F3D2E] text-sm font-bold text-white">
              {String(account?.full_name || "A")
                .slice(0, 1)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#202521]">
                {account?.full_name || "Administrator"}
              </p>
              <p className="truncate text-[10px] text-[#7b817c]">
                {account?.email || "Hotel administrator"}
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs text-[#555e57] hover:bg-[#F9F6F2] hover:text-[#0F3D2E]"
          >
            ↗ <span>Back to Hotel Website</span>
          </Link>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs text-[#555e57] hover:bg-[#F9F6F2] hover:text-[#0F3D2E]"
          >
            ⇥ <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex min-h-[64px] items-center justify-between border-b border-[#eee8df] bg-white/90 px-3 backdrop-blur-md sm:px-5">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-base lg:hidden"
            >
              ☰
            </button>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#9B7A45]">
                Grand Hills Hotel
              </p>
              <h1 className="text-base font-bold text-[#202521]">
                Admin Dashboard
              </h1>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-lg border border-emerald-900 px-3 py-1.5 text-[11px] font-bold text-[#0F3D2E] hover:bg-emerald-50 sm:px-3.5 sm:text-xs"
          >
            Visit Website ↗
          </Link>
        </header>

        <main className="mx-auto max-w-[1600px] p-3 sm:p-4 lg:p-5">
          {error && (
            <div className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              <span>{error}</span>
              <button
                onClick={() => setError("")}
                className="font-bold"
              >
                ×
              </button>
            </div>
          )}

          {notice && (
            <div className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-[#0F3D2E]">
              <span>{notice}</span>
              <button
                onClick={() => setNotice("")}
                className="font-bold"
              >
                ×
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-[#eee8df] bg-white px-5 py-10 text-center shadow-sm">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-800" />
              <p className="mt-3 text-xs text-slate-500">
                Loading {titleCase(activeSection)}...
              </p>
            </div>
          ) : (
            renderActiveSection()
          )}

          <footer className="mt-5 border-t border-slate-200 py-4 text-center text-[10px] text-slate-400">
            © Grand Hills Hotel. All rights reserved.
          </footer>
        </main>
      </div>

      {roomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3">
          <form
            onSubmit={saveRoom}
            className="my-4 w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#202521]">
                  {roomForm.id ? "Edit Room" : "Add New Room"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter the room information below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoomModalOpen(false)}
                className="rounded-lg px-2.5 py-1.5 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Room Number"
                value={roomForm.room_number}
                onChange={(v) =>
                  setRoomForm((p) => ({ ...p, room_number: v }))
                }
                required
              />
              <SelectField
                label="Room Type"
                value={roomForm.type}
                onChange={(v) => setRoomForm((p) => ({ ...p, type: v }))}
                options={["Single", "Double", "Suite"]}
              />
              <Field
                label="Capacity"
                type="number"
                value={roomForm.capacity}
                onChange={(v) => setRoomForm((p) => ({ ...p, capacity: v }))}
                required
              />
              <Field
                label="Price Per Night (RWF)"
                type="number"
                value={roomForm.price_per_night}
                onChange={(v) =>
                  setRoomForm((p) => ({ ...p, price_per_night: v }))
                }
                required
              />
              <SelectField
                label="Room Status"
                value={roomForm.status}
                onChange={(v) => setRoomForm((p) => ({ ...p, status: v }))}
                options={["AVAILABLE", "OCCUPIED", "MAINTENANCE"]}
              />
              <Field
                label="Main Image Path"
                value={roomForm.image}
                onChange={(v) => setRoomForm((p) => ({ ...p, image: v }))}
                placeholder="/media/rooms/room.jpg"
              />

              <div className="sm:col-span-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Description
                  </span>
                  <textarea
                    value={roomForm.description}
                    onChange={(e) =>
                      setRoomForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    rows={3}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0F3D2E]"
                  />
                </label>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRoomModalOpen(false)}
                className={secondaryButton}
              >
                Cancel
              </button>
              <button disabled={saving} className={buttonClass}>
                {saving ? "Saving..." : "Save Room"}
              </button>
            </div>
          </form>
        </div>
      )}

      {managementModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-3">
          <form
            onSubmit={managementModal === "staff" ? saveStaff : saveGuest}
            className="my-4 w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#202521]">
                  {managementModal === "staff"
                    ? staffForm.id
                      ? "Edit Receptionist"
                      : "Add Receptionist"
                    : "Edit Guest"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {managementModal === "staff"
                    ? "Enter the receptionist account details."
                    : "Update the guest's contact details."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagementModal(null)}
                className="rounded-lg px-2.5 py-1.5 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            {managementModal === "staff" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Full Name"
                  value={staffForm.full_name}
                  onChange={(v) =>
                    setStaffForm((p) => ({ ...p, full_name: v }))
                  }
                  required
                />
                <Field
                  label="Email Address"
                  type="email"
                  value={staffForm.email}
                  onChange={(v) => setStaffForm((p) => ({ ...p, email: v }))}
                  required
                />
                <Field
                  label="Phone Number"
                  value={staffForm.phone}
                  onChange={(v) => setStaffForm((p) => ({ ...p, phone: v }))}
                />
                <Field
                  label={
                    staffForm.id ? "New Password (optional)" : "Password"
                  }
                  type="password"
                  value={staffForm.password}
                  onChange={(v) =>
                    setStaffForm((p) => ({ ...p, password: v }))
                  }
                  placeholder={
                    staffForm.id
                      ? "Leave blank to keep current password"
                      : "At least 8 characters"
                  }
                  required={!staffForm.id}
                />
              </div>
            ) : (
              <div className="grid gap-3">
                <Field
                  label="Full Name"
                  value={guestForm.full_name}
                  onChange={(v) =>
                    setGuestForm((p) => ({ ...p, full_name: v }))
                  }
                  required
                />
                <Field
                  label="Phone Number"
                  value={guestForm.phone}
                  onChange={(v) => setGuestForm((p) => ({ ...p, phone: v }))}
                />
                <p className="text-[11px] text-slate-500">
                  Guest email addresses cannot be changed here.
                </p>
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setManagementModal(null)}
                className={secondaryButton}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={buttonClass}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
