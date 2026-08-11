import { useNavigate } from "react-router-dom";
import { TitleBar } from "@shopify/app-bridge-react";
import { Card, EmptyState, Page } from "@shopify/polaris";
import { personasEmptyImage } from "../assets";

/**
 * Spec translator (task9.md 9.2) — pick a product, write plain-English
 * spec translations, sync to the `clearspec.spec_translations` metafield
 * the storefront's "What this means for you" section reads. Route reserved
 * now (task8.md 8.1) so the nav entry has somewhere to go; built next.
 */
export default function Translations() {
  const navigate = useNavigate();

  return (
    <Page>
      <TitleBar title="Spec Translator" />
      <Card>
        <EmptyState
          heading="Spec translator ships in the next update"
          image={personasEmptyImage}
          action={{ content: "Back to dashboard", onAction: () => navigate("/") }}
        >
          <p>
            Pick a product, write plain-English translations for its spec fields side by side with the technical
            values, and sync straight to the storefront's "What this means for you" section — this is the bridge
            between the app and the theme.
          </p>
        </EmptyState>
      </Card>
    </Page>
  );
}
