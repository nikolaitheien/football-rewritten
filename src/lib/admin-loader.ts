/**
 * Project-specific glue: wires this project's concrete schema (src/schemas/cms.ts)
 * into nikocms's generic admin shell. nikocms itself never references
 * football-rewritten's collections directly — this is the one file that does.
 */
import { mountAdminShell } from "../modules/nikocms/editor/mount";
import { cmsSchema } from "../schemas/cms";

const container = document.querySelector<HTMLElement>("[data-admin-shell]");

if (container?.dataset.adminAuthenticated === "true") {
  mountAdminShell(container, {
    initiallyAuthenticated: true,
    schema: cmsSchema,
  });
}
