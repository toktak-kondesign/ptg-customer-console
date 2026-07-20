# Weight Monitoring Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a UI-only `/weight-monitoring` admin page showing a monthly, checkbox-selectable list of 18-column weight-check records, with a header (icon, month display/navigation, month picker, CTA buttons) and a modal to bulk-edit `NumT` and `DriverName` (typeahead) for selected records — all backed by mock data, no real API calls.

**Architecture:** A single route `src/app/(admin)/weight-monitoring/page.tsx` (client component) composed from a typed mock-data module and one modal component. Uses `antd` `Table`/`Select`/`DatePicker` (already a project dependency, used elsewhere for `Select`/`Checkbox`/`Modal`-adjacent forms) wrapped in a page-scoped `ConfigProvider` so antd matches the app's brand color and dark-mode state. Uses the project's existing `Modal` wrapper (`@/components/ui/modal`) for the edit dialog, `Badge`, `Button`, `Label`, `Input` UI primitives, and `formatNumThousand` / `formatDateTimeThai` utils — all existing, already used elsewhere in this codebase.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, antd 5.26, dayjs (+ `buddhistEra` plugin, `th` locale), sweetalert2.

## Global Constraints

- Route must live at `src/app/(admin)/weight-monitoring/page.tsx` so it inherits the existing admin `AppSidebar`/`AppHeader` layout — do not touch `src/app/(admin)/layout.tsx` or sidebar nav config (out of scope per spec).
- This phase is **UI-only with mock data** — no `callApi`/`fetch` calls. "Save" in the modal must only close the modal, clear selection, and show a success toast (`Swal.fire`), never write data anywhere.
- Reuse existing project primitives instead of inventing new ones: `@/components/ui/modal` (`Modal`), `@/components/ui/button/Button`, `@/components/form/Label`, `@/components/form/input/InputField`, `@/components/ui/badge/Badge`, `@/hooks/useModal` is NOT required (state is managed locally), `@/utils/numberUtils` (`formatNumThousand`), `@/utils/dateTimeFormatUtils` (`formatDateTimeThai`), `@/context/ThemeContext` (`useTheme`).
- Dates in mock data are Buddhist-calendar-adjacent: today in this session is 2026-07-20, so "current month" mock data must be July 2026 (`2026-07`) and must include a record dated `2026-07-20` so "today" has data.
- **No test framework exists in this repo** (`package.json` has no jest/vitest, no `ts-node`/`tsx`). `next.config.ts` sets `eslint.ignoreDuringBuilds: true` and `typescript.ignoreBuildErrors: true`, and the pre-existing codebase already fails a full `npx tsc --noEmit` with 138 unrelated errors. Therefore the verification gate for every task in this plan is: **scoped type-check** (`npx tsc --noEmit -p tsconfig.json 2>&1 | grep "weight-monitoring"` must print nothing) **+ a dev-server smoke curl** (route returns HTTP 200, no server-side crash). Full visual/interactive correctness (colors, month-picker click behavior, dark mode, responsive layout, modal flow) is **not** verifiable by an agent without a browser — the final task ends with an explicit manual QA checklist for a human (or the `run` skill, if available) to execute in a real browser before this is considered done.
- Follow existing formatting conventions already in this codebase: Buddhist year via `+ 543`, `dayjs` with `buddhistEra` + `th` locale for month names, `formatNumThousand`/`formatDateTimeThai` for numbers/dates instead of ad hoc formatting.

---

### Task 1: Types and mock data module

**Files:**
- Create: `src/app/(admin)/weight-monitoring/types.ts`
- Create: `src/app/(admin)/weight-monitoring/mockData.ts`

**Interfaces:**
- Produces: `WeightCheckRecord` interface, `WeightDriver` interface (both from `types.ts`); `MOCK_DRIVERS: WeightDriver[]` and `getRecordsByMonth(year: number, month: number): WeightCheckRecord[]` (both from `mockData.ts`, `month` is 1-indexed).
- Consumes: nothing (foundation task).

- [ ] **Step 1: Create `types.ts`**

```ts
export interface WeightCheckRecord {
  numQ: number;
  numT: number;
  runId: number;
  checkId: string;
  carRegister: string;
  cardId: string;
  driverId: string;
  driverName: string;
  weightIn: number;
  dateIn: string;
  gateIn: number;
  weightOut: number;
  dateOut: string;
  gateOut: number;
  recordDate: string;
  remark: string;
  isInActive: number;
  printCount: number;
}

export interface WeightDriver {
  id: string;
  name: string;
}
```

- [ ] **Step 2: Create `mockData.ts`**

