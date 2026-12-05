import type { Metadata, Viewport } from "next";
import { Manrope, Newsreader } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} · ${site.product}`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.product,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.product,
    description: site.description,
    url: site.url,
  },
};

export const viewport: Viewport = {
  themeColor: "#1f4b6e",
  colorScheme: "light dark",
};

const themeScript = `try{var t=localStorage.getItem("screenline-theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${manrope.variable} ${newsreader.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
