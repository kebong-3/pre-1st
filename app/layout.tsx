import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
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
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
