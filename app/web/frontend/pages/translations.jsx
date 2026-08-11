import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import {
  Badge,
  Banner,
  Box,
  Button,
  Card,
  HorizontalGrid,
  HorizontalStack,
  Modal,
  Page,
  Select,
  SkeletonBodyText,
  Text,
  TextField,
  Thumbnail,
  VerticalStack,
} from "@shopify/polaris";
import { DeleteMinor, ImageMajor, PlusMinor } from "@shopify/polaris-icons";
import { api, ApiError } from "../utils/api";
import { formatAbsoluteTime } from "../utils/format";

/** design §4's plain-English tone, matching spec-translation.liquid's rendered example exactly for RAM. */
const GHOST_EXAMPLES = {
  RAM: { technical: "16GB DDR5", plain: "Keeps 30+ tabs and big design files open without slowing down" },
  Processor: { technical: "Intel Core i7-13700H", plain: "Handles everyday multitasking and heavier apps without lag" },
  Graphics: { technical: "NVIDIA RTX 4060 8GB", plain: "Runs Revit, SketchUp, and games smoothly" },
  Storage: { technical: "1TB NVMe SSD", plain: "Boots in seconds, with room for thousands of photos or projects" },
  Display: { technical: '15.6" QHD 165Hz', plain: "Sharp, smooth visuals for design work and gaming" },
  Battery: { technical: "70Wh, up to 10 hours", plain: "Lasts a full day of classes or meetings without a charger" },
  Weight: { technical: "2.1 kg / 4.6 lb", plain: "Light enough to carry in a backpack all day" },
};
const COMMON_SPEC_FIELDS = Object.keys(GHOST_EXAMPLES);
const DEFAULT_GHOST = { technical: "e.g. 1TB NVMe SSD", plain: "e.g. Boots in seconds and never runs out of room" };
const CUSTOM_VALUE = "__custom__";
const SPEC_FIELD_OPTIONS = [
  { label: "Choose a spec…", value: "" },
  ...COMMON_SPEC_FIELDS.map((field) => ({ label: field, value: field })),
  { label: "Custom field…", value: CUSTOM_VALUE },
];
const GRID_COLUMNS = "1.1fr 1.3fr 1.7fr auto";

function serializeRows(rows) {
  return JSON.stringify(
    rows.map((r) => ({
      specField: r.specField.trim(),
      technicalValue: r.technicalValue.trim(),
      plainEnglish: r.plainEnglish.trim(),
    }))
  );
}

/** uid → validation message. Fully-blank scratch rows (from "Add row", never filled in) are skipped, not errors. */
function validateRows(rows) {
  const errors = {};
  const seenAt = new Map();
  for (const row of rows) {
    const spec = row.specField.trim();
    const plain = row.plainEnglish.trim();
    if (!spec && !plain) continue;
    if (!spec) {
      errors[row.uid] = "Pick or enter a spec field.";
      continue;
    }
    if (!plain) {
      errors[row.uid] = "Add the plain-English version.";
      continue;
    }
    const key = spec.toLowerCase();
    if (seenAt.has(key)) {
      errors[row.uid] = "Already used above — merge or rename.";
      errors[seenAt.get(key)] = errors[seenAt.get(key)] ?? "Already used above — merge or rename.";
    } else {
      seenAt.set(key, row.uid);
    }
  }
  return errors;
}

/**
 * Spec translator (task9.md 9.2) — the bridge between the two deliverables:
 * merchant picks a product and writes plain-English spec translations here,
 * `PUT /api/products/:gid/translations` upserts them and syncs the
 * `clearspec.spec_translations` metafield, and the theme's
 * `spec-translation.liquid` section (product page: "What this means for
 * you") renders exactly this JSON on the next storefront load.
 */