```ts
import type { WeightCheckRecord, WeightDriver } from "./types";

export const MOCK_DRIVERS: WeightDriver[] = [
  { id: "DRV-01", name: "นายฐากร จุ้ยส่องแก้ว" },
  { id: "DRV-02", name: "นายอภิเดช มงคล" },
  { id: "DRV-03", name: "นายจรินทร์ เพ็ชรนาค" },
  { id: "DRV-04", name: "นายไกรศร ดำนุ้ย" },
  { id: "DRV-05", name: "นายสมชาย ใจดี" },
  { id: "DRV-06", name: "นายประเสริฐ ศรีสุข" },
  { id: "DRV-07", name: "นายวิชัย รุ่งเรือง" },
  { id: "DRV-08", name: "นายสุรศักดิ์ แก้วมณี" },
  { id: "DRV-09", name: "นายอนุชา ทองสุข" },
  { id: "DRV-10", name: "นายธีรพงษ์ บุญมา" },
];

const RECORDS_BY_MONTH: Record<string, WeightCheckRecord[]> = {
  "2026-07": [
    { numQ: 18.07, numT: 27.1, runId: 98891, checkId: "CK2607-00791", carRegister: "70-1123นค", cardId: "VS2607-00501", driverId: "DRV-05", driverName: "นายสมชาย ใจดี", weightIn: 48200, dateIn: "2026-07-01T08:12:05", gateIn: 1, weightOut: 21100, dateOut: "2026-07-01T08:41:20", gateOut: 3, recordDate: "2026-07-01T08:12:05", remark: "DLPC001 / DLPC004", isInActive: 0, printCount: 1 },
    { numQ: 17.32, numT: 25.98, runId: 98893, checkId: "CK2607-00793", carRegister: "70-2245นข", cardId: "VS2607-00512", driverId: "DRV-06", driverName: "นายประเสริฐ ศรีสุข", weightIn: 46850, dateIn: "2026-07-02T09:05:11", gateIn: 1, weightOut: 20870, dateOut: "2026-07-02T09:33:47", gateOut: 4, recordDate: "2026-07-02T09:05:11", remark: "DLPC002 / DLPC005", isInActive: 0, printCount: 0 },
    { numQ: 17.5, numT: 26.25, runId: 98895, checkId: "CK2607-00795", carRegister: "70-3387นภ", cardId: "VS2607-00525", driverId: "DRV-07", driverName: "นายวิชัย รุ่งเรือง", weightIn: 51200, dateIn: "2026-07-03T14:20:00", gateIn: 1, weightOut: 24950, dateOut: "2026-07-03T14:52:33", gateOut: 5, recordDate: "2026-07-03T14:20:00", remark: "DLPC003 / DLPC010", isInActive: 0, printCount: 1 },
    { numQ: 16.29, numT: 24.43, runId: 98897, checkId: "CK2607-00797", carRegister: "70-4471นศ", cardId: "VS2607-00533", driverId: "DRV-08", driverName: "นายสุรศักดิ์ แก้วมณี", weightIn: 44300, dateIn: "2026-07-05T07:58:19", gateIn: 1, weightOut: 19870, dateOut: "2026-07-05T08:29:02", gateOut: 3, recordDate: "2026-07-05T07:58:19", remark: "DLPC004 / DLPC008", isInActive: 0, printCount: 0 },
    { numQ: 17.53, numT: 26.29, runId: 98899, checkId: "CK2607-00799", carRegister: "70-5502นอ", cardId: "VS2607-00540", driverId: "DRV-09", driverName: "นายอนุชา ทองสุข", weightIn: 49900, dateIn: "2026-07-08T10:11:44", gateIn: 1, weightOut: 23610, dateOut: "2026-07-08T10:45:19", gateOut: 4, recordDate: "2026-07-08T10:11:44", remark: "DLPC005 / DLPC012", isInActive: 0, printCount: 1 },
    { numQ: -0.16, numT: -0.24, runId: 98905, checkId: "CK2607-00800", carRegister: "82-8053นศ", cardId: "VS2607-00571", driverId: "DRV-04", driverName: "นายไกรศร ดำนุ้ย", weightIn: 22510, dateIn: "2026-07-12T15:22:37", gateIn: 1, weightOut: 22750, dateOut: "2026-07-14T04:23:00", gateOut: 5, recordDate: "2026-07-12T15:22:37", remark: "DLPC009 / DLPC012", isInActive: 0, printCount: 0 },
    { numQ: 17.56, numT: 26.34, runId: 98907, checkId: "CK2607-00802", carRegister: "70-5186นศ", cardId: "VS2607-00558", driverId: "DRV-03", driverName: "นายจรินทร์ เพ็ชรนาค", weightIn: 49480, dateIn: "2026-07-12T15:33:52", gateIn: 1, weightOut: 23140, dateOut: "2026-07-12T15:52:53", gateOut: 4, recordDate: "2026-07-12T15:33:52", remark: "DLPC009 / DLPC014", isInActive: 0, printCount: 0 },
    { numQ: 15.77, numT: 23.66, runId: 98908, checkId: "CK2607-00803", carRegister: "70-4162นส", cardId: "VS2607-00572", driverId: "DRV-02", driverName: "นายอภิเดช มงคล", weightIn: 50370, dateIn: "2026-07-12T15:37:27", gateIn: 1, weightOut: 26710, dateOut: "2026-07-12T15:59:10", gateOut: 5, recordDate: "2026-07-12T15:37:27", remark: "DLPC009 / DLPC012", isInActive: 0, printCount: 0 },
    { numQ: 17.99, numT: 26.98, runId: 98909, checkId: "CK2607-00804", carRegister: "70-5168นศ", cardId: "VS2607-00546", driverId: "DRV-01", driverName: "นายฐากร จุ้ยส่องแก้ว", weightIn: 49970, dateIn: "2026-07-12T15:41:18", gateIn: 1, weightOut: 22990, dateOut: "2026-07-12T16:11:48", gateOut: 3, recordDate: "2026-07-12T15:41:18", remark: "DLPC009 / DLPC011", isInActive: 0, printCount: 0 },
    { numQ: 17.45, numT: 26.17, runId: 98911, checkId: "CK2607-00806", carRegister: "70-6614นก", cardId: "VS2607-00580", driverId: "DRV-10", driverName: "นายธีรพงษ์ บุญมา", weightIn: 47600, dateIn: "2026-07-14T11:02:09", gateIn: 1, weightOut: 21430, dateOut: "2026-07-14T11:35:52", gateOut: 4, recordDate: "2026-07-14T11:02:09", remark: "DLPC010 / DLPC013", isInActive: 0, printCount: 1 },
    { numQ: 16.53, numT: 24.79, runId: 98913, checkId: "CK2607-00808", carRegister: "70-7729นภ", cardId: "VS2607-00591", driverId: "DRV-05", driverName: "นายสมชาย ใจดี", weightIn: 45120, dateIn: "2026-07-15T13:47:00", gateIn: 1, weightOut: 20330, dateOut: "2026-07-15T14:18:41", gateOut: 3, recordDate: "2026-07-15T13:47:00", remark: "DLPC011 / DLPC009", isInActive: 1, printCount: 0 },
    { numQ: 17.63, numT: 26.45, runId: 98915, checkId: "CK2607-00810", carRegister: "70-8842นอ", cardId: "VS2607-00602", driverId: "DRV-06", driverName: "นายประเสริฐ ศรีสุข", weightIn: 52430, dateIn: "2026-07-17T09:22:14", gateIn: 1, weightOut: 25980, dateOut: "2026-07-17T09:58:37", gateOut: 5, recordDate: "2026-07-17T09:22:14", remark: "DLPC012 / DLPC010", isInActive: 0, printCount: 1 },
    { numQ: 16.24, numT: 24.36, runId: 98917, checkId: "CK2607-00812", carRegister: "70-9931นค", cardId: "VS2607-00614", driverId: "DRV-07", driverName: "นายวิชัย รุ่งเรือง", weightIn: 43870, dateIn: "2026-07-18T15:05:29", gateIn: 1, weightOut: 19510, dateOut: "2026-07-18T15:34:02", gateOut: 4, recordDate: "2026-07-18T15:05:29", remark: "DLPC013 / DLPC008", isInActive: 0, printCount: 0 },
    { numQ: 17.79, numT: 26.68, runId: 98919, checkId: "CK2607-00814", carRegister: "70-1076นข", cardId: "VS2607-00625", driverId: "DRV-08", driverName: "นายสุรศักดิ์ แก้วมณี", weightIn: 48950, dateIn: "2026-07-19T08:41:53", gateIn: 1, weightOut: 22270, dateOut: "2026-07-19T09:12:36", gateOut: 3, recordDate: "2026-07-19T08:41:53", remark: "DLPC014 / DLPC011", isInActive: 0, printCount: 1 },
    { numQ: 17.55, numT: 26.32, runId: 98921, checkId: "CK2607-00816", carRegister: "70-2189นศ", cardId: "VS2607-00637", driverId: "DRV-09", driverName: "นายอนุชา ทองสุข", weightIn: 50780, dateIn: "2026-07-20T07:55:10", gateIn: 1, weightOut: 24460, dateOut: "2026-07-20T08:29:44", gateOut: 5, recordDate: "2026-07-20T07:55:10", remark: "DLPC015 / DLPC012", isInActive: 0, printCount: 0 },
  ],
  "2026-06": [
    { numQ: 16.89, numT: 25.34, runId: 98820, checkId: "CK2606-00742", carRegister: "70-3305นก", cardId: "VS2606-00410", driverId: "DRV-01", driverName: "นายฐากร จุ้ยส่องแก้ว", weightIn: 46210, dateIn: "2026-06-05T09:14:22", gateIn: 1, weightOut: 20870, dateOut: "2026-06-05T09:44:10", gateOut: 3, recordDate: "2026-06-05T09:14:22", remark: "DLPC221 / DLPC225", isInActive: 0, printCount: 1 },
    { numQ: 16.92, numT: 25.38, runId: 98823, checkId: "CK2606-00745", carRegister: "70-4417นค", cardId: "VS2606-00422", driverId: "DRV-02", driverName: "นายอภิเดช มงคล", weightIn: 48990, dateIn: "2026-06-10T13:02:47", gateIn: 1, weightOut: 23610, dateOut: "2026-06-10T13:31:19", gateOut: 4, recordDate: "2026-06-10T13:02:47", remark: "DLPC222 / DLPC226", isInActive: 0, printCount: 0 },
    { numQ: 16.51, numT: 24.76, runId: 98827, checkId: "CK2606-00749", carRegister: "70-5528นข", cardId: "VS2606-00436", driverId: "DRV-03", driverName: "นายจรินทร์ เพ็ชรนาค", weightIn: 44680, dateIn: "2026-06-18T10:37:05", gateIn: 1, weightOut: 19920, dateOut: "2026-06-18T11:05:48", gateOut: 5, recordDate: "2026-06-18T10:37:05", remark: "DLPC223 / DLPC227", isInActive: 0, printCount: 1 },
    { numQ: 16.83, numT: 25.25, runId: 98831, checkId: "CK2606-00753", carRegister: "70-6631นอ", cardId: "VS2606-00449", driverId: "DRV-04", driverName: "นายไกรศร ดำนุ้ย", weightIn: 50120, dateIn: "2026-06-25T15:20:33", gateIn: 1, weightOut: 24870, dateOut: "2026-06-25T15:55:16", gateOut: 3, recordDate: "2026-06-25T15:20:33", remark: "DLPC224 / DLPC228", isInActive: 0, printCount: 0 },
  ],
};

export function getRecordsByMonth(year: number, month: number): WeightCheckRecord[] {
  const key = `${year}-${String(month).padStart(2, "0")}`;
  return RECORDS_BY_MONTH[key] ?? [];
}
```

