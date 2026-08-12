import {
  Page,
  Layout,
  Card,
  Text,
  Banner,
  Stack,
  DataTable,
  Badge,
  SkeletonBodyText,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useQuery } from "react-query";
import { Link } from "react-router-dom";
import { apiFetch } from "../utils/api";

function StatTile({ label, value }) {
  return (
    <Card sectioned>
      <Stack vertical spacing="tight">
        <Text as="p" variant="bodySm" color="subdued">
          {label}
        </Text>
        <Text as="p" variant="headingLg">
          {value}
        </Text>
      </Stack>
    </Card>
  );
}

const ACTION_STATUS = { create: "success", update: "info", delete: "critical" };

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiFetch("/api/dashboard"),
    refetchOnWindowFocus: false,
  });

  return (
    <Page fullWidth>
      <TitleBar title="Dashboard" />
      <Layout>
        <Layout.Section>
          {isLoading || !data ? (
            <Card sectioned>
              <SkeletonBodyText lines={4} />
            </Card>
          ) : (
            <Stack vertical spacing="loose">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: "1rem",
                }}
              >
                <StatTile label="Active rules" value={data.stats.totalActiveRules} />
                <StatTile
                  label="Use cases covered"
                  value={`${data.stats.coveredUseCases} / ${data.stats.totalUseCases}`}
                />
                <StatTile
                  label="Budget tiers covered"
                  value={`${data.stats.coveredTierCombos} / ${data.stats.totalTierCombos}`}
                />
                <StatTile label="Coverage gaps" value={data.stats.gapCount} />
                <StatTile label="Stale rules (90+ days)" value={data.stats.staleCount} />
                <StatTile label="Edited in last 30 days" value={data.stats.editedRecentlyCount} />
              </div>

              {data.gaps.length > 0 && (
                <Banner
                  title={`${data.gaps.length} use case${data.gaps.length === 1 ? "" : "s"} have no matching rule`}
                  status="warning"
                >
                  <Stack vertical spacing="tight">
                    <Text as="p">
                      A customer selecting one of these on the storefront quiz gets no recommendation right now:
                    </Text>
                    <ul>
                      {data.gaps.map((gap) => (
                        <li key={gap.slug}>
                          {gap.label} —{" "}
                          <Link to={`/rules/new?useCaseSlug=${gap.slug}&useCaseLabel=${encodeURIComponent(gap.label)}`}>
                            create a rule
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Stack>
                </Banner>
              )}

              {data.partialGaps.length > 0 && (
                <Banner
                  title={`${data.partialGaps.length} use case${data.partialGaps.length === 1 ? "" : "s"} are missing a budget tier`}
                  status="warning"
                >
                  <Stack vertical spacing="tight">
                    <Text as="p">
                      The quiz matches on use case and budget together — a customer who picks one of these but a
                      missing tier falls back to the nearest tier that exists, not the tier they actually asked for:
                    </Text>
                    <ul>
                      {data.partialGaps.map((gap) => (
                        <li key={gap.slug}>
                          {gap.label} — missing{" "}
                          {gap.missingTiers
                            .map((tier) => (
                              <Link
                                key={tier.slug}
                                to={`/rules/new?useCaseSlug=${gap.slug}&useCaseLabel=${encodeURIComponent(gap.label)}&specTier=${tier.slug}`}
                              >
                                {tier.label}
                              </Link>
                            ))
                            .reduce((prev, curr) => [prev, ", ", curr])}
                        </li>
                      ))}
                    </ul>
                  </Stack>
                </Banner>
              )}

              {data.staleRules.length > 0 && (
                <Banner
                  title={`${data.staleRules.length} rule${data.staleRules.length === 1 ? "" : "s"} haven't been reviewed in 90+ days`}
                  status="info"
                >
                  <ul>
                    {data.staleRules.map((rule) => (
                      <li key={rule.id}>
                        <Link to={`/rules/${rule.id}`}>{rule.useCaseLabel}</Link>
                      </li>
                    ))}
                  </ul>
                </Banner>
              )}

              <Card sectioned>
                <Stack vertical spacing="tight">
                  <Text as="h2" variant="headingMd">
                    Recent activity
                  </Text>
                  {data.recentActivity.length === 0 ? (
                    <Text as="p" color="subdued">
                      Rule changes will show up here as they happen.
                    </Text>
                  ) : (
                    <DataTable
                      columnContentTypes={["text", "text", "text", "text"]}
                      headings={["When", "Action", "Rule", "By"]}
                      rows={data.recentActivity.map((entry) => [
                        new Date(entry.changedAt).toLocaleString(),
                        <Badge key={entry.id} status={ACTION_STATUS[entry.action]}>
                          {entry.action}
                        </Badge>,
                        entry.ruleSnapshotLabel || "—",
                        entry.actor || "—",
                      ])}
                    />
                  )}
                </Stack>
              </Card>
            </Stack>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}
