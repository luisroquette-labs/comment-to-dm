import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "comment-to-dm",
  description: "Comment a keyword, get a DM, unlock the gift.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full bg-zinc-50 text-zinc-900">{children}</body>
    </html>
  );
}
