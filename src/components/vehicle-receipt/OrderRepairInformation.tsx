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
  ]);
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
    // console.log('dataApi', dataApi);
    const CATE_TRYE = dataApi.find((item: any) => item.name === 'TRYE / ยาง');
    const CATE_MAINTENANCE = dataApi.find((item: any) => item.name === 'MAINTENANCE / บำรุงรักษา');
    const BRAKES = dataApi.find((item: any) => item.name === 'BRAKES / ระบบเบรค');
    const CATE_SUSPENSION = dataApi.find((item: any) => item.name === 'SUSPENSION / ช่วงล่าง');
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
                value: sku._id,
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
      console.log('SUSPENSION', SUSPENSION);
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
          // โช๊ค
          if (group.label === 'โช๊ค') {
            return {
              ...group,
              items: SUSPENSION.map((io: any) => ({
                label: io.group,
                items: io.items.map((sg: any) => ({
                  label: sg.label,
                  items: sg.items,
                })),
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
          value: sku.options[1]?.name || '',
          list: sku,
        });
      });
      setMasterDataOptions((prev: any[]) =>
        prev.map((group: any) => {
          if (group.label !== 'BRAKES') return group;
          return {
            ...group,
            items: item_brakes.map((ib) => ({
              label: ib.cate,
              items: ib.item,
            })),
          };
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
  type ProductNameInput = string | string[];
  const getProductData = (group: string, cate: string, productName?: ProductNameInput) => {
    const names = Array.isArray(productName) ? productName : productName ? [productName] : [];
    // console.log('names', names);
    let finalCate = cate;
    const groupData = dataApi.find((item: any) => item.name === group);
    if (!groupData) return;
    const cateData = groupData.products.find((item: any) => item.name === cate);
    if (!cateData) return;
    console.log('cateData', cateData);
    // console.log('productName', productName);
    // console.log('productName', !productName);
    let skuDataFinal: any;
    if (names.length === 0) {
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
        console.log('optionNames', optionNames);
        console.log('names', names);
        console.log(
          'names',
          names.every((n) => optionNames.includes(n)),
        );
        return names.every((n) => optionNames.includes(n));
      });

      console.log('Selected SKU sku_list', cateData.sku_list);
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

    // console.log('index', index);
    // console.log(`orderList[${index}]`, orderList[index]);

    if (index !== -1) {
      setValue(`quotation.order_list.${index}`, {
        ...orderList[index],
        ...skuDataFinal,
      });
    }
    // console.log('group', group);
    // console.log('cate', cate);
    // console.log('productName', productName);
    // console.log('Selected cateData', cateData);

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
        });
      });
    });

    return result;
  }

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
                <Select2
                  value={null}
                  onChange={(value) => {
                    getProductData(
                      'MAINTENANCE / บำรุงรักษา',
                      'ไส้กรองน้ำมันเครื่อง',
                      value ? String(value) : '',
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

                {/* <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.10.checked`)}
                /> */}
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
                {/* <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.11.checked`)}
                /> */}
                <Select2
                  value={null}
                  onChange={(value) => {
                    getProductData(
                      'MAINTENANCE / บำรุงรักษา',
                      'ไส้กรองอากาศ',
                      value ? String(value) : '',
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
                {/* <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.12.checked`)}
                /> */}
                <Select2
                  value={null}
                  onChange={(value) => {
                    getProductData(
                      'MAINTENANCE / บำรุงรักษา',
                      'ไส้กรองแอร์',
                      value ? String(value) : '',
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
                {/* <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.13.checked`)}
                /> */}
                <Select2
                  value={null}
                  onChange={(value) => {
                    getProductData(
                      'MAINTENANCE / บำรุงรักษา',
                      'น้ำมันเกียร์',
                      value ? String(value) : '',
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
                {/* <input
                  type="text"
                  className="w-full text-center border-b border-gray-200"
                  placeholder="ยี่ห้อ"
                  disabled={!watch(`quotation.order_list.14.checked`)}
                /> */}
                <Select2
                  value={null}
                  onChange={(value) => {
                    getProductData(
                      'MAINTENANCE / บำรุงรักษา',
                      'น้ำมันเฟืองท้าย',
                      value ? String(value) : '',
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
            {/* { 'เจียรจาน} */}
            <tr>
              <td className="p-1">
                <label className="flex items-center gap-1 mr-2">
                  <input type="checkbox" {...register(`quotation.order_list.18.checked` as any)} />
                  เจียรจาน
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
                          getProductData('BRAKES / ระบบเบรค', 'จานเบรค', ['เจียรจาน', 'หน้า']);
                        }}
                      />
                      หน้า
                    </label>
                    <label className="flex items-center gap-1 ">
                      <input
                        type="checkbox"
                        disabled={!watch(`quotation.order_list.18.checked`)}
                        onChange={() => {
                          getProductData('BRAKES / ระบบเบรค', 'จานเบรค', ['เจียรจาน', 'หลัง']);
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