- [ ] **Step 3: Scoped type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep "weight-monitoring"`
Expected: no output (empty = pass).

- [ ] **Step 4: Sanity-check record counts (no browser needed)**

Run: `grep -c 'checkId: "CK' "src/app/(admin)/weight-monitoring/mockData.ts"`
Expected: `19` (15 July + 4 June records).

- [ ] **Step 5: Commit**

```bash
git add "src/app/(admin)/weight-monitoring/types.ts" "src/app/(admin)/weight-monitoring/mockData.ts"
git commit -m "Add types and mock data for weight-monitoring page"
```

---

### Task 2: Page header — breadcrumb, icon, month display/navigation, month picker

**Files:**
- Create: `src/app/(admin)/weight-monitoring/page.tsx`
- Modify (stage untracked asset): `public/icons/triangleIcon.svg` (already exists on disk, currently untracked in git — this task is what first references and commits it)

**Interfaces:**
- Consumes: `useTheme` from `@/context/ThemeContext` (returns `{ theme: "light" | "dark" }`).
- Produces: default-exported `WeightMonitoringPage` component at route `/weight-monitoring`, rendering breadcrumb + header block only (no table/CTA-wiring/modal yet — those are added in Tasks 3–4, which will fully rewrite this file).

- [ ] **Step 1: Create `page.tsx`**

```tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfigProvider, DatePicker, theme as antdTheme } from "antd";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import { useTheme } from "@/context/ThemeContext";

