import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Demo App",
  description: "Lee datos de easySII con el permiso de la persona.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="text-slate-900">{children}</body>
    </html>
  );
}
