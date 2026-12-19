export interface GetErpPartsRequest {
  searchTerm: string;
  companyCode: string;
}

export interface GetErpPartsQuery {
  xpartOthC?: number;
  isSales?: string;
}

export interface ErpPart {
  company: string;
  partNum: string;
  partDescription: string;
  ium: string;
  uomDesc: string;
  pum: string;
  puomDesc: string;
  salesUM: string;
  salesUomDesc: string;
  xpartOthC: number;
}

export interface ErpPartsData {
  status: string;
  message: string;
  results: ErpPart[];
}

export interface GetErpPartsResponse {
  success: boolean;
  data?: ErpPartsData;
  error?: string;
}

export interface GetErpPartEstimateRequest {
  partNum: string;
  departmentId: string;
  boqRef?: string;
  agencyId?: string;
}

export interface ErpPartEstimate {
  partNum: string;
  partDescription: string;
  company: string;
  ium: string;
  uomDesc: string;
  supplierId: string;
  supplierName: string;
  tier: number;
  max: number;
  min: number;
  onHand: number;
  purchaseType: string;
  orderCycle: string;
  orderCycleCode: string;
  orderQty: number;
  lastPrice: number;
  totalPrice: number;
  isPriceNotFixed: number;
  leadTime: number;
  remark: string;
  whCode: string;
  whName: string;
  binNum: string;
  binName: string;
  qtyPerTime: number;
  qtyPerMonth: number;
  qtyPerYear: number;
  minQtyPerTime: number;
  minQtyPerMonth: number;
  minQtyPerYear: number;
  groupUse: string;
  supplierGroupCode: string;
  qtyY1: number | null;
  qtyY2: number | null;
  qtyY3: number | null;
  stockUM: string | null;
  stockUMDesc: string | null;
  isPartType: number;
  minimumOrder: number;
  maxAnnualOrders: number;
  usagePerDay: number;
  usagePerMonth: number;
  usagePerYear: number;
  stockMaxReason: string;
  stockMinReason: string;
  productCategory: number;
  demandType: number;
  qtyPerDay: number;
  importSourceJobId: string;
}

export interface ErpPartEstimateData {
  status: string;
  message: string;
  results: ErpPartEstimate[];
}

export interface GetErpPartEstimateResponse {
  success: boolean;
  data?: ErpPartEstimateData;
  error?: string;
}

export type ErpPoTaxRegionCode = "NVAT" | "VATG";

export interface CreateErpPoItem {
  partNum: string;
  partDescription: string;
  reason: number;
  poDescription: string;
  orderQty: number;
  lastPrice: number;
  supplierId: string;
  supplierName: string;
  tier: number;
  remark: string;
  poQty: number;
  poUnit: string;
  poPrice: number;
  poTotal: number;
  status_approve: 1 | 2;
  wareHouseCode: string;
  wareHouseName: string;
  subWarehouse: string;
  subWarehouseName: string;
  classID: string;
  className: string;
  UOMCode: string;
  Amount: number;
  VatPrice: number;
  TaxRegionCode: ErpPoTaxRegionCode;
  ium: string;
  uomDesc: string;
}

export interface CreateErpPoRequest {
  company_code: string;
  requestDate: string;
  sub_totals: number;
  totals: number;
  create_personCode: string;
  create_personName: string;
  reportTo: string;
  reportTo_positionName: string;
  approve_by_personCode?: string;
  approve_by_personName?: string;
  orgCode: string;
  majorCode: string;
  orgUnitName: string;
  orgUnitCode: string;
  departName: string;
  vat_totals: number;
  TaxRegionCode: ErpPoTaxRegionCode;
  /** หมายเหตุระดับหัวเอกสาร PO */
  remark_po?: string;
  items: CreateErpPoItem[];
}

export interface ErpGmData {
  personCode: string;
  personName: string;
  positionCode: string;
  positionName: string;
}

