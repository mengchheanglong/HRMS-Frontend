import { Component, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { LucideBriefcaseBusiness, LucideCalendarClock, LucideDynamicIcon, LucideFileText, LucidePencil, LucidePlus, LucideUserPlus } from "@lucide/angular";
import { deptName, OrgData } from "@/data/org";
import { formatDate, fullName } from "@/lib/format";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { applicantStore, jobStore, STAGES, stageLabel, type Applicant, type Interview, type JobOpening, type Stage } from "@/mocks/talent";
import { Guarded } from "@/shell/guard";
import { EmployeeAvatar } from "@/ui/avatar";
import { DemoTag, RequestStatus, StatusBadge, type Tone } from "@/ui/badges";
import { Btn } from "@/ui/button";
import { DetailSheet, ReasonDialog } from "@/ui/dialog";
import { DetailItem, DetailList, Timeline, type TimelineItem } from "@/ui/detail-list";
import { HrInput, HrNativeSelect, HrSelect, HrTextarea } from "@/ui/form-controls";
import { PageHeader } from "@/ui/layout-blocks";
import { TabPanel, Tabs } from "@/ui/tabs";
import { ToastService } from "@/ui/toast";
import { ApplicantDialog, ConvertDialog, JobDialog } from "./recruitment-dialogs";
import { TalentActions } from "./talent-actions";
import { NEXT_STAGE, type Errors } from "./talent-rules";
import { run } from "./talent-shared";

const BOARD: Stage[] = ["applied", "shortlisted", "interview", "offer", "hired"];
const OUTCOME: Record<Interview["outcome"], { tone: Tone; label: string }> = {
  pending: { tone: "pending", label: "Outcome pending" },
  passed: { tone: "success", label: "Passed" },
  not_passed: { tone: "error", label: "Not passed" },
};

/** Job openings, applicant pipeline, interviews and hire conversion (REC-01..05). */
@Component({
  selector: "hr-recruitment-page",
  imports: [
    Guarded,
    PageHeader,
    DemoTag,
    Btn,
    Tabs,
    TabPanel,
    HrSelect,
    HrInput,
    HrNativeSelect,
    HrTextarea,
    FormsModule,
    EmployeeAvatar,
    RequestStatus,
    StatusBadge,
    DetailSheet,
    DetailList,
    DetailItem,
    Timeline,
    ReasonDialog,
    JobDialog,
    ApplicantDialog,
    ConvertDialog,
    RouterLink,
    LucideDynamicIcon,
  ],
  templateUrl: "./recruitment-page.html",
})
export class RecruitmentPage {
  private readonly org = inject(OrgData);
  protected readonly actions = inject(TalentActions);
  private readonly toast = inject(ToastService);
  protected readonly icons = { Plus: LucidePlus, Job: LucideBriefcaseBusiness, Person: LucideUserPlus, File: LucideFileText, Pencil: LucidePencil, Calendar: LucideCalendarClock };
  protected readonly deptName = deptName;
  protected readonly formatDate = formatDate;
  protected readonly fullName = fullName;
  protected readonly stageLabel = stageLabel;
  protected readonly outcome = OUTCOME;
  protected readonly board = BOARD;
  protected readonly stages = STAGES;

  protected readonly tab = signal("pipeline");
  protected readonly tabs = computed(() => [
    { value: "pipeline", label: "Applicants", count: applicantStore.state().filter((a) => a.stage !== "hired" && a.stage !== "rejected" && this.jobOf(a.jobId)?.status !== "closed").length },
    { value: "jobs", label: "Job openings", count: jobStore.state().filter((j) => j.status === "published").length },
  ]);

  // ----- Pipeline ---------------------------------------------------------------
  protected readonly jobFilter = signal("open");
  protected readonly showRejected = signal(false);
  protected readonly jobOptions = computed(() => [
    { value: "open", label: "All published jobs" },
    ...jobStore.state().map((j) => ({ value: j.id, label: `${j.title}${j.status === "published" ? "" : ` (${j.status})`}` })),
  ]);
  protected readonly pipeline = computed(() => {
    const f = this.jobFilter();
    return applicantStore.state().filter((a) => (f === "open" ? this.jobOf(a.jobId)?.status === "published" : a.jobId === f));
  });
  protected readonly columns = computed(() => BOARD.map((stage) => ({ stage, items: this.pipeline().filter((a) => a.stage === stage).sort((a, b) => a.appliedDate.localeCompare(b.appliedDate)) })));
  protected readonly rejected = computed(() => this.pipeline().filter((a) => a.stage === "rejected"));

  protected jobOf(id: string) {
    return jobStore.state().find((j) => j.id === id);
  }
  protected applicantsFor(jobId: string) {
    const list = applicantStore.state().filter((a) => a.jobId === jobId);
    return { total: list.length, active: list.filter((a) => a.stage !== "hired" && a.stage !== "rejected").length };
  }

  // ----- Applicant detail -------------------------------------------------------
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => applicantStore.state().find((a) => a.id === this.selectedId()) ?? null);
  protected readonly rejecting = signal(false);
  protected readonly converting = signal<Applicant | null>(null);
  protected nextStage(a: Applicant) {
    return NEXT_STAGE[a.stage];
  }
  protected history(a: Applicant): TimelineItem[] {
    return [...a.history].reverse().map((h, i) => ({ key: `${h.stage}-${i}`, date: h.date, title: stageLabel[h.stage], detail: [h.by, h.note].filter(Boolean).join(" · "), current: i === 0 }));
  }
  protected advance(a: Applicant) {
    const to = NEXT_STAGE[a.stage];
    if (to) run(this.toast, () => this.actions.moveApplicant(a.id, to, ""), { success: `Moved to ${stageLabel[to]}` });
  }
  protected reject(reason: string) {
    const a = this.selected();
    if (a && run(this.toast, () => this.actions.moveApplicant(a.id, "rejected", reason), { success: "Applicant rejected", description: "The stage history keeps the reason." })) this.rejecting.set(false);
  }
  protected cvNotice() {
    this.toast.error("File download is not connected in the prototype.");
  }

  // Interview scheduling (inline form in the sheet)
  protected readonly ivDate = signal("2026-12-28");
  protected readonly ivTime = signal("10:00");
  protected readonly ivPanel = signal("Head of Department, HR Officer");
  protected readonly ivErrors = signal<Errors>({});
  protected schedule(a: Applicant) {
    this.ivErrors.set({});
    run(this.toast, () => this.actions.scheduleInterview(a.id, { date: this.ivDate(), time: this.ivTime(), panel: this.ivPanel() }), { success: "Interview scheduled", onErrors: (e) => this.ivErrors.set(e) });
  }
  // Outcome per interview
  protected readonly outcomeFor = signal<number | null>(null);
  protected readonly outcomeValue = signal<Interview["outcome"]>("passed");
  protected readonly outcomeNotes = signal("");
  protected openOutcome(index: number) {
    this.outcomeFor.set(index);
    this.outcomeValue.set("passed");
    this.outcomeNotes.set("");
  }
  protected saveOutcome(a: Applicant) {
    const index = this.outcomeFor();
    if (index === null) return;
    if (run(this.toast, () => this.actions.recordInterview(a.id, index, this.outcomeValue(), this.outcomeNotes()), { success: "Interview outcome saved" })) this.outcomeFor.set(null);
  }

  // ----- Jobs ---------------------------------------------------------------------
  protected readonly jobDialog = signal<{ job?: JobOpening } | null>(null);
  protected readonly addingApplicant = signal(false);
  protected readonly jobs = computed(() => [...jobStore.state()].sort((a, b) => ["published", "draft", "closed"].indexOf(a.status) - ["published", "draft", "closed"].indexOf(b.status) || b.openedDate.localeCompare(a.openedDate)));
  protected setStatus(j: JobOpening, status: JobOpening["status"]) {
    run(this.toast, () => this.actions.setJobStatus(j.id, status), {
      success: status === "published" ? `${j.title} published` : `${j.title} closed`,
      description: status === "published" ? "It would appear on the public careers page (not built in the prototype)." : "No new applications are accepted.",
    });
  }
  protected readonly today = DEMO_TODAY;
  protected readonly hasPublished = computed(() => jobStore.state().some((j) => j.status === "published"));
  protected readonly defaultJob = computed(() => (this.jobFilter() === "open" ? null : this.jobFilter()));
  protected readonly orgName = computed(() => this.org.settings().shortName);
}
