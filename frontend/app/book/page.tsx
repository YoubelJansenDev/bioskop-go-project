"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import LayarShell from "@/components/LayarShell";
import {
  Movie,
  FnbItem,
  BookedSeatsResponse,
  formatRupiah,
  formatTanggalSingkat,
} from "@/types/cinema";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

const ROWS = ["A", "B", "C", "D", "E", "F", "G"];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const movieId = Number(params.id);

  const [step, setStep] = useState<"seats" | "fnb">("seats");
  const [movie, setMovie] = useState<Movie | null>(null);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [fnbItems, setFnbItems] = useState<FnbItem[]>([]);
  const [fnbCart, setFnbCart] = useState<Record<number, number>>({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const todayLabel = formatTanggalSingkat();

  // Fungsi refresh kursi terisi (dipakai juga saat terjadi 409 Conflict)
  const fetchSeats = useCallback(async () => {
    const res = await fetch(`${API_URL}/movies/${movieId}/seats`);
    if (res.ok) {
      const data: BookedSeatsResponse = await res.json();
      setBookedSeats(data.booked_seats || []);
    }
  }, [movieId]);

  // Load data film, kursi terisi, dan menu F&B sekaligus saat halaman dibuka
  useEffect(() => {
    if (!movieId) return;

    async function loadInitialData() {
      try {
        const [moviesRes, seatsRes, fnbRes] = await Promise.all([
          fetch(`${API_URL}/movies`),
          fetch(`${API_URL}/movies/${movieId}/seats`),
          fetch(`${API_URL}/fnb`),
        ]);

        const moviesData: Movie[] = await moviesRes.json();
        const foundMovie = moviesData.find((m) => m.id === movieId) || null;
        if (!foundMovie) {
          setError("Film tidak ditemukan.");
          return;
        }

        const seatsData: BookedSeatsResponse = await seatsRes.json();
        const fnbData: FnbItem[] = await fnbRes.json();

        setMovie(foundMovie);
        setBookedSeats(seatsData.booked_seats || []);
        setFnbItems(fnbData || []);
      } catch {
        setError("Gagal memuat data dari server backend.");
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, [movieId]);

  // Cek status kursi (mendukung format A01 maupun A1)
  const isSeatBooked = (row: string, col: number) => {
    const padded = `${row}${String(col).padStart(2, "0")}`;
    const unpadded = `${row}${col}`;
    return bookedSeats.includes(padded) || bookedSeats.includes(unpadded);
  };

  const toggleSeat = (row: string, col: number) => {
    if (isSeatBooked(row, col)) return;
    const seatCode = `${row}${String(col).padStart(2, "0")}`;
    setSelectedSeats((prev) =>
      prev.includes(seatCode)
        ? prev.filter((s) => s !== seatCode)
        : [...prev, seatCode].sort()
    );
  };

  const updateFnbQty = (itemId: number, delta: number) => {
    setFnbCart((prev) => {
      const nextQty = (prev[itemId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: nextQty };
    });
  };

  // Hitung rincian & total harga untuk tampilan ringkasan
  const selectedFnbList = fnbItems
    .filter((item) => (fnbCart[item.id] || 0) > 0)
    .map((item) => ({
      ...item,
      quantity: fnbCart[item.id],
      subtotal: item.price * fnbCart[item.id],
    }));

  const seatTotal = movie ? selectedSeats.length * movie.ticket_price : 0;
  const fnbTotal = selectedFnbList.reduce((sum, item) => sum + item.subtotal, 0);
  const grandTotal = seatTotal + fnbTotal;

  // Kirim transaksi ke POST /api/bookings
  const handleCheckout = async (skipFnb = false) => {
    if (!movie || selectedSeats.length === 0) return;

    setSubmitting(true);
    setError("");

    const fnbsPayload = skipFnb
      ? []
      : selectedFnbList.map((item) => ({
          fnb_item_id: item.id,
          quantity: item.quantity,
        }));

    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movie_id: movie.id,
          seats: selectedSeats,
          fnbs: fnbsPayload,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Terjadi kesalahan saat memproses pesanan.");
        if (res.status === 409) {
          await fetchSeats();
          setSelectedSeats([]);
          setStep("seats");
        }
        return;
      }

      // Redirect ke halaman cetak tiket dengan booking_code dari Golang
      router.push(`/ticket/${data.booking_code}`);
    } catch {
      setError("Gagal terhubung ke server untuk konfirmasi pesanan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <LayarShell currentStep={2}>
        <div className="flex min-h-[340px] items-center justify-center rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] text-sm text-[#7A7065]">
          Memuat studio dan ketersediaan kursi...
        </div>
      </LayarShell>
    );
  }

  if (!movie) {
    return (
      <LayarShell currentStep={2}>
        <div className="rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] p-8 text-center">
          <p className="text-sm text-[#7A0E17]">
            {error || "Film tidak ditemukan."}
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-sm font-bold text-[#2B241E] underline"
          >
            ← Kembali ke daftar film
          </Link>
        </div>
      </LayarShell>
    );
  }

  return (
    <LayarShell currentStep={step === "seats" ? 2 : 3}>
      {/* Heading Halaman */}
      <div className="mb-7">
        <p className="text-[11px] font-bold tracking-[0.18em] text-[#7A0E17] uppercase">
          {step === "seats" ? "02 / KURSI" : "03 / KUDAPAN"}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#2B241E]">
          {step === "seats" ? "Pilih kursi" : "Makanan & minuman"}
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6459]">
          {step === "seats"
            ? `Pilih kursi untuk penayangan ${movie.title} di ${movie.studio_name}.`
            : "Pesan kudapan untuk menemani film, atau lanjut tanpa menambah apa pun."}
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-[#7A0E17]/30 bg-[#7A0E17]/10 px-4 py-3 text-sm text-[#7A0E17]">
          {error}
        </div>
      )}

      {/* Layout 2 Kolom: Kiri (Konten) + Kanan (Pesanan Kamu) */}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_330px]">
        {/* ================= KOLOM KIRI ================= */}
        <div>
          {/* TAHAP 02: PILIH KURSI */}
          {step === "seats" && (
            <>
              <div className="rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] p-6">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[#2B241E]">
                    {movie.studio_name}
                  </h2>
                  <p className="text-xs font-semibold text-[#6E6459]">
                    {todayLabel} · {movie.show_time}
                  </p>
                </div>

                {/* Bar Layar Bioskop */}
                <div className="mb-7 flex flex-col items-center">
                  <div className="h-1.5 w-3/4 rounded-full bg-[#B3C7D8] shadow-[0_6px_14px_rgba(179,199,216,0.6)]" />
                  <p className="mt-2.5 text-[10px] font-bold tracking-[0.28em] text-[#7A7065] uppercase">
                    LAYAR BIOSKOP
                  </p>
                </div>

                {/* Grid Kursi A01 - G10 */}
                <div className="overflow-x-auto pb-2">
                  <div className="mx-auto flex w-fit flex-col gap-2">
                    {ROWS.map((row) => (
                      <div key={row} className="flex items-center gap-2">
                        <span className="w-5 text-center text-xs font-bold text-[#7A7065]">
                          {row}
                        </span>

                        {COLS.map((col) => {
                          const seatCode = `${row}${String(col).padStart(
                            2,
                            "0"
                          )}`;
                          const booked = isSeatBooked(row, col);
                          const selected = selectedSeats.includes(seatCode);

                          return (
                            <div
                              key={seatCode}
                              className={col === 5 ? "mr-4" : ""}
                            >
                              <button
                                type="button"
                                disabled={booked}
                                onClick={() => toggleSeat(row, col)}
                                title={
                                  booked
                                    ? `Kursi ${seatCode} sudah terisi`
                                    : `Kursi ${seatCode}`
                                }
                                className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-semibold transition sm:h-9 sm:w-10 ${
                                  booked
                                    ? "cursor-not-allowed bg-[#E4D4AE] text-[#8E7C58]"
                                    : selected
                                    ? "bg-[#7A0E17] font-bold text-white shadow-sm"
                                    : "border border-[#DDD3BE] bg-[#FFFDF7] text-[#3C342C] hover:border-[#7A0E17]"
                                }`}
                              >
                                {booked
                                  ? "×"
                                  : selected
                                  ? "✓"
                                  : String(col).padStart(2, "0")}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Legenda Kursi */}
                <div className="mt-7 flex flex-wrap items-center justify-center gap-6 border-t border-[#ECE4D3] pt-5 text-xs text-[#6E6459]">
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded border border-[#D4C9B2] bg-[#FFFDF7]" />
                    <span>Tersedia</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded bg-[#E4D4AE]" />
                    <span>Terisi</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded bg-[#7A0E17]" />
                    <span>
                      Dipilih
                      {selectedSeats.length > 0 && (
                        <strong className="ml-1 text-[#2B241E]">
                          · {selectedSeats.join(", ")}
                        </strong>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B241E] transition hover:text-[#7A0E17]"
                >
                  <span>←</span>
                  <span>Kembali ke film</span>
                </Link>
              </div>
            </>
          )}

          {/* TAHAP 03: MAKANAN & MINUMAN (OPSIONAL) */}
          {step === "fnb" && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#2B241E]">
                  Menu bioskop
                </h2>
                <span className="rounded-md bg-[#E6D6B3] px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#6B5A38] uppercase">
                  OPSIONAL
                </span>
              </div>

              <div className="space-y-3.5">
                {fnbItems.map((item) => {
                  const qty = fnbCart[item.id] || 0;
                  const isAdded = qty > 0;

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-[#FFFDF7] p-4 transition ${
                        isAdded
                          ? "border-[#7A0E17]"
                          : "border-[#E5DBC7] hover:border-[#D3C5A7]"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-20 w-24 rounded-xl bg-[#ECE3CE] object-cover"
                        />
                        <div>
                          <h3 className="text-base font-extrabold text-[#2B241E]">
                            {item.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#7A7065]">
                            Kategori {item.category} · Siap diambil di konter
                          </p>
                          <p className="mt-2 text-sm font-extrabold text-[#7A0E17]">
                            {formatRupiah(item.price)}
                          </p>
                        </div>
                      </div>

                      {isAdded ? (
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => updateFnbQty(item.id, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5D4AF] text-sm font-bold text-[#2B241E] transition hover:bg-[#D8C394]"
                          >
                            −
                          </button>
                          <span className="w-5 text-center text-sm font-extrabold text-[#2B241E]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateFnbQty(item.id, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5D4AF] text-sm font-bold text-[#2B241E] transition hover:bg-[#D8C394]"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateFnbQty(item.id, 1)}
                          className="rounded-lg bg-[#E5D4AF] px-4 py-2 text-xs font-bold text-[#2B241E] transition hover:bg-[#D8C394]"
                        >
                          + Tambah
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Banner Info Lewati Kudapan */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#B3C6D6] px-4 py-3.5 text-xs text-[#2B3D4F]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#7A0E17] text-[10px] font-bold text-[#7A0E17]">
                    i
                  </span>
                  <span>
                    Tidak ingin memesan kudapan? Kamu bisa melewati langkah ini.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleCheckout(true)}
                  className="font-extrabold text-[#2B241E] transition hover:text-[#7A0E17] disabled:opacity-50"
                >
                  Lewati →
                </button>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setStep("seats")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B241E] transition hover:text-[#7A0E17]"
                >
                  <span>←</span>
                  <span>Kembali ke kursi</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ================= KOLOM KANAN: PESANAN KAMU ================= */}
        <aside className="rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] p-6 lg:sticky lg:top-6">
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#7A0E17] uppercase">
            PESANAN KAMU
          </p>

          <div className="mt-4 flex items-center gap-3.5">
            <img
              src={movie.poster_url}
              alt={movie.title}
              className="h-16 w-12 shrink-0 rounded-lg bg-[#ECE3CE] object-cover"
            />
            <div className="min-w-0">
              <h3 className="truncate text-base font-extrabold text-[#2B241E]">
                {movie.title}
              </h3>
              <p className="text-xs text-[#7A7065]">LAYAR. Grand Indonesia</p>
              <p className="text-xs text-[#7A7065]">
                {todayLabel} · {movie.show_time}
              </p>
            </div>
          </div>

          <hr className="my-5 border-[#ECE4D3]" />

          <div className="space-y-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#7A7065]">Studio</span>
              <span className="font-bold text-[#2B241E]">
                {movie.studio_name}
              </span>
            </div>

            <div className="flex justify-between gap-2">
              <span className="text-[#7A7065]">Kursi</span>
              <span className="text-right font-bold text-[#2B241E]">
                {selectedSeats.length > 0
                  ? `${selectedSeats.join(", ")} · ${selectedSeats.length} tiket`
                  : "Belum dipilih"}
              </span>
            </div>

            <div className="flex justify-between gap-2">
              <span className="text-[#7A7065]">Tiket</span>
              <span className="font-bold text-[#2B241E]">
                {formatRupiah(seatTotal)}
              </span>
            </div>

            {selectedFnbList.map((fnb) => (
              <div key={fnb.id} className="flex justify-between gap-2">
                <span className="text-[#7A7065]">
                  {fnb.name}
                  {fnb.quantity > 1 ? ` (${fnb.quantity}x)` : ""}
                </span>
                <span className="shrink-0 font-bold text-[#2B241E]">
                  {formatRupiah(fnb.subtotal)}
                </span>
              </div>
            ))}
          </div>

          <hr className="my-5 border-[#ECE4D3]" />

          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold text-[#2B241E]">Total</span>
            <span className="text-2xl font-extrabold text-[#7A0E17]">
              {formatRupiah(grandTotal)}
            </span>
          </div>

          {step === "seats" ? (
            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={() => setStep("fnb")}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7A0E17] py-3.5 text-sm font-bold text-white transition hover:bg-[#620B12] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Lanjut pilih makanan</span>
              <span>→</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCheckout(false)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7A0E17] py-3.5 text-sm font-bold text-white transition hover:bg-[#620B12] disabled:opacity-50"
            >
              <span>
                {submitting ? "Memproses pesanan..." : "Konfirmasi pesanan"}
              </span>
              {!submitting && <span>→</span>}
            </button>
          )}
        </aside>
      </div>
    </LayarShell>
  );
}