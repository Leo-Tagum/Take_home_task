import { useNavigate } from "react-router-dom";
import { TitleBar } from "@shopify/app-bridge-react";
import { Card, EmptyState, Page } from "@shopify/polaris";
import { personasEmptyImage } from "../../assets";

/**
 * "Create your own persona" from the dashboard's empty state currently
 * lands here rather than a blank form — the create/update workflow
 * (name, icon, budget, product assignment) is task9.md 9.1. In the
 * meantime the fastest way to a working dashboard is the starter set.
 */
export default function NewPersona() {
  const navigate = useNavigate();

  return (
    <Page backAction={{ content: "Dashboard", onAction: () => navigate("/") }}>
      <TitleBar title="New persona" />
      <Card>
        <EmptyState
          heading="The persona editor ships in the next update"
          image={personasEmptyImage}
          action={{ content: "Load the 6 starter personas instead", onAction: () => navigate("/") }}
        >
          <p>
            Custom persona creation — name, icon, budget range, and product assignment via the resource picker —
            is coming next. For now, the fastest way to a working dashboard is the 6 Clearspec starter personas.
          </p>
        </EmptyState>
      </Card>
    </Page>
  );
}
