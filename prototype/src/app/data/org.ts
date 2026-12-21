import { Injectable } from "@angular/core";
import { departmentStore, positionStore } from "@/mocks/org";
import { settingsStore } from "@/mocks/settings";

@Injectable({ providedIn: "root" })
export class OrgData {
  readonly departments = departmentStore.state;
  readonly positions = positionStore.state;
  readonly settings = settingsStore.state;
}

/** Department name lookup (reads the current store state). */
export function deptName(id: string | undefined | null) {
  if (!id) return "";
  return departmentStore.get().find((d) => d.id === id)?.name ?? id;
}
