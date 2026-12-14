import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Prontuário",
  description: "Gestão de pacientes da clínica",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Prontuário", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#faf8f6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
