export interface FooterData { 
  posCustomer_name: string;
  create_by_name: string;
  csServiceReq_time: string;
  remark: string;
}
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
    nextservicedate: string;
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
export interface CheckList_value {
  itemsNo1: ItemsNo1;
  itemsNo2: ItemsNo2;
  itemsNo3: ItemsNo3;
  itemsNo4: ItemsNo4;
  itemsNo5: ItemsNo5;
  itemsNo6: ItemsNo6;
  itemsNo7: ItemsNo7;
  itemsNo8: ItemsNo8;
  itemsNo9: ItemsNo9;
  itemsNo10: ItemsNo10;
  itemsNo11: ItemsNo11;
  itemsNo12: ItemsNo12;
  itemsNo13: ItemsNo13;
  itemsNo14: ItemsNo14;
  itemsNo15: ItemsNo15;
  itemsNo16: ItemsNo16;
  itemsNo17: ItemsNo17;
  itemsNo18: ItemsNo18;
  itemsNo19: ItemsNo19;
  itemsNo20: ItemsNo20;
  itemsNo21: ItemsNo21;
  itemsNo22: ItemsNo22;
  itemsNo23: ItemsNo23;
  itemsNo24: ItemsNo24;
  itemsNo25: ItemsNo25;
}

export interface ItemsNo25 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo24 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo23 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo22 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo21 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo20 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo19 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo18 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo17 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo16 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo15 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo14 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo13 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo12 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo11 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo10 {
  abnormalChecked: boolean;
  bottomleft: boolean;
  bottomright: boolean;
  normalChecked: boolean;
  note: string;
  radioChecked: string;
  topleft: boolean;
  topright: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo9 {
  normalChecked: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo8 {
  normalChecked: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo7 {
  normalChecked: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo6 {
  normalChecked: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo5 {
  normalChecked: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo4 {
  normalChecked: boolean;
  val1: boolean;
  val2: boolean;
  val3: boolean;
}

export interface ItemsNo3 {
  abnormalChecked: boolean;
  normalChecked: boolean;
}

export interface ItemsNo2 {
  abnormalChecked: boolean;
  normalChecked: boolean;
  note: string;
}

export interface ItemsNo1 {
  abnormalChecked: boolean;
  normalChecked: boolean;
  note: string;
}