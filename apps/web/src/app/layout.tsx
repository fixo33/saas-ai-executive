// Minimal root layout required for non-localized routes like /health
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