dayjs.extend(buddhistEra);
dayjs.locale("th");

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
  };

  return (
    <ConfigProvider
      theme={{
        algorithm:
          appTheme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#465fff",
          borderRadius: 8,
          fontFamily: "inherit",
        },
      }}
    >
      <div>
        <nav className="mb-4 text-sm">
          <Link
            href="/"
            className="text-gray-500 transition-colors hover:text-brand-500 dark:text-gray-400"
          >
            หน้าพนักงาน
          </Link>
          <span className="mx-1.5 text-gray-300 dark:text-gray-600">|</span>
          <span className="text-gray-700 dark:text-gray-300">
            รายการบันทึกตรวจสอบประจำเดือน
          </span>
        </nav>

        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Image
              src="/icons/triangleIcon.svg"
              alt=""
              width={40}
              height={40}
              className="mt-1 shrink-0"
            />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                รายการบันทึกการตรวจสอบประจำเดือน
              </p>
              <DatePicker
                picker="month"
                value={currentMonth}
                onChange={(value) => value && setCurrentMonth(value)}
                allowClear={false}
                variant="borderless"
                suffixIcon={null}
                inputReadOnly
                format={(value) => `${value.format("MMMM")} ${value.year() + 543}`}
                className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-title-sm [&_input]:!font-bold [&_input]:!text-brand-500"
              />
              <div className="mt-2 inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={handleGoToCurrentMonth}
                  aria-label="กลับไปเดือนปัจจุบัน"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled
              className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
            >
              บันทึกตรวจสอบน้ำหนัก
            </button>
            <button
              type="button"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-blue-700"
            >
              Excel
            </button>
            <button
              type="button"
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              PDF
            </button>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
}
```

- [ ] **Step 2: Scoped type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep "weight-monitoring"`
Expected: no output.

- [ ] **Step 3: Dev-server smoke check**

```bash
npx next dev -p 3799 > /tmp/weight-monitoring-dev.log 2>&1 &
echo $! > /tmp/wm_dev.pid
sleep 8
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3799/weight-monitoring
kill "$(cat /tmp/wm_dev.pid)"
```
Expected: `200`. If not 200, check `/tmp/weight-monitoring-dev.log` for the stack trace before proceeding.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(admin)/weight-monitoring/page.tsx" public/icons/triangleIcon.svg
git commit -m "Add weight-monitoring page header with month navigation"
```

---

### Task 3: Data table with 18 columns, checkbox selection, CTA wiring

**Files:**
- Modify: `src/app/(admin)/weight-monitoring/page.tsx` (full-file rewrite, superset of Task 2)

**Interfaces:**
- Consumes: `getRecordsByMonth(year, month)` and `WeightCheckRecord` from Task 1 (`./mockData`, `./types`); `Badge` from `@/components/ui/badge/Badge`; `formatNumThousand` from `@/utils/numberUtils`; `formatDateTimeThai` from `@/utils/dateTimeFormatUtils`.
- Produces: `records` (current month's `WeightCheckRecord[]`), `selectedKeys` (`Key[]` of `checkId`), both consumed by Task 4.

- [ ] **Step 1: Rewrite `page.tsx`**

```tsx
"use client";

import { useMemo, useState } from "react";
import type { Key } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfigProvider, DatePicker, Table, theme as antdTheme } from "antd";
import type { TableColumnsType } from "antd";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import { useTheme } from "@/context/ThemeContext";
import Badge from "@/components/ui/badge/Badge";
import { formatNumThousand } from "@/utils/numberUtils";
import { formatDateTimeThai } from "@/utils/dateTimeFormatUtils";
import { getRecordsByMonth } from "./mockData";
import type { WeightCheckRecord } from "./types";

dayjs.extend(buddhistEra);
dayjs.locale("th");

