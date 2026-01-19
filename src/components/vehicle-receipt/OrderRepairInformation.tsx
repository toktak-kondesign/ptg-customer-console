import React, { useEffect, useState, useCallback } from 'react';
// import { OrderRepairInformationProps, OrderData } from '@/types/vehicle-receipt';
import Image from 'next/image';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
// import Select2 from '@/components/ui/select/Select2Api';
import Select2 from '@/components/ui/select/Select2ApiPMCar';
import { Control, UseFormRegister, FieldErrors, useWatch, UseFormSetValue } from 'react-hook-form';
import { z } from 'zod';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';

type FormValues = z.infer<typeof checkTheCarCondition>;
type Props = {
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
  errors: FieldErrors<FormValues>;
  isChecked?: boolean;
};

const select2WrapperClass = 'text-[6px]';
const select2ControlClass =
  '!min-h-[24px] !rounded !border !border-gray-300 !bg-white !px-1 !py-1 !shadow-none focus:!border-green-500 focus:!ring-2 focus:!ring-green-200';
const select2BoxClass = '!p-0 !shadow-none !border-0';

type TyreOption = { value: string; label: string; price: number };

type TyrePosition = 'front' | 'rear';

export default function OrderRepairInformation({ register, control, setValue }: Props) {
  const [tyreOptions, setTyreOptions] = useState<TyreOption[]>([]);

  const normalize = (v: unknown) => String(v ?? '').trim();

  const tyreFieldNames = {
    frontSkuCode: 'quotation.order_list.order_list_tyre.front.sku_code',
    rearSkuCode: 'quotation.order_list.order_list_tyre.rear.sku_code',
    frontQty: 'quotation.order_list.order_list_tyre.front.qty',
    rearQty: 'quotation.order_list.order_list_tyre.rear.qty',
    frontUnitPrice: 'quotation.order_list.order_list_tyre.front.unit_price',
    rearUnitPrice: 'quotation.order_list.order_list_tyre.rear.unit_price',
    frontTotalPrice: 'quotation.order_list.order_list_tyre.front.totalprice',
    rearTotalPrice: 'quotation.order_list.order_list_tyre.rear.totalprice',
  } as const;

  // ✅ keep as string (Select2ApiPMCar commonly expects string value)
  const frontTyreSku = normalize(useWatch({ control, name: tyreFieldNames.frontSkuCode }) ?? '');
  const rearTyreSku = normalize(useWatch({ control, name: tyreFieldNames.rearSkuCode }) ?? '');

  const frontSelectedOption = tyreOptions.find((o) => o.value === frontTyreSku) ?? null;
  const rearSelectedOption = tyreOptions.find((o) => o.value === rearTyreSku) ?? null;

  const frontQty = useWatch({ control, name: tyreFieldNames.frontQty }) ?? '';
  const rearQty = useWatch({ control, name: tyreFieldNames.rearQty }) ?? '';
  const frontUnitPrice = useWatch({ control, name: tyreFieldNames.frontUnitPrice }) ?? '';
  const rearUnitPrice = useWatch({ control, name: tyreFieldNames.rearUnitPrice }) ?? '';
  const frontTotalPrice = useWatch({ control, name: tyreFieldNames.frontTotalPrice }) ?? '';
  const rearTotalPrice = useWatch({ control, name: tyreFieldNames.rearTotalPrice }) ?? '';

  // --- itemsNo1..8 auto-calc (from values user typed) ---
  const itemPriceInputNames = [
    'quotation.order_list.order_list_tyre.itemsNo1.qty',
    'quotation.order_list.order_list_tyre.itemsNo1.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo2.qty',
    'quotation.order_list.order_list_tyre.itemsNo2.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo3.qty',
    'quotation.order_list.order_list_tyre.itemsNo3.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo4.qty',
    'quotation.order_list.order_list_tyre.itemsNo4.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo5.qty',
    'quotation.order_list.order_list_tyre.itemsNo5.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo6.qty',
    'quotation.order_list.order_list_tyre.itemsNo6.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo7.qty',
    'quotation.order_list.order_list_tyre.itemsNo7.unit_price',
    'quotation.order_list.order_list_tyre.itemsNo8.qty',
    'quotation.order_list.order_list_tyre.itemsNo8.unit_price',
  ] as const;

  const itemTotalNames = [
    'quotation.order_list.order_list_tyre.itemsNo1.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo2.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo3.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo4.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo5.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo6.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo7.totalprice',
    'quotation.order_list.order_list_tyre.itemsNo8.totalprice',
  ] as const;

  const itemPriceInputs = useWatch({ control, name: itemPriceInputNames }) ?? [];
  const itemTotals = useWatch({ control, name: itemTotalNames }) ?? [];

  const toNumber = (v: unknown) => {
    const n =
      typeof v === 'number'
        ? v
        : Number(
            String(v ?? '')
              .replace(/,/g, '')
              .trim(),
          );
    return Number.isFinite(n) ? n : 0;
  };
  const toMoney = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '0.00');

  const fetchCategory = useCallback(async () => {
    try {
      const data = await VehicleReceiptApi.fetchCategory();
      const selectOptions: TyreOption[] = [];

      if (data && data.status === 'success' && Array.isArray(data.data) && data.data.length > 0) {
        data.data.forEach((item: any) => {
          if (item.name === 'TRYE / ยาง' && item.products?.length > 0) {
            item.products.forEach((product: any) => {
              if (product.sku_list?.length > 0) {
                product.sku_list.forEach((sku: any) => {
                  // ✅ robust fallback (edit data might store sku_code, while API might return sku/sku_code/etc.)
                  const skuCode =
                    sku.sku_code ?? sku.skuCode ?? sku.sku ?? sku.code ?? skuIdFallback(sku);
                  const value = normalize(skuCode);
                  if (!value) return;

                  selectOptions.push({
                    value,
                    price: toNumber(sku.price),
                    label: `${product.name} ${sku.options?.[0]?.name || ''} ${
                      sku.options?.[1]?.name || ''
                    }`.trim(),
                  });
                });
              }
            });
          }
        });
      }

      setTyreOptions(selectOptions);

      function skuIdFallback(sku: any) {
        return sku.id ?? sku._id ?? sku.options?.[0]?._id ?? '';
      }
    } catch {
      setTyreOptions([]);
    }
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

  const handleTyreSelect = useCallback(
    (position: TyrePosition, option: TyreOption | string | null) => {
      // ✅ support both string and object
      const skuCode = normalize(typeof option === 'string' ? option : option?.value);
      const selected =
        typeof option === 'string'
          ? tyreOptions.find((o) => o.value === skuCode)
          : (option ?? null);

      const unitPrice = selected?.price ?? 0;

      setValue(
        position === 'front'
          ? (tyreFieldNames.frontSkuCode as any)
          : (tyreFieldNames.rearSkuCode as any),
        skuCode,
        { shouldDirty: true, shouldTouch: true, shouldValidate: true },
      );

      setValue(
        position === 'front'
          ? (tyreFieldNames.frontUnitPrice as any)
          : (tyreFieldNames.rearUnitPrice as any),
        toMoney(unitPrice),
        { shouldDirty: true, shouldTouch: true, shouldValidate: true },
      );
    },
    [setValue, tyreFieldNames, tyreOptions],
  );

  useEffect(() => {
    const computed = toMoney(toNumber(frontQty) * toNumber(frontUnitPrice));
    if (computed !== String(frontTotalPrice ?? '')) {
      setValue(tyreFieldNames.frontTotalPrice as any, computed, {
        shouldDirty: true,
        shouldTouch: false,
        shouldValidate: false,
      });
    }
  }, [frontQty, frontUnitPrice, frontTotalPrice, setValue, tyreFieldNames.frontTotalPrice]);

  useEffect(() => {
    const computed = toMoney(toNumber(rearQty) * toNumber(rearUnitPrice));
    if (computed !== String(rearTotalPrice ?? '')) {
      setValue(tyreFieldNames.rearTotalPrice as any, computed, {
        shouldDirty: true,
        shouldTouch: false,
        shouldValidate: false,
      });
    }
  }, [rearQty, rearUnitPrice, rearTotalPrice, setValue, tyreFieldNames.rearTotalPrice]);

  useEffect(() => {
    for (let i = 0; i < 8; i++) {
      const qty = itemPriceInputs[i * 2];
      const unit = itemPriceInputs[i * 2 + 1];
      const computed = toMoney(toNumber(qty) * toNumber(unit));
      const current = String(itemTotals[i] ?? '');
      if (computed !== current) {
        setValue(itemTotalNames[i] as any, computed, {
          shouldDirty: true,
          shouldTouch: false,
          shouldValidate: false,
        });
      }
    }
  }, [itemPriceInputs, itemTotals, itemTotalNames, setValue]);

  return (
    <div className="col-span-12 space-y-2">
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
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.check_tyre')}
                  />{' '}
                  ยาง
                </label>
              </td>
              <td className="p-1">
                <div className="grid grid-cols-[auto,1fr,auto,1fr] items-center gap-x-2">
                  <span className="font-semibold">หน้า :</span>
                  <Select2
                    value={frontTyreSku}
                    onChange={(option) => handleTyreSelect('front', option as any)}
                    options={tyreOptions}
                    isSearchable
                    placeholder="ขนาด/ยี่ห้อ/รุ่น"
                    required={false}
                    iconWidth="2"
                    iconHeight="2"
                    className={`${select2WrapperClass}`}
                    classNameSelect={`${select2ControlClass}`}
                    boxDecorationClass={select2BoxClass}
                  />
                  <span className="font-semibold">DOT :</span>
                  <div className="grid grid-cols-2 gap-1 items-center">
                    <input
                      type="text"
                      className="w-full text-start border border-gray-200 p-1 rounded"
                      placeholder="หน้าซ้าย"
                      {...register('quotation.order_list.order_list_tyre.front.dotLeft')}
                    />
                    <input
                      type="text"
                      className="w-full text-end border border-gray-200 p-1 rounded"
                      placeholder="หน้าขวา"
                      {...register('quotation.order_list.order_list_tyre.front.dotRight')}
                    />
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.front.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.front.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.front.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            <tr>
              <td className="p-1">
                <div className="grid grid-cols-[auto,1fr,auto,1fr] items-center gap-x-2">
                  <span className="font-semibold">หลัง :</span>
                  <Select2
                    value={rearTyreSku}
                    onChange={(option) => handleTyreSelect('rear', option as any)}
                    options={tyreOptions}
                    isSearchable
                    placeholder="ขนาด/ยี่ห้อ/รุ่น"
                    required={false}
                    iconWidth="2"
                    iconHeight="2"
                    className={`${select2WrapperClass}`}
                    classNameSelect={`${select2ControlClass}`}
                    boxDecorationClass={select2BoxClass}
                  />
                  <span className="font-semibold">DOT :</span>
                  <div className="grid grid-cols-2 gap-1 items-center">
                    <input
                      type="text"
                      className="w-full text-start border border-gray-200 p-1 rounded"
                      placeholder="หลังซ้าย"
                      {...register('quotation.order_list.order_list_tyre.rear.dotLeft')}
                    />
                    <input
                      type="text"
                      className="w-full text-end border border-gray-200 p-1 rounded"
                      placeholder="หลังขวา"
                      {...register('quotation.order_list.order_list_tyre.rear.dotRight')}
                    />
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.rear.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.rear.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.rear.totalprice')}
                  readOnly
                />
              </td>
            </tr>

            {/* { 'สลับยาง/ถ่วงล้อ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo1.val1')}
                  />
                  สลับยาง/ถ่วงล้อ
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo1.val2')}
                    />
                    แม๊ก
                  </label>
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo1.val3')}
                    />
                    กระทะ
                  </label>
                  <label className="flex items-center gap-1 text-[6px]">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo1.val4')}
                    />{' '}
                    2 ล้อ
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo1.val5')}
                    />{' '}
                    4 ล้อ
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo1.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo1.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo1.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ตั้งศูนย์'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo2.val1')}
                  />
                  ตั้งศูนย์
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 text-[6px]">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo2.val2')}
                    />{' '}
                    2 ล้อ
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo2.val3')}
                    />{' '}
                    4 ล้อ
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo2.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo2.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo2.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ถอดใส่ยาง'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo3.val1')}
                  />
                  ถอดใส่ยาง
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo3.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo3.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo3.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ปะยาง'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo4.val1')}
                  />
                  ปะยาง
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 text-[6px]">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo4.val2')}
                    />
                    ดอกเห็ด PRP
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo4.val3')}
                    />{' '}
                    แผ่นปะ
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo4.val4')}
                    />
                    ใยไหม
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo4.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo4.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo4.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'จุ๊บ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo5.val1')}
                  />
                  จุ๊บ
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 text-[6px]">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo5.val2')}
                    />
                    เหล็ก
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo5.val3')}
                    />
                    ยาง
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo5.val4')}
                    />
                    เซนเซอร์
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo5.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo5.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo5.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ยางเก่า'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo6.val1')}
                  />
                  ยางเก่า
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 text-[6px]">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo6.val2')}
                    />
                    นำกลับ
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo6.val3')}
                    />
                    ทิ้งไว้ที่ร้าน
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo6.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo6.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo6.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'เติมลม'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo7.val1')}
                  />
                  เติมลม
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 text-[6px]">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo7.val2')}
                    />
                    ธรรมดา
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo7.val3')}
                    />
                    ไนโตรเจน
                  </label>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo7.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo7.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo7.totalprice')}
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ขันปอนด์ล้อ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register('quotation.order_list.order_list_tyre.itemsNo8.val1')}
                  />
                  ขันปอนด์ล้อ
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo8.qty')}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo8.unit_price')}
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  {...register('quotation.order_list.order_list_tyre.itemsNo8.totalprice')}
                  readOnly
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
                  <input type="checkbox" />
                  น้ำมันเครื่อง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น/เบอร์"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ไส้กรองน้ำมันเครื่อง} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  ไส้กรองน้ำมันเครื่อง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ไส้กรองอากาศ} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  ไส้กรองอากาศ
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ไส้กรองแอร์} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  ไส้กรองแอร์
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'น้ำมันเกียร์} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  น้ำมันเกียร์
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'น้ำมันเฟืองท้าย} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  น้ำมันเฟืองท้าย
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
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
                  <input type="checkbox" />
                  ผ้าเบรกหน้า
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ผ้าเบรกหลัง} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  ผ้าเบรกหลัง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ตรวจเช็กทำความสะอาดเบรก} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  ตรวจเช็กทำความสะอาดเบรก
                </label>
              </td>
              <td className="p-1">
                <label className="flex items-center gap-1 text-[6px]">
                  <input type="radio" />
                  น้ำยาล้างเบรก
                </label>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'เจียจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  เจียจาน
                </label>
              </td>
              <td className="p-1">
                <div className="grid grids-col-2 gap-2">
                  <div className="flex">
                    <label className="flex items-center gap-1 text-[6px] mr-2">
                      <input type="radio" />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 text-[6px]">
                      <input type="radio" />
                      หลัง
                    </label>
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'เปลี่ยนจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  เปลี่ยนจาน
                </label>
              </td>
              <td className="p-1">
                <div className="grid grids-col-2 gap-2">
                  <div className="flex">
                    <label className="flex items-center gap-1 text-[6px] mr-2">
                      <input type="radio" />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 text-[6px]">
                      <input type="radio" />
                      หลัง
                    </label>
                  </div>
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'น้ำมันเบรก DOT} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  น้ำมันเบรก DOT
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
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
                  <input type="checkbox" />
                  แบตเตอรี่
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'น้ำกลั่น'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  น้ำกลั่น
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'หลอดไฟ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  หลอดไฟ
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'ใบปัดน้ำฝน'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  ใบปัดน้ำฝน
                </label>
              </td>
              <td className="p-1"></td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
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
                  <input type="checkbox" />
                  โช๊คอัพหน้า
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
            {/* { 'โช๊คอัพหลัง} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" />
                  โช๊คอัพหลัง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-12 gap-0">
        {/* Service Items Column */}
        <div className="col-span-12 space-y-0">
          {/* Total */}
          <div className="flex w-full justify-end items-end bg-yellow-400 text-center text-xs font-bold px-3 py-0.5">
            <span className="whitespace-nowrap"> จำนวนเงินรวมทั้งสิ้น (บาท)</span>
            <span className="whitespace-nowrap">
              {' '}
              <input
                type="text"
                className="w-full text-end border-b text-3xl border-yellow-500"
                placeholder="0.00"
              />{' '}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
