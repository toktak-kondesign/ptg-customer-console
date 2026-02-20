export interface EquipmentsType  {
        xVehicleID_c: string;
        Brand: string;
        xBrand_c: string;
        color_name: string;
        carType: [
            {
                carType_id: string;
                carType_name: string;
                rank_no: number;
                isChecked: boolean;
            }
        ],
        xFuelType: [
            {
                fuel_type_id: string;
                type_name: string;
                rank_no: number;
                isChecked: boolean;
            }
        ]

};
export interface HeaderType  {
        csServiceReq_date: string;
        csServiceReq_time: string;
        csTicket_no: string;
    };

export interface CustomerType  {
    name: string;
    sex: string;
    address: string;
    district: string;
    province: string;
    zipcode: string;
    email: string;
    phonenumber: string;
};
export interface CarInspectionType  {
    Currentmileage: string;
    FuelLevel: number;
    Nextmileagere: string;
    Sparetire: string;
    Vehiclecondition: string;
    Wheelcover: string;
    Oldtiresize: {
        front: string;
        rear: string;
    }
    tirepressure: {
        frontLeft: string;
        frontRight: string;
        rearLeft: string;
        rearRight: string;
        spare: string;
    }
}

export interface Quotation {
  member_code: string;
  note: string;
  discount: number;
    discount_type: number;
    total_amount: number;
  order_list: OrderlistItem[];
}
export interface OrderlistItem {
  id: number;
  label: string;
  csRepairList_type_id: string;
  code: string;
  stock: number;
  cost: number;
  price: number;
  total: number;
  note: string;
  value_name: string;
  discount: number;
  discount_type: number;
  status_serial_number: boolean;
  serial_number: boolean;
  attribute_status: boolean;
  sku_code: string;
  enable_toppings: boolean;
  toppings: unknown[];
  checked: boolean;
  dot_left: string;
  dot_right: string;
}