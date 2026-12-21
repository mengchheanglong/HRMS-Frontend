import { Component, computed, inject, input, output, signal } from "@angular/core";
import { LucideDynamicIcon, LucideFileCheck2, LucideFileText } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { PeopleData } from "@/data/people";
import { formatDate } from "@/lib/format";
import { DemoSession } from "@/lib/session";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { documentRequestStore, type DocumentRequest } from "@/mocks/people-ops";
import { updateById } from "@/mocks/store";
import { Guarded } from "@/shell/guard";
import { PersonCell } from "@/ui/avatar";
import { DemoTag, RequestStatus } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { FormDialog, ReasonDialog } from "@/ui/dialog";
import { HrSelect } from "@/ui/form-controls";
import { FormField } from "@/ui/form-field";
import { EmptyState, PageHeader } from "@/ui/layout-blocks";
import { ToastService } from "@/ui/toast";
import { Toolbar } from "@/ui/toolbar";

/** Attach the prepared PDF. Only file metadata is kept in the prototype. */
@Component({
  selector: "hr-fulfil-dialog",
  imports: [FormDialog, FormField],
  template: `
    <hr-form-dialog
      [title]="'Fulfil · ' + request().type"
      description="The file is checked here for type and size. The prototype keeps only its name; nothing is uploaded."
      submitLabel="Mark as fulfilled"
      (submitted)="submit()"
      (closed)="closed.emit()"
    >
      <hr-field class="sm:col-span-2" fieldId="dr-file" label="Document (PDF)" [required]="true" [error]="error()" [hint]="'PDF up to ' + maxMb() + ' MB (proposed limit)'">
        <input
          id="dr-file"
          type="file"
          accept="application/pdf"
          (change)="pick($event)"
          class="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-muted"
        />
      </hr-field>
    </hr-form-dialog>
  `,
})
export class FulfilDialog {
  readonly request = input.required<DocumentRequest>();
  readonly closed = output<void>();
  private readonly session = inject(DemoSession);
  private readonly toast = inject(ToastService);
  private readonly org = inject(OrgData);
  protected readonly maxMb = computed(() => this.org.settings().documentMaxMb);
  private file: File | null = null;
  protected readonly error = signal<string | null>(null);

  protected pick(e: Event) {
    this.file = (e.target as HTMLInputElement).files?.[0] ?? null;
    this.error.set(null);
  }

  protected submit() {
    const f = this.file;
    if (!f) return this.error.set("Attach the prepared document");
    if (f.type !== "application/pdf") return this.error.set("Attach a PDF file");
    if (f.size > this.maxMb() * 1024 * 1024) return this.error.set(`The file must be ${this.maxMb()} MB or smaller`);
    updateById(documentRequestStore, this.request().id, { status: "fulfilled", fulfilment: { date: DEMO_TODAY, by: this.session.person().id, fileName: f.name } });
    this.toast.success("Request fulfilled", { description: "In the full system the employee is notified and can download the file." });
    this.closed.emit();
  }
}

