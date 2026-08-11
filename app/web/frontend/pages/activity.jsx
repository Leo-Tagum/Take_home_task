import { useMemo, useState } from "react";
import { useQuery } from "react-query";
import { TitleBar } from "@shopify/app-bridge-react";
import {
  Badge,
  Banner,
  Box,
  Card,
  ChoiceList,
  Filters,
  HorizontalStack,
  IndexTable,
  Layout,
  Page,
  Pagination,
  SkeletonBodyText,
  SkeletonPage,
  Text,
  Tooltip,
} from "@shopify/polaris";
import { ActivityDetailsModal } from "../components/ActivityDetailsModal";
import { actionBadgeStatus, formatEntityType, summarizeActivity } from "../utils/activity";
import { formatAbsoluteTime, formatRelativeTime } from "../utils/format";
import { api, ApiError } from "../utils/api";

const LIMIT = 50;
const ACTION_OPTIONS = [
  { label: "Created", value: "created" },
  { label: "Updated", value: "updated" },
  { label: "Deleted", value: "deleted" },
  { label: "Synced", value: "synced" },
  { label: "Seeded", value: "seeded" },
];
const ENTITY_OPTIONS = [
  { label: "Persona", value: "persona" },
  { label: "Persona products", value: "persona_products" },
  { label: "Product", value: "product" },
];

/**
 * Full activity log (task9.md 9.3): every mutation's `activity_log` row as
 * a filterable, paginated `IndexTable`, with a row-click modal for the raw
 * before/after JSON. The dashboard's "recent activity" mini-feed
 * (components/ActivityFeed.jsx) stays the lighter-weight sibling for the
 * top-10 view — this page is where "filter by X and dig into what actually
 * changed" lives.
 */
