import { useState } from "react";
import { Page, Layout, Card, DataTable, Badge, Modal, Text, Stack, SkeletonBodyText } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useQuery } from "react-query";
import { apiFetch } from "../utils/api";
import { diffRuleSnapshots } from "../utils/diff";

const ACTION_STATUS = { create: "success", update: "info", delete: "critical" };

/**
 * The `actor` column stores whatever identifier made the change — for
 * normal merchant activity that's the raw Shopify session id
 * (`offline_shop.myshopify.com`), since there's no per-staff online
 * session to attribute to (see APP_DECISIONS.md, session storage
 * decision). Raw session ids aren't meant for merchants to read, so
 * display-format them here rather than change what's actually stored.
 */
function formatActor(actor) {
  if (!actor) return "—";
  if (actor.startsWith("offline_")) return "Merchant";
  return actor;
}

export default function ActivityLog() {
  const [selectedEntry, setSelectedEntry] = useState(null);

  const { data: entries, isLoading } = useQuery({
    queryKey: ["activity-log"],
    queryFn: () => apiFetch("/api/activity-log?limit=100"),
    refetchOnWindowFocus: false,
  });

  const diffRows = selectedEntry
    ? diffRuleSnapshots(selectedEntry.previousValue, selectedEntry.newValue)
    : [];

  return (
    <Page fullWidth>
      <TitleBar title="Activity Log" />
      <Layout>
        <Layout.Section>
          <Card>
            {isLoading || !entries ? (
              <div style={{ padding: "1rem" }}>
                <SkeletonBodyText lines={5} />
              </div>
            ) : entries.length === 0 ? (
              <div style={{ padding: "2rem", textAlign: "center" }}>
                <Text as="p" color="subdued">
                  No rule changes yet — create or edit a rule to see it show up here.
                </Text>
              </div>
            ) : (
              <DataTable
                columnContentTypes={["text", "text", "text", "text", "text"]}
                headings={["When", "Action", "Rule", "By", ""]}
                rows={entries.map((entry) => [
                  new Date(entry.changedAt).toLocaleString(),
                  <Badge key={`badge-${entry.id}`} status={ACTION_STATUS[entry.action]}>
                    {entry.action}
                  </Badge>,
                  entry.ruleSnapshotLabel || "—",
                  formatActor(entry.actor),
                  entry.action === "update" ? (
                    <button
                      key={`details-${entry.id}`}
                      onClick={() => setSelectedEntry(entry)}
                      style={{ background: "none", border: "none", color: "#2c6ecb", cursor: "pointer", padding: 0 }}
                    >
                      View changes
                    </button>
                  ) : (
                    ""
                  ),
                ])}
              />
            )}
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry ? `Changes to "${selectedEntry.ruleSnapshotLabel}"` : "Changes"}
        sectioned
      >
        {diffRows.length === 0 ? (
          <Text as="p" color="subdued">No field-level changes detected.</Text>
        ) : (
          <Stack vertical spacing="tight">
            {diffRows.map((row) => (
              <div key={row.field}>
                <Text as="p" fontWeight="semibold">{row.field}</Text>
                <Text as="p" color="subdued">
                  {row.before} → {row.after}
                </Text>
              </div>
            ))}
          </Stack>
        )}
      </Modal>
    </Page>
  );
}
