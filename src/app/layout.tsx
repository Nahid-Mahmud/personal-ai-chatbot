// Normalize broken server global localStorage before other imports
import "@/lib/normalizeLocalStorage";

import ReduxProvider from "@/components/providers/ReduxProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { ToastContainer } from "react-toastify";
import "katex/dist/katex.min.css";
import "./globals.css";

const archivoDisplay = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://aio.chat.nahid-mahmud.xyz"),
  alternates: {
    canonical: "/",
    languages: {
      "en-US": "/",
    },
  },
  robots: {
    index: true,
    follow: true,
    nocache: true,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      notranslate: false,
      noarchive: false,
      nosnippet: false,
    },
  },
  title: "AIO Chat - All-in-One AI Conversation Platform",
  description:
    "AIO Chat is the ultimate platform for intelligent AI conversations, combining multiple AI models, customizable contexts, and powerful conversation management into one seamless experience.",
  keywords: ["AI chat", "AI conversation", "AI models", "context management"],
  openGraph: {
    title: "AIO Chat - All-in-One AI Conversation Platform",
    description:
      "AIO Chat is the ultimate platform for intelligent AI conversations, combining multiple AI models, customizable contexts, and powerful conversation management into one seamless experience.",
    url: "https://aio.chat.nahid-mahmud.xyz",
    siteName: "AIO Chat",
    images: [
      {
        url: "/aio-cropped.png",
        width: 1200,
        height: 630,
        alt: "AIO Chat - All-in-One AI Conversation Platform",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AIO Chat - All-in-One AI Conversation Platform",
    description:
      "AIO Chat is the ultimate platform for intelligent AI conversations, combining multiple AI models, customizable contexts, and powerful conversation management into one seamless experience.",
    images: ["/aio-cropped.png"],
    creator: "@nm_nahid01",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${archivoDisplay.variable} ${geistSans.variable} ${geistMono.variable} font-sans antialiased bg-background text-foreground`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange={false}>
          <ReduxProvider>
            {children}
            <ToastContainer position="top-right" />
          </ReduxProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
