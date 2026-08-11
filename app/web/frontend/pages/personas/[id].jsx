import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "react-query";
import { TitleBar } from "@shopify/app-bridge-react";
import {
  Badge,
  Banner,
  Box,
  Card,
  Layout,
  Page,
  ResourceItem,
  ResourceList,
  SkeletonBodyText,
  SkeletonPage,
  Text,
  VerticalStack,
} from "@shopify/polaris";
import { api, ApiError } from "../../utils/api";
import { formatBudgetRange } from "../../utils/format";

/**
 * Persona detail — deep-link target for the dashboard's "Fix →" alert
 * actions and "Edit persona" card links (task8.md 8.1/8.2). Read-only for
 * now: the full create/update workflow (renaming, budget editing, the
 * ResourcePicker product-assignment UI, fit notes) is task9.md 9.1. This
 * gives those links somewhere real to land in the meantime.
 */
export default function PersonaEditor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: persona, isLoading, isError, error, refetch } = useQuery(
    ["persona", id],
    () => api.get(`/api/personas/${id}`),
    { refetchOnWindowFocus: false }
  );

  if (isLoading) {
    return (
      <SkeletonPage backAction>
        <TitleBar title="Persona" />
        <Layout>
          <Layout.Section>
            <Card>
              <Box padding="4">
                <SkeletonBodyText lines={6} />
              </Box>
            </Card>
          </Layout.Section>
        </Layout>
      </SkeletonPage>
    );
  }

  if (isError) {
    return (
      <Page backAction={{ content: "Dashboard", onAction: () => navigate("/") }}>
        <TitleBar title="Persona" />
        <Banner
          status="critical"
          title="Couldn't load this persona"
          action={{ content: "Try again", onAction: () => refetch() }}
        >
          <p>{error instanceof ApiError ? error.message : "Something went wrong. Please try again."}</p>
        </Banner>
      </Page>
    );
  }

  return (
    <Page backAction={{ content: "Dashboard", onAction: () => navigate("/") }}>
      <TitleBar title={`${persona.icon} ${persona.name}`} />
      <Layout>
        <Layout.Section>
          <Banner status="info" title="Full editing is coming in the next update">
            <p>
              Renaming, budget ranges, product assignment via the resource picker, and per-product fit notes ship
              next. For now, here's what this persona looks like today.
            </p>
          </Banner>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <Box padding="4">
              <VerticalStack gap="4">
                <VerticalStack gap="1">
                  <Text as="h2" variant="headingMd">
                    {persona.icon} {persona.name}
                  </Text>
                  <Badge status={persona.active ? "success" : undefined}>
                    {persona.active ? "Active" : "Inactive"}
                  </Badge>
                </VerticalStack>
                <Text as="p" variant="bodyMd">
                  {persona.description || "No description yet."}
                </Text>
                <Text as="p" variant="bodySm" color="subdued">
                  Target budget: {formatBudgetRange(persona.budgetMin, persona.budgetMax)}
                </Text>
              </VerticalStack>
            </Box>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <Box padding="4" paddingBlockEnd="2">
              <Text as="h2" variant="headingMd">
                Assigned products ({persona.products?.length ?? 0})
              </Text>
            </Box>
            {persona.products?.length > 0 ? (
              <ResourceList
                items={persona.products}
                renderItem={(product) => (
                  <ResourceItem id={String(product.id)}>
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {product.productTitle || product.productGid}
                    </Text>
                    {product.fitNote && (
                      <Text as="p" variant="bodySm" color="subdued">
                        {product.fitNote}
                      </Text>
                    )}
                  </ResourceItem>
                )}
              />
            ) : (
              <Box padding="4" paddingBlockStart="0">
                <Text as="p" variant="bodySm" color="subdued">
                  No products assigned yet.
                </Text>
              </Box>
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
