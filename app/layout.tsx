import type { Metadata, Viewport } from "next";
import { Courier_Prime, Inter_Tight } from "next/font/google";
import "./globals.css";
import ServiceWorker from "./components/ServiceWorker";
import InstallHint from "./components/InstallHint";

const mono = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" });
const grotesk = Inter_Tight({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: "MyCloset",
  description: "Ropero de atelier, en tu teléfono.",
  appleWebApp: { capable: true, title: "MyCloset", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#f4f2ec",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${mono.variable} ${grotesk.variable}`}>
      <body>
        {children}
        <InstallHint />
        <ServiceWorker />
      </body>
    </html>
  );
}
