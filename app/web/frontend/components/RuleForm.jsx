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
  Banner,
} from "@shopify/polaris";
import { useQuery } from "react-query";
import { apiFetch } from "../utils/api";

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

/**
 * Shared create/edit form for a rule. Used by pages/rules/new.jsx and
 * pages/rules/[id].jsx. Field order and validation follow
 * docs/specs/rule-create-edit-form.md — natural fill sequence (who this is
 * for -> what's recommended -> why -> specs -> software -> publish toggle
 * last), persona picked from the same registry the quiz uses (not free
 * text, so a rule can never target a use case the quiz doesn't show), and
 * client-side hints for the three hard requirements the server enforces
 * (software count, spec completeness, duplicate active slug).
 */
export function RuleForm({ initialValues, onSubmit, onDelete, submitLabel, isSaving, isDeleting, serverError }) {
  const [form, setForm] = useState(() => emptyForm(initialValues));

  const { data: useCases, isLoading: isLoadingUseCases } = useQuery({
    queryKey: ["use-cases"],
    queryFn: () => apiFetch("/api/use-cases"),
    refetchOnWindowFocus: false,
  });

  const setField = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));
  const setSpecField = (field) => (value) =>
    setForm((f) => ({ ...f, specSummary: { ...f.specSummary, [field]: value } }));

  const setPersona = (slug) => {
    const match = useCases?.find((uc) => uc.slug === slug);
    setForm((f) => ({ ...f, useCaseSlug: slug, useCaseLabel: match?.label || f.useCaseLabel }));
  };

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

  const hasSoftware = form.softwareRecommendations.some((row) => row.name.trim());
  const missingSpecFields = Object.entries(form.specSummary).filter(([, value]) => !value.trim());
  const canSubmit = Boolean(form.useCaseSlug) && hasSoftware && missingSpecFields.length === 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      softwareRecommendations: form.softwareRecommendations.filter((row) => row.name.trim()),
    });
  };

  const personaOptions = [
    { value: "", label: isLoadingUseCases ? "Loading…" : "Select a use case", disabled: true },
    ...(useCases || []).map((uc) => ({ value: uc.slug, label: uc.label })),
  ];

  return (
    <form onSubmit={handleSubmit}>
      <Stack vertical spacing="loose">
        {serverError && (
          <Banner status="critical" title="Couldn't save">
            <Text as="p">{serverError}</Text>
          </Banner>
        )}

        <Card sectioned title="Who this is for">
          <FormLayout>
            <Select
              label="Use case"
              helpText="Picked from the same 6 personas the storefront quiz shows — keeps every rule reachable from the quiz, never orphaned by a typo."
              options={personaOptions}
              value={form.useCaseSlug}
              onChange={setPersona}
              disabled={isLoadingUseCases}
              requiredIndicator
            />
          </FormLayout>
        </Card>

        <Card sectioned title="What to recommend">
          <FormLayout>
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
          </FormLayout>
        </Card>

        <Card sectioned title="Why, in plain words">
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
          </FormLayout>
        </Card>

        <Card sectioned title="Specs, in plain words">
          <FormLayout>
            <FormLayout.Group>
              <TextField label="CPU" value={form.specSummary.cpu} onChange={setSpecField("cpu")} requiredIndicator autoComplete="off" />
              <TextField label="GPU" value={form.specSummary.gpu} onChange={setSpecField("gpu")} requiredIndicator autoComplete="off" />
            </FormLayout.Group>
            <FormLayout.Group>
              <TextField label="RAM" value={form.specSummary.ram} onChange={setSpecField("ram")} requiredIndicator autoComplete="off" />
              <TextField label="Storage" value={form.specSummary.storage} onChange={setSpecField("storage")} requiredIndicator autoComplete="off" />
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
            {!hasSoftware && (
              <Text as="p" color="critical">
                At least one software recommendation is required — hardware + software bundled is a core part of the pitch.
              </Text>
            )}
          </Stack>
        </Card>

        <Card sectioned title="Ready to publish?">
          <Checkbox
            label="Active (shown to customers)"
            checked={form.isActive}
            onChange={setField("isActive")}
            helpText="Only one active rule is allowed per use case — publishing this will be blocked if another active rule already covers it."
          />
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
            <Button primary submit loading={isSaving} disabled={!canSubmit}>
              {submitLabel}
            </Button>
          </Stack.Item>
        </Stack>
      </Stack>
    </form>
  );
}
