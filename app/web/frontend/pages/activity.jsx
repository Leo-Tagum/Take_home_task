import { useMemo } from "react";
import { useQuery } from "react-query";
import { TitleBar } from "@shopify/app-bridge-react";
import { Banner, Box, Card, Layout, Page, SkeletonBodyText, SkeletonPage } from "@shopify/polaris";
import { ActivityFeed } from "../components/ActivityFeed";
import { api, ApiError } from "../utils/api";

/**
 * Full activity log (task9.md 9.3 will add filters + a details modal on
 * top of this). For now: every mutation's `activity_log` row, newest
 * first, via the same `ActivityFeed` the dashboard's "recent activity"
 * section uses — the "View all →" link has somewhere real to go.
 */
export default function Activity() {
  const {
    data: rows,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery(["activity"], () => api.get("/api/activity?limit=50"), {
    refetchOnWindowFocus: false,
  });

  const { data: personas } = useQuery(["personas"], () => api.get("/api/personas"), {
    refetchOnWindowFocus: false,
  });

  const personasById = useMemo(() => new Map((personas ?? []).map((p) => [p.id, p])), [personas]);

  if (isLoading) {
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

  return (
    <Page>
      <TitleBar title="Activity" />
      <Layout>
        <Layout.Section>
          {isError ? (
            <Banner
              status="critical"
              title="Couldn't load the activity log"
              action={{ content: "Try again", onAction: () => refetch(), loading: isFetching }}
            >
              <p>{error instanceof ApiError ? error.message : "Something went wrong. Please try again."}</p>
            </Banner>
          ) : (
            <Card>
              <Box padding="4">
                <ActivityFeed items={rows} personasById={personasById} emptyMessage="Nothing's happened yet." />
              </Box>
            </Card>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}
