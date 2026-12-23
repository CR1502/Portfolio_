import type { Metadata, Viewport } from "next";
import "./globals.css";

// Clash Grotesk and Switzer. Fontshare's licence allows linking to them but not
// passing the files on, so they are not kept in this repository.
const fonts =
  "https://api.fontshare.com/v2/css?f[]=clash-grotesk@400,500&f[]=switzer@400,500&display=swap";

const title = "Craig Roberts — AI Engineer";
const description =
  "Craig Roberts, AI Engineer in Boston. Building retrieval pipelines, multi-agent systems, drift detection, and LLM serving infrastructure.";

export const viewport: Viewport = { themeColor: "#02070f", colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase: new URL("https://portfolio-lilac-three-cjbkxkha6w.vercel.app"),
  title,
  description,
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Craig Roberts",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={fonts} />
        {/* Decide motion before first paint so CSS and scenes agree and nothing
            flashes. Mirrors lib/motion.ts: an explicit override wins, else the
            OS setting. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var o=localStorage.getItem('motion-override');var r=o==='off'||(o!=='on'&&matchMedia('(prefers-reduced-motion: reduce)').matches);document.documentElement.dataset.motion=r?'reduce':'full';}catch(e){try{document.documentElement.dataset.motion=matchMedia('(prefers-reduced-motion: reduce)').matches?'reduce':'full';}catch(_){document.documentElement.dataset.motion='full';}}})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
