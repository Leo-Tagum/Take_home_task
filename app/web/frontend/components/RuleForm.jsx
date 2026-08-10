import { useState } from "react";
import {
  Card,
  FormLayout,
  TextField,
  Select,
  Checkbox,
  Button,
  Stack,
  Text,
} from "@shopify/polaris";

const TRACK_OPTIONS = [
  { value: "creative", label: "Creative" },
  { value: "engineering", label: "Engineering" },
  { value: "gaming", label: "Gaming" },
  { value: "business", label: "Business" },
  { value: "general", label: "General" },
];

const SPEC_TIER_OPTIONS = [
  { value: "starter", label: "Starter" },
  { value: "balanced", label: "Balanced" },
  { value: "performance", label: "Performance" },
  { value: "pro", label: "Pro" },
];

const EMPTY_SPEC_SUMMARY = { cpu: "", gpu: "", ram: "", storage: "" };

function emptyForm(defaults = {}) {
  return {
    useCaseSlug: "",
    useCaseLabel: "",
    track: "general",
    specTier: "starter",
    reasonPlain: "",
    specSummary: { ...EMPTY_SPEC_SUMMARY },
    productTag: "",
    softwareRecommendations: [{ name: "", why: "" }],
    isActive: true,
    ...defaults,
  };
}

/** Shared create/edit form for a rule. Used by pages/rules/new.jsx and pages/rules/[id].jsx. */
export function RuleForm({ initialValues, onSubmit, onDelete, submitLabel, isSaving, isDeleting }) {
  const [form, setForm] = useState(() => emptyForm(initialValues));

  const setField = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));
  const setSpecField = (field) => (value) =>
    setForm((f) => ({ ...f, specSummary: { ...f.specSummary, [field]: value } }));

  const setSoftware = (index, field) => (value) =>
    setForm((f) => ({
      ...f,
      softwareRecommendations: f.softwareRecommendations.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      ),
    }));

  const addSoftwareRow = () =>
    setForm((f) => ({
      ...f,
      softwareRecommendations: [...f.softwareRecommendations, { name: "", why: "" }],
    }));

  const removeSoftwareRow = (index) =>
    setForm((f) => ({
      ...f,
      softwareRecommendations: f.softwareRecommendations.filter((_, i) => i !== index),
    }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      softwareRecommendations: form.softwareRecommendations.filter((row) => row.name.trim()),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <Stack vertical spacing="loose">
        <Card sectioned title="Use case">
          <FormLayout>
            <FormLayout.Group>
              <TextField
                label="Use case slug"
                helpText="Matches what the storefront quiz sends, e.g. architecture-student"
                value={form.useCaseSlug}
                onChange={setField("useCaseSlug")}
                requiredIndicator
                autoComplete="off"
              />
              <TextField
                label="Use case label"
                helpText="Shown to the merchant and, indirectly, the customer"
                value={form.useCaseLabel}
                onChange={setField("useCaseLabel")}
                requiredIndicator
                autoComplete="off"
              />
            </FormLayout.Group>
            <FormLayout.Group>
              <Select label="Track" options={TRACK_OPTIONS} value={form.track} onChange={setField("track")} />
              <Select
                label="Recommended spec tier"
                options={SPEC_TIER_OPTIONS}
                value={form.specTier}
                onChange={setField("specTier")}
              />
            </FormLayout.Group>
            <TextField
              label="Product tag"
              helpText="Tag used to filter the matching collection, e.g. tier-performance"
              value={form.productTag}
              onChange={setField("productTag")}
              requiredIndicator
              autoComplete="off"
            />
            <Checkbox label="Active (shown to customers)" checked={form.isActive} onChange={setField("isActive")} />
          </FormLayout>
        </Card>

        <Card sectioned title="Customer-facing copy">
          <FormLayout>
            <TextField
              label="Plain-language reason"
              helpText='Shown first, e.g. "Handles Revit and Twinmotion comfortably."'
              value={form.reasonPlain}
              onChange={setField("reasonPlain")}
              multiline={2}
              requiredIndicator
              autoComplete="off"
            />
            <FormLayout.Group>
              <TextField label="CPU (plain language)" value={form.specSummary.cpu} onChange={setSpecField("cpu")} autoComplete="off" />
              <TextField label="GPU (plain language)" value={form.specSummary.gpu} onChange={setSpecField("gpu")} autoComplete="off" />
            </FormLayout.Group>
            <FormLayout.Group>
              <TextField label="RAM (plain language)" value={form.specSummary.ram} onChange={setSpecField("ram")} autoComplete="off" />
              <TextField label="Storage (plain language)" value={form.specSummary.storage} onChange={setSpecField("storage")} autoComplete="off" />
            </FormLayout.Group>
          </FormLayout>
        </Card>

        <Card sectioned title="Software recommendations">
          <Stack vertical spacing="tight">
            {form.softwareRecommendations.map((row, index) => (
              <FormLayout key={index}>
                <FormLayout.Group>
                  <TextField
                    label={`Software ${index + 1} name`}
                    labelHidden={index > 0}
                    value={row.name}
                    onChange={setSoftware(index, "name")}
                    autoComplete="off"
                  />
                  <TextField
                    label="Why"
                    labelHidden={index > 0}
                    value={row.why}
                    onChange={setSoftware(index, "why")}
                    autoComplete="off"
                    connectedRight={
                      form.softwareRecommendations.length > 1 ? (
                        <Button onClick={() => removeSoftwareRow(index)} plain destructive>
                          Remove
                        </Button>
                      ) : null
                    }
                  />
                </FormLayout.Group>
              </FormLayout>
            ))}
            <Button onClick={addSoftwareRow}>Add another</Button>
          </Stack>
        </Card>

        <Stack distribution="equalSpacing">
          <Stack.Item>
            {onDelete && (
              <Button destructive onClick={onDelete} loading={isDeleting}>
                Delete rule
              </Button>
            )}
          </Stack.Item>
          <Stack.Item>
            <Button primary submit loading={isSaving}>
              {submitLabel}
            </Button>
          </Stack.Item>
        </Stack>
        {form.softwareRecommendations.every((row) => !row.name.trim()) && (
          <Text as="p" color="subdued">
            At least one software recommendation is a good idea — customers see this as real screen space, not a footnote.
          </Text>
        )}
      </Stack>
    </form>
  );
}
