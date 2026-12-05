import { useTranslation } from "@/common/i18n";
import type { TaskRendererProps } from "./RendererTypes";

export function UnsupportedRenderer({ fixture }: TaskRendererProps) {
  const { t } = useTranslation();
  return (
    <div className="task-unsupported" role="status">
      <strong>{fixture.prompt}</strong>
      <p>{t("ui.sessionUnsupported")}</p>
    </div>
  );
}
