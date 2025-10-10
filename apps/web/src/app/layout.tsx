import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Asistente Ejecutivo IA",
  description: "AI Executive Assistant for SMEs",
};

// This is now just a minimal wrapper
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children; // locale layout will wrap this
}
