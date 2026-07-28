import { mount } from "svelte";
import type { SchemaDef } from "../content/models";
import AdminShell from "./components/AdminShell.svelte";

interface MountOptions {
  initiallyAuthenticated: boolean;
  schema: SchemaDef;
}

const mountedContainers = new WeakSet<HTMLElement>();

export function mountAdminShell(container: HTMLElement, options: MountOptions) {
  if (mountedContainers.has(container)) {
    return;
  }

  mountedContainers.add(container);
  mount(AdminShell, { target: container, props: options });
}