const TABLE_SCROLL_X = 2300;

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);

  const records = useMemo(
    () => getRecordsByMonth(currentMonth.year(), currentMonth.month() + 1),
    [currentMonth],
  );

  const selectedRecords = useMemo(
    () => records.filter((record) => selectedKeys.includes(record.checkId)),
    [records, selectedKeys],
  );

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
    setSelectedKeys([]);
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
    setSelectedKeys([]);
  };

  const handlePickMonth = (value: Dayjs | null) => {
    if (!value) return;
    setCurrentMonth(value);
    setSelectedKeys([]);
  };

  const columns: TableColumnsType<WeightCheckRecord> = [
    { title: "เลขที่ตรวจสอบ (CheckID)", dataIndex: "checkId", key: "checkId", width: 150, fixed: "left" },
    { title: "ทะเบียนรถ", dataIndex: "carRegister", key: "carRegister", width: 120, fixed: "left" },
    {
      title: "ปริมาณ Q (NumQ)",
      dataIndex: "numQ",
      key: "numQ",
      width: 110,
      align: "right",
      render: (value: number) => (
        <span className={value < 0 ? "font-medium text-error-500" : ""}>
          {formatNumThousand(value, 2, true)}
        </span>
      ),
    },
    {
      title: "ปริมาณตัน (NumT)",
      dataIndex: "numT",
      key: "numT",
      width: 110,
      align: "right",
      render: (value: number) => (
        <span className={value < 0 ? "font-medium text-error-500" : ""}>
          {formatNumThousand(value, 2, true)}
        </span>
      ),
    },
    { title: "เลขที่วิ่ง (RunID)", dataIndex: "runId", key: "runId", width: 100, align: "right" },
    { title: "รหัสบัตร (CardID)", dataIndex: "cardId", key: "cardId", width: 130 },
    { title: "รหัสพนักงานขับรถ", dataIndex: "driverId", key: "driverId", width: 110 },
    { title: "พนักงานขับรถ", dataIndex: "driverName", key: "driverName", width: 180 },
    {
      title: "น้ำหนักเข้า (กก.)",
      dataIndex: "weightIn",
      key: "weightIn",
      width: 120,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "เวลาเข้า",
      dataIndex: "dateIn",
      key: "dateIn",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "ช่องเข้า", dataIndex: "gateIn", key: "gateIn", width: 90, align: "center" },
    {
      title: "น้ำหนักออก (กก.)",
      dataIndex: "weightOut",
      key: "weightOut",
      width: 120,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "เวลาออก",
      dataIndex: "dateOut",
      key: "dateOut",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "ช่องออก", dataIndex: "gateOut", key: "gateOut", width: 90, align: "center" },
    {
      title: "วันที่บันทึก",
      dataIndex: "recordDate",
      key: "recordDate",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "หมายเหตุ", dataIndex: "remark", key: "remark", width: 180 },
    {
      title: "สถานะ",
      dataIndex: "isInActive",
      key: "isInActive",
      width: 100,
      align: "center",
      render: (value: number) =>
        value === 1 ? (
          <Badge size="sm" color="error">ยกเลิก</Badge>
        ) : (
          <Badge size="sm" color="success">ปกติ</Badge>
        ),
    },
    { title: "จำนวนพิมพ์", dataIndex: "printCount", key: "printCount", width: 100, align: "center" },
  ];

  return (
    <ConfigProvider
      theme={{
        algorithm:
          appTheme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#465fff",
          borderRadius: 8,
          fontFamily: "inherit",
        },
      }}
    >
      <div>
        <nav className="mb-4 text-sm">
          <Link
            href="/"
            className="text-gray-500 transition-colors hover:text-brand-500 dark:text-gray-400"
          >
            หน้าพนักงาน
          </Link>
          <span className="mx-1.5 text-gray-300 dark:text-gray-600">|</span>
          <span className="text-gray-700 dark:text-gray-300">
            รายการบันทึกตรวจสอบประจำเดือน
          </span>
        </nav>

        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Image
              src="/icons/triangleIcon.svg"
              alt=""
              width={40}
              height={40}
              className="mt-1 shrink-0"
            />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                รายการบันทึกการตรวจสอบประจำเดือน
              </p>
              <DatePicker
                picker="month"
                value={currentMonth}
                onChange={handlePickMonth}
                allowClear={false}
                variant="borderless"
                suffixIcon={null}
                inputReadOnly
                format={(value) => `${value.format("MMMM")} ${value.year() + 543}`}
                className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-title-sm [&_input]:!font-bold [&_input]:!text-brand-500"
              />
              <div className="mt-2 inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={handleGoToCurrentMonth}
                  aria-label="กลับไปเดือนปัจจุบัน"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={selectedRecords.length === 0}
              className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
            >
              บันทึกตรวจสอบน้ำหนัก
              {selectedRecords.length > 0 ? ` (${selectedRecords.length})` : ""}
            </button>
            <button
              type="button"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-blue-700"
            >
              Excel
            </button>
            <button
              type="button"
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              PDF
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03]">
          <Table<WeightCheckRecord>
            rowKey="checkId"
            columns={columns}
            dataSource={records}
            rowSelection={{
              selectedRowKeys: selectedKeys,
              onChange: (keys) => setSelectedKeys(keys),
              fixed: true,
            }}
            scroll={{ x: TABLE_SCROLL_X }}
            pagination={{ pageSize: 10, showTotal: (total) => `ทั้งหมด ${total} รายการ` }}
            locale={{
              emptyText: `ไม่มีรายการตรวจสอบน้ำหนักในเดือน ${currentMonth.format("MMMM")} ${currentMonth.year() + 543}`,
            }}
          />
        </div>
      </div>
    </ConfigProvider>
  );
}
```

- [ ] **Step 2: Scoped type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep "weight-monitoring"`
Expected: no output.

