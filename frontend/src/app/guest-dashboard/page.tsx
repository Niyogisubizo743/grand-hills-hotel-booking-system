
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useCurrency, CurrencySwitcher } from "@/components/currency";

interface Account {
  full_name: string;
  email: string;
  role: string;
}

interface GalleryImage {
  id: number;
  image_path: string;
  display_order: number;
}

interface Room {
  id: number;
  room_number: string | number;
  type: string;
  capacity: number;
  price_per_night: number | string;
  description: string;
  image?: string | null;
  status: string;
  gallery_images?: GalleryImage[];
}

interface Booking {
  id: number;
  room_id: number;
  room_number: string;
  room_type: string;
  check_in: string;
  check_out: string;
  nights: number;
  total_price: number | string;
  status: string;
}

type Tab =
  | "overview"
  | "book"
  | "rooms"
  | "reservations"
  | "profile";

const API_URL = (
  process.env.NEXT_PUBLIC_DJANGO_API_URL ||
  "https://grand-hills-hotel-backend.onrender.com"
).replace(/\/$/, "");

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (value: string) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getImageUrl = (path?: string | null) => {
  if (!path) return "";

  if (
    path.startsWith("https://") ||
    path.startsWith("http://") ||
    path.startsWith("data:")
  ) {
    return path;
  }

  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const getStatusStyle = (status: string) => {
  switch (status?.toLowerCase()) {
    case "confirmed":
      return "bg-green-100 text-green-700";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "cancelled":
      return "bg-red-100 text-red-700";
    case "checked_in":
      return "bg-blue-100 text-blue-700";
    case "checked_out":
      return "bg-gray-100 text-gray-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const readableStatus = (status: string) => {
  return (status || "pending")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout = 15000
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(response: Response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function getErrorMessage(data: any, fallback: string) {
  if (typeof data?.message === "string") return data.message;

  if (data?.errors) {
    return Object.entries(data.errors)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : String(value);

        return `${key}: ${message}`;
      })
      .join(" ");
  }

  if (data?.detail) return data.detail;

  if (typeof data === "string") return data;

  return fallback;
}

export default function GuestDashboard() {
  const { formatMoney } = useCurrency();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const [account, setAccount] = useState<Account | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);

  const [loading, setLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [bookingRoomId, setBookingRoomId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("1");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [roomFilter, setRoomFilter] = useState("All");
  const [roomSearch, setRoomSearch] = useState("");

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedImage, setSelectedImage] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getAccessToken = useCallback(async () => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeoutPromise = new Promise<any>((resolve) => {
        timeoutId = setTimeout(
          () =>
            resolve({
              data: { session: null },
              error: new Error("Session timeout"),
            }),
          8000
        );
      });

      const sessionResult = await Promise.race([
        supabase.auth.getSession(),
        timeoutPromise,
      ]);

      const token = sessionResult?.data?.session?.access_token;

      if (!token) {
        router.replace("/login");
        return null;
      }

      return token as string;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }, [router]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const [accountResponse, bookingsResponse] = await Promise.all([
        fetchWithTimeout(`${API_URL}/api/accounts/me/`, { headers }),
        fetchWithTimeout(`${API_URL}/api/hotel/bookings/`, { headers }),
      ]);

      const accountData = await readJson(accountResponse);
      const bookingsData = await readJson(bookingsResponse);

      if (!accountResponse.ok) {
        throw new Error(
          getErrorMessage(accountData, "Unable to load your account.")
        );
      }

      if (!bookingsResponse.ok) {
        throw new Error(
          getErrorMessage(bookingsData, "Unable to load your reservations.")
        );
      }

      const currentAccount = accountData.account || accountData;

      if (
        currentAccount.role &&
        currentAccount.role.toUpperCase() !== "GUEST"
      ) {
        router.replace("/login");
        return;
      }

      setAccount(currentAccount);

      const bookingList = Array.isArray(bookingsData)
        ? bookingsData
        : bookingsData.bookings || [];

      setBookings(bookingList);
    } catch (err: any) {
      setError(
        err.name === "AbortError"
          ? "The server took too long to respond. Please try again."
          : err.message || "Unable to load your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, router]);

  const loadRooms = useCallback(async () => {
    setRoomsLoading(true);

    try {
      const response = await fetchWithTimeout(
        `${API_URL}/api/hotel/rooms/`
      );

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to load hotel rooms.")
        );
      }

      const roomList = Array.isArray(data)
        ? data
        : data.results || data.rooms || [];

      setRooms(roomList);
    } catch (err: any) {
      setError(err.message || "Unable to load rooms.");
    } finally {
      setRoomsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadRooms();
  }, [loadDashboard, loadRooms]);

  const searchAvailableRooms = async () => {
    setMessage("");
    setError("");
    setAvailableRooms([]);

    if (!checkIn || !checkOut) {
      setError("Please select both check-in and check-out dates.");
      return;
    }

    if (checkIn < today()) {
      setError("Check-in date cannot be in the past.");
      return;
    }

    if (checkOut <= checkIn) {
      setError("Check-out date must be after check-in date.");
      return;
    }

    const guestCount = Number(guests);

    if (!Number.isInteger(guestCount) || guestCount < 1) {
      setError("Please enter a valid number of guests.");
      return;
    }

    setSearching(true);

    try {
      const query = new URLSearchParams({
        check_in: checkIn,
        check_out: checkOut,
        guests: String(guestCount),
      });

      const response = await fetchWithTimeout(
        `${API_URL}/api/hotel/availability/?${query.toString()}`
      );

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to search for available rooms.")
        );
      }

      const result = data.rooms || [];

      setAvailableRooms(result);

      if (result.length === 0) {
        setMessage(
          "No rooms are available for these dates. Please try different dates."
        );
      } else {
        setMessage(`${result.length} available room(s) found.`);
      }
    } catch (err: any) {
      setError(err.message || "Room search failed.");
    } finally {
      setSearching(false);
    }
  };

  const createReservation = async (room: Room) => {
    if (!checkIn || !checkOut) {
      setError("Please search for available rooms first.");
      return;
    }

    const nights = Math.ceil(
      (new Date(`${checkOut}T00:00:00`).getTime() -
        new Date(`${checkIn}T00:00:00`).getTime()) /
        (1000 * 60 * 60 * 24)
    );

    const estimatedTotal = Number(room.price_per_night) * nights;

    const confirmed = window.confirm(
      `Confirm your reservation?\n\n` +
        `Room: ${room.room_number}\n` +
        `Room type: ${room.type}\n` +
        `Check-in: ${formatDate(checkIn)}\n` +
        `Check-out: ${formatDate(checkOut)}\n` +
        `Guests: ${guests}\n` +
        `Nights: ${nights}\n` +
        `Estimated total: ${formatMoney(estimatedTotal)}\n\n` +
        `The final booking total will be calculated by the hotel server.`
    );

    if (!confirmed) return;

    setBookingRoomId(room.id);
    setError("");
    setMessage("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetchWithTimeout(
        `${API_URL}/api/hotel/bookings/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            room_id: room.id,
            check_in: checkIn,
            check_out: checkOut,
            guests: Number(guests),
          }),
        }
      );

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data,
            "Your reservation could not be created. Please try again."
          )
        );
      }

      setMessage(
        data.message || "Your reservation has been created successfully."
      );

      setAvailableRooms([]);

      await loadDashboard();

      setActiveTab("reservations");
    } catch (err: any) {
      setError(err.message || "Unable to create your reservation.");
    } finally {
      setBookingRoomId(null);
    }
  };

  const cancelReservation = async (booking: Booking) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel this reservation?\n\n` +
        `Booking: #${booking.id}\n` +
        `Room: ${booking.room_number}\n` +
        `Check-in: ${formatDate(booking.check_in)}\n` +
        `Check-out: ${formatDate(booking.check_out)}\n\n` +
        `This action cannot be undone.`
    );

    if (!confirmed) return;

    setCancellingId(booking.id);
    setError("");
    setMessage("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetchWithTimeout(
        `${API_URL}/api/hotel/bookings/${booking.id}/cancel/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to cancel this reservation.")
        );
      }

      setMessage(data.message || "Your reservation has been cancelled.");

      await loadDashboard();
    } catch (err: any) {
      setError(err.message || "Unable to cancel reservation.");
    } finally {
      setCancellingId(null);
    }
  };

  const handleSignOut = async () => {
    const confirmed = window.confirm("Are you sure you want to sign out?");

    if (!confirmed) return;

    await supabase.auth.signOut();
    router.replace("/login");
  };

  const canCancel = (booking: Booking) => {
    const status = booking.status?.toLowerCase();

    return (
      ["pending", "confirmed"].includes(status) &&
      booking.check_in > today()
    );
  };

  const upcomingBookings = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.check_in >= today() &&
          !["cancelled", "checked_out"].includes(
            booking.status?.toLowerCase()
          )
      ),
    [bookings]
  );

  const completedBookings = useMemo(
    () =>
      bookings.filter((booking) =>
        ["checked_out"].includes(booking.status?.toLowerCase())
      ),
    [bookings]
  );

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const matchesType =
        roomFilter === "All" ||
        room.type?.toLowerCase() === roomFilter.toLowerCase();

      const search = roomSearch.toLowerCase();

      const matchesSearch =
        String(room.room_number).toLowerCase().includes(search) ||
        room.type?.toLowerCase().includes(search) ||
        room.description?.toLowerCase().includes(search);

      return matchesType && matchesSearch;
    });
  }, [rooms, roomFilter, roomSearch]);

  const navigation: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "⌂" },
    { id: "book", label: "Book Rooms", icon: "▣" },
    { id: "rooms", label: "Explore Rooms", icon: "▤" },
    { id: "reservations", label: "My Reservations", icon: "▧" },
    { id: "profile", label: "My Profile", icon: "♙" },
  ];

  const pageTitles: Record<Tab, string> = {
    overview: "Guest Overview",
    book: "Book a Room",
    rooms: "Explore Our Rooms",
    reservations: "My Reservations",
    profile: "My Profile",
  };

  const roomImages = (room: Room) => {
    const gallery = [...(room.gallery_images || [])]
      .sort((a, b) => a.display_order - b.display_order)
      .map((image) => getImageUrl(image.image_path))
      .filter(Boolean);

    const allImages = [
      getImageUrl(room.image),
      ...gallery,
    ].filter(Boolean);

    return [...new Set(allImages)];
  };

  const openRoomDetails = (room: Room) => {
    setSelectedRoom(room);
    setSelectedImage(roomImages(room)[0] || "");
  };

  const renderRoomCard = (room: Room, showBookButton = false) => {
    const images = roomImages(room);
    const mainImage = images[0];

    return (
      <div
        key={room.id}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="relative h-36 bg-gray-100">
          {mainImage ? (
            <img
              src={mainImage}
              alt={`${room.type} room ${room.room_number}`}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#7b817c]">
              <span className="text-4xl">▤</span>
            </div>
          )}

          <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 shadow">
            Room {room.room_number}
          </span>

          <span
            className={`absolute right-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              room.status?.toLowerCase() === "maintenance"
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {room.status || "Available"}
          </span>

          {images.length > 1 && (
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white">
              {images.length} photos
            </span>
          )}
        </div>

        <div className="p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {room.type} Room
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Room {room.room_number}
              </p>
            </div>

            <p className="whitespace-nowrap text-right text-base font-bold text-[#9B7A45]">
              {formatMoney(room.price_per_night)}
              <span className="block text-[11px] font-normal text-gray-500">
                per night
              </span>
            </p>
          </div>

          <p className="mt-2 line-clamp-2 min-h-9 text-xs leading-5 text-gray-600">
            {room.description ||
              "Comfortable accommodation at Grand Hills Hotel."}
          </p>

          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
            <span className="text-xs text-gray-600">
              ♙ {room.capacity} guest{room.capacity === 1 ? "" : "s"}
            </span>

            <button
              onClick={() => openRoomDetails(room)}
              className="rounded-lg border border-amber-700 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-50"
            >
              View Details
            </button>
          </div>

          {showBookButton && (
            <button
              onClick={() => createReservation(room)}
              disabled={bookingRoomId === room.id}
              className="mt-2 w-full rounded-lg bg-[#0F3D2E] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#174f3d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {bookingRoomId === room.id
                ? "Processing..."
                : "Confirm & Book Room"}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl bg-gradient-to-r from-gray-950 via-gray-800 to-amber-900 p-4 text-white shadow-lg md:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5A880]">
          Grand Hills Hotel
        </p>

        <h2 className="mt-2 text-2xl font-bold md:text-3xl">
          Welcome back, {account?.full_name?.split(" ")[0] || "Guest"}!
        </h2>

        <p className="mt-2 max-w-xl text-xs leading-5 text-gray-200">
          Manage your reservations, discover comfortable rooms, and plan your
          next stay with us.
        </p>

        <button
          onClick={() => setActiveTab("book")}
          className="mt-3 rounded-lg bg-[#C5A880] px-5 py-2 text-sm font-semibold text-gray-950 transition hover:bg-amber-400"
        >
          Book a Room →
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">Total Reservations</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {bookings.length}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            All your hotel reservations
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">Upcoming Reservations</p>
          <p className="mt-1 text-2xl font-bold text-[#9B7A45]">
            {upcomingBookings.length}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            Reservations planned ahead
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <p className="text-xs text-gray-500">Completed Stays</p>
          <p className="mt-1 text-2xl font-bold text-green-700">
            {completedBookings.length}
          </p>
          <p className="mt-1 text-[11px] text-gray-500">
            Your completed hotel stays
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-gray-900">
              Recent Reservations
            </h3>

            <button
              onClick={() => setActiveTab("reservations")}
              className="text-xs font-semibold text-[#9B7A45] hover:underline"
            >
              View all →
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="py-7 text-center">
              <p className="text-sm text-gray-500">
                You have no reservations yet.
              </p>
              <button
                onClick={() => setActiveTab("book")}
                className="mt-3 text-sm font-semibold text-[#9B7A45] hover:underline"
              >
                Book your first room
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {bookings.slice(0, 4).map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF8F5] p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Room {booking.room_number} · {booking.room_type}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      {formatDate(booking.check_in)} –{" "}
                      {formatDate(booking.check_out)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusStyle(
                      booking.status
                    )}`}
                  >
                    {readableStatus(booking.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-bold text-gray-900">
            Quick Actions
          </h3>

          <div className="mt-3 grid gap-2">
            <button
              onClick={() => setActiveTab("book")}
              className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-left transition hover:border-amber-500 hover:bg-amber-50"
            >
              <span>
                <span className="block text-sm font-semibold text-gray-900">
                  Book a Room
                </span>
                <span className="mt-0.5 block text-[11px] text-gray-500">
                  Search available rooms and make a reservation
                </span>
              </span>
              <span className="text-lg text-[#9B7A45]">→</span>
            </button>

            <button
              onClick={() => setActiveTab("rooms")}
              className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-left transition hover:border-amber-500 hover:bg-amber-50"
            >
              <span>
                <span className="block text-sm font-semibold text-gray-900">
                  Explore Rooms
                </span>
                <span className="mt-0.5 block text-[11px] text-gray-500">
                  Browse room types, prices, and photos
                </span>
              </span>
              <span className="text-lg text-[#9B7A45]">→</span>
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-left transition hover:border-amber-500 hover:bg-amber-50"
            >
              <span>
                <span className="block text-sm font-semibold text-gray-900">
                  My Profile
                </span>
                <span className="mt-0.5 block text-[11px] text-gray-500">
                  View your account information
                </span>
              </span>
              <span className="text-lg text-[#9B7A45]">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderBooking = () => (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          Find Your Room
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Select your dates and number of guests to see available rooms.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-gray-700">
              Check-in Date
            </span>
            <input
              type="date"
              min={today()}
              value={checkIn}
              onChange={(event) => setCheckIn(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-gray-700">
              Check-out Date
            </span>
            <input
              type="date"
              min={checkIn || today()}
              value={checkOut}
              onChange={(event) => setCheckOut(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-gray-700">
              Number of Guests
            </span>
            <input
              type="number"
              min="1"
              max="20"
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
            />
          </label>
        </div>

        <button
          onClick={searchAvailableRooms}
          disabled={searching}
          className="mt-4 w-full rounded-lg bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174f3d] disabled:opacity-60 md:w-auto"
        >
          {searching ? "Searching..." : "Search Available Rooms"}
        </button>
      </div>

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-800">
          {message}
        </div>
      )}

      {availableRooms.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-bold text-gray-900">
            Available Rooms
          </h3>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {availableRooms.map((room) => renderRoomCard(room, true))}
          </div>
        </div>
      )}
    </div>
  );

  const renderRooms = () => (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          Explore Our Rooms
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Discover the rooms available at Grand Hills Hotel.
        </p>
      </div>

      <div className="flex flex-col gap-2 md:flex-row">
        <input
          type="search"
          value={roomSearch}
          onChange={(event) => setRoomSearch(event.target.value)}
          placeholder="Search by room number, type, or description..."
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-amber-600"
        />

        <select
          value={roomFilter}
          onChange={(event) => setRoomFilter(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-600"
        >
          <option value="All">All Room Types</option>
          <option value="Single">Single</option>
          <option value="Double">Double</option>
          <option value="Suite">Suite</option>
        </select>
      </div>

      {roomsLoading ? (
        <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500">
          Loading rooms...
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-gray-800">
            No rooms found.
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Try another search or room type.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => renderRoomCard(room))}
        </div>
      )}
    </div>
  );

  const renderReservations = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            My Reservations
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            View and manage your hotel reservations.
          </p>
        </div>

        <button
          onClick={() => setActiveTab("book")}
          className="rounded-lg bg-[#0F3D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#174f3d]"
        >
          + Book a Room
        </button>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-semibold text-gray-900">
            No reservations yet
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Your reservations will appear here after you book a room.
          </p>
          <button
            onClick={() => setActiveTab("book")}
            className="mt-4 rounded-lg bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#174f3d]"
          >
            Find a Room
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7b817c]">
                    Reservation #{booking.id}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-gray-900">
                    {booking.room_type} Room · {booking.room_number}
                  </h3>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusStyle(
                    booking.status
                  )}`}
                >
                  {readableStatus(booking.status)}
                </span>
              </div>

              <div className="mt-3 grid gap-3 border-t border-gray-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-[11px] text-gray-500">Check-in</p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900">
                    {formatDate(booking.check_in)}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-gray-500">Check-out</p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900">
                    {formatDate(booking.check_out)}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-gray-500">Duration</p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-900">
                    {booking.nights} night{booking.nights === 1 ? "" : "s"}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-gray-500">Total Price</p>
                  <p className="mt-0.5 text-sm font-bold text-amber-800">
                    {formatMoney(booking.total_price)}
                  </p>
                </div>
              </div>

              {canCancel(booking) && (
                <div className="mt-3 flex justify-end border-t border-gray-100 pt-3">
                  <button
                    onClick={() => cancelReservation(booking)}
                    disabled={cancellingId === booking.id}
                    className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    {cancellingId === booking.id
                      ? "Cancelling..."
                      : "Cancel Reservation"}
                  </button>
                </div>
              )}

              {!canCancel(booking) &&
                !["cancelled", "checked_out"].includes(
                  booking.status?.toLowerCase()
                ) && (
                  <p className="mt-3 border-t border-gray-100 pt-2 text-[11px] text-gray-500">
                    This reservation can no longer be cancelled online.
                  </p>
                )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderProfile = () => (
    <div className="max-w-3xl space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          My Profile
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Your account information.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-gray-900 to-amber-900 px-5 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C5A880] text-xl font-bold text-gray-950">
              {account?.full_name?.charAt(0)?.toUpperCase() || "G"}
            </div>

            <div>
              <h3 className="text-lg font-bold">
                {account?.full_name || "Guest"}
              </h3>
              <p className="mt-0.5 text-xs text-gray-300">
                Grand Hills Hotel Guest
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7b817c]">
              Full Name
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {account?.full_name || "Not available"}
            </p>
          </div>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7b817c]">
              Email Address
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {account?.email || "Not available"}
            </p>
          </div>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7b817c]">
              Account Role
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {account?.role || "GUEST"}
            </p>
          </div>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7b817c]">
              Total Reservations
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {bookings.length}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-[#FAF8F5] p-4">
        <h3 className="text-sm font-semibold text-gray-900">
          Need help with your account?
        </h3>
        <p className="mt-1 text-xs text-gray-600">
          Contact the hotel reception for assistance with your account or
          reservations.
        </p>
        <p className="mt-2 text-xs font-semibold text-amber-800">
          Grand Hills Hotel · Guest Services
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#F9F6F2] text-slate-900">
      <CurrencySwitcher />

      <div className="flex min-h-dvh w-full">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-[#eee8df] bg-white text-[#202521] shadow-sm transition-transform duration-300 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="border-b border-[#eee8df] px-3 py-3">
            <Link
              href="/"
              className="flex w-full items-center justify-center rounded-lg bg-white px-2 py-2 shadow-sm ring-1 ring-amber-300/50"
              aria-label="Grand Hills Hotel home"
            >
              <Image
                src="/branding/grand-hills-hotel-logo.png"
                alt="Grand Hills Hotel — Comfort, Elegance, Excellence"
                width={260}
                height={90}
                priority
                className="h-auto max-h-[52px] w-full max-w-[190px] object-contain"
              />
            </Link>

            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-500">
              Guest Portal
            </p>
          </div>

          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-3">
            {navigation.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                  setMessage("");
                  setError("");
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                  activeTab === item.id
                    ? "border-l-4 border-[#C5A880] bg-[#F3EBDD] text-[#0F3D2E]"
                    : "text-[#555e57] hover:bg-[#F9F6F2] hover:text-[#0F3D2E]"
                }`}
              >
                <span className="w-5 shrink-0 text-center text-base">
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="border-t border-[#eee8df] p-2.5">
            <div className="mb-2 rounded-lg bg-[#F9F6F2] p-2.5">
              <p className="truncate text-xs font-semibold">
                {account?.full_name || "Guest"}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#7b817c]">
                {account?.email || ""}
              </p>
            </div>

            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              <span className="text-base">↪</span>
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileMenuOpen && (
          <button
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          />
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-[#eee8df] bg-white/95 px-3 py-2 shadow-sm sm:px-4 lg:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-lg text-gray-700 lg:hidden"
                aria-label="Open menu"
              >
                ☰
              </button>

              <div className="flex min-w-0 items-center gap-2">
                <Image
                  src="/branding/grand-hills-hotel-logo.png"
                  alt="Grand Hills Hotel"
                  width={250}
                  height={78}
                  priority
                  className="h-9 w-auto max-w-[115px] object-contain sm:h-10 sm:max-w-[155px] lg:h-11 lg:max-w-[180px]"
                />

                <div className="min-w-0 border-l border-[#eee8df] pl-2">
                  <h2 className="truncate text-sm font-bold text-[#202521] sm:text-base">
                    {pageTitles[activeTab]}
                  </h2>
                  <p className="hidden text-[10px] text-slate-500 sm:block">
                    Guest Dashboard · Comfort • Elegance • Excellence.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/"
                className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-amber-600 hover:bg-amber-50 hover:text-amber-800 sm:px-3"
              >
                <span className="text-base">←</span>
                <span className="hidden sm:inline">Back to Home</span>
                <span className="sm:hidden">Home</span>
              </Link>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] p-3 sm:p-4 lg:p-5">
            {loading && !account && !error && (
              <div className="mb-3 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-200 border-t-amber-700" />
                <span>
                  Connecting to your account… You can continue browsing while
                  it loads.
                </span>
              </div>
            )}

            {error && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <p className="min-w-0 flex-1">{error}</p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={loadDashboard}
                    disabled={loading}
                    className="rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {loading ? "Retrying…" : "Retry"}
                  </button>

                  <button
                    onClick={() => setError("")}
                    className="font-bold"
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {message && activeTab !== "book" && (
              <div className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-800">
                <p>{message}</p>
                <button
                  onClick={() => setMessage("")}
                  className="font-bold"
                  aria-label="Dismiss message"
                >
                  ×
                </button>
              </div>
            )}

            {activeTab === "overview" && renderOverview()}
            {activeTab === "book" && renderBooking()}
            {activeTab === "rooms" && renderRooms()}
            {activeTab === "reservations" && renderReservations()}
            {activeTab === "profile" && renderProfile()}

            <footer className="mt-6 border-t border-gray-200 py-4 text-center text-[11px] text-gray-500">
              © Grand Hills Hotel. All rights reserved.
            </footer>
          </div>
        </main>
      </div>

      {/* Room details and gallery modal */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-3"
          onClick={() => setSelectedRoom(null)}
        >
          <div
            className="my-auto w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedRoom.type} Room
                </h3>
                <p className="text-xs text-gray-500">
                  Room {selectedRoom.room_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedRoom(null)}
                className="rounded-full bg-gray-100 px-3 py-1 text-xl text-gray-600 hover:bg-gray-200"
                aria-label="Close room details"
              >
                ×
              </button>
            </div>

            <div className="p-4">
              {selectedImage ? (
                <img
                  src={selectedImage}
                  alt={`${selectedRoom.type} room`}
                  className="h-60 w-full rounded-lg bg-gray-100 object-cover sm:h-80"
                />
              ) : (
                <div className="flex h-60 items-center justify-center rounded-lg bg-gray-100 text-5xl text-[#7b817c]">
                  ▤
                </div>
              )}

              {roomImages(selectedRoom).length > 1 && (
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {roomImages(selectedRoom).map((image, index) => (
                    <button
                      key={`${selectedRoom.id}-${index}`}
                      onClick={() => setSelectedImage(image)}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                        selectedImage === image
                          ? "border-amber-600"
                          : "border-transparent"
                      }`}
                    >
                      <img
                        src={image}
                        alt={`Room photo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500">Price per night</p>
                  <p className="text-xl font-bold text-amber-800">
                    {formatMoney(selectedRoom.price_per_night)}
                  </p>
                </div>

                <p className="text-xs text-gray-600">
                  Capacity: {selectedRoom.capacity} guest(s)
                </p>
              </div>

              <p className="mt-3 text-xs leading-5 text-gray-600">
                {selectedRoom.description ||
                  "Enjoy a comfortable stay at Grand Hills Hotel."}
              </p>

              <div className="mt-4 rounded-lg bg-amber-50 p-3">
                <h4 className="text-sm font-bold text-gray-900">
                  Room comfort and services
                </h4>

                <ul className="mt-2 grid gap-1.5 text-xs text-gray-700 sm:grid-cols-2">
                  <li>✓ Air conditioning</li>
                  <li>✓ Free Wi-Fi</li>
                  <li>✓ Room service</li>
                  <li>✓ Restaurant and dining</li>
                  <li>✓ Bar and refreshments</li>
                  <li>✓ Swimming pool</li>
                  <li>✓ Free guest parking</li>
                  <li>✓ Gym / fitness centre</li>
                  <li>✓ Laundry assistance</li>
                  <li>✓ Conference and meeting facilities</li>
                  <li>✓ Airport transfer assistance</li>
                  <li>✓ 24-hour reception</li>
                  <li>✓ Daily housekeeping</li>
                  <li>✓ Luggage assistance</li>
                  <li>✓ Wake-up call on request</li>
                  <li>✓ Taxi / local transport assistance</li>
                  <li>✓ Breakfast and dining information</li>
                  <li>✓ Guest support and concierge assistance</li>
                </ul>

                <p className="mt-2 text-[10px] leading-4 text-gray-500">
                  This list includes hotel facilities and services, plus
                  services that may be available on request. Please contact
                  reception to confirm availability, charges and whether a
                  facility is included with your selected room.
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedRoom(null);
                  setActiveTab("book");
                }}
                className="mt-4 w-full rounded-lg bg-[#0F3D2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#174f3d]"
              >
                Continue to Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
