import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "SarvaCart | Everything You Love, All in One Cart",
  description: "SarvaCart - premium Indian e-commerce marketplace for electronics, jewellery, fashion, perfumes and more. Powered by Shiv Udyog Samuh.",
  icons: [{ rel: "icon", type: "image/svg+xml", url: "/favicon.svg" }, { rel: "apple-touch-icon", url: "/favicon.svg" }],
  openGraph: {
    title: "SarvaCart | Everything You Love, All in One Cart",
    description: "Premium Indian e-commerce marketplace. Powered by Shiv Udyog Samuh.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#F7F8FC] text-[#151C2C] antialiased min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
