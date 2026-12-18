import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Correspondencia de Santa | Buzón del Polo Norte",
  description:
    "Escribe tu carta para Santa Claus y recibe una postal navideña desde el Polo Norte.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#7F1D1D] text-[#1c1917] font-sans">
        {children}
      </body>
    </html>
  );
}
