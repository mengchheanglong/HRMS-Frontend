import { MockApiError } from "@/mocks/store";
import type { ToastService } from "@/ui/toast";
import { ValidationFailed } from "./talent-actions";
import type { Errors } from "./talent-rules";

/**
 * Runs a simulated API call. Validation errors go to `onErrors` (inline field
 * messages); other failures become a toast. Returns true on success.
 */
export function run(toast: ToastService, fn: () => void, opts: { success?: string; description?: string; onErrors?: (e: Errors) => void } = {}): boolean {
  try {
    fn();
    if (opts.success) toast.success(opts.success, opts.description ? { description: opts.description } : undefined);
    return true;
  } catch (e) {
    if (e instanceof ValidationFailed && opts.onErrors) opts.onErrors(e.errors);
    else toast.error(e instanceof MockApiError ? e.message : e instanceof ValidationFailed ? Object.values(e.errors)[0] : "Something went wrong. Try again.");
    return false;
  }
}

export const fileMeta = (f: File | null) => (f ? { name: f.name, type: f.type, size: f.size } : null);
