import { mountAdminShell } from "../modules/nikocms/editor/mount";
import { cmsSchema } from "../schemas/cms";

const container = document.querySelector<HTMLElement>("[data-admin-shell]");

if (container?.dataset.adminAuthenticated === "true") {
  mountAdminShell(container, {
    initiallyAuthenticated: true,
    schema: cmsSchema,
  });
}
