"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LayarShell from "@/components/LayarShell";
import { Movie, formatRupiah } from "@/types/cinema";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export default function HomePage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/movies`)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal mengambil daftar film dari server");
        return res.json();
      })
      .then((data: Movie[]) => setMovies(data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <LayarShell currentStep={1}>
      {/* Header Judul & Lokasi Bioskop */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-[#7A0E17] uppercase">
            KATALOG FILM
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#2B241E]">
            Sedang tayang
          </h1>
        </div>
      </div>

      {/* State Error */}
      {error && (
        <div className="mb-6 rounded-2xl border border-[#7A0E17]/30 bg-[#7A0E17]/10 p-4 text-sm text-[#7A0E17]">
          {error}. Pastikan server Golang berjalan di <code>localhost:8080</code>.
        </div>
      )}

      {/* State Loading */}
      {loading && (
        <div className="flex min-h-[340px] items-center justify-center rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] text-sm text-[#7A7065]">
          Memuat katalog film...
        </div>
      )}

      {/* State Kosong */}
      {!loading && !error && movies.length === 0 && (
        <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] px-6 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#B3C6D6] text-[#7A0E17]">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
              <path d="M13 5v2" />
              <path d="M13 17v2" />
              <path d="M13 11v2" />
            </svg>
          </div>
          <h2 className="text-lg font-extrabold text-[#7A0E17]">
            Belum ada film yang tayang
          </h2>
          <p className="mt-1 text-sm text-[#7A7065]">
            Jadwal film akan muncul di sini setelah tersedia.
          </p>
        </div>
      )}

      {/* Grid Daftar Film dari PostgreSQL */}
      {!loading && movies.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {movies.map((movie) => (
            <div
              key={movie.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5DBC7] bg-[#FFFDF7] transition hover:border-[#7A0E17]/60"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECE3CE]">
                <img
                  src={movie.poster_url}
                  alt={movie.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-3 left-3 rounded-lg bg-[#FFFDF7]/95 px-2.5 py-1 text-[11px] font-bold text-[#7A0E17] shadow-sm">
                  {movie.studio_name}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-semibold text-[#7A7065]">
                    {movie.genre} · {movie.duration_minutes} menit
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold text-[#2B241E]">
                    {movie.title}
                  </h2>

                  <div className="mt-4 flex items-center justify-between border-t border-[#ECE4D3] pt-3.5 text-xs">
                    <div>
                      <p className="text-[#7A7065]">Jam tayang</p>
                      <p className="mt-0.5 font-bold text-[#2B241E]">
                        {movie.show_time}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#7A7065]">Harga tiket</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#7A0E17]">
                        {formatRupiah(movie.ticket_price)}
                      </p>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/book/${movie.id}`}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7A0E17] py-3 text-sm font-bold text-white transition hover:bg-[#620B12]"
                >
                  <span>Pilih kursi</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </LayarShell>
  );
}