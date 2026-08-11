import { Badge, Box, HorizontalGrid, Modal, Text, Tooltip, VerticalStack } from "@shopify/polaris";
import { actionBadgeStatus, formatEntityType, summarizeActivity } from "../utils/activity";
import { formatAbsoluteTime, formatRelativeTime } from "../utils/format";

function JsonBlock({ label, value }) {
  return (
    <VerticalStack gap="1">
      <Text as="span" variant="bodySm" fontWeight="semibold" color="subdued">
        {label}
      </Text>
      <Box background="bg-subdued" borderRadius="2" padding="3" overflowX="scroll">
        <pre className="cs-json-block">{JSON.stringify(value, null, 2)}</pre>
      </Box>
    </VerticalStack>
  );
}

/**
 * Row-click details modal (task9.md 9.3) — "cheap but impressive
 * auditability": every mutation's `activity_log.details` formatted as JSON,
 * with a dedicated before/after split for the rows that have one
 * (persona:updated, persona_products:updated, product:synced — see
 * lib/activity.js's callers) and a single block otherwise.
 */
export function ActivityDetailsModal({ open, onClose, row, personasById }) {
  if (!row) return null;

  const details = row.details ?? {};
  const hasBeforeAfter = "before" in details || "after" in details;
  const { before, after, ...rest } = details;

  return (
    <Modal open={open} onClose={onClose} title="Activity details" large>
      <Modal.Section>
        <VerticalStack gap="4">
          <HorizontalGrid columns={4} gap="4">
            <VerticalStack gap="1">
              <Text as="span" variant="bodySm" color="subdued">
                Action
              </Text>
              <Badge status={actionBadgeStatus(row.action)}>{row.action}</Badge>
            </VerticalStack>
            <VerticalStack gap="1">
              <Text as="span" variant="bodySm" color="subdued">
                Entity
              </Text>
              <Text as="span" variant="bodyMd">
                {formatEntityType(row.entityType)}
                {row.entityId ? ` #${row.entityId}` : ""}
              </Text>
            </VerticalStack>
            <VerticalStack gap="1">
              <Text as="span" variant="bodySm" color="subdued">
                Actor
              </Text>
              <Text as="span" variant="bodyMd">
                {row.actor}
              </Text>
            </VerticalStack>
            <VerticalStack gap="1">
              <Text as="span" variant="bodySm" color="subdued">
                When
              </Text>
              <Tooltip content={formatAbsoluteTime(row.createdAt)}>
                <Text as="span" variant="bodyMd">
                  {formatRelativeTime(row.createdAt)}
                </Text>
              </Tooltip>
            </VerticalStack>
          </HorizontalGrid>

          <Text as="p" variant="bodyMd">
            {summarizeActivity(row, { personasById })}
          </Text>

          {hasBeforeAfter ? (
            <HorizontalGrid columns={2} gap="4">
              <JsonBlock label="Before" value={before ?? null} />
              <JsonBlock label="After" value={after ?? null} />
            </HorizontalGrid>
          ) : null}

          {Object.keys(rest).length > 0 && <JsonBlock label={hasBeforeAfter ? "Other details" : "Details"} value={rest} />}
        </VerticalStack>
      </Modal.Section>
    </Modal>
  );
}