- [ ] **Step 3: Dev-server smoke check**

```bash
npx next dev -p 3799 > /tmp/weight-monitoring-dev.log 2>&1 &
echo $! > /tmp/wm_dev.pid
sleep 8
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3799/weight-monitoring
kill "$(cat /tmp/wm_dev.pid)"
```
Expected: `200`.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(admin)/weight-monitoring/page.tsx"
git commit -m "Add weight-check data table with row selection to weight-monitoring page"
```

---

### Task 4: WeightRecordModal (bulk edit NumT + driver typeahead) wired to the page

**Files:**
- Create: `src/app/(admin)/weight-monitoring/components/WeightRecordModal.tsx`
- Modify: `src/app/(admin)/weight-monitoring/page.tsx` (full-file rewrite, superset of Task 3)

**Interfaces:**
- Consumes: `WeightCheckRecord`, `WeightDriver` from `../types`; `MOCK_DRIVERS` from `../mockData`; `Modal` from `@/components/ui/modal`; `Button` from `@/components/ui/button/Button`; `Label` from `@/components/form/Label`; `Input` from `@/components/form/input/InputField`; `formatNumThousand`/`formatDateTimeThai`.
- Produces: `WeightRecordModal` component with props `{ isOpen: boolean; records: WeightCheckRecord[]; drivers: WeightDriver[]; onClose: () => void; onSave: () => void }`.

- [ ] **Step 1: Create `components/WeightRecordModal.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";
import { Select } from "antd";
import { Modal } from "@/components/ui/modal";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Button from "@/components/ui/button/Button";
import { formatNumThousand } from "@/utils/numberUtils";
import { formatDateTimeThai } from "@/utils/dateTimeFormatUtils";
import type { WeightCheckRecord, WeightDriver } from "../types";

interface RecordEdit {
  numT: number;
  driverId: string;
  driverName: string;
}

interface WeightRecordModalProps {
  isOpen: boolean;
  records: WeightCheckRecord[];
  drivers: WeightDriver[];
  onClose: () => void;
  onSave: () => void;
}

