import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VAB Intelligence", template: "%s · VAB Intelligence" },
  description: "Secure internal AI workspace",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
