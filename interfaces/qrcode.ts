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
