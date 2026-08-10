import { useState } from "react";
import { Page, Layout } from "@shopify/polaris";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { RuleForm } from "../../components/RuleForm";
import { apiFetch } from "../../utils/api";

export default function NewRule() {
  const navigate = useNavigate();
  const shopify = useAppBridge();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState("");

  const { mutateAsync, isLoading } = useMutation({
    mutationFn: (values) => apiFetch("/api/rules", { method: "POST", body: JSON.stringify(values) }),
    onSuccess: () => {
      queryClient.invalidateQueries(["rules"]);
      queryClient.invalidateQueries(["dashboard"]);
      shopify.toast.show("Rule created");
      navigate("/rules");
    },
    onError: (error) => {
      setServerError(error.message);
      shopify.toast.show(error.message, { isError: true });
    },
  });

  const initialValues = {
    useCaseSlug: searchParams.get("useCaseSlug") || "",
    useCaseLabel: searchParams.get("useCaseLabel") || "",
  };

  return (
    <Page narrowWidth>
      <TitleBar title="Create rule" />
      <Layout>
        <Layout.Section>
          <RuleForm
            initialValues={initialValues}
            onSubmit={mutateAsync}
            submitLabel="Create rule"
            isSaving={isLoading}
            serverError={serverError}
          />
        </Layout.Section>
      </Layout>
    </Page>
  );
}
