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
  return (RECORDS_BY_MONTH[key] ?? []).map((record) => ({
    ...record,
    originalNumQ: record.numQ,
    originalNumT: record.numT,
    originalDriverName: record.driverName,
  }));
}
