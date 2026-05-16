import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dify 智能体落地后台",
  description: "企业客户长期使用的 Dify 工作流产品化框架"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
