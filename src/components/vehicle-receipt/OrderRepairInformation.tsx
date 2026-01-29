import React, { useEffect, useState, useCallback, useMemo } from 'react';
// import { OrderRepairInformationProps, OrderData } from '@/types/vehicle-receipt';
import Image from 'next/image';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
// import Select2 from '@/components/ui/select/Select2Api';
import Select2 from '@/components/ui/select/Select2ApiPMCar';
import {
  Control,
  UseFormRegister,
  FieldErrors,
  useWatch,
  UseFormSetValue,
  Controller,
} from 'react-hook-form';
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

const select2WrapperClass = '';
const select2ControlClass =
  '!min-h-[24px] !rounded !border !border-gray-300 !bg-white !px-1 !py-1 !shadow-none focus:!border-green-500 focus:!ring-2 focus:!ring-green-200';
const select2BoxClass = '!p-0 !shadow-none !border-0';

export default function OrderRepairInformation({
  register,
  control,
  setValue,
  watch,
  getValues,
}: Props) {
  const [dataApi, setDataApi] = useState<any>([]);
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
    console.log('dataApi', dataApi);
  }, [dataApi]);
  // const MasterApi = useMemo(
  //   () => [
  //     {
  //       label: 'BRAKES / ระบบเบรค',
  //       items: [
  //         {
  //           label: 'ยาง',
  //           option: [
  //             {
  //               label: 'ยางรถยนต์',
  //               options:
  //                 dataApi
  //                   .find((cat: any) => cat.name === 'TRYE / ยาง')
  //                   ?.childCategories.map((prod: any) => {
  //                     console.log('prod', prod);
  //                     return {
  //                       label: prod.name,
  //                       value: prod._id,
  //                     };
  //                   }) || [],
  //             },
  //           ],
  //         },
  //       ],
  //     },
  //   ],
  //   [dataApi],
  // );

  const normalizeCategory = (list: any[]) => {
    const mainCategories = list.filter((item) => item.parent_id == null);

    const childCategories = list.filter((item) => item.parent_id != null);

    return mainCategories.map((main) => ({
      ...main,
      childCategories: childCategories.filter((child) => child.parent_id === main._id),
    }));
    // return mainCategories.map((main) => ({
    //   id: main._id,
    //   name: main.name,
    //   products: (main.products ?? []).map((product: any) => ({
    //     id: product._id,
    //     name: product.name,
    //     sku_list: (product.sku_list ?? []).map((sku: any) => ({
    //       id: sku._id,
    //       name: sku.options?.[0]?.name ?? '',
    //       cateId: sku.options?.[1]?._id ?? '',
    //       cateName: sku.options?.[1]?.name ?? '',
    //       note: '-',
    //       discount: 0,
    //       discount_type: product.discount_type ?? 1,
    //       code: product.code ?? '',
    //       stock: 0,
    //       cost: sku.cost,
    //       price: sku.price,
    //       status_serial_number: false,
    //       serial_number: 'false',
    //       attribute_status: product.attribute_status || false,
    //       sku_code: sku.sku_code,
    //       enable_topping: product.enable_topping || false,
    //       toppings: [],
    //     })),
    //   })),
    //   children: childCategories
    //     .filter((child) => child.parent_id === main._id)
    //     .map((child) => ({
    //       id: child._id,
    //       name: child.name,
    //       products: (child.products ?? []).map((product: any) => ({
    //         id: product._id,
    //         name: product.name ?? '',
    //         note: '-',
    //         discount: 0,
    //         discount_type: product.discount_type ?? 1,
    //         code: product.code ?? '',
    //         stock: 0,
    //         cost: product.cost,
    //         price: product.price,
    //         status_serial_number: false,
    //         serial_number: 'false',
    //         attribute_status: product.attribute_status || false,
    //         sku_code: '-',
    //         enable_topping: product.enable_topping || false,
    //         toppings: [],
    //       })),
    //     })),
    // }));
  };
  type ProductNameInput = string | string[];
  const getProductData = (group: string, cate: string, productName?: ProductNameInput) => {
    const names = Array.isArray(productName) ? productName : productName ? [productName] : [];
    console.log('names', names);
    let finalCate = cate;
    const groupData = dataApi.find((item: any) => item.name === group);
    if (!groupData) return;
    const cateData = groupData.products.find((item: any) => item.name === cate);
    if (!cateData) return;
    let skuDataFinal: any;
    if (!productName) {
      skuDataFinal = {
        code: cateData?.code || '',
        cost: cateData?.cost || 0,
        price: cateData?.price || 0,
        note: '-',
        discount: 0,
        discount_type: cateData?.discount_type || 1,
        status_serial_number: false,
        serial_number: 'false',
        attribute_status: cateData?.attribute_status || false,
        sku_code: '',
        enable_topping: cateData?.enable_topping || false,
        toppings: [],
      };
    } else {
      // const skuData = cateData.sku_list?.find((sku: any) =>
      //   sku.options?.some((opt: any) => opt.name === names),
      // );
      const skuData = cateData.sku_list?.find((sku: any) => {
        if (names.length === 0) return true;
        const optionNames = sku.options?.map((o: any) => o.name) || [];
        return names.every((n) => optionNames.includes(n));
      });
      console.log('Selected SKU', skuData);
      skuDataFinal = {
        code: cateData?.code || '',
        cost: skuData?.cost || 0,
        price: skuData?.price || 0,
        note: '-',
        discount: 0,
        discount_type: cateData?.discount_type || 1,
        status_serial_number: false,
        serial_number: 'false',
        attribute_status: cateData?.attribute_status || false,
        sku_code: skuData?.sku || '',
        enable_topping: cateData?.enable_topping || false,
        toppings: [],
      };
    }
    switch (cate) {
      case 'จานเบรค':
        finalCate = names[0] || cate;
        break;
    }
    console.log('finalCate', finalCate);
    const orderList = getValues('quotation.order_list') || [];
    const index = orderList.findIndex((item: any) => item.label === finalCate);

    console.log('index', index);
    console.log(`orderList[${index}]`, orderList[index]);

    if (index !== -1) {
      setValue(`quotation.order_list.${index}`, {
        ...orderList[index],
        ...skuDataFinal,
      });
    }
    console.log('group', group);
    console.log('cate', cate);
    console.log('productName', productName);
    console.log('Selected cateData', cateData);

    console.log('skuDataFinal', skuDataFinal);
  };
  const stocks = watch('quotation.order_list')?.map((i: any) => i?.stock);
  useEffect(() => {
    const orderList = getValues('quotation.order_list') || [];

    orderList.forEach((item: any, index: number) => {
      if (!item?.stock) return; // ❗ ทำงานเฉพาะตอนพิมพ์ stock

      const qty = Number(item.stock) || 0;
      const price = Number(item.price) || 0;
      const total = qty * price;

      if (item.total !== total) {
        setValue(`quotation.order_list.${index}.total`, total, {
          shouldDirty: false,
          shouldTouch: false,
        });
      }
    });
  }, [stocks, setValue, getValues]);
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
                  <input type="checkbox" {...register(`quotation.order_list.0.checked` as any)} />{' '}
                  ยาง
                </label>
              </td>
              <td className="p-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold whitespace-nowrap">หน้า :</span>
                  <div className="min-w-[140px] flex-1">
                    {/* <Controller
                      control={control}
                      name={''}
                      render={({ field }) => (
                        <Select2
                          value={field.value ?? ''}
                          onChange={(value) => {}}
                          options={''}
                          disabled={''}
                          isSearchable
                          placeholder="ขนาด/ยี่ห้อ/รุ่น"
                          required={false}
                          iconWidth="2"
                          iconHeight="2"
                          className={`${select2WrapperClass}`}
                          classNameSelect={`${select2ControlClass}`}
                          boxDecorationClass={select2BoxClass}
                        />
                      )}
                    /> */}
                  </div>
                  <span className="font-semibold whitespace-nowrap">DOT :</span>
                  <input
                    type="text"
                    className="w-[70px] text-start border border-gray-200 p-1 rounded"
                    placeholder="หน้าซ้าย"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                  />
                  <input
                    type="text"
                    className="w-[70px] text-end border border-gray-200 p-1 rounded"
                    placeholder="หน้าขวา"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                  />
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.0.checked`)}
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
            <tr>
              <td className="p-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold whitespace-nowrap">หลัง :</span>
                  <div className="min-w-[140px] flex-1">
                    {/* <Controller
                      control={control}
                      name={''}
                      render={({ field }) => (
                        <Select2
                          value={field.value ?? ''}
                          onChange={(value) => {}}
                          options={''}
                          disabled={''}
                          isSearchable
                          placeholder="ขนาด/ยี่ห้อ/รุ่น"
                          required={false}
                          iconWidth="2"
                          iconHeight="2"
                          className={`${select2WrapperClass}`}
                          classNameSelect={`${select2ControlClass}`}
                          boxDecorationClass={select2BoxClass}
                        />
                      )}
                    /> */}
                  </div>
                  <span className="font-semibold whitespace-nowrap">DOT :</span>
                  <input
                    type="text"
                    className="w-[70px] text-start border border-gray-200 p-1 rounded"
                    placeholder="หลังซ้าย"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                  />
                  <input
                    type="text"
                    className="w-[70px] text-end border border-gray-200 p-1 rounded"
                    placeholder="หลังขวา"
                    disabled={!watch(`quotation.order_list.0.checked`)}
                  />
                </div>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.0.checked`)}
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

            {/* { 'สลับยาง/ถ่วงล้อ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.1.checked` as any)} />
                  สลับยาง/ถ่วงล้อ
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="radio"
                      name="group1"
                      disabled={!watch(`quotation.order_list.1.checked`)}
                    />
                    แม๊ก
                  </label>
                  <label className="flex items-center gap-1 mr-2">
                    <input
                      type="radio"
                      name="group1"
                      disabled={!watch(`quotation.order_list.1.checked`)}
                    />
                    กระทะ
                  </label>
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group2"
                      disabled={!watch(`quotation.order_list.1.checked`)}
                    />{' '}
                    2 ล้อ
                    <input
                      type="radio"
                      name="group2"
                      disabled={!watch(`quotation.order_list.1.checked`)}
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
                  disabled={!watch(`quotation.order_list.1.checked`)}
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
            {/* { 'ตั้งศูนย์'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.2.checked` as any)} />
                  ตั้งศูนย์
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group"
                      disabled={!watch(`quotation.order_list.2.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ตั้งศูนย์');
                      }}
                    />{' '}
                    2 ล้อ
                    <input
                      type="radio"
                      name="group"
                      disabled={!watch(`quotation.order_list.2.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ตั้งศูนย์');
                      }}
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
                  disabled={!watch(`quotation.order_list.2.checked`)}
                  {...register(`quotation.order_list.2.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.2.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.2.total` as any)}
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
                        getProductData('TRYE / ยาง', 'ถอดใส่ยาง');
                      },
                    })}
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
                  disabled={!watch(`quotation.order_list.3.checked`)}
                  {...register(`quotation.order_list.3.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.3.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.3.total` as any)}
                />
              </td>
            </tr>
            {/* { 'ปะยาง'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.4.checked` as any)} />
                  ปะยาง
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group_n4"
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ปะยาง', 'ดอกเห็ด PRP');
                      }}
                      disabled={!watch(`quotation.order_list.4.checked`)}
                    />
                    ดอกเห็ด PRP
                    <input
                      type="radio"
                      name="group_n4"
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ปะยาง', 'แผ่นปะ');
                      }}
                      disabled={!watch(`quotation.order_list.4.checked`)}
                    />{' '}
                    แผ่นปะ
                    <input
                      type="radio"
                      name="group_n4"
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
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.4.checked`)}
                  {...register(`quotation.order_list.4.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.4.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.4.total` as any)}
                />
              </td>
            </tr>
            {/* { 'จุ๊บ'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.5.checked` as any)} />
                  จุ๊บ
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group_n5"
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'จุ๊บ', 'เหล็ก');
                      }}
                      disabled={!watch(`quotation.order_list.5.checked`)}
                    />
                    เหล็ก
                    <input
                      type="radio"
                      name="group_n5"
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'จุ๊บ', 'ยาง');
                      }}
                      disabled={!watch(`quotation.order_list.5.checked`)}
                    />
                    ยาง
                    <input
                      type="radio"
                      name="group_n5"
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'จุ๊บ', 'เซ็นเซอร์');
                      }}
                      disabled={!watch(`quotation.order_list.5.checked`)}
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
                  disabled={!watch(`quotation.order_list.5.checked`)}
                  {...register(`quotation.order_list.5.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.5.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.5.total` as any)}
                />
              </td>
            </tr>
            {/* { 'ยางเก่า'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.6.checked` as any)} />
                  ยางเก่า
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group"
                      disabled={!watch(`quotation.order_list.6.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'ยางเก่า', 'นำกลับ');
                      }}
                    />
                    นำกลับ
                    <input
                      type="radio"
                      name="group"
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
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.6.checked`)}
                  {...register(`quotation.order_list.6.stick` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.6.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.6.total` as any)}
                />
              </td>
            </tr>
            {/* { 'เติมลม'} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.7.checked` as any)} />
                  เติมลม
                </label>
              </td>
              <td className="p-1">
                <div className="flex  border-r border-b border-gray-200 p-0.75">
                  <label className="flex items-center gap-1 ">
                    <input
                      type="radio"
                      name="group"
                      disabled={!watch(`quotation.order_list.7.checked`)}
                      onChange={() => {
                        getProductData('TRYE / ยาง', 'เติมลม', 'ธรรมดา');
                      }}
                    />
                    ธรรมดา
                    <input
                      type="radio"
                      name="group"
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
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.7.checked`)}
                  {...register(`quotation.order_list.7.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.7.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.7.total` as any)}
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
                        getProductData('TRYE / ยาง', 'ขันปอนด์ล้อ');
                      },
                    })}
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
                  disabled={!watch(`quotation.order_list.8.checked`)}
                  {...register(`quotation.order_list.8.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.8.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.8.total` as any)}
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
                  <input type="checkbox" {...register(`quotation.order_list.9.checked` as any)} />
                  น้ำมันเครื่อง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น/เบอร์"
                  disabled={!watch(`quotation.order_list.9.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.9.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.10.checked` as any)} />
                  ไส้กรองน้ำมันเครื่อง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.10.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.10.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.11.checked` as any)} />
                  ไส้กรองอากาศ
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.11.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.11.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.12.checked` as any)} />
                  ไส้กรองแอร์
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.12.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.12.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.13.checked` as any)} />
                  น้ำมันเกียร์
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.13.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.13.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.14.checked` as any)} />
                  น้ำมันเฟืองท้าย
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.14.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.14.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.15.checked` as any)} />
                  ผ้าเบรกหน้า
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                  disabled={!watch(`quotation.order_list.15.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.15.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.16.checked` as any)} />
                  ผ้าเบรกหลัง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                  disabled={!watch(`quotation.order_list.16.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.16.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.17.checked` as any)} />
                  ตรวจเช็กทำความสะอาดเบรก
                </label>
              </td>
              <td className="p-1">
                <label className="flex items-center gap-1 ">
                  <input
                    type="radio"
                    disabled={!watch(`quotation.order_list.17.checked`)}
                    onChange={() => {
                      getProductData('BRAKES / ระบบเบรค', 'ตรวจเข็คทำความสะอาดเบรค');
                    }}
                  />
                  น้ำยาล้างเบรก
                </label>
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.17.checked`)}
                  {...register(`quotation.order_list.17.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.17.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.17.total` as any)}
                />
              </td>
            </tr>
            {/* { 'เจียจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.18.checked` as any)} />
                  เจียจาน
                </label>
              </td>
              <td className="p-1">
                <div className="grid grids-col-2 gap-2">
                  <div className="flex">
                    <label className="flex items-center gap-1  mr-2">
                      <input
                        type="checkbox"
                        disabled={!watch(`quotation.order_list.18.checked`)}
                        onChange={() => {
                          getProductData('BRAKES / ระบบเบรค', 'จานเบรค', ['เจียจาน', 'หน้า']);
                        }}
                      />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 ">
                      <input
                        type="checkbox"
                        disabled={!watch(`quotation.order_list.18.checked`)}
                        onChange={() => {
                          getProductData('BRAKES / ระบบเบรค', 'จานเบรค', ['เจียจาน', 'หลัง']);
                        }}
                      />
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
                  disabled={!watch(`quotation.order_list.18.checked`)}
                  {...register(`quotation.order_list.18.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.18.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.18.total` as any)}
                />
              </td>
            </tr>
            {/* { 'เปลี่ยนจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.19.checked` as any)} />
                  เปลี่ยนจาน
                </label>
              </td>
              <td className="p-1">
                <div className="grid grids-col-2 gap-2">
                  <div className="flex">
                    <label className="flex items-center gap-1  mr-2">
                      <input
                        type="checkbox"
                        disabled={!watch(`quotation.order_list.19.checked`)}
                        onChange={() => {
                          getProductData('BRAKES / ระบบเบรค', 'จานเบรค', ['เปลี่ยนจาน', 'หน้า']);
                        }}
                      />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 ">
                      <input
                        type="checkbox"
                        disabled={!watch(`quotation.order_list.19.checked`)}
                        onChange={() => {
                          getProductData('BRAKES / ระบบเบรค', 'จานเบรค', ['เปลี่ยนจาน', 'หน้า']);
                        }}
                      />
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
                  disabled={!watch(`quotation.order_list.19.checked`)}
                  {...register(`quotation.order_list.19.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.19.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.19.total` as any)}
                />
              </td>
            </tr>
            {/* { 'น้ำมันเบรก DOT} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.20.checked` as any, {
                      onChange: (e) => {
                        getProductData('BRAKES / ระบบเบรค', 'น้ำมันเบรค DOT');
                      },
                    })}
                  />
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
                  disabled={!watch(`quotation.order_list.20.checked`)}
                  {...register(`quotation.order_list.20.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.20.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.20.total` as any)}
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
                  <input type="checkbox" {...register(`quotation.order_list.21.checked` as any)} />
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
                  disabled={!watch(`quotation.order_list.21.checked`)}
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
                  <input
                    type="checkbox"
                    {...register(`quotation.order_list.22.checked` as any, {
                      onChange: (e) => {
                        getProductData('ELECTRICITY / ไฟฟ้า', 'น้ำกลั่น');
                      },
                    })}
                  />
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
                  disabled={!watch(`quotation.order_list.22.checked`)}
                  {...register(`quotation.order_list.22.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.22.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.22.total` as any)}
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
                        getProductData('ELECTRICITY / ไฟฟ้า', 'หลอดไฟ');
                      },
                    })}
                  />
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
                  disabled={!watch(`quotation.order_list.23.checked`)}
                  {...register(`quotation.order_list.23.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.23.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.23.total` as any)}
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
                        getProductData('ELECTRICITY / ไฟฟ้า', 'ใบปัดน้ำฝน');
                      },
                    })}
                  />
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
                  disabled={!watch(`quotation.order_list.24.checked`)}
                  {...register(`quotation.order_list.24.stock` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.24.price` as any)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  readOnly
                  {...register(`quotation.order_list.24.total` as any)}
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
                  <input type="checkbox" {...register(`quotation.order_list.25.checked` as any)} />
                  โช๊คอัพหน้า
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                  disabled={!watch(`quotation.order_list.25.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.25.checked`)}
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
                  <input type="checkbox" {...register(`quotation.order_list.26.checked` as any)} />
                  โช๊คอัพหลัง
                </label>
              </td>
              <td className="p-1">
                <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ/รุ่น"
                  disabled={!watch(`quotation.order_list.26.checked`)}
                />
              </td>
              <td className="p-1 align-top">
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full text-center border-b border-gray-200"
                  placeholder=""
                  disabled={!watch(`quotation.order_list.26.checked`)}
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
          <div className="flex w-full items-center justify-between rounded-md bg-yellow-100 px-4 py-2">
            <span className="text-sm font-semibold text-yellow-800 whitespace-nowrap">
              จำนวนเงินรวมทั้งสิ้น (บาท)
            </span>

            <input
              type="text"
              className="w-48 bg-transparent text-right text-3xl font-bold text-yellow-900 border-none outline-none"
              placeholder="0.00"
              readOnly
              {...register('total_amount' as any)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
