import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { SaveBar, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import {
  Banner,
  Box,
  Button,
  Card,
  Checkbox,
  HorizontalGrid,
  HorizontalStack,
  Layout,
  Modal,
  Page,
  ResourceItem,
  ResourceList,
  SkeletonBodyText,
  SkeletonDisplayText,
  SkeletonPage,
  SkeletonThumbnail,
  Text,
  TextField,
  Thumbnail,
  VerticalStack,
} from "@shopify/polaris";
import { ImageMajor } from "@shopify/polaris-icons";
import { api, ApiError } from "../utils/api";
import { formatMoney } from "../utils/format";

const BLANK_FORM = { name: "", icon: "🧑", description: "", budgetMin: "", budgetMax: "", active: true };

function toFormState(persona) {
  return {
    name: persona.name ?? "",
    icon: persona.icon ?? "🧑",
    description: persona.description ?? "",
    budgetMin: String(persona.budgetMin ?? 0),
    budgetMax: String(persona.budgetMax ?? 0),
    active: persona.active ?? true,
  };
}

function toProductState(products) {
  return (products ?? []).map((p) => ({
    productGid: p.productGid,
    productTitle: p.productTitle ?? "",
    fitNote: p.fitNote ?? "",
    price: p.price ?? null,
    thumbnail: p.thumbnail ?? null,
  }));
}

function projectProducts(products) {
  return products.map((p) => ({ productGid: p.productGid, productTitle: p.productTitle, fitNote: p.fitNote }));
}

/**
 * What actually gets persisted, as a diffable string — leaves out
 * `price`/`thumbnail` (always live Shopify data, never saved — see
 * personas.js's GET /:id) so a slow product-cache refresh can never flip
 * the save bar open on its own.
 */
function serialize(form, products) {
  return JSON.stringify({ ...form, products: projectProducts(products) });
}

/** Just the products half of `serialize` — lets Save skip the PUT /products
 * call entirely when only persona fields changed, instead of always
 * deleting and reinserting every assignment row. */
function serializeProducts(products) {
  return JSON.stringify(projectProducts(products));
}

function minVariantPrice(product) {
  const prices = (product.variants ?? [])
    .map((variant) => Number(variant.price))
    .filter((amount) => Number.isFinite(amount));
  return prices.length > 0 ? Math.min(...prices) : null;
}

/**
 * The create/update workflow (task9.md 9.1). One component behind both
 * routes — `pages/personas/new.jsx` (`mode="create"`) and
 * `pages/personas/[id].jsx` (`mode="edit"`) — rather than the task doc's
 * literal `pages/PersonaEditor.jsx`, since this app's file-based router
 * (Routes.jsx) needs one file per route shape and those two routes were
 * already reserved in task8.md 8.1.
 */
export function PersonaForm({ mode, id }) {
  const isEdit = mode === "edit";
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const queryClient = useQueryClient();
  const hydrated = useRef(false);

  const personaQuery = useQuery(["persona", id], () => api.get(`/api/personas/${id}`), {
    enabled: isEdit,
    refetchOnWindowFocus: false,
  });

  const [form, setForm] = useState(BLANK_FORM);
  const [products, setProducts] = useState([]);
  const [initialSnapshot, setInitialSnapshot] = useState(() => serialize(BLANK_FORM, []));
  const [initialProductsSnapshot, setInitialProductsSnapshot] = useState(() => serializeProducts([]));
  const [attemptedSave, setAttemptedSave] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // Hydrate local form state once the persona loads — a ref (not a query
  // status check) so an in-place refetch (e.g. after Save) never stomps
  // whatever the merchant is mid-typing.
  useEffect(() => {
    if (isEdit && personaQuery.data && !hydrated.current) {
      const nextForm = toFormState(personaQuery.data);
      const nextProducts = toProductState(personaQuery.data.products);
      setForm(nextForm);
      setProducts(nextProducts);
      setInitialSnapshot(serialize(nextForm, nextProducts));
      setInitialProductsSnapshot(serializeProducts(nextProducts));
      hydrated.current = true;
    }
  }, [isEdit, personaQuery.data]);

  const dirty = serialize(form, products) !== initialSnapshot;

  const budgetRangeError = useMemo(() => {
    if (form.budgetMin === "" || form.budgetMax === "") return null;
    return Number(form.budgetMin) > Number(form.budgetMax)
      ? "Must be greater than or equal to the minimum budget."
      : null;
  }, [form.budgetMin, form.budgetMax]);

  const saveMutation = useMutation(
    async () => {
      const payload = {
        name: form.name.trim(),
        icon: form.icon.trim() || "🧑",
        description: form.description.trim(),
        budgetMin: Number(form.budgetMin) || 0,
        budgetMax: Number(form.budgetMax) || 0,
        active: form.active,
      };
      const persona = isEdit
        ? await api.patch(`/api/personas/${id}`, payload)
        : await api.post("/api/personas", payload);
      // Skip the products PUT entirely when the assignment list hasn't
      // changed — otherwise every save (even a plain rename) deletes and
      // reinserts every persona_products row and logs a no-op activity entry.
      if (serializeProducts(products) !== initialProductsSnapshot) {
        await api.put(`/api/personas/${persona.id}/products`, projectProducts(products));
      }
      return persona;
    },
    {
      onSuccess: (persona) => {
        queryClient.invalidateQueries(["dashboard"]);
        queryClient.invalidateQueries(["personas"]);
        queryClient.invalidateQueries(["persona", String(persona.id)]);
        shopify.toast.show(isEdit ? "Persona saved." : "Persona created.");
        if (isEdit) {
          setInitialSnapshot(serialize(form, products));
          setInitialProductsSnapshot(serializeProducts(products));
        } else {
          navigate(`/personas/${persona.id}`, { replace: true });
        }
      },
    }
  );

  const serverFieldErrors = useMemo(() => {
    const err = saveMutation.error;
    if (err instanceof ApiError && err.fields) {
      return Object.fromEntries(
        Object.entries(err.fields).map(([field, messages]) => [field, Array.isArray(messages) ? messages[0] : messages])
      );
    }
    return {};
  }, [saveMutation.error]);

  const deleteMutation = useMutation(() => api.delete(`/api/personas/${id}`), {
    onSuccess: () => {
      queryClient.invalidateQueries(["dashboard"]);
      queryClient.invalidateQueries(["personas"]);
      shopify.toast.show("Persona deleted.");
      navigate("/", { replace: true });
    },
    onError: (err) => {
      setDeleteModalOpen(false);
      shopify.toast.show(err instanceof ApiError ? err.message : "Couldn't delete this persona.", { isError: true });
    },
  });

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    setAttemptedSave(true);
    if (!form.name.trim() || budgetRangeError) return;
    saveMutation.mutate();
  }

  function handleDiscard() {
    if (isEdit && personaQuery.data) {
      setForm(toFormState(personaQuery.data));
      setProducts(toProductState(personaQuery.data.products));
    } else {
      setForm(BLANK_FORM);
      setProducts([]);
    }
    setAttemptedSave(false);
    saveMutation.reset();
  }

  async function handleAddProducts() {
    const selection = await shopify.resourcePicker({
      type: "product",
      action: "add",
      multiple: true,
      selectionIds: products.map((p) => ({ id: p.productGid })),
    });
    if (!selection) return;
    setProducts((prev) => {
      const byGid = new Map(prev.map((p) => [p.productGid, p]));
      return selection.map((product) => {
        const existing = byGid.get(product.id);
        return {
          productGid: product.id,
          productTitle: product.title,
          fitNote: existing?.fitNote ?? "",
          price: minVariantPrice(product) ?? existing?.price ?? null,
          thumbnail: product.images?.[0]?.originalSrc ?? existing?.thumbnail ?? null,
        };
      });
    });
  }

  function removeProduct(gid) {
    setProducts((prev) => prev.filter((p) => p.productGid !== gid));
  }

  function updateFitNote(gid, fitNote) {
    setProducts((prev) => prev.map((p) => (p.productGid === gid ? { ...p, fitNote } : p)));
  }

  if (isEdit && personaQuery.isError) {
    return (
      <Page backAction={{ content: "Dashboard", onAction: () => navigate("/") }}>
        <TitleBar title="Persona" />
        <Banner
          status="critical"
          title="Couldn't load this persona"
          action={{ content: "Try again", onAction: () => personaQuery.refetch() }}
        >
          <p>{personaQuery.error instanceof ApiError ? personaQuery.error.message : "Something went wrong. Please try again."}</p>
        </Banner>
      </Page>
    );
  }

  // Loading, or loaded-but-not-yet-hydrated-into-local-state (one tick after
  // the query resolves, before the effect above runs) — same skeleton for
  // both so the form never flashes blank fields before hydration catches up.
  if (isEdit && !hydrated.current) {
    return <PersonaFormSkeleton />;
  }

  // What's actually persisted server-side, not the local (possibly-unsaved)
  // `products` array — the delete-confirmation modal below must warn about
  // the assignments that really get cascade-deleted, not whatever's mid-edit.
  const persistedProductCount = personaQuery.data?.products?.length ?? 0;

  const nameError = attemptedSave && !form.name.trim() ? "Name is required." : serverFieldErrors.name;
  const budgetMinError = serverFieldErrors.budgetMin;
  const budgetMaxError = budgetRangeError || serverFieldErrors.budgetMax;
  // ApiError's message is already the right copy either way — the backend's
  // 422 branch (lib/errors.js) sends "Some fields need a second look.", so
  // this banner and the inline field errors below never say different things.
  const saveErrorMessage = saveMutation.isError
    ? saveMutation.error instanceof ApiError
      ? saveMutation.error.message
      : "Something went wrong. Please try again."
    : null;

  return (
    <Page backAction={{ content: "Dashboard", onAction: () => navigate("/") }}>
      <TitleBar title={isEdit ? [form.icon, form.name].filter(Boolean).join(" ") || "Persona" : "New persona"}>
        {isEdit && (
          <button tone="critical" onClick={() => setDeleteModalOpen(true)}>
            Delete
          </button>
        )}
      </TitleBar>

      <SaveBar id="persona-save-bar" open={dirty}>
        <button variant="primary" onClick={handleSave} loading={saveMutation.isLoading || undefined}>
          Save
        </button>
        <button onClick={handleDiscard}>Discard</button>
      </SaveBar>

      <Layout>
        {saveErrorMessage && (
          <Layout.Section>
            <Banner status="critical" title="Couldn't save this persona" onDismiss={() => saveMutation.reset()}>
              <p>{saveErrorMessage}</p>
            </Banner>
          </Layout.Section>
        )}

        <Layout.Section>
          <Card>
            <Box padding="4">
              <VerticalStack gap="4">
                <Text as="h2" variant="headingMd">
                  Persona details
                </Text>
                <TextField
                  label="Name"
                  autoComplete="off"
                  value={form.name}
                  onChange={(value) => updateField("name", value)}
                  error={nameError}
                  placeholder="e.g. Architecture Student"
                />
                <TextField
                  label="Icon"
                  autoComplete="off"
                  value={form.icon}
                  onChange={(value) => updateField("icon", value)}
                  maxLength={32}
                  helpText="One emoji — shown on the dashboard card and the storefront persona picker."
                  placeholder="📐"
                />
                <TextField
                  label="Description"
                  autoComplete="off"
                  multiline={3}
                  value={form.description}
                  onChange={(value) => updateField("description", value)}
                  placeholder="Runs Revit and SketchUp — needs a capable GPU and enough RAM for big files."
                />
                <HorizontalGrid columns={2} gap="4">
                  <TextField
                    label="Budget min"
                    autoComplete="off"
                    type="number"
                    prefix="$"
                    min={0}
                    value={form.budgetMin}
                    onChange={(value) => updateField("budgetMin", value)}
                    error={budgetMinError}
                  />
                  <TextField
                    label="Budget max"
                    autoComplete="off"
                    type="number"
                    prefix="$"
                    min={0}
                    value={form.budgetMax}
                    onChange={(value) => updateField("budgetMax", value)}
                    error={budgetMaxError}
                  />
                </HorizontalGrid>
                <Checkbox
                  label="Active — shown in the storefront quiz and collections"
                  checked={form.active}
                  onChange={(value) => updateField("active", value)}
                />
              </VerticalStack>
            </Box>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <Box padding="4" paddingBlockEnd="2">
              <HorizontalStack align="space-between" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  Assigned products ({products.length})
                </Text>
                <Button onClick={handleAddProducts}>Add products</Button>
              </HorizontalStack>
            </Box>
            {products.length === 0 ? (
              <Box padding="4" paddingBlockStart="0">
                <Text as="p" variant="bodySm" color="subdued">
                  No products yet — shoppers who match this persona in the quiz see nothing. Add a few to close the
                  gap.
                </Text>
              </Box>
            ) : (
              <ResourceList
                items={products}
                resourceName={{ singular: "product", plural: "products" }}
                renderItem={(item) => (
                  <ResourceItem
                    id={item.productGid}
                    onClick={() => {}}
                    media={<Thumbnail source={item.thumbnail || ImageMajor} alt={item.productTitle} size="small" />}
                  >
                    <VerticalStack gap="2">
                      <HorizontalStack align="space-between" blockAlign="start" gap="4" wrap={false}>
                        <VerticalStack gap="0">
                          <Text as="span" variant="bodyMd" fontWeight="semibold">
                            {item.productTitle}
                          </Text>
                          <Text as="span" variant="bodySm" color="subdued">
                            {item.price != null ? formatMoney(item.price) : "Price unavailable"}
                          </Text>
                        </VerticalStack>
                        <Button plain destructive onClick={() => removeProduct(item.productGid)}>
                          Remove
                        </Button>
                      </HorizontalStack>
                      <TextField
                        label={`Why ${item.productTitle || "this product"} fits`}
                        labelHidden
                        autoComplete="off"
                        value={item.fitNote}
                        onChange={(value) => updateFitNote(item.productGid, value)}
                        placeholder='Why this fits: e.g. "Runs Revit and SketchUp smoothly"'
                      />
                    </VerticalStack>
                  </ResourceItem>
                )}
              />
            )}
          </Card>
        </Layout.Section>
      </Layout>

      {isEdit && (
        <Modal
          open={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          title={`Delete ${form.name || "this persona"}?`}
          primaryAction={{
            content: "Delete persona",
            destructive: true,
            loading: deleteMutation.isLoading,
            onAction: () => deleteMutation.mutate(),
          }}
          secondaryActions={[{ content: "Cancel", onAction: () => setDeleteModalOpen(false) }]}
        >
          <Modal.Section>
            <Text as="p" variant="bodyMd">
              This also removes {persistedProductCount} product assignment{persistedProductCount === 1 ? "" : "s"} —
              shoppers who'd have matched this persona in the quiz stop seeing it immediately. This can't be undone.
            </Text>
          </Modal.Section>
        </Modal>
      )}
    </Page>
  );
}

function PersonaFormSkeleton() {
  return (
    <SkeletonPage backAction>
      <TitleBar title="Persona" />
      <Layout>
        <Layout.Section>
          <Card>
            <Box padding="4">
              <VerticalStack gap="4">
                <SkeletonDisplayText size="small" />
                <SkeletonBodyText lines={5} />
              </VerticalStack>
            </Box>
          </Card>
        </Layout.Section>
        <Layout.Section>
          <Card>
            <Box padding="4">
              <HorizontalStack gap="3" blockAlign="center" wrap={false}>
                <SkeletonThumbnail size="small" />
                <SkeletonBodyText lines={2} />
              </HorizontalStack>
            </Box>
          </Card>
        </Layout.Section>
      </Layout>
    </SkeletonPage>
  );
}
