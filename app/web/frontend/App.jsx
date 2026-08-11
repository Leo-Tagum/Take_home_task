import { BrowserRouter } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { NavMenu } from "@shopify/app-bridge-react";
import Routes from "./Routes";

import { QueryProvider, PolarisProvider } from "./components";
import "./styles/app.css";

export default function App() {
  // Any .tsx or .jsx files in /pages will become a route
  // See documentation for <Routes /> for more info
  const pages = import.meta.glob("./pages/**/!(*.test.[jt]sx)*.([jt]sx)", {
    eager: true,
  });
  const { t } = useTranslation();

  return (
    <PolarisProvider>
      <BrowserRouter>
        <QueryProvider>
          {/* The first anchor (rel="home") is App Bridge's breadcrumb target
              for the app icon, not a visible item — no label needed. */}
          <NavMenu>
            <a href="/" rel="home" />
            <a href="/">{t("NavigationMenu.dashboard")}</a>
            <a href="/translations">{t("NavigationMenu.translations")}</a>
            <a href="/activity">{t("NavigationMenu.activity")}</a>
          </NavMenu>
          <Routes pages={pages} />
        </QueryProvider>
      </BrowserRouter>
    </PolarisProvider>
  );
}
