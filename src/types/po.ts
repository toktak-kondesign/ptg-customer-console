/**
 * Interface สำหรับรายการสินค้าในใบสั่งซื้อ (PO Items List)
 */
export interface PoRequestListInterface {
  partNum: string;
  partDescription: string;
  poDescription: string;
  supplierId: string;
  supplierName: string;
  poUnit: string;
  poQty: number;
  poPrice: number;
  poTotal: number;
  remark: string;
  reason: number;
  orderQty: number;
  lastPrice: number;
  tier: number;
  status_approve: number;
  create_personCode?: string;
  create_personName?: string;
  wareHouseCode: string;
  wareHouseName: string;
  purchased?: number;
  subWarehouse: string;
  subWarehouseName: string;
  classID: string;
  className: string;
  UOMCode: string;
  supplierDueDate: string;
  POType: string;
  Amount: number;
  VatPrice: number;
  TaxRegionCode: string;
  reason_note?: string;
  reasons_for_approve: string;
  is_other?: number;
  prRequestList_id?: string;
  EquipID?: string;
  xVehicleID_c?: string;
  EquipDescription?: string;
  equipType_code?: string;
  equipType_name?: string;
  CreateLine?: number;
  supplierAddress?: string;
  supplierPhoneNum?: string;
  supplierTax: string;
  is_projectSpecial?: number;
  company_code: string;
  majorCode: string;
  orgUnitCode: string;
  agencyId?: string;
  agencyName?: string;
  isPartType?: number;
  poPriceOld?: number;
  ium: string;
  uomDesc: string;
  qtyIum: number;
  serviceReq_id?: string;
  ticket_no_jr: string;
  [key: string]: any;
}

/**
 * Interface สำหรับคำขอสร้างหรือบันทึกใบสั่งซื้อ (PO Request)
 */
export interface PoRequestInterface {
  serviceReqAssign_id?: string;
  company_code: string;
  requestDate: string;
  sub_totals: number;
  vat_totals: number;
  po_discount: number;
  totals: number;
  status_id: number;
  status_approve: number;
  step_done: number;
  create_personCode?: string;
  create_personName?: string;
  reportTo?: string;
  reportTo_positionName?: string;
  orgCode: string;
  majorCode: string;
  orgUnitName: string;
  orgUnitCode: string;
  departName: string;
  remark_po: string;
  TaxRegionCode: string;
  file_pdf: string;
  is_PayInAdvance: number;
  PayInAdvance_percent: number;
  PayInAdvance_baht: number;
  is_period: number;
  periodQty: number;
  periodDetail: string | null;
  paymentType: number;
  cash_detail: string | null;
  BillPayment_detail: string | null;
  agencyId: string;
  agencyName: string;
  is_eOrderingOrders: number;
  is_BotOpenPOAuto: number;
  items: PoRequestListInterface[];
  [key: string]: any;
}
