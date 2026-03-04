import { dot } from 'node:test/reporters';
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
  note: z.string().optional(),
});

export const radioItem = z.object({
  normalChecked: bool,
  abnormalChecked: bool,
  radioChecked: z.string().optional(),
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

// New: normalized quotation item (drop legacy fields: checked/total)
const quotationItemSchema = z
  .object({
    dot_left: stringFromInput,
    dot_right: stringFromInput,
    csRepairList_type_id: stringFromInput,
    checked: booleanFromInput.optional(), // legacy
    label: stringFromInput,
    total: numberFromInput.optional(), // legacy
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
    enable_topping: booleanFromInput,
    toppings: toppingsSchema,
  })
  .transform(({ checked: _checked, total: _total, ...rest }) => rest);

// Accept legacy order_list object (itemsNo1..N) OR new array; normalize to array
const quotationOrderListSchema = z.preprocess((val) => {
  if (Array.isArray(val)) return val;

  if (val && typeof val === 'object') {
    const values = Object.values(val as Record<string, unknown>).filter((v) => v != null);

    // if legacy items have "checked", keep only checked=true; otherwise keep all
    return values.filter((v: any) => {
      if (!v || typeof v !== 'object') return false;
      if (!('checked' in v)) return true;
      const c = (v as any).checked;
      if (c === undefined) return true;
      if (typeof c === 'boolean') return c;
      if (typeof c === 'number') return c === 1;
      if (typeof c === 'string') {
        const s = c.trim().toLowerCase();
        return s === '1' || s === 'true' || s === 'on' || s === 'yes';
      }
      return Boolean(c);
    });
  }

  return [];
}, z.array(quotationItemSchema));

export const checkTheCarCondition = z.object({
  nextservicedate: z.string().optional(),
  csServiceReq_id: z.string().optional(),
  serviceHistory: z.string().default('2'), // 1 = เคย, 2 = ไม่เคย
  AcceptDataInfo: bool.default(false),
  UnAcceptDataInfo: bool.default(false),

  csServiceReq_date: z.string().optional(),
  csServiceReq_time: z.string().optional(),
  is_consent_to_use: z.string().default(''),
  is_consent_to_check: bool,
  is_sefety_check: bool,

  ServiceType: z.object({
    Equipments_id: z.string().min(1, 'กรุณาเลือกทะเบียนรถ'),
    equipmentsDetail: z.object({
      EquipID: z.string().optional(),
      EquipDescription: z.string().optional(),
      xVehicleID_c: z.string().optional(),
      Brand: z.string().optional(),
      xBrand_c: z.string().optional(),
      xColor_c: z.string().optional(),
      color_name: z.string().optional(),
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
    Currentmileage: z.string().min(1, 'กรุณากรอกเลขไมล์ปัจจุบัน'), //เลขไมล์ปัจจุบัน
    Nextmileagere: z.string().min(1, 'กรุณากรอกเลขไมล์ครั้งถัดไป'), //เลขไมล์ครั้งถัดไป
    FuelLevel: z
      .preprocess((val) => {
        if (val === '' || val === null || val === undefined) return 0;
        if (typeof val === 'string') return Number(val.replace(/,/g, '').trim());
        return val;
      }, z.number().finite())
      .refine((val) => val >= 1, { message: 'กรุณาเลือกระดับเชื้อเพลิง' }), //ระดับเชื้อเพลิง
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
      radioChecked: z.string().optional(),
    }),
    itemsNo17: z.object({
      normalChecked: bool,
      val1: bool,
      val2: bool,
      radioChecked: z.string().optional(),
    }),

    itemsNo18: radioItem,

    itemsNo19: z.object({ normalChecked: bool, val1: bool, val2: bool, val3: bool }),

    itemsNo20: z.object({
      normalChecked: bool,
      val1: bool,
      val2: bool,
      val3: bool,
      radioChecked: z.string().optional(),
    }),

    itemsNo21: z.object({
      normalChecked: bool,
      topleft: bool,
      topright: bool,
      bottomleft: bool,
      bottomright: bool,
      val1: bool,
      radioChecked: z.string().optional(),
    }),
    itemsNo22: z.object({
      normalChecked: bool,
      topleft: bool,
      topright: bool,
      bottomleft: bool,
      bottomright: bool,
      val1: bool,
      radioChecked: z.string().optional(),
    }),

    itemsNo23: z.object({ normalChecked: bool, val1: bool, val2: bool }),

    itemsNo24: radioItem,
    itemsNo25: radioItem,
  }),

  total_amount: numberFromInput,
  remark: z.string().optional(),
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
    member_code: z.string().optional(),
    note: z.string().optional(),
    discount: numberFromInput,
    discount_type: numberFromInput, // was z.string().optional()
    order_list: quotationOrderListSchema.default([]),
  }),
});
