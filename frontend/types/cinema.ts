export interface Movie {
  id: number;
  title: string;
  genre: string;
  duration_minutes: number;
  studio_name: string;
  show_time: string;
  ticket_price: number;
  poster_url: string;
}

export interface FnbItem {
  id: number;
  name: string;
  category: string;
  price: number;
  image_url: string;
}

export interface BookedSeatsResponse {
  movie_id: number;
  booked_seats: string[];
}

export interface TicketFnbDetail {
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface TicketResponse {
  booking_code: string;
  movie_title: string;
  studio_name: string;
  show_time: string;
  ticket_price: number;
  seats: string[];
  fnbs: TicketFnbDetail[];
  total_price: number;
  created_at: string;
}

export function formatRupiah(amount: number): string {
  return (
    "Rp" +
    new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 0,
    }).format(amount)
  );
}

export function formatTanggalSingkat(dateInput?: string | Date): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatTanggalTiket(dateInput?: string | Date): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}