export interface CreateErpPoRequestWithOrderDetail extends CreateErpPoRequest {
  /** รายการ OrderScoreProDetail ที่ถูกรวมอยู่ใน PO ใบนี้ */
  itemIds: number[];
}

export interface CreateErpPoData extends Record<string, unknown> {
  poRequest_id: string;
  poNumber: string;
}

export interface CreateErpPoExternalResponse {
  status: number;
  message: string;
  data: CreateErpPoData;
}

export interface CreateErpPoApiResponse {
  success: boolean;
  data?: CreateErpPoExternalResponse;
  updatedItemIds?: number[];
  error?: string;
}

export interface CancelErpPoRequest {
  poRequestId: string;
  remarkCancel: string;
  cancelBy: string;
  cancelByName: string;
}

export interface CancelErpPoData {
  poRequestId: string;
  poNumber: string | null;
  statusId: number;
  alreadyCancelled: boolean;
}

export interface CancelErpPoApiResponse {
  success: boolean;
  data?: CancelErpPoData;
  /** รายการที่ถูกคืนให้สามารถออก PO ใหม่ได้ หลังยกเลิกสำเร็จทันที */
  releasedItemIds?: number[];
  error?: string;
}

export interface PtgPoDetailItem {
  poRequestList_id: string;
  CreateLine: number | null;
  partNum: string;
  partDescription: string;
  poDescription: string | null;
  orderQty: number | null;
  poQty: number | null;
  poUnit: string | null;
  uomDesc: string | null;
  poPrice: number | null;
  poTotal: number | null;
  status_approve: number | null;
  supplierId: string | null;
  supplierName: string | null;
  wareHouseCode: string | null;
  wareHouseName: string | null;
  subWarehouse: string | null;
  subWarehouseName: string | null;
  remark: string | null;
  reason: number | null;
  POType: string | null;
  classID: string | null;
  className: string | null;
  supplierAddress: string | null;
  supplierDueDate: string | null;
  supplierPhoneNum: string | null;
  supplierTax: string | null;
}

export interface PtgPoDetail {
  poRequest_id: string;
  poNumber: string;
  company_code: string | null;
  requestDate: string | null;
  poDate: string | null;
  sub_totals: number | null;
  vat_totals: number | null;
  totals: number | null;
  TaxRegionCode: string | null;
  status_id: number | null;
  status_name: string | null;
  step_done: number | null;
  status_approve: number | null;
  create_date: string | null;
  create_personCode: string | null;
  create_personName: string | null;
  approve_date: string | null;
  approve_by_personName: string | null;
  approve_date2: string | null;
  approve_by_personName2: string | null;
  approve_date3: string | null;
  approve_by_personName3: string | null;
  approve_date4: string | null;
  approve_by_personName4: string | null;
  approve_date5: string | null;
  approve_by_personName5: string | null;
  approve_date6: string | null;
  approve_by_personName6: string | null;
  refPoNumber_Epicor: string | null;
  orgCode: string | null;
  majorCode: string | null;
  orgUnitName: string | null;
  reportTo_positionName: string | null;
  orgUnitCode: string | null;
  departName: string | null;
  agencyId: string | null;
  agencyName: string | null;
  remark_po: string | null;
  refPOCancelNo: string | null;
  filePdf: string | null;
  attachmentUrl: string | null;
  items: PtgPoDetailItem[];
}

export interface GetPtgPoDetailResponse {
  success: boolean;
  data?: PtgPoDetail;
  error?: string;
}

export interface GetErpPartClassesParams {
  companyCode: string;
  partCode: string;
  searchTerm?: string;
}

export interface ErpPartClass extends Record<string, unknown> {
  company?: string;
  companyCode?: string;
  partNum?: string;
  classID?: string;
  classId?: string;
  classCode?: string;
  classDescription?: string;
  description?: string;
}

export interface ErpPartClassesData {
  status?: string | boolean;
  message?: string;
  results: ErpPartClass[];
}

export interface GetErpPartClassesResponse {
  success: boolean;
  data?: ErpPartClassesData;
  error?: string;
}
