import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
// import { OrderRepairInformationProps, OrderData } from '@/types/vehicle-receipt';
import Image from 'next/image';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
// import Select2 from '@/components/ui/select/Select2Api';
import Select2 from '@/components/ui/select/Select2ApiPMCar';
import { Control, UseFormRegister, FieldErrors, UseFormSetValue } from 'react-hook-form';
import { z } from 'zod';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';

type FormValues = z.infer<typeof checkTheCarCondition>;
type Props = {
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
  getValues: (field: string) => any;
  errors: FieldErrors<FormValues>;
  isChecked?: boolean;
  watch: (field: string) => any;
};

// ✅ move to module-scope (avoid TDZ/runtime issues in modals)
const select2WrapperClass = '!text-[9px]';
const select2ControlClass =
  '!min-h-[22px] !text-[9px] !rounded !border !border-gray-200 !bg-white !px-1.5 !py-0.5 !shadow-none hover:!border-gray-400 focus:!border-green-500 focus:!ring-1 focus:!ring-green-200';
const select2BoxClass = '!min-h-[22px] !p-0 !px-1.5 !py-0.5 !shadow-none !border !border-gray-200 !rounded';

// ✅ prettier modal primitives (consistent look)
const modalBackdropClass =
  'fixed inset-0 z-[999] flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4';
const modalCardClass =
  'w-full rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 overflow-hidden';
const modalHeaderClass = 'px-6 pt-6 pb-4 border-b border-gray-100';
const modalBodyClass = 'px-6 py-5';
const modalFooterClass = 'px-6 pb-6 pt-2 flex items-center justify-center gap-3';
const modalTitleClass = 'text-center text-2xl font-bold tracking-tight text-gray-800';
const modalPrimaryBtnClass =
  'rounded-xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60';
const modalSecondaryBtnClass =
  'rounded-xl bg-gray-700 px-8 py-3 text-base font-bold text-white shadow-sm transition hover:bg-gray-800';
const modalTextInputClass =
  'mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-right text-base shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100';

// ✅ prettier Select2 for modals only (avoid affecting table selects)
const modalSelect2WrapperClass =
  'w-full !min-h-[44px] !rounded-xl !bg-white !text-[14px] !text-gray-800';
const modalSelect2ControlClass =
  '!min-h-[44px] !w-full !rounded-xl !border !border-gray-200 !bg-white !px-3 !py-2 !text-[14px] !text-gray-800 !shadow-sm ' +
  'transition ' +
  'hover:!border-gray-300 focus:!border-blue-500 focus:!ring-4 focus:!ring-blue-100 ' +
  'disabled:!opacity-60 disabled:!cursor-not-allowed';
const modalSelect2BoxClass = '!p-0 !border-0 !shadow-none';