export default function Activity() {
  const [actionFilter, setActionFilter] = useState([]);
  const [entityFilter, setEntityFilter] = useState([]);
  const [offset, setOffset] = useState(0);
  const [selectedRow, setSelectedRow] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const action = actionFilter[0];
  const entityType = entityFilter[0];

  const activityQuery = useQuery(
    ["activity", { action, entityType, offset }],
    () => {
      const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
      if (action) params.set("action", action);
      if (entityType) params.set("entityType", entityType);
      return api.get(`/api/activity?${params.toString()}`);
    },
    { keepPreviousData: true, refetchOnWindowFocus: false }
  );

  const { data: personas } = useQuery(["personas"], () => api.get("/api/personas"), {
    refetchOnWindowFocus: false,
  });
  const personasById = useMemo(() => new Map((personas ?? []).map((p) => [p.id, p])), [personas]);

  function handleActionChange(value) {
    setActionFilter(value);
    setOffset(0);
  }

  function handleEntityChange(value) {
    setEntityFilter(value);
    setOffset(0);
  }

  function handleClearAll() {
    setActionFilter([]);
    setEntityFilter([]);
    setOffset(0);
  }

  function openDetails(row) {
    setSelectedRow(row);
    setDetailsOpen(true);
  }

  if (activityQuery.isLoading) {
    return (
      <SkeletonPage title="Activity">
        <TitleBar title="Activity" />
        <Layout>
          <Layout.Section>
            <Card>
              <Box padding="4">
                <SkeletonBodyText lines={10} />
              </Box>
            </Card>
          </Layout.Section>
        </Layout>
      </SkeletonPage>
    );
  }

  if (activityQuery.isError) {
    return (
      <Page>
        <TitleBar title="Activity" />
        <Layout>
          <Layout.Section>
            <Banner
              status="critical"
              title="Couldn't load the activity log"
              action={{ content: "Try again", onAction: () => activityQuery.refetch(), loading: activityQuery.isFetching }}
            >
              <p>{activityQuery.error instanceof ApiError ? activityQuery.error.message : "Something went wrong. Please try again."}</p>
            </Banner>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  const rows = activityQuery.data?.rows ?? [];
  const total = activityQuery.data?.total ?? 0;
  const isFiltered = actionFilter.length > 0 || entityFilter.length > 0;

  const appliedFilters = [];
  if (actionFilter.length > 0) {
    appliedFilters.push({
      key: "action",
      label: `Action: ${ACTION_OPTIONS.find((o) => o.value === actionFilter[0])?.label}`,
      onRemove: () => handleActionChange([]),
    });
  }
  if (entityFilter.length > 0) {
    appliedFilters.push({
      key: "entityType",
      label: `Entity: ${ENTITY_OPTIONS.find((o) => o.value === entityFilter[0])?.label}`,
      onRemove: () => handleEntityChange([]),
    });
  }

  const filters = [
    {
      key: "action",
      label: "Action",
      shortcut: true,
      filter: (
        <ChoiceList
          title="Action"
          titleHidden
          allowMultiple={false}
          choices={ACTION_OPTIONS}
          selected={actionFilter}
          onChange={handleActionChange}
        />
      ),
    },
    {
      key: "entityType",
      label: "Entity",
      shortcut: true,
      filter: (
        <ChoiceList
          title="Entity"
          titleHidden
          allowMultiple={false}
          choices={ENTITY_OPTIONS}
          selected={entityFilter}
          onChange={handleEntityChange}
        />
      ),
    },
  ];

  return (
    <Page>
      <TitleBar title="Activity" />
      <Layout>
        <Layout.Section>
          <Card>
            <Box padding="4" paddingBlockEnd="0">
              <Filters
                queryPlaceholder=""
                queryValue=""
                filters={filters}
                appliedFilters={appliedFilters}
                onQueryChange={() => {}}
                onQueryClear={() => {}}
                onClearAll={handleClearAll}
                hideQueryField
              />
            </Box>

            <IndexTable
              resourceName={{ singular: "activity entry", plural: "activity entries" }}
              itemCount={rows.length}
              selectable={false}
              loading={activityQuery.isFetching}
              emptyState={
                <Box padding="8">
                  <Text as="p" variant="bodyMd" color="subdued" alignment="center">
                    {isFiltered ? "No activity matches these filters." : "Nothing's happened yet."}
                  </Text>
                </Box>
              }
              headings={[
                { title: "Time" },
                { title: "Actor" },
                { title: "Action" },
                { title: "Entity" },
                { title: "Summary" },
              ]}
            >
              {rows.map((row, index) => (
                <IndexTable.Row id={String(row.id)} key={row.id} position={index} onClick={() => openDetails(row)}>
                  <IndexTable.Cell>
                    <Tooltip content={formatAbsoluteTime(row.createdAt)}>
                      <Text as="span" variant="bodySm">
                        {formatRelativeTime(row.createdAt)}
                      </Text>
                    </Tooltip>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Text as="span" variant="bodySm">
                      {row.actor}
                    </Text>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Badge status={actionBadgeStatus(row.action)}>{row.action}</Badge>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Text as="span" variant="bodySm">
                      {formatEntityType(row.entityType)}
                      {row.entityId ? ` #${row.entityId}` : ""}
                    </Text>
                  </IndexTable.Cell>
                  <IndexTable.Cell>
                    <Text as="span" variant="bodySm">
                      {summarizeActivity(row, { personasById })}
                    </Text>
                  </IndexTable.Cell>
                </IndexTable.Row>
              ))}
            </IndexTable>

            {total > 0 && (
              <Box padding="4">
                <HorizontalStack align="center">
                  <Pagination
                    hasPrevious={offset > 0}
                    onPrevious={() => setOffset((prev) => Math.max(0, prev - LIMIT))}
                    hasNext={offset + LIMIT < total}
                    onNext={() => setOffset((prev) => prev + LIMIT)}
                    label={`${offset + 1}–${Math.min(offset + LIMIT, total)} of ${total}`}
                  />
                </HorizontalStack>
              </Box>
            )}
          </Card>
        </Layout.Section>
      </Layout>

      <ActivityDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        row={selectedRow}
        personasById={personasById}
      />
    </Page>
  );
}
