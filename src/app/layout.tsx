import localFont from "next/font/local";
import "@fontsource-variable/commissioner/index.css";
import "@fontsource/source-code-pro/latin-500.css";
import "./globals.css";
import App from "@/components/App";
const headline = localFont({
  src: "../../node_modules/@fontsource/alatsi/files/alatsi-latin-400-normal.woff2",
  variable: "--headline",
  display: "swap",
  weight: "400",
});
export const metadata = {
  title: "BizPilot",
  description: "Storefront analytics and inventory",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={headline.variable}>
      <body className="skeuo-desktop font-body antialiased text-light-on-surface dark:text-dark-on-surface">
        <App>{children}</App>
      </body>
    </html>
  );
}
