export interface WeightCheckRecord {
  numQ: number;
  numT: number;
  runId: number;
  checkId: string;
  carRegister: string;
  cardId: string;
  driverId: string;
  driverName: string;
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
}

export interface WeightDriver {
  id: string;
  name: string;
}
