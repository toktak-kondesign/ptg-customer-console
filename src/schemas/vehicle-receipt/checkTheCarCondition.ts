import { z } from 'zod';

const booleanFromInput = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const v = val.trim().toLowerCase();
    if (v === 'on' || v === 'true' || v === '1') return true;
    if (v === 'false' || v === '0') return false;
  }
  return val;
}, z.boolean().optional());

// Accept: number | "123" | "1,234.50" | "" | null | undefined  -> number (default 0)
const numberFromInput = z
  .preprocess((val) => {
    if (val === '' || val === null || val === undefined) return 0;
    if (typeof val === 'string') return Number(val.replace(/,/g, '').trim());
    return val;
  }, z.number().finite())
  .default(0);

// add small aliases for readability + consistency
const bool = booleanFromInput;

// Accept: string | boolean | number | null | undefined -> string (tolerant)
const stringFromInput = z.preprocess((val) => {
  if (val === undefined || val === null) return undefined;
  if (typeof val === 'boolean') return val ? 'true' : '';
  if (typeof val === 'number') return String(val);
  return val;
}, z.string().optional());

export const normalItem = z.object({
  normalChecked: bool,
  checkedArray: z.array(z.string()).optional(),
});

export const normalAbnormalItem = z.object({
  normalChecked: bool,
  abnormalChecked: bool,
  note: stringFromInput,
});

export const radioItem = z.object({
  normalChecked: bool,
  abnormalChecked: bool,
  radioChecked: stringFromInput,
});

const toppingsItemSchema = z.object({
  code: z.string().optional(),
  stock: numberFromInput,
  cost: numberFromInput,
  price: numberFromInput,
});

// accept toppings as [] | object | "" | null/undefined -> []
const toppingsSchema = z
  .preprocess((val) => {
    if (val === '' || val === null || val === undefined) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'object') return [val];
    return val;
  }, z.array(toppingsItemSchema))
  .default([]);

// Quotation item: keep checked & total so data survives save→load round-trip
const quotationItemSchema = z.object({
  id: numberFromInput.optional(),
  dot_left: stringFromInput,
  dot_right: stringFromInput,
  csRepairList_type_id: stringFromInput,
  checked: booleanFromInput.optional(),
  label: stringFromInput,
  total: numberFromInput.optional(),
  code: stringFromInput,
  stock: numberFromInput,
  cost: numberFromInput,
  price: numberFromInput,
  note: stringFromInput,
  value_name: stringFromInput,
  discount: numberFromInput,
  discount_type: numberFromInput,
  status_serial_number: booleanFromInput,
  serial_number: stringFromInput,
  attribute_status: booleanFromInput,
  sku_code: stringFromInput,
  enable_toppings: booleanFromInput,
  toppings: toppingsSchema,
});

// Accept legacy order_list object (itemsNo1..N) OR new array; normalize to array
// Keep ALL items (including unchecked) so array indices stay consistent
const quotationOrderListSchema = z.preprocess((val) => {
  if (Array.isArray(val)) return val;

  if (val && typeof val === 'object') {
    return Object.values(val as Record<string, unknown>).filter(
      (v) => v != null && typeof v === 'object',
    );
  }

  return [];
}, z.array(quotationItemSchema));

