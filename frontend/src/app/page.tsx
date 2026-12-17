
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useCurrency, CurrencySwitcher } from "@/components/currency";

type GalleryImage = {
  id: number;
  image_path: string;
  display_order: number;
};

type Room = {
  id: number;
  room_number: string | number;
  type: string;
  capacity: number;
  price_per_night: number | string;
  description: string;
  image: string;
  status: string;
  gallery_images: GalleryImage[];
};

type AvailabilityResponse = {
  success: boolean;
  message: string;
  count: number;
  rooms: Room[];
};

type GalleryItem = {
  src: string;
  title: string;
  roomType: string;
};

type AccountRole = "ADMIN" | "RECEPTIONIST" | "GUEST";

const BACKEND_URL = "https://grand-hills-hotel-backend.onrender.com";
const API_URL = `${BACKEND_URL}/api/hotel/rooms/`;
const AVAILABILITY_API = `${BACKEND_URL}/api/hotel/availability/`;

const HOTEL_PHONE = "+250791840349";
const HOTEL_EMAIL = "reservations.kigali@grand.com";
const WHATSAPP_LINK = "https://wa.me/250791840349";

const slides = [
  {
    image: "/hero/hero-1.jpg",
    subtitle: "WELCOME TO GRAND HILLS HOTEL",
    title: "Comfort, Elegance",
    highlight: "and Exceptional Stay",
    description:
      "Discover a relaxing hotel experience with comfortable rooms, thoughtful services and everything you need for a memorable stay.",
  },
  {
    image: "/hero/hero-2.jpg",
    subtitle: "EXPERIENCE TRUE HOSPITALITY",
    title: "A Welcoming Escape",
    highlight: "Designed Around You",
    description:
      "Enjoy peaceful surroundings, beautiful spaces and warm hospitality throughout your stay.",
  },
  {
    image: "/hero/hero-3.jpg",
    subtitle: "DISCOVER GRAND HILLS",
    title: "Refined Comfort",
    highlight: "Modern Luxury",
    description:
      "Experience elegant accommodation and thoughtful comfort for business trips and relaxing getaways.",
  },
  {
    image: "https://images.pexels.com/photos/8082564/pexels-photo-8082564.jpeg?cs=srgb&dl=pexels-artbovich-8082564.jpg&fm=jpg",
    subtitle: "A PLACE TO UNWIND",
    title: "Rest in Comfort",
    highlight: "Wake Up Refreshed",
    description:
      "Enjoy the feeling of a calm, welcoming space and make every moment of your stay count.",
  },
  {
    image: "https://images.pexels.com/photos/14025913/pexels-photo-14025913.jpeg?cs=srgb&dl=pexels-quang-nguyen-vinh-222549-14025913.jpg&fm=jpg",
    subtitle: "A WARM WELCOME",
    title: "Feel at Home",
    highlight: "From the Moment You Arrive",
    description:
      "A welcoming atmosphere sets the tone for a comfortable and memorable visit.",
  },
  {
    image: "https://images.pexels.com/photos/10135116/pexels-photo-10135116.jpeg?cs=srgb&dl=pexels-valeriya-10135116.jpg&fm=jpg",
    subtitle: "TIME TO ENJOY",
    title: "Good Food",
    highlight: "Great Moments",
    description:
      "Make room for relaxing moments, good company and memorable dining experiences.",
  },
  {
    image: "https://images.pexels.com/photos/15596455/pexels-photo-15596455.jpeg?cs=srgb&dl=pexels-zsofia-feher-685822-15596455.jpg&fm=jpg",
    subtitle: "SLOW DOWN AND RELAX",
    title: "A Space to Relax",
    highlight: "A Moment for You",
    description:
      "Take a break from the everyday and enjoy a calm, comfortable atmosphere.",
  },
  {
    image: "https://images.pexels.com/photos/37734660/pexels-photo-37734660.jpeg?cs=srgb&dl=pexels-misbaa-eri-426041722-37734660.jpg&fm=jpg",
    subtitle: "COMFORT IN EVERY DETAIL",
    title: "Thoughtful Comfort",
    highlight: "A Refreshing Stay",
    description:
      "Discover the little details that can make a stay feel relaxing and special.",
  },
  {
    image: "https://images.pexels.com/photos/26729545/pexels-photo-26729545.jpeg?auto=compress&cs=tinysrgb&w=1920",
    subtitle: "A WARM WELCOME",
    title: "Elegant Spaces",
    highlight: "Thoughtful Details",
    description:
      "Explore an inviting hotel atmosphere with stylish furnishings and comfortable shared spaces.",
  },
  {
    image: "https://images.pexels.com/photos/40757500/pexels-photo-40757500.jpeg?auto=compress&cs=tinysrgb&w=1920",
    subtitle: "DESIGNED FOR COMFORT",
    title: "Relax in Style",
    highlight: "Enjoy Every Moment",
    description:
      "Discover an elegant interior atmosphere created for relaxing moments and memorable stays.",
  },
];