export default function OrderRepairInformation({ register, setValue, watch, getValues }: Props) {
  const getModalRoot = () => {
    if (typeof document === 'undefined') return null;
    return document.getElementById('vehicle-receipt-modal-root') || document.body;
  };

  // ✅ number helper (fix: toNumber is not defined)
  const toNumber = useCallback((v: any) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    const s = String(v ?? '').replace(/,/g, '').trim();
    if (s === '') return 0;
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }, []);

  // ✅ force stock/qty to be integer >= 0
  const toInt = useCallback(
    (v: any) => {
      const n = toNumber(v);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.trunc(n));
    },
    [toNumber],
  );

  // ✅ block non-integer typing in number inputs (e/E/+/-/.)
  const blockNonIntegerKeys = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    const blocked = ['e', 'E', '+', '-', '.'];
    if (blocked.includes(e.key)) e.preventDefault();
  }, []);

  // ✅ format number with commas for display (right-aligned)
  const formatComma = useCallback((value: any) => {
    const num = toNumber(value);
    if (num === 0) return '';
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }, [toNumber]);

  // ✅ register helper: always store stock as number (int) in RHF state
  const registerStock = useCallback(
    (name: any, options?: any) =>
      register(name, {
        setValueAs: (v: any) => toInt(v),
        ...options,
      }),
    [register, toInt],
  );

  // ✅ clear order item values when checkbox is unchecked
  const clearOrderItem = useCallback(
    (index: number, pickerKey?: string) => {
      setValue(`quotation.order_list.${index}.stock` as any, 0, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.price` as any, 0, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.total` as any, 0, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.note` as any, '', { shouldDirty: true });
      setValue(`quotation.order_list.${index}.value_name` as any, '', { shouldDirty: true });
      setValue(`quotation.order_list.${index}.sku_code` as any, '', { shouldDirty: true });
      setValue(`quotation.order_list.${index}.code` as any, '', { shouldDirty: true });
      setValue(`quotation.order_list.${index}.cost` as any, 0, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.discount` as any, 0, { shouldDirty: true });
      if (pickerKey) {
        setPickerSelected((prev) => {
          const next = { ...prev };
          delete next[pickerKey];
          return next;
        });
      }
    },
    [setValue],
  );

  const [masterDataOptions, setMasterDataOptions] = useState<any>([
    {
      label: 'ยางรถยนต์',
      items: [],
    },
    {
      label: 'น้ำมันเครื่อง',
      items: [],
    },
    {
      label: 'ใส้กรองน้ำมันเครื่อง',
      items: [],
    },
    {
      label: 'ไส้กรองอากาศ',
      items: [],
    },
    {
      label: 'ไส้กรองแอร์',
      items: [],
    },
    {
      label: 'น้ำมันเกียร์',
      items: [],
    },
    {
      label: 'น้ำมันเฟืองท้าย',
      items: [],
    },
    {
      label: 'BRAKES',
      items: [],
    },
    {
      label: 'โช๊ค',
      items: [],
    },
    {
      label: 'แบตเตอรี่',
      items: [],
    },
    {
      label: 'น้ำมันเบรค DOT',
      items: [],
    },
  ]);
  const [dataApi, setDataApi] = useState<any>([]);

  // ✅ track sub-checkboxes for เจียรจาน (18) and เปลี่ยนจาน (19)
  const [discSubChecks, setDiscSubChecks] = useState({
    grinding_front: false,  // เจียรจาน หน้า
    grinding_rear: false,   // เจียรจาน หลัง
    change_front: false,    // เปลี่ยนจาน หน้า
    change_rear: false,     // เปลี่ยนจาน หลัง
  });

  // ✅ track radio for สลับยาง/ถ่วงล้อ (1): แม็ก or กระทะ (mutually exclusive) + 2 ล้อ / 4 ล้อ
  const [tyreBalanceChecks, setTyreBalanceChecks] = useState({
    type: '' as '' | 'mag' | 'pan',    // แม็ก or กระทะ (radio, เลือกได้อันเดียว)
    wheels: '' as '' | '2' | '4',      // 2 ล้อ or 4 ล้อ
  });

  // ✅ track radio for ตั้งศูนย์ (2): 2 ล้อ / 4 ล้อ
  const [alignmentWheels, setAlignmentWheels] = useState<'' | '2' | '4'>('');

  // ✅ track radio for ตรวจเช็กทำความสะอาดเบรก (17): น้ำยาล้างเบรก
  const [brakeCleanChecked, setBrakeCleanChecked] = useState(false);

  const fetchCategory = useCallback(async () => {
    try {
      const result = await VehicleReceiptApi.fetchCategory();
      const res = Array.isArray(result) ? result : (result as any)?.data || [];
      console.log('fetchCategory res', res);
      const grouped = normalizeCategory(res);
      console.log('grouped', grouped);
      setDataApi(grouped);
      // setCateTRYE(grouped.filter((item: any) => item.name === 'TRYE / ยาง'));
      // setCateBRAKES(grouped.filter((item: any) => item.name === 'BRAKES / ระบบเบรค'));
    } catch {}
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!mounted) return;
      await fetchCategory();
    })();
    return () => {
      mounted = false;
    };
  }, [fetchCategory]);
  useEffect(() => {
    // console.log('dataApi', dataApi);
    const CATE_TRYE = dataApi.find((item: any) => item.name === 'TRYE / ยาง');
    const CATE_MAINTENANCE = dataApi.find((item: any) => item.name === 'MAINTENANCE / บำรุงรักษา');
    const BRAKES = dataApi.find((item: any) => item.name === 'BRAKES / ระบบเบรค');
    const CATE_SUSPENSION = dataApi.find((item: any) => item.name === 'SUSPENSION / ช่วงล่าง');
    const CATE_ELECTRICITY = dataApi.find((item: any) => item.name === 'ELECTRICITY / ไฟฟ้า');
    // console.log('CATE_MAINTENANCE', CATE_MAINTENANCE);
    // console.log('BRAKES', BRAKES);
    // console.log('SUSPENSION', CATE_SUSPENSION);
    const TARGET_LABELS = [
      'ใส้กรองน้ำมันเครื่อง',
      'ไส้กรองอากาศ',
      'ไส้กรองแอร์',
      'น้ำมันเกียร์',
      'น้ำมันเฟืองท้าย',
    ];

    // con
    if (CATE_MAINTENANCE?.products) {
      setMasterDataOptions((prev: any[]) =>
        prev.map((group: any) => {
          const product = CATE_MAINTENANCE.products.find(
            (prod: any) => TARGET_LABELS.includes(prod.name) && prod.name === group.label,
          );
          // console.log('product', product);
          if (!product) return group;

          return {
            ...group,
            items:
              product.sku_list?.map((sku: any) => ({
                label: sku.options?.[0]?.name || '',
                value: sku.sku || sku._id,
                code: product.code || '',
                product_meta: {
                  attribute_status: product.attribute_status ?? false,
                  discount: product.discount ?? 0,
                  discount_type: product.discount_type ?? 1,
                  enable_toppings: product.enable_toppings ?? false,
                  serial_number: product.serial_number ?? false,
                  status_serial_number: product.status_serial_number ?? false,
                },
                item: {
                  list: sku,
                },
              })) || [],
          };
        }),
      );
      console.log('CATE_SUSPENSION', CATE_SUSPENSION);
      const item_oil = buildThreeLevelData(CATE_MAINTENANCE, 'น้ำมันเครื่อง');
      const TRYE = buildThreeLevelData(CATE_TRYE, 'ยางรถยนต์');
      const SUSPENSION = buildTwoLevelDataproducts(CATE_SUSPENSION, 'โช๊ครถยนต์');
      const BATTERY = CATE_ELECTRICITY ? buildTwoLevelDataproducts(CATE_ELECTRICITY, 'แบตเตอรี่') : [];
      console.log('SUSPENSION', SUSPENSION);
      console.log('BATTERY', BATTERY);
      setMasterDataOptions((prev: any[]) =>
        prev.map((group: any) => {
          if (group.label === 'น้ำมันเครื่อง') {
            return {
              ...group,
              items: item_oil.map((io) => ({
                label: io.group,
                items: io.subgroups.map((sg: any) => ({
                  label: sg.subgroup,
                  items: sg.items,
                })),
              })),
            };
          }

          // ยางรถยนต์ (item_type)
          if (group.label === 'ยางรถยนต์') {
            return {
              ...group,
              items: TRYE.map((io: any) => ({
                label: io.group,
                items: io.subgroups.map((sg: any) => ({
                  label: sg.subgroup,
                  items: sg.items,
                })),
              })),
            };
          }
          // โช๊ค (2-level: กลุ่ม -> SKU)
          if (group.label === 'โช๊ค') {
            return {
              ...group,
              items: SUSPENSION.map((io: any) => ({
                label: io.group,
                items: io.items, // <-- must be [{label,value,list}] for mode:'two'
              })),
            };
          }
          // แบตเตอรี่ (2-level: ยี่ห้อ -> รุ่น)
          if (group.label === 'แบตเตอรี่') {
            return {
              ...group,
              items: BATTERY.map((io: any) => ({
                label: io.group,
                items: io.items,
              })),
            };
          }

          return group;
        }),
      );
      // console.log('item_oil', item_oil);
    }
    if (BRAKES?.products) {
      const cate_brakes = BRAKES.products.find((prod: any) => prod.name === 'ผ้าเบรค');
      const item_brakes: any[] = [];
      cate_brakes?.sku_list?.forEach((sku: any) => {
        const cateName = sku.options[0]?.name || '';
        let cate = item_brakes.find((i) => i.cate === cateName);

        if (!cate) {
          cate = { cate: cateName, item: [] };
          item_brakes.push(cate);
        }

        cate.item.push({
          label: sku.options[1]?.name || '',
          value: sku._id, // <-- make value unique + retrievable
          list: sku,
          code: cate_brakes?.code || '',
          product_meta: {
            attribute_status: cate_brakes?.attribute_status ?? false,
            discount: cate_brakes?.discount ?? 0,
            discount_type: cate_brakes?.discount_type ?? 1,
            enable_toppings: cate_brakes?.enable_toppings ?? false,
            serial_number: cate_brakes?.serial_number ?? false,
            status_serial_number: cate_brakes?.status_serial_number ?? false,
          },
        });
      });

      // น้ำมันเบรค DOT (flat 1-level SKU list)
      const cate_brake_dot = BRAKES.products.find((prod: any) => prod.name === 'น้ำมันเบรค DOT');

      setMasterDataOptions((prev: any[]) =>
        prev.map((group: any) => {
          if (group.label === 'BRAKES') {
            return {
              ...group,
              items: item_brakes.map((ib) => ({
                label: ib.cate,
                items: ib.item,
              })),
            };
          }
          if (group.label === 'น้ำมันเบรค DOT' && cate_brake_dot) {
            return {
              ...group,
              items:
                cate_brake_dot.sku_list?.map((sku: any) => ({
                  label: sku.options?.[0]?.name || '',
                  value: sku.sku || sku._id,
                  code: cate_brake_dot.code || '',
                  product_meta: {
                    attribute_status: cate_brake_dot.attribute_status ?? false,
                    discount: cate_brake_dot.discount ?? 0,
                    discount_type: cate_brake_dot.discount_type ?? 1,
                    enable_toppings: cate_brake_dot.enable_toppings ?? false,
                    serial_number: cate_brake_dot.serial_number ?? false,
                    status_serial_number: cate_brake_dot.status_serial_number ?? false,
                  },
                  item: {
                    list: sku,
                  },
                })) || [],
            };
          }
          return group;
        }),
      );
    }
  }, [dataApi]);

  useEffect(() => {
    console.log('masterDataOptions', masterDataOptions);
  }, [masterDataOptions]);

  const normalizeCategory = (list: any[]) => {
    const mainCategories = list.filter((item) => item.parent_id == null);

    const childCategories = list.filter((item) => item.parent_id != null);

    return mainCategories.map((main) => ({
      ...main,
      childCategories: childCategories.filter((child) => child.parent_id === main._id),
    }));
  };
  const stocks = watch('quotation.order_list')?.map((i: any) => i?.stock);
  const prices = watch('quotation.order_list')?.map((i: any) => i?.price);

  useEffect(() => {
    const orderList = getValues('quotation.order_list') || [];

    orderList.forEach((item: any, index: number) => {
      if (item?.stock === undefined || item?.stock === null) return;

      const qty = toInt(item.stock);
      const price = toNumber(item.price);
      const total = qty * price;

      if (toNumber(item.total) !== total) {
        setValue(`quotation.order_list.${index}.total`, total, {
          shouldDirty: false,
          shouldTouch: false,
        });
      }
    });
  }, [stocks, prices, setValue, getValues, toNumber, toInt]);

  useEffect(() => {
    const orderList = getValues('quotation.order_list') || [];
    const sum = orderList.reduce((acc: number, item: any) => acc + toNumber(item?.total), 0);

    if (toNumber(getValues('total_amount')) !== sum) {
      setValue('total_amount' as any, sum, { shouldDirty: false, shouldTouch: false });
    }
  }, [stocks, prices, setValue, getValues, toNumber]);

  // ✅ Restore sub-option states from saved form data (edit mode)
  const orderListChecked = watch('quotation.order_list')?.map((i: any) => i?.checked);
  const orderListNotes = watch('quotation.order_list')?.map((i: any) => i?.note);
  const [hasRestoredSubOptions, setHasRestoredSubOptions] = useState(false);

  useEffect(() => {
    if (hasRestoredSubOptions) return;
    const orderList = getValues('quotation.order_list') || [];
    // Wait until data is actually loaded (at least one item checked)
    const anyChecked = orderList.some((item: any) => item?.checked);
    if (!anyChecked) return;

    setHasRestoredSubOptions(true);

    // --- สลับยาง/ถ่วงล้อ (index 1) ---
    const item1 = orderList[1];
    if (item1?.checked) {
      const note1 = String(item1.note || '');
      let type: '' | 'mag' | 'pan' = '';
      let wheels: '' | '2' | '4' = '';
      if (note1.includes('แม็ก')) type = 'mag';
      else if (note1.includes('กระทะ')) type = 'pan';
      if (note1.includes('2 ล้อ')) wheels = '2';
      else if (note1.includes('4 ล้อ')) wheels = '4';
      if (type || wheels) setTyreBalanceChecks({ type, wheels });
    }

    // --- ตั้งศูนย์ (index 2) ---
    const item2 = orderList[2];
    if (item2?.checked) {
      const note2 = String(item2.note || '');
      if (note2.includes('4 ล้อ')) setAlignmentWheels('4');
      else if (note2.includes('2 ล้อ')) setAlignmentWheels('2');
      else if (note2 && note2 !== '-') setAlignmentWheels('2'); // default if note exists
    }

    // --- ตรวจเช็กทำความสะอาดเบรก (index 17) ---
    const item17 = orderList[17];
    if (item17?.checked && item17?.price > 0) {
      setBrakeCleanChecked(true);
    }

    // --- เจียรจาน (index 18) ---
    const item18 = orderList[18];
    if (item18?.checked) {
      const note18 = String(item18.note || '');
      setDiscSubChecks(prev => ({
        ...prev,
        grinding_front: note18.includes('หน้า'),
        grinding_rear: note18.includes('หลัง'),
      }));
    }

    // --- เปลี่ยนจาน (index 19) ---
    const item19 = orderList[19];
    if (item19?.checked) {
      const note19 = String(item19.note || '');
      setDiscSubChecks(prev => ({
        ...prev,
        change_front: note19.includes('หน้า'),
        change_rear: note19.includes('หลัง'),
      }));
    }
  }, [orderListChecked, orderListNotes, getValues, hasRestoredSubOptions]);

  const filterProductOptions = (productOptions: any[], productName: string) => {
    const found = productOptions.find((item: any) => item.label === productName);

    return found?.items || [];
  };
  function buildTwoLevelDataproducts(parent: any, cateName: string) {
    const result: any[] = [];

    const category = parent.products?.find((p: any) => p.name === cateName);
    if (!category) return result;

    category.sku_list?.forEach((sku: any) => {
      const subgroupName = sku.options?.[0]?.name || '';
      const itemName = sku.options?.[1]?.name || '';

      let subgroup = result.find((s: any) => s.group === subgroupName);

      if (!subgroup) {
        subgroup = {
          group: subgroupName,
          items: [],
        };
        result.push(subgroup);
      }

      // ป้องกัน item ซ้ำ
      if (!subgroup.items.find((i: any) => i.value === sku._id)) {
        subgroup.items.push({
          label: itemName,
          value: sku._id,
          list: sku,
          code: category.code || '',
          product_meta: {
            attribute_status: category.attribute_status ?? false,
            discount: category.discount ?? 0,
            discount_type: category.discount_type ?? 1,
            enable_toppings: category.enable_toppings ?? false,
            serial_number: category.serial_number ?? false,
            status_serial_number: category.status_serial_number ?? false,
          },
        });
      }
    });

    return result;
  }

  function buildThreeLevelData(parent: any, cateName: string) {
    const result: any[] = [];
    const category = parent.childCategories?.find((c: any) => c.name === cateName);

    if (!category) return result;

    category.products?.forEach((prod: any) => {
      // level 1 : group = product.name
      let group = result.find((g) => g.group === prod.name);
      if (!group) {
        group = {
          group: prod.name,
          subgroups: [],
        };
        result.push(group);
      }

      // level 2 + 3
      prod.sku_list?.forEach((sku: any) => {
        const subgroupName = sku.options?.[0]?.name || '';
        const itemName = sku.options?.[1]?.name || '';

        let subgroup = group.subgroups.find((s: any) => s.subgroup === subgroupName);

        if (!subgroup) {
          subgroup = {
            subgroup: subgroupName,
            items: [],
          };
          group.subgroups.push(subgroup);
        }

        subgroup.items.push({
          label: itemName,
          value: sku._id,
          list: sku,
          code: prod.code || '',
          product_meta: {
            attribute_status: prod.attribute_status ?? false,
            discount: prod.discount ?? 0,
            discount_type: prod.discount_type ?? 1,
            enable_toppings: prod.enable_toppings ?? false,
            serial_number: prod.serial_number ?? false,
            status_serial_number: prod.status_serial_number ?? false,
          },
        });
      });
    });

    return result;
  }

  // --- Tyre picker state (UI like screenshot) ---
  type ProductMeta = {
    attribute_status: boolean;
    discount: number;
    discount_type: number;
    enable_toppings: boolean;
    serial_number: boolean;
    status_serial_number: boolean;
  };
  type TyreSkuItem = { label: string; value: string; list: any; code?: string; product_meta?: ProductMeta };
  type TyreSelection = {
    brand?: string;
    model?: string;
    sku?: TyreSkuItem;
    qty: number;
  };
  const [tyreModalOpen, setTyreModalOpen] = useState(false);
  const [activeAxle, setActiveAxle] = useState<'front' | 'rear'>('front');
  const [tyreDraft, setTyreDraft] = useState<{ front: TyreSelection; rear: TyreSelection }>({
    front: { qty: 4 },
    rear: { qty: 4 },
  });
  const [tyreSelected, setTyreSelected] = useState<{ front?: TyreSelection; rear?: TyreSelection }>(
    {},
  );

  // --- Generic product picker modal (for 3-level category like engine oil) ---
  type PickerMode = 'three' | 'two';
  type PickerSkuItem = { label: string; value: string; list: any; code?: string; product_meta?: ProductMeta };
  type PickerSelection = {
    l1?: string;
    l2?: string;
    sku?: PickerSkuItem;
    qty: number;
  };
  type PickerConfig = {
    key: string;
    title: string;
    orderIndex: number;
    mode: PickerMode;
    treeLabel: string;
    qtyDefault?: number;
  };

  const [pickerModalOpen, setPickerModalOpen] = useState(false);
  const [pickerConfig, setPickerConfig] = useState<PickerConfig | null>(null);
  const [pickerDraft, setPickerDraft] = useState<PickerSelection>({ qty: 1 });
  const [pickerSelected, setPickerSelected] = useState<Record<string, PickerSelection>>({});

  const openPicker = (config: PickerConfig) => {
    setPickerConfig(config);
    const existing = pickerSelected[config.key];
    setPickerDraft(
      existing ?? {
        qty: typeof config.qtyDefault === 'number' ? config.qtyDefault : 1,
      },
    );
    setPickerModalOpen(true);
  };

  const pickerTree = useMemo<any[]>(() => {
    if (!pickerConfig?.treeLabel) return [];
    const group = masterDataOptions?.find((g: any) => g?.label === pickerConfig.treeLabel);
    return group?.items || [];
  }, [masterDataOptions, pickerConfig?.treeLabel]);

  const pickerL1Options = useMemo(
    () => pickerTree.map((n: any) => ({ label: n.label, value: n.label })),
    [pickerTree],
  );

  const pickerL2Options = useMemo(() => {
    if (pickerConfig?.mode !== 'three') return [];
    const l1Node = pickerTree.find((n: any) => n.label === pickerDraft.l1);
    return (l1Node?.items || []).map((n: any) => ({ label: n.label, value: n.label }));
  }, [pickerTree, pickerDraft.l1, pickerConfig?.mode]);

  const pickerSkuOptions: PickerSkuItem[] = useMemo(() => {
    const l1Node = pickerTree.find((n: any) => n.label === pickerDraft.l1);
    if (!l1Node) return [];

    if (pickerConfig?.mode === 'two') {
      return (l1Node?.items || []) as PickerSkuItem[];
    }

    const l2Node = (l1Node?.items || []).find((n: any) => n.label === pickerDraft.l2);
    return (l2Node?.items || []) as PickerSkuItem[];
  }, [pickerTree, pickerDraft.l1, pickerDraft.l2, pickerConfig?.mode]);

  const pickerUnitPrice = Number(pickerDraft?.sku?.list?.price || 0);
  const pickerQty = Number(pickerDraft?.qty || 0);
  const pickerTotal = pickerQty * pickerUnitPrice;

  const renderProductPickerModal = () => {
    if (!pickerModalOpen || !pickerConfig) return null;

    const setDraft = (patch: Partial<PickerSelection>) =>
      setPickerDraft((prev) => ({ ...prev, ...patch }));

    const close = () => {
      setPickerModalOpen(false);
    };

    const apply = () => {
      setPickerSelected((prev) => ({ ...prev, [pickerConfig.key]: pickerDraft }));
      console.log('Applying picker selection', pickerDraft);

      const price = Number(pickerDraft?.sku?.list?.price || 0);
      const qty = Number(pickerDraft?.qty || 0);
      const orderIndex = pickerConfig.orderIndex;

      const total = qty * price;

      setValue(`quotation.order_list.${orderIndex}.checked` as any, true, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.stock` as any, qty, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.price` as any, price, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.total` as any, total, {
        shouldDirty: true,
      });
      setValue(
        `quotation.order_list.${orderIndex}.sku_code` as any,
        pickerDraft?.sku?.list?.sku || '',
        { shouldDirty: true },
      );
      setValue(
        `quotation.order_list.${orderIndex}.code` as any,
        pickerDraft?.sku?.code || '',
        { shouldDirty: true },
      );
      setValue(`quotation.order_list.${orderIndex}.cost` as any, Number(pickerDraft?.sku?.list?.cost || 0), { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.discount` as any, pickerDraft?.sku?.product_meta?.discount ?? 0, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.discount_type` as any, pickerDraft?.sku?.product_meta?.discount_type ?? 1, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.attribute_status` as any, pickerDraft?.sku?.product_meta?.attribute_status ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.enable_toppings` as any, pickerDraft?.sku?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.serial_number` as any, pickerDraft?.sku?.product_meta?.serial_number ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.status_serial_number` as any, pickerDraft?.sku?.product_meta?.status_serial_number ?? false, { shouldDirty: true });

      const noteParts =
        pickerConfig.mode === 'two'
          ? [pickerConfig.title, pickerDraft.l1, pickerDraft.sku?.label]
          : [pickerConfig.title, pickerDraft.l1, pickerDraft.l2, pickerDraft.sku?.label];

      const noteValue = noteParts.filter(Boolean).join(' / ');
      setValue(
        `quotation.order_list.${orderIndex}.note` as any,
        noteValue,
        {
          shouldDirty: true,
        },
      );
      setValue(
        `quotation.order_list.${orderIndex}.value_name` as any,
        noteValue,
        {
          shouldDirty: true,
        },
      );

      close();
    };

    const modalRoot = getModalRoot();
    if (!modalRoot) return null;

    return createPortal(
      <div
        className={modalBackdropClass}
        onMouseDown={(e) => {
          // click outside => close
          if (e.currentTarget === e.target) close();
        }}
      >
        <div
          className={`${modalCardClass} max-w-[640px]`}
          onMouseDown={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          <div className={modalHeaderClass}>
            <div className={modalTitleClass}>{pickerConfig.title}</div>
          </div>

          <div className={modalBodyClass}>
            <div className="grid grid-cols-1 gap-3">
              <Select2
                value={pickerDraft.l1 ?? ''}
                onChange={(value: any) => {
                  const label = value ? String(value) : '';
                  setDraft({ l1: label, l2: undefined, sku: undefined });
                }}
                options={pickerL1Options}
                disabled={false}
                isSearchable
                placeholder="เลือกกลุ่ม"
                required={false}
                iconWidth="2"
                iconHeight="2"
                className={modalSelect2WrapperClass}
                classNameSelect={modalSelect2ControlClass}
                boxDecorationClass={modalSelect2BoxClass}
              />

              {pickerConfig.mode === 'three' ? (
                <Select2
                  value={pickerDraft.l2 ?? ''}
                  onChange={(value: any) => {
                    const label = value ? String(value) : '';
                    setDraft({ l2: label, sku: undefined });
                  }}
                  options={pickerL2Options}
                  disabled={!pickerDraft.l1}
                  isSearchable
                  placeholder="เลือกรุ่น"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={modalSelect2WrapperClass}
                  classNameSelect={modalSelect2ControlClass}
                  boxDecorationClass={modalSelect2BoxClass}
                />
              ) : null}

              <Select2
                value={pickerDraft.sku?.value ?? ''}
                onChange={(value: any) => {
                  const id = value ? String(value) : '';
                  const selected = pickerSkuOptions.find((o) => String(o.value) === id);
                  setDraft({ sku: selected });
                }}
                options={pickerSkuOptions.map((o) => ({ label: o.label, value: o.value }))}
                disabled={pickerConfig.mode === 'three' ? !pickerDraft.l2 : !pickerDraft.l1}
                isSearchable
                placeholder="เลือกสินค้า"
                required={false}
                iconWidth="2"
                iconHeight="2"
                className={modalSelect2WrapperClass}
                classNameSelect={modalSelect2ControlClass}
                boxDecorationClass={modalSelect2BoxClass}
              />

              <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                <div className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-100">
                  <div className="text-gray-500">จำนวน</div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    className={modalTextInputClass}
                    value={pickerDraft.qty ?? 0}
                    onKeyDown={blockNonIntegerKeys}
                    onChange={(e) => setDraft({ qty: toInt(e.target.value) })}
                  />
                </div>
                <div className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-100">
                  <div className="text-gray-500">ราคา/หน่วย</div>
                  <div className="mt-2 text-right text-lg font-bold text-gray-800">
                    {pickerUnitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 ring-1 ring-blue-100">
                  <div className="text-gray-500">รวม</div>
                  <div className="mt-2 text-right text-lg font-extrabold text-red-600">
                    {pickerTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={modalFooterClass}>
            <button
              type="button"
              className={modalPrimaryBtnClass}
              onClick={apply}
              disabled={
                !pickerDraft.l1 ||
                (pickerConfig.mode === 'three' ? !pickerDraft.l2 : false) ||
                !pickerDraft.sku
              }
            >
              เพิ่มข้อมูล
            </button>
            <button type="button" className={modalSecondaryBtnClass} onClick={close}>
              ยกเลิก
            </button>
          </div>
        </div>
      </div>,
      modalRoot,
    );
  };

  const tyreTree = useMemo<any[]>(() => {
    const group = masterDataOptions?.find((g: any) => g?.label === 'ยางรถยนต์');
    return group?.items || [];
  }, [masterDataOptions]);

  const openTyreModal = (axle: 'front' | 'rear') => {
    setActiveAxle(axle);
    setTyreDraft({
      front: tyreSelected.front ?? tyreDraft.front,
      rear: tyreSelected.rear ?? tyreDraft.rear,
    });
    setTyreModalOpen(true);
  };

  const axleSelection = tyreDraft[activeAxle];
  const brandOptions = useMemo(
    () => tyreTree.map((b: any) => ({ label: b.label, value: b.label })),
    [tyreTree],
  );
  const modelOptions = useMemo(() => {
    const brandNode = tyreTree.find((b: any) => b.label === axleSelection.brand);
    return (brandNode?.items || []).map((m: any) => ({ label: m.label, value: m.label }));
  }, [tyreTree, axleSelection.brand]);
  const sizeOptions: TyreSkuItem[] = useMemo(() => {
    const brandNode = tyreTree.find((b: any) => b.label === axleSelection.brand);
    const modelNode = (brandNode?.items || []).find((m: any) => m.label === axleSelection.model);
    return (modelNode?.items || []) as TyreSkuItem[];
  }, [tyreTree, axleSelection.brand, axleSelection.model]);

  const axleUnitPrice = Number(axleSelection?.sku?.list?.price || 0);
  const axleQty = Number(axleSelection?.qty || 0);
  const axleTotal = axleQty * axleUnitPrice;

  const renderTyreModal = () => {
    if (!tyreModalOpen) return null;

    const setAxleField = (patch: Partial<TyreSelection>) => {
      setTyreDraft((prev) => ({
        ...prev,
        [activeAxle]: { ...prev[activeAxle], ...patch },
      }));
    };

    const applySelection = () => {
      setTyreSelected({ front: tyreDraft.front, rear: tyreDraft.rear });

      // push to form: tyre row = order_list.0
      const sel = tyreDraft[activeAxle];
      const price = Number(sel?.sku?.list?.price || 0);
      const qty = Number(sel?.qty || 0);
      const orderIndex = activeAxle=='front'? 0:27;
console.log('activeAxle', activeAxle);
      console.log('Applying tyre selection', { sel, price, qty, orderIndex });

      setValue(`quotation.order_list.${orderIndex}.checked` as any, true, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.stock` as any, qty, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.price` as any, price, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.total` as any, qty * price, {
        shouldDirty: true,
      });
      setValue(
        `quotation.order_list.${orderIndex}.sku_code` as any,
        sel?.sku?.list?.sku || '',
        { shouldDirty: true },
      );
      setValue(
        `quotation.order_list.${orderIndex}.code` as any,
        sel?.sku?.code || '',
        { shouldDirty: true },
      );
      setValue(`quotation.order_list.${orderIndex}.cost` as any, Number(sel?.sku?.list?.cost || 0), { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.discount` as any, sel?.sku?.product_meta?.discount ?? 0, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.discount_type` as any, sel?.sku?.product_meta?.discount_type ?? 1, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.attribute_status` as any, sel?.sku?.product_meta?.attribute_status ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.enable_toppings` as any, sel?.sku?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.serial_number` as any, sel?.sku?.product_meta?.serial_number ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.status_serial_number` as any, sel?.sku?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
      const tyreNote = ['ยาง', activeAxle === 'front' ? 'หน้า' : 'หลัง', sel.brand, sel.model, sel.sku?.label]
          .filter(Boolean)
          .join(' / ');
      setValue(
        `quotation.order_list.${orderIndex}.note` as any,
        tyreNote,
        { shouldDirty: true },
      );
      setValue(
        `quotation.order_list.${orderIndex}.value_name` as any,
        tyreNote,
        { shouldDirty: true },
      );

      setTyreModalOpen(false);
    };

    const modalRoot = getModalRoot();
    if (!modalRoot) return null;

    return createPortal(
      <div
        className={modalBackdropClass}
        onMouseDown={(e) => {
          if (e.currentTarget === e.target) setTyreModalOpen(false);
        }}
      >
        <div
          className={`${modalCardClass} max-w-[560px]`}
          onMouseDown={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          <div className={modalHeaderClass}>
            <div className="text-center text-3xl font-bold tracking-tight text-gray-800">
              เลือกยางรถยนต์
            </div>
          </div>

          <div className={modalBodyClass}>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setActiveAxle('front')}
                aria-pressed={activeAxle === 'front'}
                className={[
                  'flex items-center justify-center gap-3 rounded-xl px-4 py-3 text-lg font-bold transition ring-1',
                  activeAxle === 'front'
                    ? 'bg-green-600 text-white ring-green-200 shadow-sm'
                    : 'bg-white text-gray-700 ring-gray-200 hover:bg-gray-50',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-flex h-6 w-6 items-center justify-center rounded-md border-2 text-sm font-black',
                    activeAxle === 'front'
                      ? 'border-white text-white'
                      : 'border-gray-300 text-transparent',
                  ].join(' ')}
                >
                  ✓
                </span>
                ยางหน้า
              </button>

              <button
                type="button"
                onClick={() => setActiveAxle('rear')}
                aria-pressed={activeAxle === 'rear'}
                className={[
                  'flex items-center justify-center gap-3 rounded-xl px-4 py-3 text-lg font-bold transition ring-1',
                  activeAxle === 'rear'
                    ? 'bg-green-600 text-white ring-green-200 shadow-sm'
                    : 'bg-white text-gray-700 ring-gray-200 hover:bg-gray-50',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-flex h-6 w-6 items-center justify-center rounded-md border-2 text-sm font-black',
                    activeAxle === 'rear'
                      ? 'border-white text-white'
                      : 'border-gray-300 text-transparent',
                  ].join(' ')}
                >
                  ✓
                </span>
                ยางหลัง
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-5">
              <div>
                <div className="mb-2 text-sm font-semibold text-gray-700">
                  เลือกยี่ห้อยาง <span className="text-red-500">*</span>
                </div>
                <Select2
                  value={axleSelection.brand ?? ''}
                  onChange={(value) => {
                    const brand = value ? String(value) : '';
                    setAxleField({ brand, model: undefined, sku: undefined });
                  }}
                  options={brandOptions}
                  disabled={false}
                  isSearchable
                  placeholder="ยี่ห้อ"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={modalSelect2WrapperClass}
                  classNameSelect={modalSelect2ControlClass}
                  boxDecorationClass={modalSelect2BoxClass}
                />
              </div>

              <div>
                <div className="mb-2 text-sm font-semibold text-gray-700">
                  รุ่น (Model) <span className="text-red-500">*</span>
                </div>
                <Select2
                  value={axleSelection.model ?? ''}
                  onChange={(value) => {
                    const model = value ? String(value) : '';
                    setAxleField({ model, sku: undefined });
                  }}
                  options={modelOptions}
                  disabled={!axleSelection.brand}
                  isSearchable
                  placeholder="รุ่น"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={modalSelect2WrapperClass}
                  classNameSelect={modalSelect2ControlClass}
                  boxDecorationClass={modalSelect2BoxClass}
                />
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 text-sm font-semibold text-gray-700">
                ขนาด (Size) <span className="text-red-500">*</span>
              </div>

              <div className="flex flex-wrap gap-3">
                {sizeOptions.map((s) => {
                  const active = axleSelection?.sku?.value === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setAxleField({ sku: s })}
                      disabled={!axleSelection.model}
                      className={[
                        'rounded-xl px-5 py-3 text-base font-semibold transition ring-1',
                        active
                          ? 'bg-blue-600 text-white ring-blue-200 shadow-sm'
                          : 'bg-white text-gray-700 ring-gray-200 hover:bg-gray-50',
                        !axleSelection.model ? 'opacity-50 cursor-not-allowed' : '',
                      ].join(' ')}
                    >
                      {s.label}
                    </button>
                  );
                })}
                {axleSelection.model && sizeOptions.length === 0 ? (
                  <div className="text-sm text-gray-500">ไม่พบขนาดในรุ่นนี้</div>
                ) : null}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-5">
              <div>
                <div className="mb-2 text-sm font-semibold text-gray-700">
                  จำนวน <span className="text-red-500">*</span>
                </div>
                <div className="flex items-stretch overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                  <button
                    type="button"
                    className="w-12 bg-gray-50 text-2xl transition hover:bg-gray-100"
                    onClick={() => setAxleField({ qty: Math.max(1, axleQty - 1) })}
                  >
                    −
                  </button>
                  <input
                    className="w-full text-center text-2xl font-bold outline-none"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={axleQty || 0}
                    onKeyDown={blockNonIntegerKeys}
                    onChange={(e) => {
                      const v = toInt(e.target.value || 0);
                      setAxleField({ qty: v });
                    }}
                  />
                  <button
                    type="button"
                    className="w-12 bg-gray-50 text-2xl transition hover:bg-gray-100"
                    onClick={() => setAxleField({ qty: (axleQty || 0) + 1 })}
                  >
                    +
                  </button>
                </div>
                <div className="mt-2 text-sm text-gray-700">
                  ราคา <span className="ml-2 text-lg font-bold">{axleUnitPrice.toLocaleString()}</span>
                  <span className="text-gray-500"> /หน่วย</span>
                </div>
              </div>

              <div className="flex items-center justify-center rounded-xl bg-blue-50 p-4 ring-1 ring-blue-100">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-800">ราคารวม</div>
                  <div className="mt-2 text-4xl font-extrabold text-red-600">
                    {axleTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="mt-1 text-base text-gray-700">บาท</div>
                </div>
              </div>
            </div>
          </div>

          <div className={modalFooterClass}>
            <button
              type="button"
              className={modalPrimaryBtnClass}
              onClick={applySelection}
              disabled={!axleSelection.brand || !axleSelection.model || !axleSelection.sku}
            >
              เพิ่มข้อมูล
            </button>
            <button
              type="button"
              className={modalSecondaryBtnClass}
              onClick={() => setTyreModalOpen(false)}
            >
              ยกเลิก
            </button>
          </div>
        </div>
      </div>,
      modalRoot,
    );
  };

  // ✅ update สลับยาง/ถ่วงล้อ price: sum prices for all checked sub-options (แม๊ก + กระทะ)
  const updateTyreBalanceOrderItem = useCallback(
    (state: { type: '' | 'mag' | 'pan'; wheels: '' | '2' | '4' }) => {
      const orderIndex = 1;
      const groupData = dataApi.find((item: any) => item.name === 'TRYE / ยาง');
      const cateData = groupData?.products?.find((item: any) => item.name === 'สลับยาง/ถ่วงล้อ');

      if (state.type && state.wheels) {
        const typeName = state.type === 'mag' ? 'แม็ก' : 'กระทะ';
        const wheelLabel = state.wheels === '2' ? '2 ล้อ' : '4 ล้อ';
        const sku = cateData?.sku_list?.find((s: any) =>
          [typeName, wheelLabel].every((n: string) => s.options?.some((o: any) => o.name === n))
        );
        const totalPrice = sku?.price || 0;
        const totalCost = sku?.cost || 0;
        const noteLabel = `สลับยาง/ถ่วงล้อ / ${typeName} ${wheelLabel}`;

        setValue(`quotation.order_list.${orderIndex}.price` as any, totalPrice, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.cost` as any, totalCost, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.note` as any, noteLabel, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.value_name` as any, noteLabel, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.code` as any, cateData?.code || '', { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.sku_code` as any, sku?.sku || '', { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.discount` as any, cateData?.discount ?? 0, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.discount_type` as any, cateData?.discount_type ?? 1, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.attribute_status` as any, cateData?.attribute_status ?? false, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.enable_toppings` as any, cateData?.enable_toppings ?? false, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.serial_number` as any, cateData?.serial_number ?? false, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.status_serial_number` as any, cateData?.status_serial_number ?? false, { shouldDirty: true });
      } else {
        // ยังเลือกไม่ครบ (ยังไม่ได้เลือก type หรือ wheels)
        setValue(`quotation.order_list.${orderIndex}.price` as any, 0, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.cost` as any, 0, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.note` as any, '', { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.value_name` as any, '', { shouldDirty: true });
      }
    },
    [dataApi, setValue],
  );

  // ✅ look up SKU price from API data by matching ALL option names
  const lookupDiscSkuPrice = useCallback((actionName: string, positionName: string): number => {
    const groupData = dataApi.find((item: any) => item.name === 'BRAKES / ระบบเบรค');
    if (!groupData) return 0;
    const cateData = groupData.products.find((item: any) => item.name === 'จานเบรค');
    if (!cateData) return 0;
    const skuData = cateData.sku_list?.find((sku: any) =>
      [actionName, positionName].every(name =>
        sku.options?.some((opt: any) => opt.name === name)
      )
    );
    return skuData?.price || 0;
  }, [dataApi]);

  // ✅ update disc price: sum prices for all checked sub-options
  const updateDiscOrderItem = useCallback(
    (orderIndex: number, actionName: string, frontChecked: boolean, rearChecked: boolean) => {
      let totalPrice = 0;
      let totalCost = 0;
      const notes: string[] = [actionName];
      const skuCodes: string[] = [];
      const groupData = dataApi.find((item: any) => item.name === 'BRAKES / ระบบเบรค');
      const cateData = groupData?.products?.find((item: any) => item.name === 'จานเบรค');

      if (frontChecked) {
        const sku = cateData?.sku_list?.find((s: any) =>
          [actionName, 'หน้า'].every((n: string) => s.options?.some((o: any) => o.name === n))
        );
        totalPrice += sku?.price || 0;
        totalCost += sku?.cost || 0;
        if (sku?.sku) skuCodes.push(sku.sku);
        notes.push('หน้า');
      }
      if (rearChecked) {
        const sku = cateData?.sku_list?.find((s: any) =>
          [actionName, 'หลัง'].every((n: string) => s.options?.some((o: any) => o.name === n))
        );
        totalPrice += sku?.price || 0;
        totalCost += sku?.cost || 0;
        if (sku?.sku) skuCodes.push(sku.sku);
        notes.push('หลัง');
      }

      const noteLabel = notes.join(' / ');
      setValue(`quotation.order_list.${orderIndex}.price` as any, totalPrice, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.cost` as any, totalCost, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.note` as any, noteLabel, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.value_name` as any, noteLabel, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.code` as any, cateData?.code || '', { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.sku_code` as any, skuCodes.join(','), { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.discount` as any, cateData?.discount ?? 0, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.discount_type` as any, cateData?.discount_type ?? 1, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.attribute_status` as any, cateData?.attribute_status ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.enable_toppings` as any, cateData?.enable_toppings ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.serial_number` as any, cateData?.serial_number ?? false, { shouldDirty: true });
      setValue(`quotation.order_list.${orderIndex}.status_serial_number` as any, cateData?.status_serial_number ?? false, { shouldDirty: true });

      // If nothing checked, reset price
      if (!frontChecked && !rearChecked) {
        setValue(`quotation.order_list.${orderIndex}.price` as any, 0, { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.note` as any, '', { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.value_name` as any, '', { shouldDirty: true });
        setValue(`quotation.order_list.${orderIndex}.sku_code` as any, '', { shouldDirty: true });
      }
    },
    [dataApi, setValue],
  );

 const getProductData = (group: string, cate: string, productName?: string | string[]) => {
    const groupData = dataApi.find((item: any) => item.name === group);
    if (!groupData) return;
    const cateData = groupData.products.find((item: any) => item.name === cate);
    if (!cateData) return;
    let skuDataFinal: any;
    const noteLabel = productName
      ? (Array.isArray(productName) ? productName.join(' / ') : productName)
      : cate;
    if (!productName) {
      const firstSku = cateData?.sku_list?.[0];
      skuDataFinal = {
        code: cateData?.code || '',
        cost: firstSku?.cost || cateData?.cost || 0,
        price: firstSku?.price || cateData?.price || 0,
        note: noteLabel,
        value_name: noteLabel,
        discount: cateData?.discount ?? 0,
        discount_type: cateData?.discount_type ?? 1,
        status_serial_number: cateData?.status_serial_number ?? false,
        serial_number: cateData?.serial_number ?? false,
        attribute_status: cateData?.attribute_status ?? false,
        sku_code: firstSku?.sku || '',
        enable_toppings: cateData?.enable_toppings ?? false,
        toppings: [],
      };
    } else {
      const skuData = cateData.sku_list?.find((sku: any) =>
        sku.options?.some((opt: any) => opt.name === productName),
      );
      console.log('Selected SKU', skuData);
      skuDataFinal = {
        code: cateData?.code || '',
        cost: skuData?.cost || 0,
        price: skuData?.price || 0,
        note: noteLabel,
        value_name: noteLabel,
        discount: cateData?.discount ?? 0,
        discount_type: cateData?.discount_type ?? 1,
        status_serial_number: cateData?.status_serial_number ?? false,
        serial_number: cateData?.serial_number ?? false,
        attribute_status: cateData?.attribute_status ?? false,
        sku_code: skuData?.sku || '',
        enable_toppings: cateData?.enable_toppings ?? false,
        toppings: [],
      };
    }
    const orderList = getValues('quotation.order_list') || [];
    const index = orderList.findIndex((item: any) => item.label === cate);

    if (index !== -1) {
      // ✅ set each field individually so RHF properly registers all changes
      setValue(`quotation.order_list.${index}.code` as any, skuDataFinal.code, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.cost` as any, skuDataFinal.cost, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.price` as any, skuDataFinal.price, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.note` as any, skuDataFinal.note, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.value_name` as any, skuDataFinal.value_name, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.discount` as any, skuDataFinal.discount, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.discount_type` as any, skuDataFinal.discount_type, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.status_serial_number` as any, skuDataFinal.status_serial_number, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.serial_number` as any, skuDataFinal.serial_number, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.attribute_status` as any, skuDataFinal.attribute_status, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.sku_code` as any, skuDataFinal.sku_code, { shouldDirty: true });
      setValue(`quotation.order_list.${index}.enable_toppings` as any, skuDataFinal.enable_toppings, { shouldDirty: true });
    }
    console.log('group', group);
    console.log('cate', cate);
    console.log('productName', productName);
    console.log('Selected cateData', cateData);

    console.log('skuDataFinal', skuDataFinal);
  };

  return (
    <div className="col-span-12 space-y-2">
      {renderTyreModal()}
      {renderProductPickerModal()}
      <div>
        <table className="w-full border-collapse border border-gray-400 text-[9px]">
          <thead>
            <tr>
              <th colSpan={2} className="font-bold border border-gray-400 p-1 bg-green-600">
                ข้อมูลการสั่งซื้อ / สั่งซ่อม
              </th>
              <th className="w-[10%] font-bold border border-gray-400 p-1 bg-green-500">จำนวน</th>
              <th className="w-[10%] font-bold border border-gray-400 p-1 !bg-yellow-400">
                ราคา/หน่วย
              </th>
              <th className="w-[10%] font-bold border border-gray-400 p-1 !bg-yellow-400">
                ราคารวม
              </th>
            </tr>
          </thead>
          <tbody>
            {/* { ' TYRE/ยาง'} */}
            <tr>
              <td colSpan={5}>
                <div className="topicSection flex"></div>
                <div className="flex px-3 py-1 text-white text-sm">
                  <Image
                    src="/images/tyre_object.svg"
                    alt="Vehicle Receipt"
                    width={22}
                    height={22}
                    className="mr-2"
                  />
                  TYRE/ยาง
                </div>
              </td>
            </tr>
            {/* { 'ยาง'} */}
            <tr>
              <td rowSpan={2} className="p-1 align-top">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.0.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) {
                        clearOrderItem(0);
                        clearOrderItem(27);
                        setTyreSelected({});
                      }
                    },
                  })} />{' '}
                  ยาง
                </label>
              </td>
              <td className="p-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold whitespace-nowrap">หน้า :</span>
                  <div className="min-w-[140px] flex-1">
                    <button
                      type="button"
                      className="w-full"
                      disabled={!watch(`quotation.order_list.0.checked`)}
                      onClick={() => openTyreModal('front')}
                    >
                      <input
                        type="text"
                        readOnly
                        className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                        placeholder="ขนาด/ยี่ห้อ/รุ่น"
                        value={
                          tyreSelected.front?.sku
                            ? [
                                tyreSelected.front.brand,
                                tyreSelected.front.model,
                                tyreSelected.front.sku?.label,
                              ]
                                .filter(Boolean)
                                .join(' / ')
                            : (watch(`quotation.order_list.0.note`) && watch(`quotation.order_list.0.note`) !== '-'
                                ? watch(`quotation.order_list.0.note`)
                                : '')
                        }
                        disabled={!watch(`quotation.order_list.0.checked`)}
                      />
                    </button>
                  </div>
                  <span className="font-semibold whitespace-nowrap">DOT :</span>
                  <input
                    type="text"
                    className="w-[70px] text-start border border-gray-200 p-1 rounded"
                    placeholder="หน้าซ้าย"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                    {...register(`quotation.order_list.0.dot_left` as any)}
                  />
                  <input
                    type="text"
                    className="w-[70px] text-end border border-gray-200 p-1 rounded"
                    placeholder="หน้าขวา"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                    {...register(`quotation.order_list.0.dot_right` as any)}
                  />
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.0.checked`)}
                  {...registerStock(`quotation.order_list.0.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.0.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.0.total`))}
                />
              </td>
            </tr>
            <tr>
              <td className="p-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold whitespace-nowrap">หลัง :</span>
                  <div className="min-w-[140px] flex-1">
                    <button
                      type="button"
                      className="w-full"
                      disabled={!watch(`quotation.order_list.0.checked`)}
                      onClick={() => openTyreModal('rear')}
                    >
                      <input
                        type="text"
                        readOnly
                        className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                        placeholder="ขนาด/ยี่ห้อ/รุ่น"
                        value={
                          tyreSelected.rear?.sku
                            ? [
                                tyreSelected.rear.brand,
                                tyreSelected.rear.model,
                                tyreSelected.rear.sku?.label,
                              ]
                                .filter(Boolean)
                                .join(' / ')
                            : (watch(`quotation.order_list.27.note`) && watch(`quotation.order_list.27.note`) !== '-'
                                ? watch(`quotation.order_list.27.note`)
                                : '')
                        }
                        disabled={!watch(`quotation.order_list.0.checked`)}
                      />
                    </button>
                  </div>
                  <span className="font-semibold whitespace-nowrap">DOT :</span>
                  <input
                    type="text"
                    className="w-[70px] text-start border border-gray-200 p-1 rounded"
                    placeholder="หลังซ้าย"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                    {...register(`quotation.order_list.27.dot_left` as any)}
                  />
                  <input
                    type="text"
                    className="w-[70px] text-end border border-gray-200 p-1 rounded"
                    placeholder="หลังขวา"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                    {...register(`quotation.order_list.27.dot_right` as any)}
                  />
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.0.checked`)}
                  value={watch(`quotation.order_list.27.stock` as any) ?? ''}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.27.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.27.total`))}
                />
              </td>
            </tr>

            {/* { 'สลับยาง/ถ่วงล้อ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.1.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) {
                        clearOrderItem(1);
                        setTyreBalanceChecks({ type: '', wheels: '' });
                        return;
                      }
                      setValue(`quotation.order_list.1.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  สลับยาง/ถ่วงล้อ
                </label>
              </td>
              <td className="p-1">
                <div className="flex flex-col gap-1 border-r border-b border-gray-200 p-0.75">
                  {/* แม็ก / กระทะ (radio - เลือกได้อันเดียว) */}
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="tyre_balance_type"
                        checked={tyreBalanceChecks.type === 'mag'}
                        disabled={!watch(`quotation.order_list.1.checked`)}
                        onChange={() => {
                          const newState = { ...tyreBalanceChecks, type: 'mag' as 'mag' };
                          setTyreBalanceChecks(newState);
                          updateTyreBalanceOrderItem(newState);
                        }}
                      />
                      แม็ก
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="tyre_balance_type"
                        checked={tyreBalanceChecks.type === 'pan'}
                        disabled={!watch(`quotation.order_list.1.checked`)}
                        onChange={() => {
                          const newState = { ...tyreBalanceChecks, type: 'pan' as 'pan' };
                          setTyreBalanceChecks(newState);
                          updateTyreBalanceOrderItem(newState);
                        }}
                      />
                      กระทะ
                    </label>
                  </div>
                  {/* 2 ล้อ / 4 ล้อ */}
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="tyre_balance_wheels"
                        checked={tyreBalanceChecks.wheels === '2'}
                        disabled={!watch(`quotation.order_list.1.checked`) || !tyreBalanceChecks.type}
                        onChange={() => {
                          const newState = { ...tyreBalanceChecks, wheels: '2' as '2' };
                          setTyreBalanceChecks(newState);
                          updateTyreBalanceOrderItem(newState);
                        }}
                      />
                      2 ล้อ
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="tyre_balance_wheels"
                        checked={tyreBalanceChecks.wheels === '4'}
                        disabled={!watch(`quotation.order_list.1.checked`) || !tyreBalanceChecks.type}
                        onChange={() => {
                          const newState = { ...tyreBalanceChecks, wheels: '4' as '4' };
                          setTyreBalanceChecks(newState);
                          updateTyreBalanceOrderItem(newState);
                        }}
                      />
                      4 ล้อ
                    </label>
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.1.checked`)}
                  {...registerStock(`quotation.order_list.1.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.1.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.1.total`))}
                />
              </td>
            </tr>
            {/* { 'ตั้งศูนย์'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.2.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) {
                        clearOrderItem(2);
                        setAlignmentWheels('');
                        return;
                      }
                      setValue(`quotation.order_list.2.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ตั้งศูนย์
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="alignment_wheels"
                      checked={alignmentWheels === '2'}
                      disabled={!watch(`quotation.order_list.2.checked`)}
                      onChange={() => {
                        setAlignmentWheels('2');
                        const grp = dataApi.find((g: any) => g.name === 'TRYE / ยาง');
                        const cat = grp?.products?.find((p: any) => p.name === 'ตั้งศูนย์');
                        const sku = cat?.sku_list?.find((s: any) =>
                          s.options?.some((o: any) => o.name === '2 ล้อ')
                        );
                        const price = sku?.price ?? cat?.price ?? 0;
                        const cost = sku?.cost ?? cat?.cost ?? 0;
                        setValue(`quotation.order_list.2.code` as any, cat?.code || '', { shouldDirty: true });
                        setValue(`quotation.order_list.2.cost` as any, cost, { shouldDirty: true });
                        setValue(`quotation.order_list.2.price` as any, price, { shouldDirty: true });
                        setValue(`quotation.order_list.2.note` as any, 'ตั้งศูนย์ / 2 ล้อ', { shouldDirty: true });
                        setValue(`quotation.order_list.2.value_name` as any, 'ตั้งศูนย์ / 2 ล้อ', { shouldDirty: true });
                        setValue(`quotation.order_list.2.sku_code` as any, sku?.sku || '', { shouldDirty: true });
                        setValue(`quotation.order_list.2.discount` as any, cat?.discount ?? 0, { shouldDirty: true });
                        setValue(`quotation.order_list.2.discount_type` as any, cat?.discount_type ?? 1, { shouldDirty: true });
                        setValue(`quotation.order_list.2.attribute_status` as any, cat?.attribute_status ?? false, { shouldDirty: true });
                        setValue(`quotation.order_list.2.enable_toppings` as any, cat?.enable_toppings ?? false, { shouldDirty: true });
                        setValue(`quotation.order_list.2.serial_number` as any, cat?.serial_number ?? false, { shouldDirty: true });
                        setValue(`quotation.order_list.2.status_serial_number` as any, cat?.status_serial_number ?? false, { shouldDirty: true });
                      }}
                    />{' '}
                    2 ล้อ
                    <input
                      type="radio"
                      name="alignment_wheels"
                      checked={alignmentWheels === '4'}
                      disabled={!watch(`quotation.order_list.2.checked`)}
                      onChange={() => {
                        setAlignmentWheels('4');
                        const grp = dataApi.find((g: any) => g.name === 'TRYE / ยาง');
                        const cat = grp?.products?.find((p: any) => p.name === 'ตั้งศูนย์');
                        const sku = cat?.sku_list?.find((s: any) =>
                          s.options?.some((o: any) => o.name === '4 ล้อ')
                        );
                        const price = sku?.price ?? cat?.price ?? 0;
                        const cost = sku?.cost ?? cat?.cost ?? 0;
                        setValue(`quotation.order_list.2.code` as any, cat?.code || '', { shouldDirty: true });
                        setValue(`quotation.order_list.2.cost` as any, cost, { shouldDirty: true });
                        setValue(`quotation.order_list.2.price` as any, price, { shouldDirty: true });
                        setValue(`quotation.order_list.2.note` as any, 'ตั้งศูนย์ / 4 ล้อ', { shouldDirty: true });
                        setValue(`quotation.order_list.2.value_name` as any, 'ตั้งศูนย์ / 4 ล้อ', { shouldDirty: true });
                        setValue(`quotation.order_list.2.sku_code` as any, sku?.sku || '', { shouldDirty: true });
                        setValue(`quotation.order_list.2.discount` as any, cat?.discount ?? 0, { shouldDirty: true });
                        setValue(`quotation.order_list.2.discount_type` as any, cat?.discount_type ?? 1, { shouldDirty: true });
                        setValue(`quotation.order_list.2.attribute_status` as any, cat?.attribute_status ?? false, { shouldDirty: true });
                        setValue(`quotation.order_list.2.enable_toppings` as any, cat?.enable_toppings ?? false, { shouldDirty: true });
                        setValue(`quotation.order_list.2.serial_number` as any, cat?.serial_number ?? false, { shouldDirty: true });
                        setValue(`quotation.order_list.2.status_serial_number` as any, cat?.status_serial_number ?? false, { shouldDirty: true });
                      }}
                    />{' '}
                    4 ล้อ
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.2.checked`)}
                  {...registerStock(`quotation.order_list.2.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.2.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.2.total`))}
                />
              </td>
            </tr>
            {/* { 'ถอดใส่ยาง'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.3.checked` as any, {
                      onChange: (e) => {
                        if (!e.target.checked) { clearOrderItem(3); return; }
                        getProductData('TRYE / ยาง', 'ถอดใส่ยาง');
                        setValue(`quotation.order_list.3.stock` as any, 1, { shouldDirty: true });
                      },
                    })}
                  />
                  ถอดใส่ยาง
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.3.checked`)}
                  {...registerStock(`quotation.order_list.3.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.3.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.3.total`))}
                />
              </td>
            </tr>
            {/* { 'ปะยาง'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.4.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(4); return; }
                      setValue(`quotation.order_list.4.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ปะยาง
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group_n4"
                      checked={watch(`quotation.order_list.4.note`) === 'ดอกเห็ด PRP'}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ปะยาง', 'ดอกเห็ด PRP');
                      }}
                      disabled={!watch(`quotation.order_list.4.checked`)}
                    />
                    ดอกเห็ด PRP
                    <input
                      type="radio"
                      name="group_n4"
                      checked={watch(`quotation.order_list.4.note`) === 'แผ่นปะ'}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ปะยาง', 'แผ่นปะ');
                      }}
                      disabled={!watch(`quotation.order_list.4.checked`)}
                    />{' '}
                    แผ่นปะ
                    <input
                      type="radio"
                      name="group_n4"
                      checked={watch(`quotation.order_list.4.note`) === 'ใยไหม'}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ปะยาง', 'ใยไหม');
                      }}
                      disabled={!watch(`quotation.order_list.4.checked`)}
                    />
                    ใยไหม
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.4.checked`)}
                  {...registerStock(`quotation.order_list.4.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.4.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.4.total`))}
                />
              </td>
            </tr>
            {/* { 'จุ๊บ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.5.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(5); return; }
                      setValue(`quotation.order_list.5.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  จุ๊บ
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group_n5"
                      checked={watch(`quotation.order_list.5.note`) === 'เหล็ก'}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'จุ๊บ', 'เหล็ก');
                      }}
                      disabled={!watch(`quotation.order_list.5.checked`)}
                    />
                    เหล็ก
                    <input
                      type="radio"
                      name="group_n5"
                      checked={watch(`quotation.order_list.5.note`) === 'ยาง'}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'จุ๊บ', 'ยาง');
                      }}
                      disabled={!watch(`quotation.order_list.5.checked`)}
                    />
                    ยาง
                    <input
                      type="radio"
                      name="group_n5"
                      checked={watch(`quotation.order_list.5.note`) === 'เซ็นเซอร์'}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'จุ๊บ', 'เซ็นเซอร์');
                      }}
                      disabled={!watch(`quotation.order_list.5.checked`)}
                    />
                    เซ็นเซอร์
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.5.checked`)}
                  {...registerStock(`quotation.order_list.5.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.5.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.5.total`))}
                />
              </td>
            </tr>
            {/* { 'ยางเก่า'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.6.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(6); return; }
                      setValue(`quotation.order_list.6.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ยางเก่า
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group_n6"
                      checked={watch(`quotation.order_list.6.note`) === 'นำกลับ'}
                      disabled={!watch(`quotation.order_list.6.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ยางเก่า', 'นำกลับ');
                      }}
                    />
                    นำกลับ
                    <input
                      type="radio"
                      name="group_n6"
                      checked={watch(`quotation.order_list.6.note`) === 'ทิ้งไว้ที่ร้าน'}
                      disabled={!watch(`quotation.order_list.6.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ยางเก่า', 'ทิ้งไว้ที่ร้าน');
                      }}
                    />
                    ทิ้งไว้ที่ร้าน
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.6.checked`)}
                  {...registerStock(`quotation.order_list.6.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.6.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.6.total`))}
                />
              </td>
            </tr>
            {/* { 'เติมลม'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.7.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(7); return; }
                      setValue(`quotation.order_list.7.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  เติมลม
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group_n7"
                      checked={watch(`quotation.order_list.7.note`) === 'ธรรมดา'}
                      disabled={!watch(`quotation.order_list.7.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'เติมลม', 'ธรรมดา');
                      }}
                    />
                    ธรรมดา
                    <input
                      type="radio"
                      name="group_n7"
                      checked={watch(`quotation.order_list.7.note`) === 'ในโตรเจน'}
                      disabled={!watch(`quotation.order_list.7.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'เติมลม', 'ในโตรเจน');
                      }}
                    />
                    ไนโตรเจน
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.7.checked`)}
                  {...registerStock(`quotation.order_list.7.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.7.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.7.total`))}
                />
              </td>
            </tr>
            {/* { 'ขันปอนด์ล้อ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.8.checked` as any, {
                      onChange: (e) => {
                        if (!e.target.checked) { clearOrderItem(8); return; }
                        const grp = dataApi.find((g: any) => g.name === 'TRYE / ยาง');
                        const cat = grp?.products?.find((p: any) => p.name === 'ขันปอนด์ล้อ');
                        if (cat) {
                          setValue(`quotation.order_list.8.code` as any, cat.code || '', { shouldDirty: true });
                          setValue(`quotation.order_list.8.cost` as any, cat.cost || 0, { shouldDirty: true });
                          setValue(`quotation.order_list.8.price` as any, cat.price || 0, { shouldDirty: true });
                          setValue(`quotation.order_list.8.note` as any, 'ขันปอนด์ล้อ', { shouldDirty: true });
                          setValue(`quotation.order_list.8.value_name` as any, 'ขันปอนด์ล้อ', { shouldDirty: true });
                          setValue(`quotation.order_list.8.sku_code` as any, '', { shouldDirty: true });
                        }
                        setValue(`quotation.order_list.8.stock` as any, 1, { shouldDirty: true });
                      },
                    })}
                  />
                  ขันปอนด์ล้อ
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.8.checked`)}
                  {...registerStock(`quotation.order_list.8.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.8.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.8.total`))}
                />
              </td>
            </tr>
            {/* { '  MAINTENANCE/บำรุงรักษา'} */}
            <tr>
              <td colSpan={5}>
                <div className="topicSection flex"></div>
                <div className="flex px-3 py-1 text-white text-sm">
                  <Image
                    src="/images/maintenanceIcon.svg"
                    alt="Vehicle Receipt"
                    width={22}
                    height={22}
                    className="mr-2"
                  />
                  MAINTENANCE/บำรุงรักษา
                </div>
              </td>
            </tr>
            {/* { 'น้ำมันเครื่อง'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.9.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) clearOrderItem(9, 'oil');
                    },
                  })} />
                  น้ำมันเครื่อง
                </label>
              </td>
              <td className="p-1">
                <button
                  type="button"
                  className="w-full"
                  disabled={!watch(`quotation.order_list.9.checked`)}
                  onClick={() =>
                    openPicker({
                      key: 'oil',
                      title: 'เลือกน้ำมันเครื่อง',
                      orderIndex: 9,
                      mode: 'three',
                      treeLabel: 'น้ำมันเครื่อง',
                      qtyDefault: 1,
                    })
                  }
                >
                  <input
                    type="text"
                    readOnly
                    className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                    placeholder="ยี่ห้อ/รุ่น/เบอร์"
                    value={
                      pickerSelected.oil?.sku
                        ? [
                            pickerSelected.oil.l1,
                            pickerSelected.oil.l2,
                            pickerSelected.oil.sku?.label,
                          ]
                            .filter(Boolean)
                            .join(' / ')
                        : (watch(`quotation.order_list.9.note`) && watch(`quotation.order_list.9.note`) !== '-'
                            ? watch(`quotation.order_list.9.note`)
                            : '')
                    }
                    disabled={!watch(`quotation.order_list.9.checked`)}
                  />
                </button>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.9.checked`)}
                  {...registerStock(`quotation.order_list.9.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.9.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.9.total`))}
                />
              </td>
            </tr>
            {/* { 'ไส้กรองน้ำมันเครื่อง} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.10.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(10); return; }
                      setValue(`quotation.order_list.10.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ไส้กรองน้ำมันเครื่อง
                </label>
              </td>
              <td className="p-1">
                <Select2
                  value={watch(`quotation.order_list.10.sku_code`) ?? ''}
                  onChange={(value: any) => {
                    const id = value ? String(value) : '';
                    const opts = filterProductOptions(masterDataOptions, 'ใส้กรองน้ำมันเครื่อง');
                    const selected = opts.find((o: any) => String(o?.value) === id);

                    setValue(`quotation.order_list.10.sku_code` as any, id, { shouldDirty: true });
                    setValue(`quotation.order_list.10.code` as any, selected?.code || '', { shouldDirty: true });
                    setValue(`quotation.order_list.10.cost` as any, Number(selected?.item?.list?.cost || 0), { shouldDirty: true });
                    setValue(`quotation.order_list.10.price` as any, Number(selected?.item?.list?.price || 0), {
                      shouldDirty: true,
                    });
                    setValue(`quotation.order_list.10.discount` as any, selected?.product_meta?.discount ?? 0, { shouldDirty: true });
                    setValue(`quotation.order_list.10.discount_type` as any, selected?.product_meta?.discount_type ?? 1, { shouldDirty: true });
                    setValue(`quotation.order_list.10.attribute_status` as any, selected?.product_meta?.attribute_status ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.10.enable_toppings` as any, selected?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.10.serial_number` as any, selected?.product_meta?.serial_number ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.10.status_serial_number` as any, selected?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
                    const noteVal10 = ['ไส้กรองน้ำมันเครื่อง', selected?.label].filter(Boolean).join(' / ');
                    setValue(
                      `quotation.order_list.10.note` as any,
                      noteVal10,
                      { shouldDirty: true },
                    );
                    setValue(
                      `quotation.order_list.10.value_name` as any,
                      noteVal10,
                      { shouldDirty: true },
                    );
                  }}
                  options={filterProductOptions(masterDataOptions, 'ใส้กรองน้ำมันเครื่อง')}
                  disabled={!watch(`quotation.order_list.10.checked`)}
                  isSearchable
                  placeholder="ยี่ห้อ"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={`${select2WrapperClass}`}
                  classNameSelect={`${select2ControlClass}`}
                  boxDecorationClass={select2BoxClass}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.10.checked`)}
                  {...registerStock(`quotation.order_list.10.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.10.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.10.total`))}
                />
              </td>
            </tr>
            {/* { 'ไส้กรองอากาศ} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.11.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(11); return; }
                      setValue(`quotation.order_list.11.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ไส้กรองอากาศ
                </label>
              </td>
              <td className="p-1">
                <Select2
                  value={watch(`quotation.order_list.11.sku_code`) ?? ''}
                  onChange={(value: any) => {
                    const id = value ? String(value) : '';
                    const opts = filterProductOptions(masterDataOptions, 'ไส้กรองอากาศ');
                    const selected = opts.find((o: any) => String(o?.value) === id);

                    setValue(`quotation.order_list.11.sku_code` as any, id, { shouldDirty: true });
                    setValue(`quotation.order_list.11.code` as any, selected?.code || '', { shouldDirty: true });
                    setValue(`quotation.order_list.11.cost` as any, Number(selected?.item?.list?.cost || 0), { shouldDirty: true });
                    setValue(`quotation.order_list.11.price` as any, Number(selected?.item?.list?.price || 0), {
                      shouldDirty: true,
                    });
                    setValue(`quotation.order_list.11.discount` as any, selected?.product_meta?.discount ?? 0, { shouldDirty: true });
                    setValue(`quotation.order_list.11.discount_type` as any, selected?.product_meta?.discount_type ?? 1, { shouldDirty: true });
                    setValue(`quotation.order_list.11.attribute_status` as any, selected?.product_meta?.attribute_status ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.11.enable_toppings` as any, selected?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.11.serial_number` as any, selected?.product_meta?.serial_number ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.11.status_serial_number` as any, selected?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
                    const noteVal11 = ['ไส้กรองอากาศ', selected?.label].filter(Boolean).join(' / ');
                    setValue(
                      `quotation.order_list.11.note` as any,
                      noteVal11,
                      { shouldDirty: true },
                    );
                    setValue(
                      `quotation.order_list.11.value_name` as any,
                      noteVal11,
                      { shouldDirty: true },
                    );
                  }}
                  options={filterProductOptions(masterDataOptions, 'ไส้กรองอากาศ')}
                  disabled={!watch(`quotation.order_list.11.checked`)}
                  isSearchable
                  placeholder="ยี่ห้อ"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={`${select2WrapperClass}`}
                  classNameSelect={`${select2ControlClass}`}
                  boxDecorationClass={select2BoxClass}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.11.checked`)}
                  {...registerStock(`quotation.order_list.11.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.11.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.11.total`))}
                />
              </td>
            </tr>
            {/* { 'ไส้กรองแอร์} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.12.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(12); return; }
                      setValue(`quotation.order_list.12.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ไส้กรองแอร์
                </label>
              </td>
              <td className="p-1">
                <Select2
                  value={watch(`quotation.order_list.12.sku_code`) ?? ''}
                  onChange={(value: any) => {
                    const id = value ? String(value) : '';
                    const opts = filterProductOptions(masterDataOptions, 'ไส้กรองแอร์');
                    const selected = opts.find((o: any) => String(o?.value) === id);

                    setValue(`quotation.order_list.12.sku_code` as any, id, { shouldDirty: true });
                    setValue(`quotation.order_list.12.code` as any, selected?.code || '', { shouldDirty: true });
                    setValue(`quotation.order_list.12.cost` as any, Number(selected?.item?.list?.cost || 0), { shouldDirty: true });
                    setValue(`quotation.order_list.12.price` as any, Number(selected?.item?.list?.price || 0), {
                      shouldDirty: true,
                    });
                    setValue(`quotation.order_list.12.discount` as any, selected?.product_meta?.discount ?? 0, { shouldDirty: true });
                    setValue(`quotation.order_list.12.discount_type` as any, selected?.product_meta?.discount_type ?? 1, { shouldDirty: true });
                    setValue(`quotation.order_list.12.attribute_status` as any, selected?.product_meta?.attribute_status ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.12.enable_toppings` as any, selected?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.12.serial_number` as any, selected?.product_meta?.serial_number ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.12.status_serial_number` as any, selected?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
                    const noteVal12 = ['ไส้กรองแอร์', selected?.label].filter(Boolean).join(' / ');
                    setValue(
                      `quotation.order_list.12.note` as any,
                      noteVal12,
                      { shouldDirty: true },
                    );
                    setValue(
                      `quotation.order_list.12.value_name` as any,
                      noteVal12,
                      { shouldDirty: true },
                    );
                  }}
                  options={filterProductOptions(masterDataOptions, 'ไส้กรองแอร์')}
                  disabled={!watch(`quotation.order_list.12.checked`)}
                  isSearchable
                  placeholder="ยี่ห้อ"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={`${select2WrapperClass}`}
                  classNameSelect={`${select2ControlClass}`}
                  boxDecorationClass={select2BoxClass}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.12.checked`)}
                  {...registerStock(`quotation.order_list.12.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.12.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.12.total`))}
                />
              </td>
            </tr>
            {/* { 'น้ำมันเกียร์} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.13.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(13); return; }
                      setValue(`quotation.order_list.13.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  น้ำมันเกียร์
                </label>
              </td>
              <td className="p-1">
                <Select2
                  value={watch(`quotation.order_list.13.sku_code`) ?? ''}
                  onChange={(value: any) => {
                    const id = value ? String(value) : '';
                    const opts = filterProductOptions(masterDataOptions, 'น้ำมันเกียร์');
                    const selected = opts.find((o: any) => String(o?.value) === id);

                    setValue(`quotation.order_list.13.sku_code` as any, id, { shouldDirty: true });
                    setValue(`quotation.order_list.13.code` as any, selected?.code || '', { shouldDirty: true });
                    setValue(`quotation.order_list.13.cost` as any, Number(selected?.item?.list?.cost || 0), { shouldDirty: true });
                    setValue(`quotation.order_list.13.price` as any, Number(selected?.item?.list?.price || 0), {
                      shouldDirty: true,
                    });
                    setValue(`quotation.order_list.13.discount` as any, selected?.product_meta?.discount ?? 0, { shouldDirty: true });
                    setValue(`quotation.order_list.13.discount_type` as any, selected?.product_meta?.discount_type ?? 1, { shouldDirty: true });
                    setValue(`quotation.order_list.13.attribute_status` as any, selected?.product_meta?.attribute_status ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.13.enable_toppings` as any, selected?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.13.serial_number` as any, selected?.product_meta?.serial_number ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.13.status_serial_number` as any, selected?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
                    const noteVal13 = ['น้ำมันเกียร์', selected?.label].filter(Boolean).join(' / ');
                    setValue(
                      `quotation.order_list.13.note` as any,
                      noteVal13,
                      { shouldDirty: true },
                    );
                    setValue(
                      `quotation.order_list.13.value_name` as any,
                      noteVal13,
                      { shouldDirty: true },
                    );
                  }}
                  options={filterProductOptions(masterDataOptions, 'น้ำมันเกียร์')}
                  disabled={!watch(`quotation.order_list.13.checked`)}
                  isSearchable
                  placeholder="ยี่ห้อ"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={`${select2WrapperClass}`}
                  classNameSelect={`${select2ControlClass}`}
                  boxDecorationClass={select2BoxClass}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.13.checked`)}
                  {...registerStock(`quotation.order_list.13.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.13.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.13.total`))}
                />
              </td>
            </tr>
            {/* { 'น้ำมันเฟืองท้าย} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.14.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(14); return; }
                      setValue(`quotation.order_list.14.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  น้ำมันเฟืองท้าย
                </label>
              </td>
              <td className="p-1">
                <Select2
                  value={watch(`quotation.order_list.14.sku_code`) ?? ''}
                  onChange={(value: any) => {
                    const id = value ? String(value) : '';
                    const opts = filterProductOptions(masterDataOptions, 'น้ำมันเฟืองท้าย');
                    const selected = opts.find((o: any) => String(o?.value) === id);

                    setValue(`quotation.order_list.14.sku_code` as any, id, { shouldDirty: true });
                    setValue(`quotation.order_list.14.code` as any, selected?.code || '', { shouldDirty: true });
                    setValue(`quotation.order_list.14.cost` as any, Number(selected?.item?.list?.cost || 0), { shouldDirty: true });
                    setValue(
                      `quotation.order_list.14.price` as any,
                      Number(selected?.item?.list?.price || 0),
                      { shouldDirty: true },
                    );
                    setValue(`quotation.order_list.14.discount` as any, selected?.product_meta?.discount ?? 0, { shouldDirty: true });
                    setValue(`quotation.order_list.14.discount_type` as any, selected?.product_meta?.discount_type ?? 1, { shouldDirty: true });
                    setValue(`quotation.order_list.14.attribute_status` as any, selected?.product_meta?.attribute_status ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.14.enable_toppings` as any, selected?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.14.serial_number` as any, selected?.product_meta?.serial_number ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.14.status_serial_number` as any, selected?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
                    const noteVal14 = ['น้ำมันเฟืองท้าย', selected?.label].filter(Boolean).join(' / ');
                    setValue(
                      `quotation.order_list.14.note` as any,
                      noteVal14,
                      { shouldDirty: true },
                    );
                    setValue(
                      `quotation.order_list.14.value_name` as any,
                      noteVal14,
                      { shouldDirty: true },
                    );
                  }}
                  options={filterProductOptions(masterDataOptions, 'น้ำมันเฟืองท้าย')}
                  disabled={!watch(`quotation.order_list.14.checked`)}
                  isSearchable
                  placeholder="ยี่ห้อ"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={`${select2WrapperClass}`}
                  classNameSelect={`${select2ControlClass}`}
                  boxDecorationClass={select2BoxClass}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.14.checked`)}
                  {...registerStock(`quotation.order_list.14.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.14.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.14.total`))}
                />
              </td>
            </tr>
            {/* { ' BRAKES/ระบบเบรก'} */}
            <tr>
              <td colSpan={5}>
                <div className="topicSection flex"></div>
                <div className="flex px-3 py-1 text-white text-sm">
                  <Image
                    src="/images/brakesIcon.svg"
                    alt="Vehicle Receipt"
                    width={22}
                    height={22}
                    className="mr-2"
                  />
                  BRAKES/ระบบเบรก
                </div>
              </td>
            </tr>
            {/* { 'ผ้าเบรกหน้า'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.15.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) clearOrderItem(15, 'brakes_pad_front');
                    },
                  })} />
                  ผ้าเบรกหน้า
                </label>
              </td>
              <td className="p-1">
                <button
                  type="button"
                  className="w-full"
                  disabled={!watch(`quotation.order_list.15.checked`)}
                  onClick={() =>
                    openPicker({
                      key: 'brakes_pad_front',
                      title: 'เลือกผ้าเบรกหน้า',
                      orderIndex: 15,
                      mode: 'two',
                      treeLabel: 'BRAKES',
                      qtyDefault: 1,
                    })
                  }
                >
                  <input
                    type="text"
                    readOnly
                    className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                    placeholder="ประเภท/รายการ"
                    value={
                      pickerSelected.brakes_pad_front?.sku
                        ? [
                            pickerSelected.brakes_pad_front.l1,
                            pickerSelected.brakes_pad_front.sku?.label,
                          ]
                            .filter(Boolean)
                            .join(' / ')
                        : (watch(`quotation.order_list.15.note`) && watch(`quotation.order_list.15.note`) !== '-'
                            ? watch(`quotation.order_list.15.note`)
                            : '')
                    }
                    disabled={!watch(`quotation.order_list.15.checked`)}
                  />
                </button>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.15.checked`)}
                  {...registerStock(`quotation.order_list.15.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.15.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.15.total`))}
                />
              </td>
            </tr>

            {/* { 'ผ้าเบรกหลัง} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.16.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) clearOrderItem(16, 'brakes_pad_rear');
                    },
                  })} />
                  ผ้าเบรกหลัง
                </label>
              </td>
              <td className="p-1">
                <button
                  type="button"
                  className="w-full"
                  disabled={!watch(`quotation.order_list.16.checked`)}
                  onClick={() =>
                    openPicker({
                      key: 'brakes_pad_rear',
                      title: 'เลือกผ้าเบรกหลัง',
                      orderIndex: 16,
                      mode: 'two',
                      treeLabel: 'BRAKES',
                      qtyDefault: 1,
                    })
                  }
                >
                  <input
                    type="text"
                    readOnly
                    className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                    placeholder="ประเภท/รายการ"
                    value={
                      pickerSelected.brakes_pad_rear?.sku
                        ? [
                            pickerSelected.brakes_pad_rear.l1,
                            pickerSelected.brakes_pad_rear.sku?.label,
                          ]
                            .filter(Boolean)
                            .join(' / ')
                        : (watch(`quotation.order_list.16.note`) && watch(`quotation.order_list.16.note`) !== '-'
                            ? watch(`quotation.order_list.16.note`)
                            : '')
                    }
                    disabled={!watch(`quotation.order_list.16.checked`)}
                  />
                </button>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.16.checked`)}
                  {...registerStock(`quotation.order_list.16.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.16.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.16.total`))}
                />
              </td>
            </tr>

            {/* { 'ตรวจเช็กทำความสะอาดเบรก} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.17.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) { clearOrderItem(17); setBrakeCleanChecked(false); return; }
                      setValue(`quotation.order_list.17.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  ตรวจเช็กทำความสะอาดเบรก
                </label>
              </td>
              <td className="p-1">
                <label className="flex items-center gap-1 ">
                  <input
                    type="radio"
                    checked={brakeCleanChecked}
                    disabled={!watch(`quotation.order_list.17.checked`)}
                    onChange={() => {
                      setBrakeCleanChecked(true);
                      getProductData('BRAKES / ระบบเบรค', 'ตรวจเข็คทำความสะอาดเบรค');
                    }}
                  />
                  น้ำยาล้างเบรก
                </label>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.17.checked`)}
                  {...registerStock(`quotation.order_list.17.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.17.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.17.total`))}
                />
              </td>
            </tr>
            {/* { 'เจียรจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.18.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) {
                        clearOrderItem(18);
                        setDiscSubChecks(prev => ({ ...prev, grinding_front: false, grinding_rear: false }));
                        return;
                      }
                      setValue(`quotation.order_list.18.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  เจียรจาน
                </label>
              </td>
              <td className="p-1">
                <div className="grid grids-col-2 gap-2">
                  <div className="flex">
                    <label className="flex items-center gap-1  mr-2">
                      <input
                        type="checkbox"
                        checked={discSubChecks.grinding_front}
                        disabled={!watch(`quotation.order_list.18.checked`)}
                        onChange={(e) => {
                          const newFront = e.target.checked;
                          setDiscSubChecks(prev => ({ ...prev, grinding_front: newFront }));
                          updateDiscOrderItem(18, 'เจียรจาน', newFront, discSubChecks.grinding_rear);
                        }}
                      />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 ">
                      <input
                        type="checkbox"
                        checked={discSubChecks.grinding_rear}
                        disabled={!watch(`quotation.order_list.18.checked`)}
                        onChange={(e) => {
                          const newRear = e.target.checked;
                          setDiscSubChecks(prev => ({ ...prev, grinding_rear: newRear }));
                          updateDiscOrderItem(18, 'เจียรจาน', discSubChecks.grinding_front, newRear);
                        }}
                      />
                      หลัง
                    </label>
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.18.checked`)}
                  {...registerStock(`quotation.order_list.18.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.18.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.18.total`))}
                />
              </td>
            </tr>
            {/* { 'เปลี่ยนจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.19.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) {
                        clearOrderItem(19);
                        setDiscSubChecks(prev => ({ ...prev, change_front: false, change_rear: false }));
                        return;
                      }
                      setValue(`quotation.order_list.19.stock` as any, 1, { shouldDirty: true });
                    },
                  })} />
                  เปลี่ยนจาน
                </label>
              </td>
              <td className="p-1">
                <div className="grid grids-col-2 gap-2">
                  <div className="flex">
                    <label className="flex items-center gap-1  mr-2">
                      <input
                        type="checkbox"
                        checked={discSubChecks.change_front}
                        disabled={!watch(`quotation.order_list.19.checked`)}
                        onChange={(e) => {
                          const newFront = e.target.checked;
                          setDiscSubChecks(prev => ({ ...prev, change_front: newFront }));
                          updateDiscOrderItem(19, 'เปลี่ยนจาน', newFront, discSubChecks.change_rear);
                        }}
                      />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 ">
                      <input
                        type="checkbox"
                        checked={discSubChecks.change_rear}
                        disabled={!watch(`quotation.order_list.19.checked`)}
                        onChange={(e) => {
                          const newRear = e.target.checked;
                          setDiscSubChecks(prev => ({ ...prev, change_rear: newRear }));
                          updateDiscOrderItem(19, 'เปลี่ยนจาน', discSubChecks.change_front, newRear);
                        }}
                      />
                      หลัง
                    </label>
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.19.checked`)}
                  {...registerStock(`quotation.order_list.19.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.19.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.19.total`))}
                />
              </td>
            </tr>
            {/* { 'น้ำมันเบรก DOT'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.20.checked` as any, {
                      onChange: (e) => {
                        if (!e.target.checked) { clearOrderItem(20); return; }
                        setValue(`quotation.order_list.20.stock` as any, 1, { shouldDirty: true });
                      },
                    })}
                  />
                  น้ำมันเบรก DOT
                </label>
              </td>
              <td className="p-1">
                <Select2
                  value={watch(`quotation.order_list.20.sku_code`) ?? ''}
                  onChange={(value: any) => {
                    const id = value ? String(value) : '';
                    const opts = filterProductOptions(masterDataOptions, 'น้ำมันเบรค DOT');
                    const selected = opts.find((o: any) => String(o?.value) === id);

                    setValue(`quotation.order_list.20.sku_code` as any, id, { shouldDirty: true });
                    setValue(`quotation.order_list.20.code` as any, selected?.code || '', { shouldDirty: true });
                    setValue(`quotation.order_list.20.cost` as any, Number(selected?.item?.list?.cost || 0), { shouldDirty: true });
                    setValue(`quotation.order_list.20.price` as any, Number(selected?.item?.list?.price || 0), { shouldDirty: true });
                    setValue(`quotation.order_list.20.discount` as any, selected?.product_meta?.discount ?? 0, { shouldDirty: true });
                    setValue(`quotation.order_list.20.discount_type` as any, selected?.product_meta?.discount_type ?? 1, { shouldDirty: true });
                    setValue(`quotation.order_list.20.attribute_status` as any, selected?.product_meta?.attribute_status ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.20.enable_toppings` as any, selected?.product_meta?.enable_toppings ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.20.serial_number` as any, selected?.product_meta?.serial_number ?? false, { shouldDirty: true });
                    setValue(`quotation.order_list.20.status_serial_number` as any, selected?.product_meta?.status_serial_number ?? false, { shouldDirty: true });
                    const noteVal20 = ['น้ำมันเบรก DOT', selected?.label].filter(Boolean).join(' / ');
                    setValue(`quotation.order_list.20.note` as any, noteVal20, { shouldDirty: true });
                    setValue(`quotation.order_list.20.value_name` as any, noteVal20, { shouldDirty: true });
                  }}
                  options={filterProductOptions(masterDataOptions, 'น้ำมันเบรค DOT')}
                  disabled={!watch(`quotation.order_list.20.checked`)}
                  isSearchable
                  placeholder="เลือกประเภท"
                  required={false}
                  iconWidth="2"
                  iconHeight="2"
                  className={`${select2WrapperClass}`}
                  classNameSelect={`${select2ControlClass}`}
                  boxDecorationClass={select2BoxClass}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.20.checked`)}
                  {...registerStock(`quotation.order_list.20.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.20.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.20.total`))}
                />
              </td>
            </tr>
            {/* { ' ELECTRICITY/ไฟฟ้า'} */}
            <tr>
              <td colSpan={5}>
                <div className="topicSection flex"></div>
                <div className="flex px-3 py-1 text-white text-sm">
                  <Image
                    src="/images/electrictIcon.svg"
                    alt="Vehicle Receipt"
                    width={22}
                    height={22}
                    className="mr-2"
                  />
                  ELECTRICITY/ไฟฟ้า
                </div>
              </td>
            </tr>
            {/* { 'แบตเตอรี่'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox"
                    {...register(`quotation.order_list.21.checked` as any, {
                     onChange: (e) => {
                        if (!e.target.checked) clearOrderItem(21, 'battery');
                      },
                    })}
                  />
                  แบตเตอรี่
                </label>
              </td>
              <td className="p-1">
                <button
                  type="button"
                  className="w-full"
                  disabled={!watch(`quotation.order_list.21.checked`)}
                  onClick={() =>
                    openPicker({
                      key: 'battery',
                      title: 'เลือกแบตเตอรี่',
                      orderIndex: 21,
                      mode: 'two',
                      treeLabel: 'แบตเตอรี่',
                      qtyDefault: 1,
                    })
                  }
                >
                  <input
                    type="text"
                    readOnly
                    className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                    placeholder="ยี่ห้อ/รุ่น"
                    value={
                      pickerSelected.battery?.sku
                        ? [pickerSelected.battery.l1, pickerSelected.battery.sku?.label]
                            .filter(Boolean)
                            .join(' / ')
                        : (watch(`quotation.order_list.21.note`) && watch(`quotation.order_list.21.note`) !== '-'
                            ? watch(`quotation.order_list.21.note`)
                            : '')
                    }
                    disabled={!watch(`quotation.order_list.21.checked`)}
                  />
                </button>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.21.checked`)}
                  {...registerStock(`quotation.order_list.21.stock` as any)}  
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.21.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.21.total`))}
                />
              </td>
            </tr>
            {/* { 'น้ำกลั่น'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.22.checked` as any, {
                      onChange: (e) => {
                        if (!e.target.checked) { clearOrderItem(22); return; }
                        getProductData('ELECTRICITY / ไฟฟ้า', 'น้ำกลั่น');
                        setValue(`quotation.order_list.22.stock` as any, 1, { shouldDirty: true });
                      },
                    })}
                  />
                  น้ำกลั่น
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.22.checked`)}
                  {...registerStock(`quotation.order_list.22.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.22.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.22.total`))}
                />
              </td>
            </tr>
            {/* { 'หลอดไฟ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.23.checked` as any, {
                      onChange: (e) => {
                        if (!e.target.checked) { clearOrderItem(23); return; }
                        getProductData('ELECTRICITY / ไฟฟ้า', 'หลอดไฟ');
                        setValue(`quotation.order_list.23.stock` as any, 1, { shouldDirty: true });
                      },
                    })}
                  />
                  หลอดไฟ
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.23.checked`)}
                  {...registerStock(`quotation.order_list.23.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.23.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.23.total`))}
                />
              </td>
            </tr>
            {/* { 'ใบปัดน้ำฝน'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.24.checked` as any, {
                      onChange: (e) => {
                        if (!e.target.checked) { clearOrderItem(24); return; }
                        getProductData('ELECTRICITY / ไฟฟ้า', 'ใบปัดน้ำฝน');
                        setValue(`quotation.order_list.24.stock` as any, 1, { shouldDirty: true });
                      },
                    })}
                  />
                  ใบปัดน้ำฝน
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.24.checked`)}
                  {...registerStock(`quotation.order_list.24.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.24.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.24.total`))}
                />
              </td>
            </tr>
            {/* { ' ช่วงล่าง'} */}
            <tr>
              <td colSpan={5}>
                <div className="topicSection flex"></div>
                <div className="flex px-3 py-1 text-white text-sm">
                  <Image
                    src="/images/electrictIcon.svg"
                    alt="Vehicle Receipt"
                    width={22}
                    height={22}
                    className="mr-2"
                  />
                  ช่วงล่าง
                </div>
              </td>
            </tr>
            {/* { 'โช๊คอัพหน้า'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.25.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) clearOrderItem(25, 'shock_front');
                    },
                  })} />
                  โช๊คอัพหน้า
                </label>
              </td>
              <td className="p-1">
                <button
                  type="button"
                  className="w-full"
                  disabled={!watch(`quotation.order_list.25.checked`)}
                  onClick={() =>
                    openPicker({
                      key: 'shock_front',
                      title: 'เลือกโช๊คอัพหน้า',
                      orderIndex: 25,
                      mode: 'two',
                      treeLabel: 'โช๊ค',
                      qtyDefault: 1,
                    })
                  }
                >
                  <input
                    type="text"
                    readOnly
                    className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                    placeholder="ยี่ห้อ/รุ่น"
                    value={
                      pickerSelected.shock_front?.sku
                        ? [pickerSelected.shock_front.l1, pickerSelected.shock_front.sku?.label]
                            .filter(Boolean)
                            .join(' / ')
                        : (watch(`quotation.order_list.25.note`) && watch(`quotation.order_list.25.note`) !== '-'
                            ? watch(`quotation.order_list.25.note`)
                            : '')
                    }
                    disabled={!watch(`quotation.order_list.25.checked`)}
                  />
                </button>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.25.checked`)}
                  {...registerStock(`quotation.order_list.25.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.25.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.25.total`))}
                />
              </td>
            </tr>

            {/* { 'โช๊คอัพหลัง} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.26.checked` as any, {
                    onChange: (e) => {
                      if (!e.target.checked) clearOrderItem(26, 'shock_rear');
                    },
                  })} />
                  โช๊คอัพหลัง
                </label>
              </td>
              <td className="p-1">
                <button
                  type="button"
                  className="w-full"
                  disabled={!watch(`quotation.order_list.26.checked`)}
                  onClick={() =>
                    openPicker({
                      key: 'shock_rear',
                      title: 'เลือกโช๊คอัพหลัง',
                      orderIndex: 26,
                      mode: 'two',
                      treeLabel: 'โช๊ค',
                      qtyDefault: 1,
                    })
                  }
                >
                  <input
                    type="text"
                    readOnly
                    className="w-full cursor-pointer rounded border border-gray-200 bg-white p-1 text-left"
                    placeholder="ยี่ห้อ/รุ่น"
                    value={
                      pickerSelected.shock_rear?.sku
                        ? [pickerSelected.shock_rear.l1, pickerSelected.shock_rear.sku?.label]
                            .filter(Boolean)
                            .join(' / ')
                        : (watch(`quotation.order_list.26.note`) && watch(`quotation.order_list.26.note`) !== '-'
                            ? watch(`quotation.order_list.26.note`)
                            : '')
                    }
                    disabled={!watch(`quotation.order_list.26.checked`)}
                  />
                </button>
              </td>
              <td className="p-1 align-top">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  onKeyDown={blockNonIntegerKeys}
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.26.checked`)}
                  {...registerStock(`quotation.order_list.26.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.26.price`))}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-right border-b border-gray-200"
                  placeholder=""
                  readOnly
                  value={formatComma(watch(`quotation.order_list.26.total`))}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ✅ total_amount already auto-calculated via effect */}
      <div className="grid grid-cols-12 gap-0">
        {/* Service Items Column */}
        <div className="col-span-12 space-y-0">
          {/* Total */}
          <div className="flex w-full items-center justify-between rounded-md bg-yellow-100 px-4 py-2">
            <span className="text-sm font-semibold text-yellow-800 whitespace-nowrap">
              จำนวนเงินรวมทั้งสิ้น (บาท)
            </span>

            <input
              type="text"
              className="w-48 bg-transparent text-right text-3xl font-bold text-yellow-900 border-none outline-none"
              placeholder="0.00"
              readOnly
              value={toNumber(watch('total_amount' as any)) === 0 ? '0.00' : formatComma(watch('total_amount' as any))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