export default function WeightRecordModal({
  isOpen,
  records,
  drivers,
  onClose,
  onSave,
}: WeightRecordModalProps) {
  const [edits, setEdits] = useState<Record<string, RecordEdit>>({});

  useEffect(() => {
    if (!isOpen) return;
    const initial: Record<string, RecordEdit> = {};
    records.forEach((record) => {
      initial[record.checkId] = {
        numT: record.numT,
        driverId: record.driverId,
        driverName: record.driverName,
      };
    });
    setEdits(initial);
  }, [isOpen, records]);

  const handleNumTChange = (checkId: string, value: string) => {
    const parsed = parseFloat(value);
    setEdits((prev) => ({
      ...prev,
      [checkId]: { ...prev[checkId], numT: isNaN(parsed) ? 0 : parsed },
    }));
  };

  const handleDriverChange = (checkId: string, driverId: string) => {
    const driver = drivers.find((candidate) => candidate.id === driverId);
    setEdits((prev) => ({
      ...prev,
      [checkId]: {
        ...prev[checkId],
        driverId,
        driverName: driver?.name ?? "",
      },
    }));
  };

  const driverOptions = drivers.map((driver) => ({
    value: driver.id,
    label: driver.name,
  }));

  const hasMissingDriver = records.some((record) => !edits[record.checkId]?.driverId);

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-[900px] p-5 lg:p-8">
      <h4 className="mb-1 text-lg font-semibold text-gray-800 dark:text-white/90">
        บันทึกตรวจสอบน้ำหนัก
      </h4>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        แก้ไขปริมาณตันและพนักงานขับรถสำหรับ {records.length} รายการที่เลือก
      </p>

      <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
        {records.map((record) => (
          <div key={record.checkId} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-500 dark:text-gray-400 sm:grid-cols-4">
              <div>
                <span className="block text-theme-xs text-gray-400">CheckID</span>
                {record.checkId}
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">ทะเบียนรถ</span>
                {record.carRegister}
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">น้ำหนักเข้า / ออก</span>
                {formatNumThousand(record.weightIn, 0)} / {formatNumThousand(record.weightOut, 0)} กก.
              </div>
              <div>
                <span className="block text-theme-xs text-gray-400">เวลาเข้า</span>
                {formatDateTimeThai(record.dateIn)}
              </div>
              <div className="sm:col-span-2">
                <span className="block text-theme-xs text-gray-400">หมายเหตุ</span>
                {record.remark || "-"}
              </div>
              <div className="sm:col-span-2">
                <span className="block text-theme-xs text-gray-400">ปริมาณ Q (NumQ)</span>
                {formatNumThousand(record.numQ, 2, true)}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>ปริมาณตัน (NumT)</Label>
                <Input
                  type="number"
                  step={0.01}
                  value={edits[record.checkId]?.numT ?? record.numT}
                  onChange={(e) => handleNumTChange(record.checkId, e.target.value)}
                />
              </div>
              <div>
                <Label>พนักงานขับรถ</Label>
                <Select
                  showSearch
                  value={edits[record.checkId]?.driverId || undefined}
                  placeholder="ค้นหาพนักงานขับรถ"
                  className="w-full"
                  size="large"
                  options={driverOptions}
                  filterOption={(input, option) =>
                    (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                  }
                  onChange={(value) => handleDriverChange(record.checkId, value)}
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {hasMissingDriver && (
        <p className="mt-4 text-sm text-error-500">
          กรุณาเลือกพนักงานขับรถให้ครบทุกรายการก่อนบันทึก
        </p>
      )}

      <div className="mt-4 flex items-center justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <Button variant="outline" onClick={onClose}>
          ยกเลิก
        </Button>
        <Button onClick={onSave} disabled={hasMissingDriver}>
          บันทึก
        </Button>
      </div>
    </Modal>
  );
}
```

- [ ] **Step 2: Rewrite `page.tsx`** (adds modal state/handlers + `MOCK_DRIVERS` import + `Swal` toast; everything else identical to Task 3's version)

```tsx
"use client";

import { useMemo, useState } from "react";
import type { Key } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfigProvider, DatePicker, Table, theme as antdTheme } from "antd";
import type { TableColumnsType } from "antd";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import Swal from "sweetalert2";
import { useTheme } from "@/context/ThemeContext";
import Badge from "@/components/ui/badge/Badge";
import { formatNumThousand } from "@/utils/numberUtils";
import { formatDateTimeThai } from "@/utils/dateTimeFormatUtils";
import { getRecordsByMonth, MOCK_DRIVERS } from "./mockData";
import type { WeightCheckRecord } from "./types";
import WeightRecordModal from "./components/WeightRecordModal";

dayjs.extend(buddhistEra);
dayjs.locale("th");

const TABLE_SCROLL_X = 2300;

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const records = useMemo(
    () => getRecordsByMonth(currentMonth.year(), currentMonth.month() + 1),
    [currentMonth],
  );

  const selectedRecords = useMemo(
    () => records.filter((record) => selectedKeys.includes(record.checkId)),
    [records, selectedKeys],
  );

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
    setSelectedKeys([]);
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
    setSelectedKeys([]);
  };

  const handlePickMonth = (value: Dayjs | null) => {
    if (!value) return;
    setCurrentMonth(value);
    setSelectedKeys([]);
  };

  const handleOpenSaveModal = () => {
    if (selectedRecords.length === 0) return;
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSaveModal = () => {
    setIsModalOpen(false);
    setSelectedKeys([]);
    Swal.fire({
      title: "สำเร็จ!",
      text: "บันทึกตรวจสอบน้ำหนักเรียบร้อยแล้ว",
      icon: "success",
      showConfirmButton: false,
      timer: 1500,
      timerProgressBar: true,
    });
  };

  const columns: TableColumnsType<WeightCheckRecord> = [
    { title: "เลขที่ตรวจสอบ (CheckID)", dataIndex: "checkId", key: "checkId", width: 150, fixed: "left" },
    { title: "ทะเบียนรถ", dataIndex: "carRegister", key: "carRegister", width: 120, fixed: "left" },
    {
      title: "ปริมาณ Q (NumQ)",
      dataIndex: "numQ",
      key: "numQ",
      width: 110,
      align: "right",
      render: (value: number) => (
        <span className={value < 0 ? "font-medium text-error-500" : ""}>
          {formatNumThousand(value, 2, true)}
        </span>
      ),
    },
    {
      title: "ปริมาณตัน (NumT)",
      dataIndex: "numT",
      key: "numT",
      width: 110,
      align: "right",
      render: (value: number) => (
        <span className={value < 0 ? "font-medium text-error-500" : ""}>
          {formatNumThousand(value, 2, true)}
        </span>
      ),
    },
    { title: "เลขที่วิ่ง (RunID)", dataIndex: "runId", key: "runId", width: 100, align: "right" },
    { title: "รหัสบัตร (CardID)", dataIndex: "cardId", key: "cardId", width: 130 },
    { title: "รหัสพนักงานขับรถ", dataIndex: "driverId", key: "driverId", width: 110 },
    { title: "พนักงานขับรถ", dataIndex: "driverName", key: "driverName", width: 180 },
    {
      title: "น้ำหนักเข้า (กก.)",
      dataIndex: "weightIn",
      key: "weightIn",
      width: 120,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "เวลาเข้า",
      dataIndex: "dateIn",
      key: "dateIn",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "ช่องเข้า", dataIndex: "gateIn", key: "gateIn", width: 90, align: "center" },
    {
      title: "น้ำหนักออก (กก.)",
      dataIndex: "weightOut",
      key: "weightOut",
      width: 120,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "เวลาออก",
      dataIndex: "dateOut",
      key: "dateOut",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "ช่องออก", dataIndex: "gateOut", key: "gateOut", width: 90, align: "center" },
    {
      title: "วันที่บันทึก",
      dataIndex: "recordDate",
      key: "recordDate",
      width: 160,
      render: (value: string) => formatDateTimeThai(value),
    },
    { title: "หมายเหตุ", dataIndex: "remark", key: "remark", width: 180 },
    {
      title: "สถานะ",
      dataIndex: "isInActive",
      key: "isInActive",
      width: 100,
      align: "center",
      render: (value: number) =>
        value === 1 ? (
          <Badge size="sm" color="error">ยกเลิก</Badge>
        ) : (
          <Badge size="sm" color="success">ปกติ</Badge>
        ),
    },
    { title: "จำนวนพิมพ์", dataIndex: "printCount", key: "printCount", width: 100, align: "center" },
  ];

  return (
    <ConfigProvider
      theme={{
        algorithm:
          appTheme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#465fff",
          borderRadius: 8,
          fontFamily: "inherit",
        },
      }}
    >
      <div>
        <nav className="mb-4 text-sm">
          <Link
            href="/"
            className="text-gray-500 transition-colors hover:text-brand-500 dark:text-gray-400"
          >
            หน้าพนักงาน
          </Link>
          <span className="mx-1.5 text-gray-300 dark:text-gray-600">|</span>
          <span className="text-gray-700 dark:text-gray-300">
            รายการบันทึกตรวจสอบประจำเดือน
          </span>
        </nav>

        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Image
              src="/icons/triangleIcon.svg"
              alt=""
              width={40}
              height={40}
              className="mt-1 shrink-0"
            />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                รายการบันทึกการตรวจสอบประจำเดือน
              </p>
              <DatePicker
                picker="month"
                value={currentMonth}
                onChange={handlePickMonth}
                allowClear={false}
                variant="borderless"
                suffixIcon={null}
                inputReadOnly
                format={(value) => `${value.format("MMMM")} ${value.year() + 543}`}
                className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-title-sm [&_input]:!font-bold [&_input]:!text-brand-500"
              />
              <div className="mt-2 inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={handleGoToCurrentMonth}
                  aria-label="กลับไปเดือนปัจจุบัน"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleOpenSaveModal}
              disabled={selectedRecords.length === 0}
              className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
            >
              บันทึกตรวจสอบน้ำหนัก
              {selectedRecords.length > 0 ? ` (${selectedRecords.length})` : ""}
            </button>
            <button
              type="button"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-blue-700"
            >
              Excel
            </button>
            <button
              type="button"
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              PDF
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03]">
          <Table<WeightCheckRecord>
            rowKey="checkId"
            columns={columns}
            dataSource={records}
            rowSelection={{
              selectedRowKeys: selectedKeys,
              onChange: (keys) => setSelectedKeys(keys),
              fixed: true,
            }}
            scroll={{ x: TABLE_SCROLL_X }}
            pagination={{ pageSize: 10, showTotal: (total) => `ทั้งหมด ${total} รายการ` }}
            locale={{
              emptyText: `ไม่มีรายการตรวจสอบน้ำหนักในเดือน ${currentMonth.format("MMMM")} ${currentMonth.year() + 543}`,
            }}
          />
        </div>

        <WeightRecordModal
          isOpen={isModalOpen}
          records={selectedRecords}
          drivers={MOCK_DRIVERS}
          onClose={handleCloseModal}
          onSave={handleSaveModal}
        />
      </div>
    </ConfigProvider>
  );
}
```

- [ ] **Step 3: Scoped type-check**

Run: `npx tsc --noEmit -p tsconfig.json 2>&1 | grep "weight-monitoring"`
Expected: no output.

- [ ] **Step 4: Dev-server smoke check**

```bash
npx next dev -p 3799 > /tmp/weight-monitoring-dev.log 2>&1 &
echo $! > /tmp/wm_dev.pid
sleep 8
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3799/weight-monitoring
kill "$(cat /tmp/wm_dev.pid)"
```
Expected: `200`.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(admin)/weight-monitoring/components/WeightRecordModal.tsx" "src/app/(admin)/weight-monitoring/page.tsx"
git commit -m "Add weight record modal with driver typeahead to weight-monitoring page"
```

