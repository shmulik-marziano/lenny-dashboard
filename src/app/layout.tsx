import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LENNY — דשבורד ידע",
  description: "מערכת ניהול ידע לסוכנות seelD",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl">
      <body className="antialiased bg-slate-950 text-slate-200" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
