import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://agroia-ticker-pwa.vercel.app"),
  title: "AgroIA | Precio del Azúcar y Pronóstico Inteligente",
  description:
    "Cotización de referencia del mercado azucarero argentino, pronóstico a 7 días, contratos NY #11 / Londres #5 y fundamentos USDA.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AgroIA Precios",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "AgroIA | Precio del Azúcar en Argentina",
    description:
      "Referencia diaria del mercado azucarero, proyección a 7 días, contratos internacionales y fundamentos USDA.",
    type: "website",
    locale: "es_AR",
    siteName: "AgroIA",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "AgroIA" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0B0F19",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <head>
        <link rel="icon" href="/icons/icon-192.png" type="image/png" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col items-center">
        <div className="w-full max-w-md md:max-w-xl min-h-screen flex flex-col px-4 py-4 pb-20">
          {children}
        </div>
        <Analytics />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(err) {
                    console.log('SW registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
