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
