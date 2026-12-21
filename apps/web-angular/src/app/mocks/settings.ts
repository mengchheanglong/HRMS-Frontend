/** HR business settings (ADM-01). All values are proposed demo defaults, not KIT policy. */
import { createStore } from "./store";

export interface Holiday {
  id: string;
  date: string;
  name: string;
}

export interface HrSettings {
  orgName: string;
  shortName: string;
  timezone: string;
  workDays: number[]; // 1 = Monday … 7 = Sunday
  dayStart: string;
  dayEnd: string;
  lateGraceMinutes: number;
  contractReminderDays: number;
  documentMaxMb: number;
  holidays: Holiday[];
}

export const settingsStore = createStore<HrSettings>({
  orgName: "Kirirom Institute of Technology",
  shortName: "KIT",
  timezone: "Asia/Phnom_Penh",
  workDays: [1, 2, 3, 4, 5],
  dayStart: "08:00",
  dayEnd: "17:00",
  lateGraceMinutes: 10,
  contractReminderDays: 60,
  documentMaxMb: 5,
  // Draft calendar for review (see announcement). Confirm with HR before use.
  holidays: [
    { id: "h1", date: "2027-01-01", name: "International New Year" },
    { id: "h2", date: "2027-01-07", name: "Victory Day" },
    { id: "h3", date: "2027-03-08", name: "International Women's Day" },
    { id: "h4", date: "2027-04-14", name: "Khmer New Year (day 1)" },
    { id: "h5", date: "2027-04-15", name: "Khmer New Year (day 2)" },
    { id: "h6", date: "2027-04-16", name: "Khmer New Year (day 3)" },
  ],
});
