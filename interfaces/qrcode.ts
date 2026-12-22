export interface SaleTypeInfo {
  saleType: string;
  custName: string;
  creditType: string;
  creditTypeName: string;
}

export interface GenCashQRCodeRequest {
  Company: string;
  StateTaxID: string;
  CustID: string;
  Amount: string;
  TypeQRCode: string;
  SaleType: string;
  EmpCode: string;
}

export interface GenCashQRCodeResult {
  qrCode: string;
  createDate: string;
  headQRCode: string;
  remarkQRCode: string;
  typeQRCode: string;
}

export interface CashQRCodeHistoryRow {
  TypeQRCode: string | null;
  TypeShowQR: string | null;
  CompanyImg: string | null;
  CompanyName: string | null;
  CompanyNameEN: string | null;
  Company: string | null;
  CashRunno: string | null;
  Ref1: string | null;
  Ref2: string | null;
  Amount: number | null;
  QRCode: string | null;
  CreateBy: string | null;
  CreateName: string | null;
  CreateDate2: string | null;
  CreateDate3: string | null;
  CreateTime: string | null;
  HeadQRCode: string | null;
  RemarkQRCode: string | null;
  CMinute: number | null;
  IsExpire: number | boolean | null;
  TextApprove: string | null;
  IsApprove: number | boolean | null;
  ApproveDate: string | null;
  SearchList: string | null;
}

export interface CashQRCodeHistoryResponse {
  status: "success" | "error";
  results?: CashQRCodeHistoryRow[];
  error?: string;
}