- [ ] **Step 6: Manual browser QA (required before calling this done — not executable by an agent without a browser)**

Run `npm run dev`, open `http://localhost:3000/weight-monitoring`, and check:
1. Breadcrumb reads "หน้าพนักงาน | รายการบันทึกตรวจสอบประจำเดือน"; icon (triangleIcon.svg) shows next to the header text.
2. Header shows "กรกฎาคม 2569" in large blue bold text; `‹`/`•`/`›` step the month back/to-today/forward and the table's data changes accordingly (July has 15 rows, June has 4, any other month is empty with an empty-state message).
3. Clicking the month text opens the antd month picker; picking a month updates the page the same way as the `‹›` buttons.
4. Table shows all 18 data columns plus checkbox column, scrolls horizontally, and CheckID/CarRegister stay pinned while scrolling. Negative NumQ/NumT (row CK2607-00800) renders in red. The cancelled row (CK2607-00808) shows a "ยกเลิก" badge; others show "ปกติ".
5. "บันทึกตรวจสอบน้ำหนัก" is disabled with no selection, becomes enabled and shows a count when rows are checked (including "select all").
6. Clicking it opens the modal listing every selected record; each has read-only identifying fields plus an editable "ปริมาณตัน (NumT)" number field and a searchable "พนักงานขับรถ" dropdown (typing filters the 10 mock drivers).
7. "บันทึก" is disabled (with a red hint) while any listed record has no driver selected; once every row has a driver, clicking "บันทึก" closes the modal, clears the row selection, and shows a success toast. "ยกเลิก" closes without clearing selection.
8. Toggle the app's dark-mode switch and re-check steps 1–7 — text, backgrounds, and antd components (picker, table, select, modal) should all remain legible.
9. Narrow the viewport to mobile width — the CTA buttons wrap below the month block, and the table remains usable via horizontal scroll.

If anything here doesn't match, fix it in `page.tsx` / `WeightRecordModal.tsx` and re-run this checklist before considering the feature complete.
