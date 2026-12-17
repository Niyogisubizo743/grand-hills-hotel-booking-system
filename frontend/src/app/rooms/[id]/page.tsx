"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type GalleryImage = { id: number; image_path: string; display_order: number };
type Room = { id: number; room_number: string | number; type: string; capacity: number; price_per_night: string | number; description: string; image: string; status: string; gallery_images: GalleryImage[] };
const API = (process.env.NEXT_PUBLIC_DJANGO_API_URL || "https://grand-hills-hotel-backend.onrender.com").replace(/\/$/, "");
function imageUrl(path?: string) { if (!path) return ""; if (/^https?:\/\//i.test(path)) return path; return `${API}/${path.replace(/^\//, "")}`; }

function RoomDetailsContent() {
  const params = useParams<{ id: string }>();
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${API}/api/hotel/rooms/`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load room details.");
        const payload = await response.json();
        const rooms: Room[] = Array.isArray(payload) ? payload : payload.results || payload.rooms || [];
        const found = rooms.find((item) => String(item.id) === String(params.id));
        if (!found) throw new Error("This room could not be found.");
        setRoom(found);
      } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Something went wrong."); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    load(); return () => controller.abort();
  }, [params.id]);
  const photos = room ? [room.image, ...(room.gallery_images || []).sort((a,b) => a.display_order-b.display_order).map(x => x.image_path)].filter(Boolean) : [];
  return <main className="min-h-screen bg-[#f7f5f0] px-4 py-10 text-slate-800"><div className="mx-auto max-w-6xl">
    <Link href="/#rooms" className="inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">â† Back to rooms</Link>
    {loading ? <p className="py-16 text-center">Loading room detailsâ€¦</p> : error ? <div className="mt-8 rounded-xl bg-white p-8 text-center"><p className="text-red-700">{error}</p><Link href="/#rooms" className="mt-4 inline-block font-semibold text-amber-700">Return to rooms</Link></div> : room && <><div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-700">Grand Hills Hotel</p><h1 className="mt-2 text-3xl font-bold text-[#002250]">{room.type} Room Â· {room.room_number}</h1></div><p className="text-2xl font-bold text-[#002250]">${Number(room.price_per_night).toFixed(2)} <span className="text-sm font-normal text-slate-500">/ night</span></p></div>
    <div className="mt-7 grid gap-4 sm:grid-cols-2">{photos.map((photo,i)=><img key={`${photo}-${i}`} src={imageUrl(photo)} alt={`${room.type} room ${room.room_number} photo ${i+1}`} className={`h-64 w-full rounded-2xl object-cover shadow-sm ${i===0 ? "sm:col-span-2 sm:h-[430px]" : ""}`} />)}</div>
    <section className="mt-8 grid gap-6 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-[1fr_280px]"><div><h2 className="text-xl font-bold text-[#002250]">About this room</h2><p className="mt-3 leading-7 text-slate-600">{room.description || "Enjoy a comfortable stay at Grand Hills Hotel."}</p></div><div className="rounded-xl bg-[#f7f5f0] p-5"><p className="text-sm text-slate-500">Maximum guests</p><p className="mt-1 text-2xl font-bold">{room.capacity}</p><p className="mt-4 text-sm text-slate-500">Room status</p><p className="mt-1 font-semibold capitalize">{room.status}</p><Link href="/#availability" className="mt-6 block rounded-lg bg-[#002250] px-4 py-3 text-center font-semibold text-white hover:bg-[#123b70]">Check availability</Link></div></section></>}
  </div></main>;
}

export default function RoomDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f5f0] px-4 py-20 text-center text-slate-600">
          Loading room details...
        </main>
      }
    >
      <RoomDetailsContent />
    </Suspense>
  );
}
