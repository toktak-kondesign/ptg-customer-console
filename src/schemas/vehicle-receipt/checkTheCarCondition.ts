import Item from 'antd/es/list/Item';
import { dot } from 'node:test/reporters';
import { check, z } from 'zod';
export const normalItem = z.object({
  normalChecked: z.boolean().optional(),
  checkedArray: z.array(z.string()).optional(),
});

export const normalAbnormalItem = z.object({
  normalChecked: z.boolean().optional(),
  abnormalChecked: z.boolean().optional(),
  note: z.string().optional(),
});

export const radioItem = z.object({
  normalChecked: z.boolean().optional(),
  abnormalChecked: z.boolean().optional(),
  radioChecked: z.string().optional(),
});
export const checkTheCarCondition = z.object({
  csServiceReq_id: z.string().optional(),
  serviceHistory: z.string().default('2'), // 1 = เคย, 2 = ไม่เคย
  AcceptDataInfo: z.boolean().default(false),
  UnAcceptDataInfo: z.boolean().default(false),

  csServiceReq_date: z.string().optional(),
  csServiceReq_time: z.string().optional(),
  is_consent_to_use: z
    .string()
    .nullable()
    .refine((val) => val === '1', {
      message: 'ขออภัยคุณไม่ได้ยินยอม',
    }),
  is_consent_to_check: z.boolean().optional(),
  is_sefety_check: z.boolean().optional(),
  ServiceType: z.object({
    Equipments_id: z.string().min(1, 'กรุณาเลือกทะเบียนรถ'),
    equipmentsDetail: z.object({
      EquipID: z.string().optional(),
      EquipDescription: z.string().optional(),
      xVehicleID_c: z.string().optional(),
      Brand: z.string().optional(),
      xBrand_c: z.string().optional(),
      xColor_c: z.string().optional(),
      equipType_code: z.string().optional(),
      xFuelType_c: z.array(z.string()).optional(),
      carType_id: z.array(z.string()).optional(),
    }),
  }),
  CustomerInfo: z.object({
    value: z.string().optional(),
    label: z.string().optional(),
    details: z.object({
      code: z.string().optional(),
      firstname: z.string().optional(),
      lastname: z.string().optional(),
      sex: z.string().optional(),
      address: z.string().optional(),
      district: z.string().optional(),
      province: z.string().optional(),
      zipcode: z.string().optional(),
      phonenumber: z.string().optional(),
      email: z.string().optional(),
    }),
  }),
  carCondition: z.object({
    Vehiclecondition: z.string().optional(), //สภาพรถ
    Wheelcover: z.string().optional(), //ฝาครอบล้อ
    Sparetire: z.string().optional(), //ยางอะไหล่
    Currentmileage: z.string().optional(), //เลขไมล์ปัจจุบัน
    Nextmileagere: z.string().optional(), //เลขไมล์ครั้งถัดไป
    FuelLevel: z.number().default(0), //ระดับเชื้อเพลิง
    Oldtiresize: z.object({
      front: z.string().optional(),
      rear: z.string().optional(),
    }), //ขนาดยางเก่าติดรถ
    tirepressure: z.object({
      frontLeft: z.string().optional(),
      frontRight: z.string().optional(),
      rearLeft: z.string().optional(),
      rearRight: z.string().optional(),
      spare: z.string().optional(),
    }),
  }),
  CheckTheCarCondition: z.object({
    itemsNo1: normalAbnormalItem,
    itemsNo2: normalAbnormalItem,
    itemsNo3: normalAbnormalItem.omit({ note: true }), // ไม่มี note

    itemsNo4: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo5: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo6: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo7: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo8: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo9: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo10: radioItem,
    itemsNo11: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo12: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
    }),
    itemsNo13: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
    }),
    itemsNo14: radioItem,
    itemsNo15: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
    }),
    itemsNo16: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      radioChecked: z.string().optional(),
    }),
    itemsNo17: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      radioChecked: z.string().optional(),
    }),
    itemsNo18: radioItem,
    itemsNo19: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
    }),
    itemsNo20: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
      val3: z.boolean().optional(),
      radioChecked: z.string().optional(),
    }),
    itemsNo21: z.object({
      normalChecked: z.boolean().optional(),
      topleft: z.boolean().optional(),
      topright: z.boolean().optional(),
      bottomleft: z.boolean().optional(),
      bottomright: z.boolean().optional(),
      val1: z.boolean().optional(),
      radioChecked: z.string().optional(),
    }),
    itemsNo22: z.object({
      normalChecked: z.boolean().optional(),
      topleft: z.boolean().optional(),
      topright: z.boolean().optional(),
      bottomleft: z.boolean().optional(),
      bottomright: z.boolean().optional(),
      val1: z.boolean().optional(),
      radioChecked: z.string().optional(),
    }),
    itemsNo23: z.object({
      normalChecked: z.boolean().optional(),
      val1: z.boolean().optional(),
      val2: z.boolean().optional(),
    }),
    itemsNo24: radioItem,
    itemsNo25: radioItem,
  }),
  total_amount: z.number().default(0),
  remark: z.string().optional(),
  csServiceReqStatus_id: z.number().default(1), // สถานะคำขอบริการ 1=รอรับรถ 2=รับรถแล้ว 3=ยกเลิก

  quotation: z.object({
    member_code: z.string().optional(),
    note: z.string().optional(),
    discount: z.number().default(0),
    discount_type: z.string().optional(),
    order_list: z.object({
      order_list_tyre: z.object({
        check_tyre: z.boolean().optional(),
        front: z.object({
          product_id: z.string().optional(),
          dotLeft: z.string().optional(),
          dotRight: z.string().optional(),
          note: z.string().optional(),
          discount: z.number().default(0),
          discount_type: z.string().default(''),
          code: z.string().optional(),
          stock: z.number().default(0),
          cost: z.number().default(0),
          price: z.number().default(0),
          status_serial_number: z.boolean().optional(),
          serial_number: z.string().optional(),
          attribute_status: z.string().optional(),
          sku_code: z.string().optional(),
          enable_topping: z.boolean().optional(),
          toppings: z
            .array(
              z.object({
                code: z.string().optional(),
                stock: z.number().default(0),
                cost: z.number().default(0),
                price: z.number().default(0),
              }),
            )
            .optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        rear: z.object({
          product_id: z.string().optional(),
          dotLeft: z.string().optional(),
          dotRight: z.string().optional(),
          note: z.string().optional(),
          discount: z.number().default(0),
          discount_type: z.string().default(''),
          code: z.string().optional(),
          stock: z.number().default(0),
          cost: z.number().default(0),
          price: z.number().default(0),
          status_serial_number: z.boolean().optional(),
          serial_number: z.string().optional(),
          attribute_status: z.string().optional(),
          sku_code: z.string().optional(),
          enable_topping: z.boolean().optional(),
          toppings: z
            .array(
              z.object({
                code: z.string().optional(),
                stock: z.number().default(0),
                cost: z.number().default(0),
                price: z.number().default(0),
              }),
            )
            .optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo1: z.object({
          val1: z.boolean().optional(),
          val2: z.boolean().optional(),
          val3: z.boolean().optional(),
          val4: z.boolean().optional(),
          val5: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo2: z.object({
          val1: z.boolean().optional(),
          val2: z.boolean().optional(),
          val3: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo3: z.object({
          val1: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo4: z.object({
          val1: z.boolean().optional(),
          val2: z.boolean().optional(),
          val3: z.boolean().optional(),
          val4: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo5: z.object({
          val1: z.boolean().optional(),
          val2: z.boolean().optional(),
          val3: z.boolean().optional(),
          val4: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo6: z.object({
          val1: z.boolean().optional(),
          val2: z.boolean().optional(),
          val3: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo7: z.object({
          val1: z.boolean().optional(),
          val2: z.boolean().optional(),
          val3: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
        itemsNo8: z.object({
          val1: z.boolean().optional(),
          qty: z.number().default(0),
          unit_price: z.number().default(0),
          totalprice: z.number().default(0),
        }),
      }),
    }),
  }),
});
