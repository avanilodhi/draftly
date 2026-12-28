
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Draftly — Think. Write. Collaborate.",
  description:
    "A simple, collaborative workspace to create, edit and share documents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
