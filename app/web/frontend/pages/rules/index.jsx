import { Page, Layout, Card, DataTable, Badge, Text, SkeletonBodyText } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useQuery } from "react-query";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../utils/api";

const TRACK_LABEL = {
  creative: "Creative",
  engineering: "Engineering",
  gaming: "Gaming",
  business: "Business",
  general: "General",
};

const SPEC_TIER_LABEL = {
  starter: "Starter",
  balanced: "Balanced",
  performance: "Performance",
  pro: "Pro",
};

export default function RulesList() {
  const navigate = useNavigate();

  const { data: rules, isLoading } = useQuery({
    queryKey: ["rules"],
    queryFn: () => apiFetch("/api/rules?includeInactive=true"),
    refetchOnWindowFocus: false,
  });

  return (
    <Page fullWidth>
      <TitleBar title="Rules">
        <button variant="primary" onClick={() => navigate("/rules/new")}>
          Create rule
        </button>
      </TitleBar>
      <Layout>
        <Layout.Section>
          <Card>
            {isLoading || !rules ? (
              <div style={{ padding: "1rem" }}>
                <SkeletonBodyText lines={5} />
              </div>
            ) : rules.length === 0 ? (
              <div style={{ padding: "2rem", textAlign: "center" }}>
                <Text as="p" color="subdued">
                  No rules yet. Create one to start matching customers to a recommendation.
                </Text>
              </div>
            ) : (
              <DataTable
                columnContentTypes={["text", "text", "text", "numeric", "text", "text"]}
                headings={["Use case", "Track", "Spec tier", "Software", "Status", ""]}
                rows={rules.map((rule) => [
                  rule.useCaseLabel,
                  TRACK_LABEL[rule.track] || rule.track,
                  SPEC_TIER_LABEL[rule.specTier] || rule.specTier,
                  rule.softwareRecommendations?.length ?? 0,
                  <Badge key={`status-${rule.id}`} status={rule.isActive ? "success" : undefined}>
                    {rule.isActive ? "Active" : "Inactive"}
                  </Badge>,
                  <button
                    key={`edit-${rule.id}`}
                    onClick={() => navigate(`/rules/${rule.id}`)}
                    style={{ background: "none", border: "none", color: "#2c6ecb", cursor: "pointer", padding: 0 }}
                  >
                    Edit
                  </button>,
                ])}
              />
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
