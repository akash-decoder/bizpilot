import "@fontsource/alatsi/latin-400.css";
import "@fontsource-variable/commissioner/index.css";
import "@fontsource/source-code-pro/latin-500.css";
import "material-symbols/outlined.css";
import "./globals.css";
import App from "@/components/App";
export const metadata = {
  title: "BizPilot",
  description: "Storefront analytics and inventory",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="skeuo-desktop font-body antialiased text-light-on-surface dark:text-dark-on-surface">
        <App>{children}</App>
      </body>
    </html>
  );
}
