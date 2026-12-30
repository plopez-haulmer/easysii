import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "easySII",
  description: "Conecta tus datos del SII con otras aplicaciones.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="text-slate-900">{children}</body>
    </html>
  );
}
