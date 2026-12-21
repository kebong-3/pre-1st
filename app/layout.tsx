import type { Metadata, Viewport } from "next";
import { Jua } from "next/font/google";
import "./globals.css";
import GlobalOverlays from "@/components/game/GlobalOverlays";
import ServiceWorker from "@/components/ServiceWorker";

const jua = Jua({ weight: "400", subsets: ["latin"], variable: "--font-jua", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL("https://pre-1st.vercel.app"),
  openGraph: { title: "내일은 1학년", description: "새싹 마을에서 펫과 함께 초등학교 1학년 생활을 미리 놀이로 해 봐요.", locale: "ko_KR", type: "website" },
  title: "내일은 1학년",
  description: "초등학교 1학년 학교생활을 미리 놀이로 경험해 보는 시뮬레이터",
  applicationName: "내일은 1학년",
  appleWebApp: { capable: true, title: "내일은 1학년", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fde68a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <GlobalOverlays />
        <ServiceWorker />
      </body>
    </html>
  );
}
