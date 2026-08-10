import { useState } from "react";
import { Page, Layout, Modal, Text, SkeletonBodyText, Card } from "@shopify/polaris";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { useNavigate, useParams } from "react-router-dom";
import { RuleForm } from "../../components/RuleForm";
import { apiFetch } from "../../utils/api";

export default function EditRule() {
  const { id } = useParams();
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const { data: rule, isLoading } = useQuery({
    queryKey: ["rules", id],
    queryFn: () => apiFetch(`/api/rules/${id}`),
    refetchOnWindowFocus: false,
  });

  const { mutateAsync: saveRule, isLoading: isSaving } = useMutation({
    mutationFn: (values) => apiFetch(`/api/rules/${id}`, { method: "PUT", body: JSON.stringify(values) }),
    onSuccess: () => {
      queryClient.invalidateQueries(["rules"]);
      queryClient.invalidateQueries(["dashboard"]);
      shopify.toast.show("Rule updated");
      navigate("/rules");
    },
    onError: (error) => {
      setServerError(error.message);
      shopify.toast.show(error.message, { isError: true });
    },
  });

  const { mutateAsync: removeRule, isLoading: isDeleting } = useMutation({
    mutationFn: () => apiFetch(`/api/rules/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries(["rules"]);
      queryClient.invalidateQueries(["dashboard"]);
      shopify.toast.show("Rule deleted");
      navigate("/rules");
    },
    onError: (error) => shopify.toast.show(error.message, { isError: true }),
  });

  return (
    <Page narrowWidth>
      <TitleBar title="Edit rule" />
      <Layout>
        <Layout.Section>
          {isLoading || !rule ? (
            <Card sectioned>
              <SkeletonBodyText lines={6} />
            </Card>
          ) : (
            <RuleForm
              initialValues={rule}
              onSubmit={saveRule}
              onDelete={() => setDeleteModalOpen(true)}
              submitLabel="Save changes"
              isSaving={isSaving}
              isDeleting={isDeleting}
              serverError={serverError}
            />
          )}
        </Layout.Section>
      </Layout>

      {/* Destructive-action confirmation, per docs/specs/rule-create-edit-form.md */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete this rule?"
        primaryAction={{
          content: "Delete",
          destructive: true,
          loading: isDeleting,
          onAction: async () => {
            await removeRule();
            setDeleteModalOpen(false);
          },
        }}
        secondaryActions={[{ content: "Cancel", onAction: () => setDeleteModalOpen(false) }]}
        sectioned
      >
        <Text as="p">
          {rule ? `"${rule.useCaseLabel}" ` : "This rule "}
          will stop being recommended to customers immediately. This can't be undone.
        </Text>
      </Modal>
    </Page>
  );
}
