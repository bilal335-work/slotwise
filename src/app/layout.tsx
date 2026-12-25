import type { Metadata } from "next";
import { Figtree, IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { LenisProvider } from "@/components/landing/LenisProvider";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Slotwise | Appointment Booking & Deposits for Local Shops",
  description:
    "Online booking, deposit holds, reminders, and staff calendar management for barbers, clinics, studios, and repair shops.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen overflow-x-clip bg-paper text-ink">
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
