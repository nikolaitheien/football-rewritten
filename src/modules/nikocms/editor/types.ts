export type SaveStatusKind = "loading" | "saved" | "dirty" | "saving" | "error";

export interface SaveStatus {
  kind: SaveStatusKind;
  message: string;
  /** True once a draft save has succeeded but the current page render still reflects the pre-edit content. */
  canUpdatePreview: boolean;
}
