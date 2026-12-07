"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import LayarShell from "@/components/LayarShell";
import {
  TicketResponse,
  formatRupiah,
  formatTanggalTiket,
} from "@/types/cinema";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

function TicketBarcode({ code }: { code: string }) {
  const bars: number[] = [];
  for (let i = 0; i < 36; i++) {
    const charCode = code.charCodeAt(i % code.length) || 65;
    const width = ((charCode + i * 7) % 3) + 1;
    bars.push(width);
  }

  let x = 0;
  return (
    <svg
      viewBox="0 0 140 36"
      className="mx-auto mt-2.5 h-9 w-36 text-[#2B241E]"
      fill="currentColor"
      aria-label={`Barcode ${code}`}
    >
      {bars.map((w, idx) => {
        const currentX = x;
        x += w + (idx % 2 === 0 ? 1.8 : 1.2);
        if (currentX > 138) return null;
        return <rect key={idx} x={currentX} y="0" width={w} height="36" />;
      })}
    </svg>
  );
}

function TicketContent() {
  const params = useParams();
  const bookingCode = String(params.code || "");

  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!bookingCode) return;

    fetch(`${API_URL}/bookings/${bookingCode}`)
      .then((res) => {
        if (!res.ok) throw new Error("Tiket tidak ditemukan");
        return res.json();
      })
      .then((data: TicketResponse) => setTicket(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [bookingCode]);

  if (loading) {
    return (
      <LayarShell currentStep={4}>
        <div className="flex min-h-[340px] items-center justify-center rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] text-sm text-[#7A7065]">
          Menyiapkan tiket kamu...
        </div>
      </LayarShell>
    );
  }

  if (error || !ticket) {
    return (
      <LayarShell currentStep={4}>
        <div className="rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] p-8 text-center">
          <p className="text-sm text-[#7A0E17]">
            {error || "Tiket tidak valid."}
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

  const fnbSummary =
    ticket.fnbs.length > 0
      ? " + " + ticket.fnbs.map((f) => `${f.quantity} ${f.name}`).join(", ")
      : "";

  const shortOrderNum = ticket.booking_code.replace(/^(TIX|LYR)-/, "");

  return (
    <LayarShell currentStep={4}>
      <div className="mb-7 print:hidden">
        <p className="text-[11px] font-bold tracking-[0.18em] text-[#7A0E17] uppercase">
          04 / TIKET
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#2B241E]">
          Tiket siap dicetak
        </h1>
        <p className="mt-1.5 text-sm text-[#6E6459]">
          Simpan atau cetak tiket ini dan tunjukkan saat masuk ke studio.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px] print:block">
        {/* KARTU TIKET BIOSKOP */}
        <div className="overflow-hidden rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] shadow-sm print:border-zinc-300 print:shadow-none">
          <div className="flex items-center justify-between bg-[#7A0E17] px-6 py-4 text-white">
            <span className="text-lg font-extrabold tracking-tight">
              LAYAR.
            </span>
            <span className="text-[11px] font-bold tracking-[0.18em] text-white/85 uppercase">
              TIKET BIOSKOP / 01
            </span>
          </div>

          <div className="grid sm:grid-cols-[1fr_210px]">
            <div className="p-6">
              <p className="text-[10px] font-bold tracking-[0.18em] text-[#7A0E17] uppercase">
                PENAYANGAN
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#2B241E]">
                {ticket.movie_title}
              </h2>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#7A7065] uppercase">
                    TANGGAL
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#2B241E]">
                    {formatTanggalTiket(ticket.created_at)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#7A7065] uppercase">
                    PUKUL
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#2B241E]">
                    {ticket.show_time}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#7A7065] uppercase">
                    STUDIO
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#2B241E]">
                    {ticket.studio_name.replace(/^Studio\s*/i, "")}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#7A7065] uppercase">
                    KURSI
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#2B241E]">
                    {ticket.seats.join(", ")}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center border-t border-dashed border-[#E2D8C3] p-6 text-center sm:border-t-0 sm:border-l">
              <p className="text-[10px] font-bold tracking-[0.18em] text-[#7A0E17] uppercase">
                KODE TIKET
              </p>
              <p className="mt-1 font-mono text-lg font-extrabold tracking-wider text-[#2B241E]">
                {ticket.booking_code}
              </p>
              <TicketBarcode code={ticket.booking_code} />
              <p className="mt-2 text-[10px] font-semibold text-[#7A0E17]">
                Tiket resmi LAYAR.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#E6D5B0] px-6 py-3.5 text-xs text-[#3D3328]">
            <p className="font-medium">
              {ticket.seats.length} tiket{fnbSummary}
            </p>
            <p className="text-sm font-extrabold text-[#2B241E]">
              Total {formatRupiah(ticket.total_price)}
            </p>
          </div>
        </div>

        {/* PANEL KANAN: PESANAN BERHASIL */}
        <aside className="rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] p-6 print:hidden">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-[#7A0E17] uppercase">
            <span>✓</span>
            <span>PESANAN BERHASIL</span>
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-[#2B241E]">
            Pesanan #{shortOrderNum}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#7A7065]">
            Cetak satu salinan tiket untuk diperlihatkan kepada petugas bioskop.
          </p>

          <hr className="my-5 border-[#ECE4D3]" />

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7A0E17] py-3 text-sm font-bold text-white transition hover:bg-[#620B12]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect width="12" height="8" x="6" y="14" />
              </svg>
              <span>Cetak tiket</span>
            </button>

            <Link
              href="/"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E5D4AF] py-3 text-sm font-bold text-[#2B241E] transition hover:bg-[#D9C497]"
            >
              <span>←</span>
              <span>Kembali ke daftar film</span>
            </Link>
          </div>
        </aside>
      </div>

      <div className="mt-6 flex items-center gap-2.5 rounded-xl bg-[#B3C6D6] px-4 py-3.5 text-xs text-[#2B3D4F] print:hidden">
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#7A0E17] text-[10px] font-bold text-[#7A0E17]">
          i
        </span>
        <span>
          Sebaiknya tiba 15 menit sebelum film dimulai. Ambil kudapan di konter
          dengan menunjukkan kode tiket.
        </span>
      </div>
    </LayarShell>
  );
}

export default function TicketPage() {
  return (
    <Suspense
      fallback={
        <LayarShell currentStep={4}>
          <div className="flex min-h-[340px] items-center justify-center rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] text-sm text-[#7A7065]">
            Menyiapkan tiket kamu...
          </div>
        </LayarShell>
      }
    >
      <TicketContent />
    </Suspense>
  );
}