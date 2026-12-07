import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "LAYAR. — Bioskop & Pemesanan Tiket",
  description: "Pemesanan tiket bioskop dan kudapan LAYAR. Grand Indonesia",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className={`${jakarta.className} bg-[#F8F4E8] text-[#2B241E] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}