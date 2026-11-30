export interface OrderPickerProduct {
  Company: string;
  OrderNum: string;
  OrderLine: number;
  ItemCode: string;
  ItemName: string;
  Unit: string;
  NumToUse: number;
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
