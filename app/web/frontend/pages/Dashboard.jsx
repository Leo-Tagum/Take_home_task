import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import {
  Banner,
  Box,
  Button,
  Card,
  EmptyState,
  Grid,
  HorizontalStack,
  Layout,
  Page,
  SkeletonBodyText,
  SkeletonDisplayText,
  SkeletonPage,
  SkeletonThumbnail,
  Text,
  VerticalStack,
} from "@shopify/polaris";
import { AlertsStrip } from "../components/AlertsStrip";
import { ActivityFeed } from "../components/ActivityFeed";
import { CoverageCard } from "../components/CoverageCard";
import { api, ApiError } from "../utils/api";
import { personasEmptyImage } from "../assets";

const DASHBOARD_QUERY_KEY = ["dashboard"];
const CARD_COLUMN_SPAN = { xs: 6, sm: 6, md: 3, lg: 4, xl: 4 };

/**
 * The merchant's "is my quiz actually working?" screen (task8.md 8.2):
 * alerts strip, six persona coverage cards, recent activity — all from one
 * `GET /api/dashboard` call.
 */
export default function Dashboard() {
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const queryClient = useQueryClient();

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery(DASHBOARD_QUERY_KEY, () => api.get("/api/dashboard"), {
    refetchOnWindowFocus: false,
  });

  const seedMutation = useMutation(() => api.post("/api/personas/seed"), {
    onSuccess: (result) => {
      queryClient.invalidateQueries(DASHBOARD_QUERY_KEY);
      shopify.toast.show(
        result?.seeded
          ? `Loaded ${result.count} starter personas.`
          : "Personas already exist for this shop."
      );
    },
    onError: (err) => {
      shopify.toast.show(err instanceof ApiError ? err.message : "Couldn't load starter personas.", {
        isError: true,
      });
    },
  });

  // Deep-link targets and activity summaries both want persona names/icons
  // by id — build the lookup once per fetch instead of per-row.
  const personasById = useMemo(() => {
    if (!data?.personas) return new Map();
    return new Map(data.personas.map((persona) => [persona.id, persona]));
  }, [data?.personas]);

  const enrichedAlerts = useMemo(() => {
    if (!data?.alerts) return [];
    return data.alerts.map((alert) => ({
      ...alert,
      personaIcon: personasById.get(alert.personaId)?.icon,
    }));
  }, [data?.alerts, personasById]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError) {
    return (
      <Page fullWidth>
        <TitleBar title="Dashboard" />
        <Layout>
          <Layout.Section>
            <Banner
              status="critical"
              title="Couldn't load the dashboard"
              action={{ content: "Try again", onAction: () => refetch(), loading: isFetching }}
            >
              <p>{error instanceof ApiError ? error.message : "Something went wrong. Please try again."}</p>
            </Banner>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  const { personas, recentActivity } = data;

  if (personas.length === 0) {
    return (
      <Page fullWidth>
        <TitleBar title="Dashboard" />
        <Card>
          <EmptyState
            heading="No personas yet"
            image={personasEmptyImage}
            action={{
              content: "Load the 6 Clearspec starter personas",
              onAction: () => seedMutation.mutate(),
              loading: seedMutation.isLoading,
            }}
            secondaryAction={{ content: "Create your own persona", onAction: () => navigate("/personas/new") }}
          >
            <p>
              Create your first persona, or load the 6 Clearspec starter personas (Teen Builder, Architecture
              Student, Video Editor, Everyday Student, Teacher, Gamer) to see the dashboard in action.
            </p>
          </EmptyState>
        </Card>
      </Page>
    );
  }

  return (
    <Page fullWidth>
      <TitleBar title="Dashboard" />
      <Layout>
        {enrichedAlerts.length > 0 && (
          <Layout.Section>
            <AlertsStrip alerts={enrichedAlerts} />
          </Layout.Section>
        )}

        <Layout.Section>
          <Grid>
            {personas.map((persona, index) => (
              <Grid.Cell key={persona.id} columnSpan={CARD_COLUMN_SPAN}>
                <CoverageCard persona={persona} index={index} />
              </Grid.Cell>
            ))}
          </Grid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <Box padding="4" paddingBlockEnd="2">
              <HorizontalStack align="space-between" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  Recent activity
                </Text>
                <Button plain onClick={() => navigate("/activity")}>
                  View all →
                </Button>
              </HorizontalStack>
            </Box>
            <Box padding="4" paddingBlockStart="0">
              <ActivityFeed items={recentActivity.slice(0, 10)} personasById={personasById} />
            </Box>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

function DashboardSkeleton() {
  return (
    <SkeletonPage fullWidth>
      <TitleBar title="Dashboard" />
      <Layout>
        <Layout.Section>
          <Grid>
            {Array.from({ length: 6 }).map((_, index) => (
              <Grid.Cell key={index} columnSpan={CARD_COLUMN_SPAN}>
                <Card>
                  <Box padding="4">
                    <VerticalStack gap="4">
                      <HorizontalStack align="space-between" blockAlign="center" wrap={false}>
                        <HorizontalStack gap="3" blockAlign="center" wrap={false}>
                          <SkeletonThumbnail size="small" />
                          <SkeletonDisplayText size="small" />
                        </HorizontalStack>
                        <SkeletonThumbnail size="small" />
                      </HorizontalStack>
                      <SkeletonBodyText lines={3} />
                    </VerticalStack>
                  </Box>
                </Card>
              </Grid.Cell>
            ))}
          </Grid>
        </Layout.Section>
        <Layout.Section>
          <Card>
            <Box padding="4">
              <SkeletonBodyText lines={5} />
            </Box>
          </Card>
        </Layout.Section>
      </Layout>
    </SkeletonPage>
  );
}
