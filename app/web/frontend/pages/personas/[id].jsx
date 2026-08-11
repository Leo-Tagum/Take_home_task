import { useParams } from "react-router-dom";
import { PersonaForm } from "../../components/PersonaForm";

/**
 * Persona editor — deep-link target for the dashboard's "Fix →" alert
 * actions and "Edit persona" card links (task8.md 8.2), and the full
 * create/update workflow (task9.md 9.1): renaming, budget editing, the
 * ResourcePicker product-assignment UI, fit notes, delete with cascade
 * warning.
 */
export default function PersonaEditor() {
  const { id } = useParams();
  return <PersonaForm mode="edit" id={id} />;
}