export default function Translations() {
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const queryClient = useQueryClient();
  const uidCounter = useRef(0);
  const hydrated = useRef(false);

  const [product, setProduct] = useState(null);
  const [rows, setRows] = useState([]);
  const [initialSnapshot, setInitialSnapshot] = useState("[]");
  const [attemptedSave, setAttemptedSave] = useState(false);
  const [discardModalOpen, setDiscardModalOpen] = useState(false);

  const translationsQuery = useQuery(
    ["translations", product?.gid],
    () => api.get(`/api/products/${encodeURIComponent(product.gid)}/translations`),
    { enabled: Boolean(product), refetchOnWindowFocus: false }
  );

  function blankRow() {
    return { uid: `new-${uidCounter.current++}`, specField: "", technicalValue: "", plainEnglish: "", syncedAt: null };
  }

  useEffect(() => {
    if (product && translationsQuery.data && !hydrated.current) {
      const nextRows =
        translationsQuery.data.length > 0
          ? translationsQuery.data.map((row) => ({
              uid: `saved-${row.id}`,
              specField: row.specField,
              technicalValue: row.technicalValue ?? "",
              plainEnglish: row.plainEnglish ?? "",
              syncedAt: row.syncedAt,
            }))
          : [blankRow()];
      setRows(nextRows);
      setInitialSnapshot(serializeRows(nextRows));
      hydrated.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, translationsQuery.data]);

  const dirty = serializeRows(rows) !== initialSnapshot;
  const rowErrors = useMemo(() => (attemptedSave ? validateRows(rows) : {}), [attemptedSave, rows]);
  const latestSyncedAt = rows.length > 0 ? rows[0].syncedAt : null;

  const saveMutation = useMutation(
    () => {
      const payload = rows
        .filter((r) => r.specField.trim() || r.plainEnglish.trim())
        .map((r) => ({
          specField: r.specField.trim(),
          technicalValue: r.technicalValue.trim(),
          plainEnglish: r.plainEnglish.trim(),
        }));
      return api.put(`/api/products/${encodeURIComponent(product.gid)}/translations`, payload);
    },
    {
      onSuccess: (savedRows) => {
        const nextRows =
          savedRows.length > 0
            ? savedRows.map((row) => ({
                uid: `saved-${row.id}`,
                specField: row.specField,
                technicalValue: row.technicalValue ?? "",
                plainEnglish: row.plainEnglish ?? "",
                syncedAt: row.syncedAt,
              }))
            : [blankRow()];
        setRows(nextRows);
        setInitialSnapshot(serializeRows(nextRows));
        setAttemptedSave(false);
        queryClient.invalidateQueries(["dashboard"]);
        shopify.toast.show("Translations saved and synced to the storefront.");
      },
    }
  );

  function handleSave() {
    setAttemptedSave(true);
    if (Object.keys(validateRows(rows)).length > 0) return;
    saveMutation.mutate();
  }

  function updateRow(uid, patch) {
    setRows((prev) => prev.map((row) => (row.uid === uid ? { ...row, ...patch } : row)));
  }

  function removeRow(uid) {
    setRows((prev) => {
      const next = prev.filter((row) => row.uid !== uid);
      return next.length > 0 ? next : [blankRow()];
    });
  }

  function addRow() {
    setRows((prev) => [...prev, blankRow()]);
  }

  async function handlePickProduct() {
    const selection = await shopify.resourcePicker({ type: "product", action: "select", multiple: false });
    if (!selection || selection.length === 0) return;
    const picked = selection[0];
    hydrated.current = false;
    setAttemptedSave(false);
    setProduct({ gid: picked.id, title: picked.title, thumbnail: picked.images?.[0]?.originalSrc ?? null });
  }

  function resetToProductPicker() {
    hydrated.current = false;
    setAttemptedSave(false);
    setProduct(null);
    setRows([]);
    setInitialSnapshot("[]");
    saveMutation.reset();
  }

  function handleChangeProduct() {
    if (dirty) {
      setDiscardModalOpen(true);
      return;
    }
    resetToProductPicker();
  }

  const saveErrorMessage = saveMutation.isError
    ? saveMutation.error instanceof ApiError
      ? saveMutation.error.message
      : "Something went wrong. Please try again."
    : null;
  const syncFailed = saveMutation.isError && saveMutation.error instanceof ApiError && saveMutation.error.status === 502;

  return (
    <Page backAction={{ content: "Dashboard", onAction: () => navigate("/") }} fullWidth={Boolean(product)}>
      <TitleBar title="Spec Translator" />
      <VerticalStack gap="4">
        {!product ? (
          <Card>
            <Box padding="8">
              <VerticalStack gap="4" inlineAlign="center">
                <Text as="h2" variant="headingMd" alignment="center">
                  Pick a product to translate its specs
                </Text>
                <Text as="p" variant="bodyMd" color="subdued" alignment="center">
                  Write the plain-English version of each spec side by side with the technical value — it syncs
                  straight to that product's "What this means for you" section on the storefront.
                </Text>
                <Button primary onClick={handlePickProduct}>
                  Select a product
                </Button>
              </VerticalStack>
            </Box>
          </Card>
        ) : (
          <>
            <Card>
              <Box padding="4">
                <HorizontalStack align="space-between" blockAlign="center" gap="4" wrap={false}>
                  <HorizontalStack gap="3" blockAlign="center" wrap={false}>
                    <Thumbnail source={product.thumbnail || ImageMajor} alt={product.title} size="small" />
                    <Text as="h2" variant="headingMd">
                      {product.title}
                    </Text>
                  </HorizontalStack>
                  <Button plain onClick={handleChangeProduct}>
                    Change product
                  </Button>
                </HorizontalStack>
              </Box>
            </Card>

            {saveErrorMessage && (
              <Banner
                status={syncFailed ? "warning" : "critical"}
                title={syncFailed ? "Saved, but syncing to the storefront failed" : "Couldn't save translations"}
                action={{ content: "Retry", onAction: () => saveMutation.mutate(), loading: saveMutation.isLoading }}
                onDismiss={() => saveMutation.reset()}
              >
                <p>{saveErrorMessage}</p>
              </Banner>
            )}

            <Card>
              <Box padding="4" paddingBlockEnd="3">
                <HorizontalStack align="space-between" blockAlign="center" gap="4">
                  <Text as="h2" variant="headingMd">
                    Spec translations
                  </Text>
                  <HorizontalStack gap="3" blockAlign="center">
                    {latestSyncedAt ? (
                      <Badge status="success">{`Synced to storefront ✓ ${formatAbsoluteTime(latestSyncedAt)}`}</Badge>
                    ) : (
                      <Badge>Not synced yet</Badge>
                    )}
                    <Button primary onClick={handleSave} loading={saveMutation.isLoading}>
                      Save
                    </Button>
                  </HorizontalStack>
                </HorizontalStack>
              </Box>

              {translationsQuery.isLoading ? (
                <Box padding="4">
                  <SkeletonBodyText lines={4} />
                </Box>
              ) : translationsQuery.isError ? (
                <Box padding="4" paddingBlockStart="0">
                  <Banner
                    status="critical"
                    title="Couldn't load translations for this product"
                    action={{ content: "Try again", onAction: () => translationsQuery.refetch() }}
                  >
                    <p>
                      {translationsQuery.error instanceof ApiError
                        ? translationsQuery.error.message
                        : "Something went wrong. Please try again."}
                    </p>
                  </Banner>
                </Box>
              ) : (
                <Box padding="4" paddingBlockStart="0">
                  <VerticalStack gap="4">
                    <div className="cs-translation-head">
                      <HorizontalGrid columns={GRID_COLUMNS} gap="4">
                        <Text as="span" variant="bodySm" fontWeight="semibold" color="subdued">
                          Spec
                        </Text>
                        <Text as="span" variant="bodySm" fontWeight="semibold" color="subdued">
                          Technical value
                        </Text>
                        <Text as="span" variant="bodySm" fontWeight="semibold" color="subdued">
                          Plain English
                        </Text>
                        <span />
                      </HorizontalGrid>
                    </div>

                    {rows.map((row) => (
                      <TranslationRow
                        key={row.uid}
                        row={row}
                        error={rowErrors[row.uid]}
                        onChange={(patch) => updateRow(row.uid, patch)}
                        onRemove={() => removeRow(row.uid)}
                      />
                    ))}

                    <Box>
                      <Button icon={PlusMinor} onClick={addRow}>
                        Add row
                      </Button>
                    </Box>
                  </VerticalStack>
                </Box>
              )}
            </Card>

            <Modal
              open={discardModalOpen}
              onClose={() => setDiscardModalOpen(false)}
              title="Discard unsaved translations?"
              primaryAction={{
                content: "Discard changes",
                destructive: true,
                onAction: () => {
                  setDiscardModalOpen(false);
                  resetToProductPicker();
                },
              }}
              secondaryActions={[{ content: "Keep editing", onAction: () => setDiscardModalOpen(false) }]}
            >
              <Modal.Section>
                <Text as="p" variant="bodyMd">
                  Switching products now loses the changes you've made to {product.title}'s spec translations —
                  they haven't been saved.
                </Text>
              </Modal.Section>
            </Modal>
          </>
        )}
      </VerticalStack>
    </Page>
  );
}

function TranslationRow({ row, error, onChange, onRemove }) {
  const isCustom = row.specField !== "" && !COMMON_SPEC_FIELDS.includes(row.specField);
  const selectValue = row.specField === "" ? "" : isCustom ? CUSTOM_VALUE : row.specField;
  const ghost = GHOST_EXAMPLES[row.specField] ?? DEFAULT_GHOST;
  const specError = error === "Pick or enter a spec field." || error?.startsWith("Already used") ? error : undefined;
  const plainError = error === "Add the plain-English version." ? error : undefined;

  return (
    <div className="cs-translation-row">
      <HorizontalGrid columns={GRID_COLUMNS} gap="4" alignItems="start">
        <VerticalStack gap="2">
          <Select
            label="Spec field"
            labelHidden
            options={SPEC_FIELD_OPTIONS}
            value={selectValue}
            error={specError && !isCustom ? specError : undefined}
            onChange={(value) => onChange({ specField: value === CUSTOM_VALUE ? "" : value })}
          />
          {isCustom && (
            <TextField
              label="Custom spec name"
              labelHidden
              autoComplete="off"
              value={row.specField}
              onChange={(value) => onChange({ specField: value })}
              placeholder="e.g. Ports"
              error={specError}
            />
          )}
        </VerticalStack>
        <TextField
          label="Technical value"
          labelHidden
          autoComplete="off"
          value={row.technicalValue}
          onChange={(value) => onChange({ technicalValue: value })}
          placeholder={ghost.technical}
        />
        <TextField
          label="Plain English"
          labelHidden
          autoComplete="off"
          multiline={2}
          value={row.plainEnglish}
          onChange={(value) => onChange({ plainEnglish: value })}
          placeholder={ghost.plain}
          error={plainError}
        />
        <Button icon={DeleteMinor} accessibilityLabel="Remove row" onClick={onRemove} />
      </HorizontalGrid>
    </div>
  );
}
