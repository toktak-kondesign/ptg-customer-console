import { z } from 'zod';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';

export type VehicleReceiptForm = z.infer<typeof checkTheCarCondition>;

export type QuotationOrderListItem = {
  code?: string;
  stock: number;
  cost: number;
  price: number;
  note?: string;
  discount: number;
  discount_type?: string;
  status_serial_number?: boolean;
  serial_number?: string;
  attribute_status?: boolean;
  sku_code?: string;
  enable_topping?: boolean;
  toppings?: unknown;
};

const toNumber = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value === null || value === undefined) return 0;
  const n = Number(String(value).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : 0;
};

const toString = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  return String(value);
};

const toBoolean = (value: unknown): boolean => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase();
    if (v === 'on' || v === 'true' || v === '1') return true;
  }
  return false;
};

export const buildQuotationOrderList = (formData: VehicleReceiptForm): QuotationOrderListItem[] => {
  const out: QuotationOrderListItem[] = [];

  const tyre = formData?.quotation?.order_list?.order_list_tyre;
  if (!tyre) return out;

  const pushIfValid = (item: Partial<QuotationOrderListItem>) => {
    const stock = toNumber(item.stock);
    const price = toNumber(item.price);

    if (!stock || stock <= 0) return;

    out.push({
      code: toString(item.code) || undefined,
      stock,
      cost: toNumber(item.cost),
      price,
      note: toString(item.note) || undefined,
      discount: toNumber(item.discount),
      discount_type: toString(item.discount_type) || undefined,
      status_serial_number: toBoolean(item.status_serial_number),
      serial_number: toString(item.serial_number) || undefined,
      attribute_status: toBoolean(item.attribute_status),
      sku_code: toString(item.sku_code) || undefined,
      enable_topping: toBoolean(item.enable_topping),
      toppings: item.toppings ?? [],
    });
  };

  // TYRE front / rear (ใช้ qty เป็น stock, unit_price เป็น price)
  if (toBoolean(tyre.check_tyre)) {
    pushIfValid({
      code: tyre.front?.code,
      stock: tyre.front?.qty,
      cost: tyre.front?.cost,
      price: tyre.front?.unit_price,
      note: tyre.front?.note,
      discount: tyre.front?.discount,
      discount_type: tyre.front?.discount_type,
      status_serial_number: tyre.front?.status_serial_number,
      serial_number: tyre.front?.serial_number,
      attribute_status: tyre.front?.attribute_status as unknown as boolean,
      sku_code: tyre.front?.sku_code,
      enable_topping: tyre.front?.enable_topping,
      toppings: tyre.front?.toppings,
    });

    pushIfValid({
      code: tyre.rear?.code,
      stock: tyre.rear?.qty,
      cost: tyre.rear?.cost,
      price: tyre.rear?.unit_price,
      note: tyre.rear?.note,
      discount: tyre.rear?.discount,
      discount_type: tyre.rear?.discount_type,
      status_serial_number: tyre.rear?.status_serial_number,
      serial_number: tyre.rear?.serial_number,
      attribute_status: tyre.rear?.attribute_status as unknown as boolean,
      sku_code: tyre.rear?.sku_code,
      enable_topping: tyre.rear?.enable_topping,
      toppings: tyre.rear?.toppings,
    });
  }

  // TYRE service itemsNo1..8 (ใช้ stock เป็นจำนวน)
  for (let i = 1; i <= 8; i++) {
    const tyreRecord = tyre as unknown as Record<string, unknown>;
    const it = tyreRecord[`itemsNo${i}`] as Record<string, unknown> | undefined;
    if (!toBoolean(it?.checked)) continue;

    pushIfValid({
      code: toString(it?.code) || undefined,
      stock: toNumber(it?.stock),
      cost: toNumber(it?.cost),
      price: toNumber(it?.price),
      note: toString(it?.note) || undefined,
      discount: toNumber(it?.discount),
      discount_type: toString(it?.discount_type) || undefined,
      status_serial_number: toBoolean(it?.status_serial_number),
      serial_number: toString(it?.serial_number) || undefined,
      attribute_status: toBoolean(it?.attribute_status),
      sku_code: toString(it?.sku_code) || undefined,
      enable_topping: toBoolean(it?.enable_topping),
      toppings: it?.toppings,
    });
  }

  return out;
};