/** HR side of staff document requests (SELF-05): approve, reject, fulfil. */
@Component({
  selector: "hr-document-requests-page",
  imports: [Guarded, PageHeader, DemoTag, Toolbar, HrSelect, EmptyState, PersonCell, RequestStatus, Btn, ReasonDialog, FulfilDialog, LucideDynamicIcon],
  template: `
    <hr-guarded path="/people/document-requests" title="Document requests">
      <hr-page-header title="Document requests" [breadcrumbs]="[{ label: 'People' }, { label: 'Document requests' }]">
        <ng-container description><span>Letters and copies requested by staff. Fulfilled files are shared only with the requester.</span><hr-demo-tag /></ng-container>
      </hr-page-header>
      <section class="card">
        <hr-toolbar><hr-select class="sm:w-48" label="Status" [options]="statusOptions" [(value)]="status" /></hr-toolbar>
        @if (rows().length === 0) {
          <hr-empty title="Nothing needs action" description="New requests from staff will appear here." />
        } @else {
          <div class="tbl-wrap">
            <table class="tbl min-w-[900px]">
              <caption class="sr-only">Document requests</caption>
              <thead>
                <tr>
                  <th scope="col">Employee</th>
                  <th scope="col">Document</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span class="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                @for (r of rows(); track r.id) {
                  @let p = person(r.employeeId);
                  <tr>
                    <td><hr-person [employee]="p" [sub]="p ? deptName(p.departmentId) : ''" /></td>
                    <td>
                      <p class="font-medium">{{ r.type }}</p>
                      <p class="text-xs text-muted-foreground">{{ r.reason }}</p>
                    </td>
                    <td>{{ formatDate(r.submittedDate) }}</td>
                    <td>
                      <hr-request-status [status]="r.status" [label]="r.status === 'approved' ? 'Approved · to fulfil' : undefined" />
                      @if (r.decision?.reason) {
                        <p class="mt-1 text-xs text-muted-foreground">{{ r.decision?.reason }}</p>
                      }
                      @if (r.fulfilment; as f) {
                        <p class="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><svg [lucideIcon]="icons.File" class="size-3"></svg> {{ f.fileName }}</p>
                      }
                    </td>
                    <td class="text-right">
                      @if (r.employeeId === me() && (r.status === "pending" || r.status === "approved")) {
                        <span class="text-xs text-muted-foreground">Your own request</span>
                      } @else if (r.status === "pending") {
                        <div class="flex justify-end gap-1">
                          <button hrBtn variant="ghost" size="sm" (click)="rejecting.set(r)">Reject</button>
                          <button hrBtn variant="outline" size="sm" (click)="approve(r)">Approve</button>
                        </div>
                      } @else if (r.status === "approved") {
                        <button hrBtn size="sm" (click)="fulfilling.set(r)"><svg [lucideIcon]="icons.Fulfil"></svg> Fulfil</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      @if (rejecting()) {
        <hr-reason-dialog
          title="Reject document request"
          description="The employee will see this reason."
          submitLabel="Reject request"
          [destructive]="true"
          [reasonRequired]="true"
          (confirmed)="reject($event)"
          (closed)="rejecting.set(null)"
        />
      }
      @if (fulfilling(); as r) {
        <hr-fulfil-dialog [request]="r" (closed)="fulfilling.set(null)" />
      }
    </hr-guarded>
  `,
})
export class DocumentRequestsPage {
  private readonly people = inject(PeopleData);
  private readonly session = inject(DemoSession);
  private readonly toast = inject(ToastService);
  protected readonly icons = { File: LucideFileText, Fulfil: LucideFileCheck2 };
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly me = computed(() => this.session.person().id);
  protected readonly status = signal("open");
  protected readonly rejecting = signal<DocumentRequest | null>(null);
  protected readonly fulfilling = signal<DocumentRequest | null>(null);
  protected readonly statusOptions = [
    { value: "open", label: "Needs action" },
    { value: "fulfilled", label: "Fulfilled" },
    { value: "rejected", label: "Rejected" },
    { value: "all", label: "All requests" },
  ];
  protected readonly rows = computed(() => {
    const s = this.status();
    return documentRequestStore
      .state()
      .filter((r) => (s === "open" ? r.status === "pending" || r.status === "approved" : s === "all" || r.status === s))
      .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate));
  });

  protected person(id: string) {
    return this.people.lookup(id);
  }
  protected approve(r: DocumentRequest) {
    updateById(documentRequestStore, r.id, { status: "approved", decision: { by: this.me(), date: DEMO_TODAY } });
    this.toast.success("Request approved", { description: "Fulfil it when the document is ready." });
  }
  protected reject(reason: string) {
    const r = this.rejecting();
    if (!r) return;
    updateById(documentRequestStore, r.id, { status: "rejected", decision: { by: this.me(), date: DEMO_TODAY, reason } });
    this.rejecting.set(null);
    this.toast.success("Request rejected");
  }
}
