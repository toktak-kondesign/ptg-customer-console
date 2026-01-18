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
        typeof option === 'string' ? tyreOptions.find((o) => o.value === skuCode) : option ?? null;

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
    <div className="col-span-5 space-y-2">
      <div className="grid grid-cols-12 gap-0">
        {/* Service Items Column */}
        <div className="col-span-12 space-y-0">
          {/* TYRE Section */}
          <div className="border border-gray-400 p-0">
            <div className="flex">
              <div className="bg-green-600 text-white text-center text-[12px] px-1 py-3.5 flex flex-grow">
                ข้อมูลการสั่งซื้อ / สั่งซ่อม
              </div>
              <div className="text-[8px] py-1 text-white text-center bg-green-500 w-[6ch]">
                จำนวน
              </div>
              <div className="text-[8px] p-1 text-white bg-gray-600 text-center">ราคา/หน่วย</div>
              <div className="text-[8px] p-1 text-white bg-orange-600 w-[45px] text-center">
                ราคารวม
              </div>
            </div>
            {/* ยาง tyre */}
            <div>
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
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.check_tyre')}
                    />{' '}
                    ยาง
                  </label>
                  <div className="grid grid-cols-2 gap-0.5 text-[6px]">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex border border-gray-200 p-1 border-gray-200">
                        หน้า :{' '}
                        <div className="flex flex-col gap-0.5 w-[55px]">
                          <Select2
                            value={frontTyreSku}
                            onChange={(option) => handleTyreSelect('front', option as any)}
                            options={tyreOptions}
                            isSearchable
                            placeholder="ขนาด/ยี่ห้อ/รุ่น"
                            required={false}
                            iconWidth="2"
                            iconHeight="2"
                            className={`${select2WrapperClass} !text-center`}
                            classNameSelect={`${select2ControlClass}`}
                            boxDecorationClass={select2BoxClass}
                          />
                        </div>
                      </div>
                      <div className="flex border border-gray-200 p-1 border-gray-200">
                        หลัง :{' '}
                        <Select2
                          value={rearTyreSku}
                          onChange={(option) => handleTyreSelect('rear', option as any)}
                          options={tyreOptions}
                          isSearchable
                          placeholder="ขนาด/ยี่ห้อ/รุ่น"
                          required={false}
                          iconWidth="2"
                          iconHeight="2"
                          className={`${select2WrapperClass} !text-center`}
                          classNameSelect={`${select2ControlClass}`}
                          boxDecorationClass={select2BoxClass}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-0.5 relative">
                      <div className="flex gap-0.5">
                        <div className="flex border border-gray-200 p-1 border-gray-200">
                          <input
                            type="text"
                            className="w-full text-start"
                            placeholder="หน้าซ้าย"
                            {...register('quotation.order_list.order_list_tyre.front.dotLeft')}
                          />
                        </div>
                        <div className="flex border border-gray-200 p-1 border-gray-200">
                          <input
                            type="text"
                            className="w-full text-end"
                            placeholder="หน้าขวา"
                            {...register('quotation.order_list.order_list_tyre.front.dotRight')}
                          />
                        </div>
                      </div>
                      <span className="text-[6px] bg-black px-1 py-0 z-9 top-[50%] left-[50%] -translate-x-[50%] -translate-y-[50%]  text-white absolute">
                        DOT
                      </span>
                      <div className="flex gap-0.5">
                        <div className="flex border border-gray-200 p-1 border-gray-200">
                          <input
                            type="text"
                            className="w-full text-start"
                            placeholder="หลังซ้าย"
                            {...register('quotation.order_list.order_list_tyre.rear.dotLeft')}
                          />
                        </div>
                        <div className="flex border border-gray-200 p-1 border-gray-200">
                          <input
                            type="text"
                            className="w-full text-end"
                            placeholder="หลังขวา"
                            {...register('quotation.order_list.order_list_tyre.rear.dotRight')}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* <div className="grid grid-cols-3 max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <div className="flex flex-col gap-0.5 max-w-[25px] w-[25px]">
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        value={''}
                      />
                    </div>
                    <div className="flex border border-gray-200 p-1 border-gray-200 max-w-[45px] w-[45px]">
                      <input
                        type="text"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        value={''}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        value={''}
                      />
                    </div>
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        value={''}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-0.5 max-w-[36px] w-[36px]">
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        value={''}
                      />
                    </div>
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        value={''}
                      />
                    </div>
                  </div>
                </div> */}
                {/* จำนวน */}
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        {...register('quotation.order_list.order_list_tyre.front.qty')}
                      />
                    </div>
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        {...register('quotation.order_list.order_list_tyre.rear.qty')}
                      />
                    </div>
                  </div>
                </div>
                {/* ราคา */}
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        {...register('quotation.order_list.order_list_tyre.front.unit_price')}
                        readOnly
                      />
                    </div>
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        {...register('quotation.order_list.order_list_tyre.rear.unit_price')}
                        readOnly
                      />
                    </div>
                  </div>
                </div>
                {/* รวม */}
                <div className="grid max-w-[36px] w-[36px] items-center border-r border-b border-gray-200 p-0.75">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        {...register('quotation.order_list.order_list_tyre.front.totalprice')}
                        readOnly
                      />
                    </div>
                    <div className="flex border border-gray-200 p-1 border-gray-200">
                      <input
                        type="text"
                        inputMode="decimal"
                        className="w-full text-center border-b border-gray-200"
                        placeholder=""
                        {...register('quotation.order_list.order_list_tyre.rear.totalprice')}
                        readOnly
                      />
                    </div>
                  </div>
                </div>
                {/* <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    value={''}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    value={''}
                  />
                </div> */}
              </div>

              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo1.val1')}
                    />
                    สลับยาง/ถ่วงล้อ
                  </label>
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
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo1.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo1.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo1.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo2.val1')}
                    />
                    ตั้งศูนย์
                  </label>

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
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo2.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo2.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo2.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo3.val1')}
                    />
                    ถอดใส่ยาง
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo3.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo3.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo3.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo4.val1')}
                    />
                    ปะยาง
                  </label>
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
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo4.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo4.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo4.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo5.val1')}
                    />
                    จุ๊บ
                  </label>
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
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo5.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo5.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo5.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo6.val1')}
                    />
                    ยางเก่า
                  </label>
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
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo6.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo6.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo6.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo7.val1')}
                    />
                    เติมลม
                  </label>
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
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo7.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo7.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo7.totalprice')}
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="checkbox"
                      {...register('quotation.order_list.order_list_tyre.itemsNo8.val1')}
                    />
                    ขันปอนด์ล้อ
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo8.qty')}
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo8.unit_price')}
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                    {...register('quotation.order_list.order_list_tyre.itemsNo8.totalprice')}
                  />
                </div>
              </div>
            </div>

            {/* บำรุงรักษา */}
            <div>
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
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    น้ำมันเครื่อง
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ/รุ่น/เบอร์"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ไส้กรองน้ำมันเครื่อง
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ไส้กรองอากาศ
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ไส้กรองแอร์
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    น้ำมันเกียร์
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    น้ำมันเฟืองท้าย
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
            </div>

            {/* ระบบเบรก */}
            <div>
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
              <div className="flex  w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ผ้าเบรกหน้า
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ/รุ่น"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ผ้าเบรกหลัง
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ/รุ่น"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ตรวจเช็กทำความสะอาดเบรก
                  </label>
                  <label className="flex items-center gap-1 text-[6px]">
                    <input type="radio" />
                    น้ำยาล้างเบรก
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <div className="grid grids-col-2 gap-2">
                    <div className="flex">
                      <label className="flex items-center gap-1 mr-2">
                        <input type="checkbox" />
                        เจียจาน
                      </label>
                      <label className="flex items-center gap-1 text-[6px] mr-2">
                        <input type="radio" />
                        หน้า
                      </label>
                      <label className="flex items-center gap-1 text-[6px]">
                        <input type="radio" />
                        หลัง
                      </label>
                    </div>
                    <div className="flex">
                      <label className="flex items-center gap-1 mr-2">
                        <input type="checkbox" />
                        เปลี่ยนจาน
                      </label>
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
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    น้ำมันเบรก DOT
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
            </div>

            {/* ระบบไฟฟ้า */}
            <div>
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
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    แบตเตอรี่
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    น้ำกลั่น
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    หลอดไฟ
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    ใบปัดน้ำฝน
                  </label>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
            </div>

            {/* ช่วงล่าง */}
            <div>
              <div className="topicSection flex"></div>
              <div className="flex px-3 py-1 text-white text-sm">
                <Image
                  src="/images/susspensionIcon.svg"
                  alt="Vehicle Receipt"
                  width={22}
                  height={22}
                  className="mr-2"
                />
                SUSPENSION/ช่วงล่าง
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    โช๊คอัพหน้า
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ/รุ่น"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
              <div className="flex w-full text-[8px] ">
                <div className="flex max-w-[205px] w-[205px] border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input type="checkbox" />
                    โช๊คอัพหลัง
                  </label>
                  <div className=" p-0.75 flex flex-grow">
                    {' '}
                    <input
                      type="text"
                      className="w-full text-center border-b border-gray-200"
                      placeholder="ยี่ห้อ/รุ่น"
                    />
                  </div>
                </div>
                <div className="grid max-w-[25px] w-[25px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-center border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[45px] w-[45px] items-center border-r border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
                <div className="grid max-w-[36px] w-[36px] items-center border-b border-gray-200 p-0.75">
                  <input
                    type="text"
                    className="w-full text-end border-b border-gray-200"
                    placeholder=""
                  />
                </div>
              </div>
            </div>
          </div>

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
