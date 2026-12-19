import type { Metadata, Viewport } from "next";
import { RegisterCountryQuizSW } from "./register-sw";

export const metadata: Metadata = {
  applicationName: "Country Quiz",
  manifest: "/projects/country-quiz/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Country Quiz",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: "/projects/country-quiz/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F0F0F",
  width: "device-width",
  initialScale: 1,
};

export default function CountryQuizLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <RegisterCountryQuizSW />
      {children}
    </>
  );
}
