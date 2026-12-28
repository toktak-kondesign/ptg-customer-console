export interface OrderPickerProduct {
  Company: string;
  OrderNum: string;
  OrderLine: number;
  ItemCode: string;
  ItemName: string;
  Unit: string;
  NumToUse: number;
  Unit2?: string;
  ConvIUM?: string | null;
  ConvFactor?: number;
  NumToUse2?: number;
  TypeSale: string;
  ProdName: string;
  WorkCus: string | null;
  LocationCode: string | null;
  LocationName: string | null;
  Lattitude: number | null;
  Longitude: number | null;
  isLowStock?: boolean;
}

export interface OrderPickerResponse {
  status: string;
  results: OrderPickerProduct[];
  error?: string;
}

export interface PendingOrderSendLine {
  Line: number;
  OrderNum: string | null;
  OrderLine: number | null;
  ItemCode: string;
  ItemName: string;
  NumSend: number;
  Unit: string;
  TypeSale: string | null;
  WorkCus: string | null;
}

export interface PendingOrderSendRow extends PendingOrderSendLine {
  OrderCode: string;
  DateSend: string | null;
  SendStatus: string;
  TxtStatus: string;
  CarRegister: string | null;
  AllProduct: string | null;
  LocationCode: string | null;
  LocationName: string | null;
  Lattitude: number | null;
  Longitude: number | null;
}

export interface PendingOrderSendResponse {
  status: string;
  results: PendingOrderSendRow[];
  error?: string;
}
