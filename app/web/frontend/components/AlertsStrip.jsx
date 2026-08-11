import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Banner, Button, Text, VerticalStack } from "@shopify/polaris";

/** Alert Banners are cheap individually but noisy in bulk — collapse past this many. */
const COLLAPSE_AFTER = 4;

/**
 * One Banner per gap alert (task8.md 8.2), plain-English copy straight from
 * the API, each deep-linking to that persona's editor. Alerts scale with
 * how many personas/checks are failing, so past a handful they collapse
 * behind a "show more" toggle instead of pushing the coverage grid off
 * screen.
 */
export function AlertsStrip({ alerts }) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  if (alerts.length === 0) return null;

  const visible = expanded ? alerts : alerts.slice(0, COLLAPSE_AFTER);
  const hiddenCount = alerts.length - visible.length;

  return (
    <VerticalStack gap="3">
      <Text as="h2" variant="headingSm">
        {alerts.length} thing{alerts.length === 1 ? "" : "s"} need{alerts.length === 1 ? "s" : ""} your attention
      </Text>
      {visible.map((alert, index) => (
        <Banner
          key={`${alert.personaId}-${index}`}
          title={[alert.personaIcon, alert.personaName].filter(Boolean).join(" ")}
          status="warning"
          action={{ content: "Fix →", onAction: () => navigate(`/personas/${alert.personaId}`) }}
        >
          <p>{alert.message}</p>
        </Banner>
      ))}
      {hiddenCount > 0 && (
        <Button plain onClick={() => setExpanded(true)}>
          Show {hiddenCount} more alert{hiddenCount === 1 ? "" : "s"}
        </Button>
      )}
      {expanded && alerts.length > COLLAPSE_AFTER && (
        <Button plain onClick={() => setExpanded(false)}>
          Show fewer
        </Button>
      )}
    </VerticalStack>
  );
}
