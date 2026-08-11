import { Box, Icon, Text, Tooltip } from "@shopify/polaris";
import { activityIconMeta, summarizeActivity } from "../utils/activity";
import { formatAbsoluteTime, formatRelativeTime } from "../utils/format";

/**
 * "Last 10 log rows as a simple list" (task8.md 8.2) — an icon per action
 * type on a slim timeline rail, a plain-English summary, and a relative
 * timestamp (absolute on hover). Reused as-is by the full `/activity` page
 * with a longer `items` list.
 */
export function ActivityFeed({ items, personasById, emptyMessage = "No activity yet." }) {
  if (!items || items.length === 0) {
    return (
      <Box padding="4">
        <Text as="p" variant="bodySm" color="subdued">
          {emptyMessage}
        </Text>
      </Box>
    );
  }

  return (
    <ul className="cs-activity-feed">
      {items.map((row, index) => {
        const { icon, color } = activityIconMeta(row.action);
        return (
          <li key={row.id} className="cs-activity-row">
            <span className="cs-activity-row__rail" aria-hidden="true">
              <span className="cs-activity-row__dot">
                <Icon source={icon} color={color} />
              </span>
              {index < items.length - 1 && <span className="cs-activity-row__line" />}
            </span>
            <div className="cs-activity-row__body">
              <Text as="p" variant="bodyMd">
                {summarizeActivity(row, { personasById })}
              </Text>
              <Text as="span" variant="bodySm" color="subdued">
                {row.actor} ·{" "}
                <Tooltip content={formatAbsoluteTime(row.createdAt)}>
                  <span>{formatRelativeTime(row.createdAt)}</span>
                </Tooltip>
              </Text>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