const navigationLinks = [
  { label: "Home", href: "#home" },
  { label: "Our Rooms", href: "#rooms" },
  { label: "Services", href: "#services" },
  { label: "Amenities", href: "#amenities" },
  { label: "Gallery", href: "#gallery" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

const headerNavigationLinks = [
  { label: "Home", href: "#home" },
  { label: "Rooms", href: "#rooms" },
  { label: "Explore", href: "#services" },
  { label: "Contact", href: "#contact" },
];

const amenities = [
  {
    title: "Restaurant",
    description: "Enjoy convenient dining during your hotel stay.",
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Bar",
    description: "Relax and enjoy refreshments at the hotel bar.",
    image: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Swimming Pool",
    description: "Take time to relax and enjoy the swimming pool.",
    image: "https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Free Wi-Fi",
    description: "Stay connected with complimentary Wi-Fi access.",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Free Parking",
    description: "Convenient parking is available for hotel guests.",
    image: "https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Gym / Fitness Centre",
    description: "Keep up with your fitness routine during your stay.",
    image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Conference Room",
    description: "A space for meetings and business gatherings.",
    image: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Laundry Service",
    description: "Get assistance with your laundry during your visit.",
    image: "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Room Service",
    description: "Enjoy the convenience of service in your room.",
    image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Airport Transfers",
    description: "Airport transfer assistance for your journey.",
    image: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Air Conditioning",
    description: "Enjoy a comfortable room environment.",
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "24-Hour Reception",
    description: "Reception assistance is available day and night.",
    image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Daily Housekeeping",
    description: "Ask reception about room cleaning and housekeeping schedules.",
    image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Luggage Assistance",
    description: "Get help with luggage and ask about temporary luggage storage.",
    image: "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Breakfast and Dining",
    description: "Ask the restaurant team about breakfast options and dining times.",
    image: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Taxi and Transport Assistance",
    description: "Reception can help guests enquire about local transport options.",
    image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Wake-up Call",
    description: "Ask reception whether a wake-up call can be arranged for you.",
    image: "https://images.unsplash.com/photo-1508057198894-247b23fe5ade?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Guest Concierge Assistance",
    description: "Get help with general guest enquiries and local information.",
    image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Business Support",
    description: "Ask about workspace, printing or other basic business needs.",
    image: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=85",
  },
  {
    title: "Special Requests",
    description: "Contact the hotel team about extra pillows, room preferences and other requests.",
    image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=85",
  },
];

function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getImageUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/")) return `${BACKEND_URL}${path}`;
  return `${BACKEND_URL}/${path}`;
}

export default function Home() {
  const { formatMoney } = useCurrency();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedRoomImage, setSelectedRoomImage] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [activeSlide, setActiveSlide] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authentication and account verification
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [accountRole, setAccountRole] = useState<AccountRole | null>(null);
  const [accountStatus, setAccountStatus] = useState<
    "checking" | "ready" | "error"
  >("checking");
  const [authRetry, setAuthRetry] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchedRooms, setSearchedRooms] = useState<Room[]>([]);
  const [searchPerformed, setSearchPerformed] = useState(false);

  const [todayString, setTodayString] = useState("");
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    setTodayString(getTodayString());
    setCurrentYear(new Date().getFullYear());
  }, []);

  /*
   * Account verification:
   * 1. Restore the current Supabase session.
   * 2. Fetch the authenticated Django profile.
   * 3. Read the actual role from Django.
   * 4. Show a retry button if the API cannot verify the role.
   *
   * This effect does not sign the user out when verification fails.
   */
  useEffect(() => {
    let mounted = true;
    let requestNumber = 0;

    const syncAccount = async (session: {
      access_token?: string;
    } | null) => {
      const currentRequest = ++requestNumber;

      if (!mounted) return;

      if (!session?.access_token) {
        setIsSignedIn(false);
        setAccountRole(null);
        setAccountStatus("ready");
        return;
      }

      setIsSignedIn(true);
      setAccountRole(null);
      setAccountStatus("checking");

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(`${BACKEND_URL}/api/accounts/me/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Account verification failed (HTTP ${response.status}).`);
        }

        const profileResponse = await response.json();

        const account =
          profileResponse?.account ??
          profileResponse?.profile ??
          profileResponse?.user ??
          profileResponse;

        const role = String(account?.role ?? "").trim().toUpperCase();

        if (!["ADMIN", "RECEPTIONIST", "GUEST"].includes(role)) {
          throw new Error("Your account role could not be identified.");
        }

        if (mounted && currentRequest === requestNumber) {
          setAccountRole(role as AccountRole);
          setAccountStatus("ready");
        }
      } catch (error) {
        if (mounted && currentRequest === requestNumber) {
          console.error("Homepage account verification error:", error);
          setAccountRole(null);
          setAccountStatus("error");
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer the request so Supabase's auth callback is not blocked.
      Promise.resolve().then(() => {
        if (mounted) void syncAccount(session);
      });
    });

    // Restore the existing session when the homepage opens.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;

        if (error) {
          console.error("Unable to restore Supabase session:", error);
          setIsSignedIn(false);
          setAccountRole(null);
          setAccountStatus("ready");
          return;
        }

        void syncAccount(data.session);
      })
      .catch((error) => {
        if (!mounted) return;
        console.error("Session restoration error:", error);
        setIsSignedIn(false);
        setAccountRole(null);
        setAccountStatus("ready");
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [authRetry]);

  const dashboardPath =
    accountRole === "ADMIN"
      ? "/admin-dashboard"
      : accountRole === "RECEPTIONIST"
        ? "/receptionist-dashboard"
        : accountRole === "GUEST"
          ? "/guest-dashboard"
          : null;

  const dashboardLabel =
    accountRole === "ADMIN"
      ? "Admin Dashboard"
      : accountRole === "RECEPTIONIST"
        ? "Receptionist Dashboard"
        : "My Dashboard";

  const accountActionHref =
    accountRole === "GUEST"
      ? "/guest-dashboard#book-room"
      : dashboardPath ?? "/";

  const accountActionLabel =
    accountRole === "GUEST"
      ? "Book a Room"
      : accountRole
        ? "Open Dashboard"
        : accountStatus === "error"
          ? "Retry Account Check"
          : "Verifying Account...";

  const retryAccountCheck = useCallback(() => {
    setAccountStatus("checking");
    setAccountRole(null);
    setAuthRetry((current) => current + 1);
  }, []);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        alert("Unable to log out. Please try again.");
        return;
      }

      setIsSignedIn(false);
      setAccountRole(null);
      setAccountStatus("ready");
      setMobileMenuOpen(false);
      window.location.href = "/";
    } catch {
      alert("Something went wrong while logging out.");
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  function previousSlide() {
    setActiveSlide((current) =>
      current === 0 ? slides.length - 1 : current - 1
    );
  }

  function nextSlide() {
    setActiveSlide((current) => (current + 1) % slides.length);
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);

    async function loadRooms() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(API_URL, {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            data?.detail ||
              data?.message ||
              `Unable to load hotel rooms (HTTP ${response.status}).`
          );
        }

        const roomList: unknown = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : Array.isArray(data?.rooms)
              ? data.rooms
              : null;

        if (!Array.isArray(roomList)) {
          throw new Error("The rooms API did not return a list of rooms.");
        }

        if (!isActive) return;
        setRooms(roomList as Room[]);
        setError("");
      } catch (err) {
        if (!isActive) return;

        setError(
          timedOut
            ? "Loading rooms took too long. Please check that the Django backend is running and try again."
            : err instanceof Error
              ? err.message
              : "Something went wrong while loading rooms."
        );
      } finally {
        window.clearTimeout(timeoutId);
        if (isActive) setLoading(false);
      }
    }

    void loadRooms();

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  async function handleAvailabilitySearch(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setSearchError("");

    if (!checkIn || !checkOut) {
      setSearchError("Please select both check-in and check-out dates.");
      return;
    }

    if (checkIn < todayString) {
      setSearchError("Check-in date cannot be in the past.");
      return;
    }

    if (checkOut <= checkIn) {
      setSearchError("Check-out must be after the check-in date.");
      return;
    }

    const guestCount = Number(guests);

    if (!Number.isInteger(guestCount) || guestCount < 1) {
      setSearchError("Please select a valid number of guests.");
      return;
    }

    try {
      setSearchLoading(true);
      setSearchPerformed(false);
      setSearchedRooms([]);

      const params = new URLSearchParams({
        check_in: checkIn,
        check_out: checkOut,
        guests: String(guestCount),
      });

      const response = await fetch(
        `${AVAILABILITY_API}?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.detail ||
            "Unable to search room availability. Please check your dates."
        );
      }

      const result = data as AvailabilityResponse;

      if (!Array.isArray(result.rooms)) {
        throw new Error(
          "The availability API returned an unexpected response."
        );
      }

      setSearchedRooms(result.rooms);
      setSearchPerformed(true);
      setSelectedType("All");

      window.setTimeout(() => {
        document.getElementById("rooms")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSearchLoading(false);
    }
  }

  const roomImages = (room: Room) => {
    const gallery = [...(room.gallery_images || [])]
      .sort((a, b) => a.display_order - b.display_order)
      .map((photo) => getImageUrl(photo.image_path))
      .filter(Boolean);

    return [...new Set([getImageUrl(room.image), ...gallery].filter(Boolean))];
  };

  const openRoomDetails = (room: Room) => {
    const images = roomImages(room);
    setSelectedRoom(room);
    setSelectedRoomImage(images[0] || "");
  };

  const sourceRooms = searchPerformed ? searchedRooms : rooms;

  const filteredRooms = useMemo(() => {
    if (selectedType === "All") return sourceRooms;

    return sourceRooms.filter(
      (room) => room.type.toLowerCase() === selectedType.toLowerCase()
    );
  }, [sourceRooms, selectedType]);

  const availableRooms = filteredRooms.filter(
    (room) => room.status.toLowerCase() === "available"
  );

  const galleryItems = useMemo<GalleryItem[]>(() => {
    return rooms
      .flatMap((room) => {
        const items: GalleryItem[] = [];

        if (room.image) {
          items.push({
            src: getImageUrl(room.image),
            title: `Room ${room.room_number}`,
            roomType: room.type,
          });
        }

        if (Array.isArray(room.gallery_images)) {
          room.gallery_images.forEach((photo) => {
            if (photo.image_path) {
              items.push({
                src: getImageUrl(photo.image_path),
                title: `Room ${room.room_number}`,
                roomType: room.type,
              });
            }
          });
        }

        return items;
      })
      .filter((item) => item.src)
      .slice(0, 8);
  }, [rooms]);

  const safeActiveSlide =
    Number.isInteger(activeSlide) &&
    activeSlide >= 0 &&
    activeSlide < slides.length
      ? activeSlide
      : 0;

  const currentSlide = slides[safeActiveSlide] ?? slides[0];

  return (
    <main
      id="home"
      className="min-h-screen scroll-smooth bg-[#f7f5ef] pb-20 text-[#222820] sm:pb-0"
    >
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-[#c9a227]/25 bg-[#002250]/[0.98] shadow-[0_8px_30px_rgba(0,20,48,0.22)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2 sm:px-6 md:px-8">
          <a
            href="#home"
            onClick={closeMobileMenu}
            className="flex shrink-0 items-center gap-3"
          >
            <Image
              src="/branding/grand-hills-hotel-logo.png"
              alt="Grand Hills Hotel"
              width={300}
              height={88}
              priority
              className="h-14 w-auto max-w-[205px] object-contain sm:h-[66px] sm:max-w-[250px] lg:h-[72px] lg:max-w-[280px]"
            />
          </a>

          <nav className="hidden items-center gap-3 xl:flex xl:gap-5">
            {headerNavigationLinks.map((link, index) => (
              <a
                key={link.label}
                href={link.href}
                className={`group relative whitespace-nowrap py-2 text-[12px] font-semibold transition duration-300 ${
                  index === 0
                    ? "text-[#e5c47e]"
                    : "text-[#eee9df] hover:text-[#e5c47e]"
                }`}
              >
                {link.label}
                <span
                  className={`absolute -bottom-1 left-0 h-[2px] bg-[#d4ad62] transition-all duration-300 ${
                    index === 0 ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </a>
            ))}
            <CurrencySwitcher />
          </nav>

          {/* Desktop account navigation */}
          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            {isSignedIn ? (
              accountRole ? (
                <>
                  {accountRole === "GUEST" && (
                    <Link
                      href="/guest-dashboard#bookings"
                      className="rounded-md px-3 py-2.5 text-sm font-semibold text-[#f0d28e] transition hover:bg-white/10 hover:text-white"
                    >
                      Manage Booking
                    </Link>
                  )}

                  <Link
                    href={dashboardPath!}
                    className="rounded-md border border-[#d4ad62]/70 px-4 py-2.5 text-sm font-semibold text-[#e5c47e] transition hover:bg-white/5"
                  >
                    {dashboardLabel}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-md border border-white/50 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : accountStatus === "error" ? (
                <button
                  type="button"
                  onClick={retryAccountCheck}
                  className="rounded-md border border-amber-300/70 px-4 py-2.5 text-sm font-semibold text-[#f0d28e] transition hover:bg-white/10"
                >
                  Retry Account Check
                </button>
              ) : (
                <span className="px-3 py-2.5 text-xs font-medium text-white/75">
                  Verifying account...
                </span>
              )
            ) : (
              <Link
                href="/login"
                className="rounded-md border border-white/80 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#e5c47e] hover:bg-white/10 hover:text-[#e5c47e]"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile navigation controls */}
          <div className="flex shrink-0 items-center gap-2 xl:hidden">
            {isSignedIn ? (
              accountRole ? (
                <Link
                  href={accountActionHref}
                  onClick={closeMobileMenu}
                  className="rounded-md bg-gradient-to-r from-[#c49a45] to-[#e0bd76] px-3 py-2.5 text-xs font-bold text-[#211d17] shadow sm:px-4 sm:text-sm"
                >
                  {accountActionLabel}
                </Link>
              ) : accountStatus === "error" ? (
                <button
                  type="button"
                  onClick={retryAccountCheck}
                  className="rounded-md border border-amber-300/70 px-3 py-2.5 text-xs font-semibold text-[#f0d28e]"
                >
                  Retry Check
                </button>
              ) : (
                <span className="rounded-md border border-white/40 px-3 py-2.5 text-xs font-semibold text-white">
                  Verifying...
                </span>
              )
            ) : (
              <Link
                href="/login"
                onClick={closeMobileMenu}
                className="rounded-md border border-white/80 px-3 py-2.5 text-xs font-bold text-white shadow sm:px-4 sm:text-sm"
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d4ad62]/60 text-2xl text-[#e5c47e] transition hover:bg-white/10"
            >
              {mobileMenuOpen ? "×" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#b18a43]/30 bg-[#061d3b] px-5 py-4 shadow-xl xl:hidden">
            <nav className="mx-auto flex max-w-7xl flex-col">
              {headerNavigationLinks.map((link, index) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={closeMobileMenu}
                  className={`border-b border-white/10 py-3 text-sm font-medium transition hover:pl-2 hover:text-[#e5c47e] ${
                    index === 0 ? "text-[#e5c47e]" : "text-[#eee9df]"
                  }`}
                >
                  {link.label}
                </a>
              ))}

              <div className="flex items-center justify-between border-b border-white/10 py-3">
                <span className="text-sm font-medium text-[#eee9df]">
                  Display currency
                </span>
                <CurrencySwitcher />
              </div>

              {isSignedIn && accountRole === "GUEST" && (
                <Link
                  href="/guest-dashboard#bookings"
                  onClick={closeMobileMenu}
                  className="mt-3 rounded-md bg-[#d8b96f]/15 px-4 py-3 text-center text-sm font-bold text-[#e5c47e]"
                >
                  Manage Booking
                </Link>
              )}

              {isSignedIn && accountRole && dashboardPath ? (
                <>
                  <Link
                    href={dashboardPath}
                    onClick={closeMobileMenu}
                    className="mt-4 rounded-md border border-[#d4ad62]/70 px-4 py-3 text-center text-sm font-semibold text-[#e5c47e] transition hover:bg-white/5"
                  >
                    {dashboardLabel}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="mt-3 rounded-md border border-red-400/60 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : !isSignedIn ? (
                <Link
                  href="/login"
                  onClick={closeMobileMenu}
                  className="mt-4 rounded-md border border-white/70 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Sign In to Your Account
                </Link>
              ) : accountStatus === "error" ? (
                <button
                  type="button"
                  onClick={retryAccountCheck}
                  className="mt-4 rounded-md border border-amber-300/70 px-4 py-3 text-center text-sm font-semibold text-[#f0d28e]"
                >
                  Retry Account Check
                </button>
              ) : (
                <p className="mt-4 text-center text-xs text-white/70">
                  Verifying account...
                </p>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Hero slideshow */}
      <section className="relative h-[450px] overflow-hidden bg-[#002250] sm:h-[470px] md:h-[455px] lg:h-[460px]">
        {slides.map((slide, index) => (
          <img
            key={slide.image}
            src={slide.image}
            alt={
              index === safeActiveSlide
                ? `Grand Hills Hotel — ${slide.subtitle}`
                : ""
            }
            aria-hidden={index !== safeActiveSlide}
            loading="eager"
            fetchPriority={index === safeActiveSlide ? "high" : "auto"}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              safeActiveSlide === index ? "opacity-100" : "opacity-0"
            }`}
            style={{ objectPosition: "center 54%" }}
          />
        ))}

        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,34,80,0.82)_0%,rgba(0,34,80,0.58)_43%,rgba(0,34,80,0.08)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#002250]/55 via-transparent to-black/10" />

        <div className="pointer-events-none absolute inset-0 z-10 mx-auto max-w-[1440px]">
          <div className="pointer-events-auto absolute bottom-7 left-14 max-w-[min(88%,34rem)] rounded-lg border border-white/20 bg-[#002250]/75 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.25)] backdrop-blur-sm sm:bottom-8 sm:left-20 sm:p-4 md:left-24 lg:left-28">
            <p className="mb-2 inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.24em] text-[#f0d28e] sm:text-[10px] sm:tracking-[0.3em]">
              <span className="h-px w-8 bg-[#e2bd73]" />
              {currentSlide.subtitle}
            </p>

            <h2 className="font-serif text-2xl font-medium leading-[1.08] tracking-tight text-white sm:text-3xl md:text-3xl lg:text-4xl">
              {currentSlide.title}
              <span className="mt-0.5 block font-serif italic font-medium text-[#e8c77f]">
                {currentSlide.highlight}
              </span>
            </h2>

            <p className="mt-1.5 max-w-md text-[11px] leading-4 text-white/90 sm:text-xs sm:leading-5">
              {currentSlide.description}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href="#rooms"
                className="rounded-md bg-[#d4af37] px-4 py-2.5 text-xs font-bold text-[#002250] shadow-md transition duration-300 hover:-translate-y-0.5 hover:bg-[#e2c15e] hover:shadow-lg sm:px-5"
              >
                Explore Our Rooms <span aria-hidden="true">→</span>
              </a>
              <a
                href="#availability"
                className="rounded-md border border-white/65 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition duration-300 hover:bg-white hover:text-[#002250] sm:px-5"
              >
                Check Availability
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={previousSlide}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-black/35 text-2xl text-white shadow-lg transition hover:bg-[#b18a43] sm:left-5 sm:h-12 sm:w-12"
        >
          ‹
        </button>

        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-black/35 text-2xl text-white shadow-lg transition hover:bg-[#b18a43] sm:right-5 sm:h-12 sm:w-12"
        >
          ›
        </button>

        <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3 py-2 backdrop-blur-md sm:right-6 sm:top-5">
          {slides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              onClick={() => setActiveSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={safeActiveSlide === index ? "true" : undefined}
              className={`h-2 rounded-full transition-all duration-300 ${
                safeActiveSlide === index
                  ? "w-7 bg-[#e2bd73]"
                  : "w-2 bg-white/75 hover:bg-white"
              }`}
            />
          ))}
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#d8b96f] to-transparent" />
      </section>

      {/* Availability search */}
      <section
        id="availability"
        className="relative z-10 mx-auto mt-5 max-w-6xl scroll-mt-24 px-4 pb-6 sm:mt-6 sm:px-6 md:px-8"
      >
        <div className="grid max-w-5xl gap-3 rounded-lg border border-[#e7dfcf] bg-white p-3 shadow-[0_8px_22px_rgba(17,39,29,0.10)] sm:p-3 md:mx-auto md:grid-cols-[0.82fr_2.18fr] md:items-center md:gap-4">
          <div className="mb-0 min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#9a762c]">
              YOUR STAY STARTS HERE
            </p>
            <h2 className="mt-0.5 font-serif text-base font-semibold leading-tight tracking-tight text-[#123b2e] sm:text-lg">
              Find Your Perfect Room
            </h2>
            <p className="mt-1 text-[10px] leading-snug text-gray-500 sm:text-xs">
              Select your dates and number of guests to find available rooms.
            </p>
          </div>

          <form
            onSubmit={handleAvailabilitySearch}
            className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
          >
            <div>
              <label htmlFor="checkIn" className="mb-1 block text-[10px] font-semibold text-[#493719]">
                Check-in
              </label>
              <input
                id="checkIn"
                type="date"
                required
                min={todayString}
                value={checkIn}
                onChange={(event) => setCheckIn(event.target.value)}
                className="h-9 min-h-9 w-full rounded-md border border-[#ded8ca] bg-[#fbfaf7] px-2.5 py-1.5 text-xs text-[#252a24] outline-none transition focus:border-[#b18a43] focus:ring-2 focus:ring-[#b18a43]/15"
              />
            </div>

            <div>
              <label htmlFor="checkOut" className="mb-1 block text-[10px] font-semibold text-[#493719]">
                Check-out
              </label>
              <input
                id="checkOut"
                type="date"
                required
                min={checkIn || todayString}
                value={checkOut}
                onChange={(event) => setCheckOut(event.target.value)}
                className="h-9 min-h-9 w-full rounded-md border border-[#ded8ca] bg-[#fbfaf7] px-2.5 py-1.5 text-xs text-[#252a24] outline-none transition focus:border-[#b18a43] focus:ring-2 focus:ring-[#b18a43]/15"
              />
            </div>

            <div>
              <label htmlFor="guests" className="mb-1 block text-[10px] font-semibold text-[#493719]">
                Guests
              </label>
              <div className="flex h-9 min-h-9 items-center justify-between rounded-md border border-[#e5dccb] bg-[#fdfbf7] px-2.5 py-1 focus-within:border-[#b18a43] focus-within:ring-2 focus-within:ring-[#b18a43]/15">
                <span className="text-xs font-semibold text-[#302719]" aria-live="polite">
                  {guests} {Number(guests) === 1 ? "Guest" : "Guests"}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Remove one guest"
                    disabled={Number(guests) <= 1}
                    onClick={() => setGuests(String(Math.max(1, Number(guests) - 1)))}
                    className="h-6 w-6 rounded border border-[#d9c9a8] text-sm font-bold text-[#0b3d2e] transition hover:bg-[#f1e8d5] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label="Add one guest"
                    disabled={Number(guests) >= 8}
                    onClick={() => setGuests(String(Math.min(8, Number(guests) + 1)))}
                    className="h-6 w-6 rounded bg-[#173b2e] text-sm font-bold text-white transition hover:bg-[#b18a43] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={searchLoading || !todayString}
              className="h-9 min-h-9 w-full rounded-md bg-[#0b3d2e] px-3 py-1.5 text-xs font-bold text-white shadow-sm transition duration-300 hover:bg-[#145640] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              {searchLoading ? "Searching..." : "Search Rooms"}
            </button>
          </form>

          {searchError && (
            <div role="alert" className="mt-5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {searchError}
            </div>
          )}

          {searchPerformed && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#f5efdf] p-4 text-sm">
              <p className="font-semibold text-[#493719]">
                Search completed: {searchedRooms.length} available{" "}
                {searchedRooms.length === 1 ? "room" : "rooms"} found.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchPerformed(false);
                  setSearchedRooms([]);
                  setSearchError("");
                  setSelectedType("All");
                }}
                className="font-semibold text-[#947033] underline hover:text-[#302719]"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Booking benefits */}
      <section aria-label="Booking benefits" className="mx-auto max-w-7xl px-5 pb-12 sm:px-6 md:px-8">
        <div className="grid overflow-hidden rounded-2xl border border-[#e8dcc5] bg-[#f5efdf] sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "✓", title: "Easy Room Search", detail: "Check room availability online" },
            { icon: "⌂", title: "Comfortable Rooms", detail: "Options for different guest needs" },
            { icon: "◉", title: "Direct Support", detail: "Speak with our hotel team" },
            { icon: "✆", title: "WhatsApp Support", detail: "Contact us when you need help", href: WHATSAPP_LINK },
          ].map((benefit, index) => (
            <div key={benefit.title} className={`flex items-center gap-3 px-5 py-5 ${index ? "border-t border-[#e3d6bd] sm:border-l sm:border-t-0" : ""}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#173b2e] text-xl text-[#e5c47e]">
                {benefit.icon}
              </span>
              <div>
                <p className="text-sm font-bold text-[#0b3d2e]">{benefit.title}</p>
                {"href" in benefit ? (
                  <a href={benefit.href} target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs text-[#80632f] underline underline-offset-2">
                    {benefit.detail}
                  </a>
                ) : (
                  <p className="mt-1 text-xs text-gray-600">{benefit.detail}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section id="services" className="scroll-mt-24 bg-[#fffefa] px-5 py-8 md:px-8 md:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#b18a43]">What We Offer</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#0b3d2e] md:text-4xl">Our Services</h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-6 text-gray-500 sm:text-sm">
              Discover a convenient hotel experience designed to help make planning and enjoying your stay easier.
            </p>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              {
                icon: "⌂",
                title: "Comfortable Accommodation",
                description: "Explore our Single, Double and Suite room options and choose accommodation that suits your stay.",
              },
              {
                icon: "▣",
                title: "Easy Online Reservations",
                description: "Check room availability using your preferred dates and number of guests before making a booking.",
              },
              {
                icon: "♧",
                title: "Guest Assistance",
                description: "Access your account to manage your reservations and contact the hotel for assistance.",
              },
            ].map((service) => (
              <article key={service.title} className="rounded-xl border border-[#eee5d5] bg-[#faf9f6] p-4 text-center transition duration-300 hover:-translate-y-1 hover:border-[#c49a45] hover:shadow-lg">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f0e5cc] text-xl text-[#a17b36]">{service.icon}</div>
                <h3 className="mt-2 text-base font-bold text-[#302719]">{service.title}</h3>
                <p className="mt-1 text-xs leading-5 text-gray-500">{service.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Hotel Amenities */}
      <section id="amenities" className="scroll-mt-24 border-y border-[#e9dfcb] bg-[#f3f0e8] px-5 py-8 md:px-8 md:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#b18a43]">Comfort in Every Detail</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#0b3d2e] md:text-4xl">Hotel Amenities</h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-6 text-gray-500 sm:text-sm">
              Explore the facilities and guest services at Grand Hills Hotel. Some services may require advance arrangement or an additional charge; please contact reception to confirm current availability.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {amenities.map((amenity) => (
              <article key={amenity.title} className="group overflow-hidden rounded-xl border border-[#e9dfcb] bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:border-[#c49a45] hover:shadow-xl">
                <div className="relative h-28 overflow-hidden bg-[#eee9df] sm:h-32">
                  <img src={amenity.image} alt={amenity.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-70" />
                </div>
                <div className="p-3 text-center">
                  <h3 className="text-base font-bold text-[#493719]">{amenity.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-gray-500">{amenity.description}</p>
                  <div className="mx-auto mt-2 h-1 w-8 rounded-full bg-[#c49a45] transition-all duration-300 group-hover:w-20" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section id="gallery" className="scroll-mt-24 bg-[#fffefa] px-5 py-9 md:px-8 md:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#b18a43]">A Look Inside</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#0b3d2e] md:text-4xl">Our Gallery</h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-6 text-gray-500 sm:text-sm">
              Take a closer look at the accommodation available at Grand Hills Hotel.
            </p>
          </div>

          {loading && galleryItems.length === 0 && (
            <p className="mt-10 text-center text-sm text-gray-500">Loading hotel photos...</p>
          )}

          {!loading && galleryItems.length === 0 && (
            <div className="mt-10 rounded-lg border border-[#eee5d5] bg-[#faf9f6] p-10 text-center text-gray-500">
              Hotel photos will appear here when available.
            </div>
          )}

          {galleryItems.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
              {galleryItems.map((item, index) => (
                <div key={`${item.src}-${index}`} className="group relative h-36 overflow-hidden rounded-lg bg-[#eee9df] shadow-sm sm:h-44 lg:h-48">
                  <img src={item.src} alt={`${item.roomType} ${item.title}`} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80" />
                  <div className="absolute bottom-0 left-0 p-3">
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="mt-1 text-xs text-[#e5c47e]">{item.roomType} Room</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 text-center">
            <a href="#rooms" className="inline-block rounded-md border border-[#b18a43] px-7 py-3 text-sm font-bold text-[#947033] transition hover:bg-[#b18a43] hover:text-white">
              Explore Our Rooms
            </a>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-24 bg-[#f8f5ed] px-5 py-10 md:px-6 md:py-12">
        <div className="mx-auto grid max-w-7xl items-center gap-6 md:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#b18a43]">Experience Grand Hills</p>
            <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight tracking-tight text-[#0b3d2e] md:text-5xl">
              Welcome to Grand Hills Hotel
            </h2>
            <p className="mt-3 text-xs leading-6 text-gray-600 sm:text-sm">
              Grand Hills Hotel welcomes guests looking for a comfortable place to stay. We offer a selection of Single, Double and Suite rooms to accommodate different guest needs.
            </p>
            <p className="mt-2 text-xs leading-6 text-gray-600 sm:text-sm">
              Our online booking platform makes it easy to explore rooms, check availability and plan your reservation. Whether your visit is for business or leisure, we look forward to welcoming you.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="#rooms" className="rounded-md bg-[#b18a43] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#947033]">Explore Our Rooms</a>
              <a href="#contact" className="rounded-md border border-[#b18a43] px-6 py-3 text-sm font-bold text-[#947033] transition hover:bg-[#b18a43] hover:text-white">Contact Us</a>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e9dfcb] bg-white p-5 shadow-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#c49a45] bg-[#29251f] text-xl font-bold text-[#e5c47e]">GH</div>
            <h3 className="mt-3 text-xl font-bold text-[#302719]">Grand Hills Hotel</h3>
            <p className="mt-2 text-sm font-semibold text-[#b18a43]">Comfort, Care and Hospitality</p>
            <div className="mt-4 space-y-2 border-t border-[#eee5d5] pt-4 text-xs text-gray-600">
              <p>Comfortable accommodation</p>
              <p>Single, Double and Suite rooms</p>
              <p>A range of hotel facilities and services</p>
              <p>Online room availability search</p>
              <p>Convenient online reservations</p>
            </div>
            <a href="#amenities" className="mt-7 inline-block text-sm font-bold text-[#947033] underline hover:text-[#302719]">
              Explore our hotel amenities
            </a>
          </div>
        </div>
      </section>

      {/* Rooms */}
      <section id="rooms" className="scroll-mt-24 bg-[#fffefa] px-5 py-9 md:px-8 md:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#b18a43]">Accommodation</p>
              <h2 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#0b3d2e] md:text-5xl">
                {searchPerformed ? "Available Rooms" : "Discover Our Rooms"}
              </h2>
              <p className="mt-3 text-gray-500">
                {searchPerformed
                  ? `Rooms available from ${checkIn} to ${checkOut} for ${guests} guest(s).`
                  : "Find the right room for your next stay."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {["All", "Single", "Double", "Suite"].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                    selectedType === type
                      ? "bg-[#b18a43] text-white"
                      : "border border-[#e5dccb] bg-white text-gray-600 hover:border-[#b18a43] hover:text-[#947033]"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {loading && !searchPerformed && (
            <div className="py-20 text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#eadfc9] border-t-[#b18a43]" />
              <p className="mt-4 text-gray-500">Loading our rooms...</p>
            </div>
          )}

          {!loading && error && !searchPerformed && (
            <div className="mt-10 rounded-lg border border-red-200 bg-red-50 p-6 text-center">
              <p className="font-semibold text-red-700">{error}</p>
              <p className="mt-2 text-sm text-red-600">Please check that the Django backend is running.</p>
              <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-md bg-red-700 px-5 py-2 text-white hover:bg-red-800">
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && !searchPerformed && rooms.length === 0 && (
            <p className="py-16 text-center text-gray-500">No rooms have been added yet.</p>
          )}

          {!loading && !error && availableRooms.length === 0 && (searchPerformed || rooms.length > 0) && (
            <div className="py-16 text-center">
              <p className="text-lg font-semibold text-[#302719]">
                {searchPerformed ? "No rooms are available for these dates." : "No available rooms in this category."}
              </p>
              <p className="mt-2 text-sm text-gray-500">
                {searchPerformed ? "Try different dates or reduce the number of guests." : "Please choose another room category."}
              </p>
            </div>
          )}

          {!loading && !error && availableRooms.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {availableRooms.map((room) => (
                <article key={room.id} className="group overflow-hidden rounded-2xl border border-[#e6e0d4] bg-white shadow-[0_8px_28px_rgba(37,42,31,0.055)] transition duration-300 hover:-translate-y-1 hover:border-[#c8a65e] hover:shadow-[0_20px_45px_rgba(37,42,31,0.13)]">
                  <div className="relative h-52 overflow-hidden bg-[#eee9df] sm:h-60">
                    <button
                      type="button"
                      onClick={() => openRoomDetails(room)}
                      aria-label={`View photos and details for ${room.type} room ${room.room_number}`}
                      className="group/photo relative block h-full w-full text-left"
                    >
                      {roomImages(room)[0] ? (
                        <img src={roomImages(room)[0]} alt={`${room.type} room ${room.room_number}`} className="h-full w-full object-cover transition duration-500 group-hover/photo:scale-105" loading="lazy" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-gray-400">Room photo unavailable</div>
                      )}
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-4 pt-10 text-sm font-semibold text-white">
                        Click photo to view room photos and details
                      </span>
                    </button>
                    <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#947033] shadow">
                      {room.type} Room
                    </span>
                  </div>

                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xl font-bold text-[#302719]">Room {room.room_number}</h3>
                      <span className="text-sm font-semibold text-green-700">Available</span>
                    </div>

                    <p className="mt-2 min-h-10 line-clamp-2 text-xs leading-5 text-gray-500">
                      {room.description || "A comfortable room for your stay."}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-[#eee8dc] pt-3">
                      <div>
                        <p className="text-xs text-gray-500">Price per night</p>
                        <p className="mt-1 text-2xl font-bold text-[#a17b36]">{formatMoney(room.price_per_night)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Capacity</p>
                        <p className="mt-1 font-semibold text-[#302719]">
                          {room.capacity} {room.capacity === 1 ? "Person" : "People"}
                        </p>
                      </div>
                    </div>

                    <button type="button" onClick={() => openRoomDetails(room)} className="mt-4 w-full rounded-lg border border-[#b18a43] px-4 py-2.5 text-center text-xs font-bold text-[#765a22] transition duration-300 hover:bg-[#f5efdf] hover:shadow-md">
                      View Room Details
                    </button>

                    {isSignedIn ? (
                      accountRole && dashboardPath ? (
                        <Link
                          href={accountRole === "GUEST" ? "/guest-dashboard#book-room" : dashboardPath}
                          className="mt-2 block rounded-lg bg-[#0b3d2e] px-4 py-2.5 text-center text-xs font-bold text-white transition duration-300 hover:bg-[#c9a227] hover:text-[#1d2c22]"
                        >
                          {accountRole === "GUEST" ? "Book This Room" : "Open Dashboard"}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={retryAccountCheck}
                          disabled={accountStatus === "checking"}
                          className="mt-2 block w-full rounded-lg bg-[#0b3d2e] px-4 py-2.5 text-center text-xs font-bold text-white transition hover:bg-[#c9a227] hover:text-[#1d2c22] disabled:opacity-60"
                        >
                          {accountStatus === "error" ? "Retry Account Check" : "Checking Account..."}
                        </button>
                      )
                    ) : (
                      <Link href="/login" className="mt-2 block rounded-lg bg-[#0b3d2e] px-4 py-2.5 text-center text-xs font-bold text-white transition duration-300 hover:bg-[#c9a227] hover:text-[#1d2c22]">
                        Sign In to Book
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-24 bg-[#f3f0e8] px-5 py-10 md:px-8 md:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#b18a43]">We Are Here to Help</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#0b3d2e] md:text-4xl">Contact Grand Hills Hotel</h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-6 text-gray-600 sm:text-sm">
              Have a question or need help with your reservation? Contact our hotel using any of the options below. We look forward to hearing from you.
            </p>
          </div>

          <div className="mx-auto mt-7 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-[#e7d8b8] bg-white p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f5efdf] text-xl">☎</div>
              <h3 className="mt-2 text-sm font-bold text-[#302719]">Call Us</h3>
              <p className="mt-2 text-sm text-gray-600">{HOTEL_PHONE}</p>
              <a href={`tel:${HOTEL_PHONE}`} className="mt-3 inline-block rounded-md bg-[#b18a43] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#947033]">Call Hotel</a>
            </div>

            <div className="rounded-xl border border-[#e7d8b8] bg-white p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f5efdf] text-xl">💬</div>
              <h3 className="mt-2 text-sm font-bold text-[#302719]">WhatsApp</h3>
              <p className="mt-2 text-sm text-gray-600">{HOTEL_PHONE}</p>
              <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded-md bg-[#287b4b] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e603a]">Chat on WhatsApp</a>
            </div>

            <div className="rounded-xl border border-[#e7d8b8] bg-white p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#f5efdf] text-xl">✉</div>
              <h3 className="mt-2 text-sm font-bold text-[#302719]">Email Us</h3>
              <p className="mt-2 break-all text-sm text-gray-600">{HOTEL_EMAIL}</p>
              <a href={`mailto:${HOTEL_EMAIL}`} className="mt-3 inline-block rounded-md bg-[#b18a43] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#947033]">Send Email</a>
            </div>
          </div>

          <div className="mt-10 text-center">
            <p className="text-sm text-gray-600">Ready to plan your stay?</p>
            <a href="#availability" className="mt-4 inline-block rounded-md bg-[#b18a43] px-8 py-3.5 text-sm font-bold text-white transition hover:bg-[#947033]">
              Check Room Availability
            </a>
          </div>
        </div>
      </section>

      {/* Mobile guest booking shortcut */}
      {isSignedIn && accountRole === "GUEST" && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#d8b96f]/40 bg-[#002250]/95 p-3 shadow-[0_-8px_30px_rgba(0,0,0,0.18)] backdrop-blur-lg sm:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <Link href="/guest-dashboard#bookings" className="flex-1 rounded-xl border border-[#e5c47e]/70 px-3 py-3 text-center text-xs font-bold text-[#f0d28e]">
              Manage Booking
            </Link>
            <a href="#availability" className="flex-[1.25] rounded-xl bg-gradient-to-r from-[#d7b568] to-[#f0d99e] px-3 py-3 text-center text-xs font-extrabold text-[#17372c] shadow-lg">
              Check Availability
            </a>
          </div>
        </div>
      )}

            {/* Footer */}
      <footer className="bg-gradient-to-b from-[#002b59] to-[#001630] px-5 py-7 text-center text-white sm:py-8">
        <div className="mx-auto flex justify-center">
          <Image
            src="/branding/grand-hills-hotel-logo.png"
            alt="Grand Hills Hotel"
            width={300}
            height={88}
            className="h-12 w-auto max-w-[210px] object-contain sm:h-14 sm:max-w-[250px]"
          />
        </div>

        <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#e5c47e] sm:text-[11px]">
          Comfort • Elegance • Excellence
        </p>

        <p className="mt-1 text-xs text-slate-300">
          Comfort, elegance and exceptional hospitality.
        </p>

        {/* Hotel Contact Information */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-200">
          <a
            href={`tel:${HOTEL_PHONE.replace(/\s/g, "")}`}
            className="transition hover:text-[#f0d28e]"
          >
            {HOTEL_PHONE}
          </a>

          <span className="hidden text-[#d4ad62] sm:inline">•</span>

          <a
            href={`mailto:${HOTEL_EMAIL}`}
            className="transition hover:text-[#f0d28e]"
          >
            {HOTEL_EMAIL}
          </a>
        </div>

        {/* Footer Navigation */}
        <nav
          aria-label="Footer navigation"
          className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs font-medium text-slate-200 sm:gap-x-6"
        >
          {navigationLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="transition hover:text-[#f0d28e]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* WhatsApp */}
        <div className="mt-4 flex justify-center">
          <a
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[#d4ad62]/70 px-4 py-1.5 text-xs font-semibold text-[#f0d28e] transition hover:bg-[#d4ad62] hover:text-[#001630]"
          >
            WhatsApp
          </a>
        </div>

        {/* Student / Project Developer Information */}
        <div className="mx-auto mt-6 max-w-xl border-t border-white/15 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#e5c47e]">
            Project Developer
          </h3>

          <div className="mt-3 space-y-2 text-xs text-slate-300">
            <p>
              <span className="font-semibold text-white">Student Name:</span>{" "}
              Niyogisubizo Benoit
            </p>

            <p>
              <span className="font-semibold text-white">
                Registration Number:
              </span>{" "}
              223007262
            </p>

            <p>
              <span className="font-semibold text-white">Student Email:</span>{" "}
              <a
                href="mailto:benoitguz05@gmail.com"
                className="transition hover:text-[#f0d28e]"
              >
                benoitguz05@gmail.com
              </a>
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="mx-auto mt-5 max-w-7xl border-t border-white/15 pt-3">
          <p className="text-[11px] text-slate-400">
            © {currentYear ?? "2026"} Grand Hills Hotel. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Room photos and details modal */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/75 p-4"
          onClick={() => setSelectedRoom(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-details-title"
            className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#eee5d5] bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b18a43]">Grand Hills Hotel</p>
                <h3 id="room-details-title" className="mt-1 text-xl font-bold text-[#302719] sm:text-2xl">
                  {selectedRoom.type} Room · {selectedRoom.room_number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                aria-label="Close room details"
                className="rounded-full bg-gray-100 px-3 py-1 text-2xl text-gray-700 transition hover:bg-gray-200"
              >
                ×
              </button>
            </div>

            <div className="grid gap-6 p-5 md:grid-cols-[1.25fr_0.75fr] md:p-7">
              <div className="min-w-0">
                {selectedRoomImage ? (
                  <img src={selectedRoomImage} alt={`${selectedRoom.type} room ${selectedRoom.room_number}`} className="h-64 w-full rounded-xl bg-[#eee9df] object-cover sm:h-80" />
                ) : (
                  <div className="flex h-64 items-center justify-center rounded-xl bg-[#eee9df] text-gray-500">
                    Room photos are not available yet.
                  </div>
                )}

                {roomImages(selectedRoom).length > 1 && (
                  <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
                    {roomImages(selectedRoom).map((photo, index) => (
                      <button
                        key={`${selectedRoom.id}-photo-${index}`}
                        type="button"
                        onClick={() => setSelectedRoomImage(photo)}
                        aria-label={`Show room photo ${index + 1}`}
                        className={`h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 ${
                          selectedRoomImage === photo ? "border-[#b18a43]" : "border-transparent"
                        }`}
                      >
                        <img src={photo} alt={`Room gallery photo ${index + 1}`} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-5">
                  <h4 className="text-lg font-bold text-[#302719]">About this room</h4>
                  <p className="mt-2 text-sm leading-7 text-gray-600">
                    {selectedRoom.description || "Enjoy a comfortable stay at Grand Hills Hotel."}
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="rounded-xl bg-[#f8f4eb] p-5">
                  <p className="text-sm text-gray-500">Price per night</p>
                  <p className="mt-1 text-3xl font-bold text-[#a17b36]">{formatMoney(selectedRoom.price_per_night)}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#e9dfcb] pt-4">
                    <div>
                      <p className="text-xs text-gray-500">Capacity</p>
                      <p className="mt-1 font-semibold text-[#302719]">
                        {selectedRoom.capacity} {selectedRoom.capacity === 1 ? "guest" : "guests"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Room type</p>
                      <p className="mt-1 font-semibold text-[#302719]">{selectedRoom.type}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-bold text-[#302719]">Room comfort and services</h4>
                  <ul className="mt-3 grid gap-3 text-sm text-gray-700 sm:grid-cols-2">
                    {[
                      "Air conditioning",
                      "Free Wi-Fi",
                      "Room service",
                      "Restaurant and dining",
                      "Bar and refreshments",
                      "Swimming pool",
                      "Free guest parking",
                      "Gym / fitness centre",
                      "Laundry assistance",
                      "Conference and meeting facilities",
                      "Airport transfer assistance",
                      "24-hour reception",
                      "Daily housekeeping",
                      "Luggage assistance",
                      "Wake-up call on request",
                      "Taxi / local transport assistance",
                      "Breakfast and dining information",
                      "Guest support and concierge assistance",
                    ].map((service) => (
                      <li key={service} className="flex items-center gap-3 rounded-lg border border-[#eee5d5] p-3">
                        <span className="text-lg text-[#a17b36]">✓</span>
                        {service}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    This list includes hotel facilities and services, plus services that may be available on request. Contact reception to confirm availability, charges and what is included with a particular room.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  {isSignedIn ? (
                    accountRole && dashboardPath ? (
                      <Link
                        href={accountRole === "GUEST" ? "/guest-dashboard#book-room" : dashboardPath}
                        onClick={() => setSelectedRoom(null)}
                        className="rounded-md bg-[#302719] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#b18a43]"
                      >
                        {accountRole === "GUEST" ? "Continue to Booking" : "Open Dashboard"}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={retryAccountCheck}
                        disabled={accountStatus === "checking"}
                        className="rounded-md bg-[#302719] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#b18a43] disabled:opacity-60"
                      >
                        {accountStatus === "error" ? "Retry Account Check" : "Checking Account..."}
                      </button>
                    )
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setSelectedRoom(null)}
                      className="rounded-md bg-[#302719] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#b18a43]"
                    >
                      Sign In to Book
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="rounded-md border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
