import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import { Navbar } from "@/components/navbar";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TechBandham",
  description: "A simple matrimony platform for tech professionals across Kerala.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-brand-background text-brand-text">
        <AuthProvider>
          <div className="min-h-screen">
            <Navbar />
            <main className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-[1180px] flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
              {children}
            </main>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
