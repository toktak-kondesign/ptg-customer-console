export interface WeightCheckRecord {
  numQ: number;
  numT: number;
  WeightSupplier?: number;
  runId: number;
  checkId: string;
  carRegister: string;
  cardId: string;
  driverId: string;
  driverName: string;
  empCode?: string;
  originalNumQ?: number;
  originalNumT?: number;
  originalDriverName?: string;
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
  isPay: number;
  payDate?: string;
}

export interface WeightDriver {
  id: string;
  name: string;
}

export interface ApiScaleCheckRecord {
  NumQ: number;
  NumT: number;
  RunID: number;
  CheckID: string;
  CarRegister: string;
  CardID: string;
  DriverID: string;
  DriverName: string;
  WeightIn: number;
  DateIn: string;
  GateIn: number;
  WeightOut: number;
  DateOut: string | null;
  GateOut: number;
  RecordDate: string;
  Remark: string;
  IsInActive: number;
  PrintCount: number;
  Empcode: string | null;
  WeightSupplier: number | null;
  IsPay: unknown;
  PayDate: unknown;
  LastUpdateBy: unknown;
  LastUpdateDate: unknown;
}
