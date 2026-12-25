import type { Metadata, Viewport } from "next";
import { RegisterZomiesSW } from "./register-sw";
import { projectDetails } from "./project-details";

export const metadata: Metadata = {
  applicationName: "Zomies",
  title: projectDetails.title,
  description: projectDetails.description,
  manifest: "/projects/zomies/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Zomies",
    statusBarStyle: "black-translucent",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    apple: "/projects/zomies/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F0F0F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function ZomiesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <RegisterZomiesSW />
      {children}
    </>
  );
}