export const checkTheCarCondition = z.object({
  nextservicedate: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().min(1, 'กรุณาเลือกวันที่เข้ารับบริการครั้งถัดไป')),
  csServiceReq_id: stringFromInput,
  serviceHistory: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().default('2')), // 1 = เคย, 2 = ไม่เคย
  AcceptDataInfo: bool.default(false),
  UnAcceptDataInfo: bool.default(false),

  csServiceReq_date: stringFromInput,
  csServiceReq_time: stringFromInput,
  is_consent_to_use: z.preprocess((val) => {
    if (val === undefined || val === null) return '';
    if (typeof val === 'boolean') return val ? '1' : '';
    if (typeof val === 'number') return String(val);
    return val;
  }, z.string()).default(''),
  is_consent_to_check: bool,
  is_sefety_check: bool,

  ServiceType: z.object({
    Equipments_id: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().min(1, 'กรุณาเลือกทะเบียนรถ')),
    equipmentsDetail: z.object({
      EquipID: stringFromInput,
      EquipDescription: stringFromInput,
      xVehicleID_c: stringFromInput,
      Brand: stringFromInput,
      xBrand_c: stringFromInput,
      xColor_c: stringFromInput,
      color_name: stringFromInput,
      equipType_code: stringFromInput,
      xFuelType_c: z.preprocess(
        (val) => {
          if (!Array.isArray(val)) return val;
          return val.map((v: any) => (typeof v === 'number' ? String(v) : v));
        },
        z.array(z.string()).optional(),
      ),
      carType_id: z.preprocess(
        (val) => {
          if (!Array.isArray(val)) return val;
          return val.map((v: any) => (typeof v === 'number' ? String(v) : v));
        },
        z.array(z.string()).optional(),
      ),
      tire_fl: numberFromInput,
      tire_fr: numberFromInput,
      tire_rl: numberFromInput,
      tire_rr: numberFromInput,
      tire_spare: numberFromInput,
    }),
  }),
  CustomerInfo: z.object({
    value: stringFromInput,
    label: stringFromInput,
    details: z.object({
      code: stringFromInput,
      firstname: stringFromInput,
      lastname: stringFromInput,
      sex: stringFromInput,
      address: stringFromInput,
      district: stringFromInput,
      province: stringFromInput,
      zipcode: stringFromInput,
      phonenumber: stringFromInput,
      email: stringFromInput,
    }),
  }),
  carCondition: z.object({
    Vehiclecondition: stringFromInput, //สภาพรถ
    Wheelcover: stringFromInput, //ฝาครอบล้อ
    Sparetire: stringFromInput, //ยางอะไหล่
    Currentmileage: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().min(1, 'กรุณากรอกเลขไมล์ปัจจุบัน')), //เลขไมล์ปัจจุบัน
    Nextmileagere: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().min(1, 'กรุณากรอกเลขไมล์ครั้งถัดไป')), //เลขไมล์ครั้งถัดไป
    FuelLevel: z
      .preprocess((val) => {
        if (val === '' || val === null || val === undefined) return 0;
        if (typeof val === 'string') return Number(val.replace(/,/g, '').trim());
        return val;
      }, z.number().finite())
      .default(0), //ระดับเชื้อเพลิง
    Oldtiresize: z.object({
      front: stringFromInput,
      rear: stringFromInput,
    }), //ขนาดยางเก่าติดรถ
    tirepressure: z.object({
      frontLeft: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().optional()),
      frontRight: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().optional()),
      rearLeft: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().optional()),
      rearRight: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().optional()),
      spare: z.preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string().optional()),
    }),
  }),

  CheckTheCarCondition: z.object({
    itemsNo1: normalAbnormalItem,
    itemsNo2: normalAbnormalItem,
    itemsNo3: normalAbnormalItem.omit({ note: true }), // ไม่มี note

    itemsNo4: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),
    itemsNo5: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),
    itemsNo6: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),
    itemsNo7: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),
    itemsNo8: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),
    itemsNo9: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),

    itemsNo10: radioItem,

    itemsNo11: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),
    itemsNo12: z.object({ normalChecked: bool, val1: bool, val2: bool }),
    itemsNo13: z.object({ normalChecked: bool, val1: bool, val2: bool }),

    itemsNo14: radioItem,

    itemsNo15: z.object({ normalChecked: bool, val1: bool, val2: bool }),
    itemsNo16: z.object({
      normalChecked: bool,
      val1: bool,
      val2: bool,
      radioChecked: stringFromInput,
    }),
    itemsNo17: z.object({
      normalChecked: bool,
      val1: bool,
      val2: bool,
      radioChecked: stringFromInput,
    }),

    itemsNo18: radioItem,

    itemsNo19: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),

    itemsNo20: z.object({
      normalChecked: bool,
      val1: bool,
      val2: bool,
      val3: bool,
      radioChecked: stringFromInput,
    }),

    itemsNo21: z.object({
      normalChecked: bool,
      topleft: bool,
      topright: bool,
      bottomleft: bool,
      bottomright: bool,
      val1: bool,
      radioChecked: stringFromInput,
    }),
    itemsNo22: z.object({
      normalChecked: bool,
      topleft: bool,
      topright: bool,
      bottomleft: bool,
      bottomright: bool,
      val1: bool,
      radioChecked: stringFromInput,
    }),

    itemsNo23: z.object({ normalChecked: bool, val1: bool, val2: bool }),

    itemsNo24: radioItem,
    itemsNo25: radioItem,
  }),

  BasicInspection: z
    .preprocess((val) => {
      if (Array.isArray(val)) return val;
      if (val && typeof val === 'object') return Object.values(val);
      return [];
    }, z.array(
      z.object({
        checked: booleanFromInput,
        label: stringFromInput,
        options: z.preprocess((val) => {
          if (Array.isArray(val)) return val;
          if (val && typeof val === 'object') return Object.values(val);
          return [];
        }, z.array(
          z.object({
            checked: booleanFromInput,
            text: stringFromInput,
          })
        )).default([]),
      })
    ))
    .default([]),

  total_amount: numberFromInput,
  remark: stringFromInput,
  csServiceReqStatus_id: z
    .preprocess(
      (val) =>
        val === '' || val === null || val === undefined
          ? 1
          : typeof val === 'string'
            ? Number(val.replace(/,/g, '').trim())
            : val,
      z.number().finite(),
    )
    .default(1), // accept "1" too

  quotation: z.object({
    member_code: stringFromInput,
    note: stringFromInput,
    discount: numberFromInput,
    discount_type: numberFromInput, // was z.string().optional()
    order_list: quotationOrderListSchema.default([]),
  }),
});
