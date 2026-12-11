import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrustLens — Check before you trust.",
  description:
    "Pause. Check. Understand. Then act. Check suspicious messages, links, phone numbers, QR codes, documents and job offers.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="brand-footer">Powered by AIOSpark</div>
        {children}
      </body>
    </html>
  );
}
