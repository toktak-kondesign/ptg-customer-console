import { useEffect, useRef } from 'react';
import { Control, UseFormRegister, FieldErrors, useWatch, UseFormSetValue } from 'react-hook-form';
import { z } from 'zod';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';
import DatepickerSearch2 from '@/components/form/DatepickerSearch2';
import Image from 'next/image';
type FormValues = z.infer<typeof checkTheCarCondition>;
type Props = {
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
  errors: FieldErrors<FormValues>;
  isChecked?: boolean;
  CheckTheCarConditionisLoadsEdit?: boolean;
};
export default function CheckTheCarCondition({ register, control, setValue, errors, CheckTheCarConditionisLoadsEdit }: Props) {
  // ref สำหรับ skip effect รอบแรกหลังโหลดข้อมูล edit เสร็จ (ป้องกัน React batching ทับข้อมูล)
  const isEditInitialLoadRef = useRef(!!CheckTheCarConditionisLoadsEdit);

  const acceptAll = useWatch({
    control,
    name: 'is_consent_to_check',
  });

  const safetyCheck = useWatch({
    control,
    name: 'is_sefety_check',
  });
  const FuelLevel = useWatch({
    control,
    name: 'carCondition.FuelLevel',
  });
  const nextServiceDate = useWatch({
    control,
    name: 'nextservicedate',
  });
  const currentMileage = useWatch({
    control,
    name: 'carCondition.Currentmileage',
  });
  const nextMileage = useWatch({
    control,
    name: 'carCondition.Nextmileagere',
  });

  // ตรวจสอบเลขไมล์ครั้งถัดไปต้องไม่ต่ำกว่าเลขไมล์ปัจจุบัน
  const nextMileageError =
    nextMileage && currentMileage && Number(nextMileage) < Number(currentMileage);

  // อัพเดท ref เมื่อเริ่มโหลด edit ใหม่
  useEffect(() => {
    if (CheckTheCarConditionisLoadsEdit) {
      isEditInitialLoadRef.current = true;
    }
  }, [CheckTheCarConditionisLoadsEdit]);

  useEffect(() => {
    if (CheckTheCarConditionisLoadsEdit) {
      return;
    }
    // เพิ่งโหลดเสร็จครั้งแรก → ข้ามรอบนี้เพื่อไม่ให้ทับข้อมูลที่ set มา (รอให้ set เสร็จก่อน)
    if (isEditInitialLoadRef.current) {
      isEditInitialLoadRef.current = false;
      return;
    }
    const No = safetyCheck ? 10 : 1;
    if (acceptAll) {
      for (let i = No; i <= 25; i++) {
        setValue(`CheckTheCarCondition.itemsNo${i}.normalChecked` as any, true);
        setValue(`CheckTheCarCondition.itemsNo${i}.abnormalChecked` as any, false);
        handleNormalCheck(i); // เรียกฟังก์ชันช่วยเหลือเพื่อล้างค่าฝั่งความผิดปกติเมื่อติ๊กปกติ
      }
    } else {
      for (let i = No; i <= 25; i++) {
        setValue(`CheckTheCarCondition.itemsNo${i}.normalChecked` as any, false);
        setValue(`CheckTheCarCondition.itemsNo${i}.abnormalChecked` as any, false);
        handleNormalCheck(i); // เรียกฟังก์ชันช่วยเหลือเพื่อล้างค่าฝั่งความผิดปกติเมื่อติ๊กปกติ
      }
    }
    if (safetyCheck) {
      for (let i = 1; i <= 9; i++) {
        setValue(`CheckTheCarCondition.itemsNo${i}.normalChecked` as any, false);
        setValue(`CheckTheCarCondition.itemsNo${i}.abnormalChecked` as any, false);
        handleNormalCheck(i); // เรียกฟังก์ชันช่วยเหลือเพื่อล้างค่าฝั่งความผิดปกติเมื่อติ๊กปกติ
      }
    }
  }, [acceptAll, safetyCheck]);

  // Helper: เมื่อติ๊กปกติ → ล้างค่าฝั่งความผิดปกติทั้งหมด
  const handleNormalCheck = (itemNo: number) => {
    const fields = ['abnormalChecked', 'val1', 'val2', 'val3', 'note', 'radioChecked', 'topleft', 'topright', 'bottomleft', 'bottomright'];
    fields.forEach(field => {
      const key = `CheckTheCarCondition.itemsNo${itemNo}.${field}` as any;
      if (field === 'radioChecked' || field === 'note') {
        setValue(key, '');
      } else {
        setValue(key, false);
      }
    });
  };

  // Helper: เมื่อติ๊กความผิดปกติ → ล้างค่าปกติ
  const handleAbnormalChange = (itemNo: number) => {
    setValue(`CheckTheCarCondition.itemsNo${itemNo}.normalChecked` as any, false);
  };

  // Wrapper register สำหรับ normalChecked
  const regNormal = (itemNo: number) =>
    register(`CheckTheCarCondition.itemsNo${itemNo}.normalChecked` as any, {
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) handleNormalCheck(itemNo);
      },
    });

  // Wrapper register สำหรับ abnormal fields
  const regAbnormal = (itemNo: number, field: string) =>
    register(`CheckTheCarCondition.itemsNo${itemNo}.${field}` as any, {
      onChange: () => handleAbnormalChange(itemNo),
    });

  const abnormal1 = useWatch({
    control,
    name: "CheckTheCarCondition.itemsNo1.abnormalChecked"
  });
  const abnormal2 = useWatch({
    control,
    name: "CheckTheCarCondition.itemsNo2.abnormalChecked"
  });
  return (
    <div className="col-span-12 space-y-2">
      <div className="col-span-4 border border-gray-400 p-1">
        <div className="mb-2 grid grid-cols-3 gap-1 text-[10px]">
          <div className="flex-col">
            <div className="bg-green-600 text-white text-center text-[12px] font-bold py-1 -m-1 mb-1">
              ตรวจสอบสภาพรถ
            </div>
            <div className="font-semibold -mb-4">ลมยาง</div>
            <div className="flex gap-2 mb-1 items-center justify-center h-[100px]">
              <div className="flex-col gap-4 w-6/12">
                <input
                  {...register('carCondition.tirepressure.frontLeft')}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                  className="w-full border border-gray-300 rounded px-1 py-1 mt-2 text-center text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                  onFocus={(e) => {
                    if (e.target.value === "0") {
                      e.target.value = "";
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value === "") {
                      e.target.value = "0";
                    }
                  }}
                />
                <input
                  {...register('carCondition.tirepressure.rearLeft')}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                  className="w-full border border-gray-300 rounded px-1 py-1 mt-1 text-center text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                  onFocus={(e) => {
                    if (e.target.value === "0") {
                      e.target.value = "";
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value === "") {
                      e.target.value = "0";
                    }
                  }}
                />
              </div>
              <div className="flex flex-col items-center gap-0 justify-content-center -mb-4">
                <Image
                  src="/images/carCheckTyre.svg"
                  alt="Vehicle Receipt"
                  width={32}
                  height={32}
                />
                <input
                  {...register('carCondition.tirepressure.spare')}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                  className="w-full border border-gray-300 rounded px-1 py-1 text-center text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                  onFocus={(e) => {
                    if (e.target.value === "0") {
                      e.target.value = "";
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value === "") {
                      e.target.value = "0";
                    }
                  }}
                />
              </div>
              <div className="flex-col gap-4 w-6/12">
                <input
                  {...register('carCondition.tirepressure.frontRight')}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                  className="w-full border border-gray-300 rounded px-1 py-1 mt-2 text-center text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                  onFocus={(e) => {
                    if (e.target.value === "0") {
                      e.target.value = "";
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value === "") {
                      e.target.value = "0";
                    }
                  }}
                />
                <input
                  {...register('carCondition.tirepressure.rearRight')}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                  className="w-full border border-gray-300 rounded px-1 py-1 mt-1 text-center text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                  onFocus={(e) => {
                    if (e.target.value === "0") {
                      e.target.value = "";
                    }
                  }}
                  onBlur={(e) => {
                    if (e.target.value === "") {
                      e.target.value = "0";
                    }
                  }}
                />
              </div>
            </div>
          </div>
          {/* block2 */}
          <div className="flex-col text-[10px] ml-2">
            <div className="font-semibold mb-1 mt-1">สภาพรถ</div>
            <div className="flex gap-2">
              <label className="flex items-center gap-1">
                <input type="radio" value={1} {...register('carCondition.Vehiclecondition')} /> ปกติ
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" value={2} {...register('carCondition.Vehiclecondition')} />{' '}
                ไม่ปกติ
              </label>
            </div>
            <div className="font-semibold mb-1 mt-1">ฝาครอบล้อ</div>
            <div className="flex gap-2">
              <label className="flex items-center gap-1">
                <input type="radio" value={1} {...register('carCondition.Wheelcover')} /> ปกติ
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" value={2} {...register('carCondition.Wheelcover')} /> ไม่ปกติ
              </label>
            </div>
            <div className="font-semibold mb-1 mt-1">ยางอะไหล่</div>
            <div className="flex gap-2">
              <label className="flex items-center gap-1">
                <input type="radio" value={1} {...register('carCondition.Sparetire')} /> ปกติ
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" value={2} {...register('carCondition.Sparetire')} /> ไม่ปกติ
              </label>
            </div>
          </div>
          {/* block3 */}
          <div>
            <div className="font-medium mb-1 mt-1">เลขไมล์ปัจจุบัน <span className="text-red-500">*</span></div>
            <div className="flex gap-1 items-center">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                className={`w-full border rounded px-2 py-1 text-[12px] bg-gray-50 focus:outline-none ${errors?.carCondition?.Currentmileage ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-400'}`}
                {...register('carCondition.Currentmileage')}
              />
              <span className="text-[10px] whitespace-nowrap">กม.</span>
            </div>
            {errors?.carCondition?.Currentmileage && (
              <div className="text-red-500 text-[9px] mt-1">{errors.carCondition.Currentmileage.message}</div>
            )}
            <div className="font-medium mb-1 mt-1">เลขไมล์ครั้งถัดไป <span className="text-red-500">*</span></div>
            <div className="flex gap-1 items-center">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                className={`w-full border rounded px-2 py-1 text-[12px] bg-gray-50 focus:outline-none ${nextMileageError || errors?.carCondition?.Nextmileagere
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-gray-300 focus:border-blue-400'
                  }`}
                {...register('carCondition.Nextmileagere')}
              />
              <span className="text-[10px] whitespace-nowrap">กม.</span>
            </div>
            {nextMileageError && (
              <div className="text-red-500 text-[9px] mt-1">เลขไมล์ครั้งถัดไปต้องไม่ต่ำกว่าเลขไมล์ปัจจุบัน</div>
            )}
            {!nextMileageError && errors?.carCondition?.Nextmileagere && (
              <div className="text-red-500 text-[9px] mt-1">{errors.carCondition.Nextmileagere.message}</div>
            )}
            <div className="mt-1 text-[10px]">
              <div className="font-medium mb-1">วันที่เข้ารับบริการครั้งถัดไป <span className="text-red-500">*</span></div>
              <DatepickerSearch2
                labelClassName="!hidden"
                defaultDate={nextServiceDate || undefined}
                formatCallback={(date) => date.format('YYYY-MM-DD')}
                onDateChange={(date) => setValue('nextservicedate', date, { shouldDirty: true, shouldValidate: true })}
              />
              {errors?.nextservicedate && (
                <div className="text-red-500 text-[9px] mt-1">{errors.nextservicedate.message}</div>
              )}
            </div>
            <div className="font-medium mb-1 mt-1">ระดับเชื้อเพลิง</div>

            <div className="flex gap-1 items-end mt-1">
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 1, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`flex-1 h-3 rounded-sm cursor-pointer transition-colors ${FuelLevel >= 1 ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-300 hover:bg-gray-400'
                  }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 2, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`flex-1 h-4 rounded-sm cursor-pointer transition-colors ${FuelLevel >= 2 ? 'bg-orange-500 hover:bg-orange-600' : 'bg-gray-300 hover:bg-gray-400'
                  }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 3, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`flex-1 h-5 rounded-sm cursor-pointer transition-colors ${FuelLevel >= 3 ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-gray-300 hover:bg-gray-400'
                  }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 4, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`flex-1 h-6 rounded-sm cursor-pointer transition-colors ${FuelLevel >= 4 ? 'bg-lime-500 hover:bg-lime-600' : 'bg-gray-300 hover:bg-gray-400'
                  }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 5, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`flex-1 h-7 rounded-sm cursor-pointer transition-colors ${FuelLevel >= 5 ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300 hover:bg-gray-400'
                  }`}
              />
            </div>

          </div>
        </div>

        <div className="text-[10px] grid grid-cols-8 items-center">
          <div className="font-semibold mb-1 me-2">ขนาดยางเก่าติดรถ</div>
          <div className="flex gap-2 me-2">
            <label className="flex items-center gap-1 w-full">
              หน้า{' '}
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                className="w-full border border-gray-300 rounded px-2 py-1 text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                {...register('carCondition.Oldtiresize.front')}
                onFocus={(e) => {
                  if (e.target.value === "0") {
                    e.target.value = "";
                  }
                }}
                onBlur={(e) => {
                  if (e.target.value === "") {
                    e.target.value = "0";
                  }
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <label className="flex items-center gap-1 w-full">
              หลัง{' '}
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                onKeyDown={(e) => { if (!/[0-9]|Backspace|Tab|Delete|ArrowLeft|ArrowRight|\./.test(e.key)) e.preventDefault(); }}
                className="w-full border border-gray-300 rounded px-2 py-1 text-[12px] bg-gray-50 focus:outline-none focus:border-blue-400"
                {...register('carCondition.Oldtiresize.rear')}
                onFocus={(e) => {
                  if (e.target.value === "0") {
                    e.target.value = "";
                  }
                }}
                onBlur={(e) => {
                  if (e.target.value === "") {
                    e.target.value = "0";
                  }
                }}
              />
            </label>
          </div>
          <div className="col-span-5"></div>
        </div>
      </div>
      <div className="flex items-center gap-1 text-[12px] mb-0">
        <input type="checkbox" {...register('is_consent_to_check')} />{' '}
        ยินยอมให้ตรวจเช็กห้องโดยสารและห้องเครื่องยนต์ (ข้อ 1-25)
      </div>
      <div className="flex items-center gap-1 text-[12px] mt-0">
        <input type="checkbox" {...register('is_sefety_check')} /> ไม่ทำ Safety Check (เฉพาะข้อ 1-9)
      </div>
      {/* Middle Column - Service List */}
      <div>
        <table className="w-full border-collapse border border-gray-400 text-[9px]">
          <thead>
            <tr>
              <th
                colSpan={2}
                className="w-[5%] font-bold border border-gray-400 p-1 bg-green-600"
              ></th>
              <th className="w-[30%] font-bold border border-gray-400 p-1 bg-green-600">
                รายการตรวจเช็คเบื้องต้น
              </th>
              <th className="w-[5%] font-bold border border-gray-400 p-1 bg-green-500">ปกติ</th>
              <th className="w-[55%] font-bold border border-gray-400 p-1 !bg-yellow-400">
                รายละเอียด / ความผิดปกติ
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                rowSpan={9}
                className="w-[3%] border border-gray-400 p-0 align-middle bg-green-500 text-white relative"
              >
                <div className="absolute inset-0 flex items-center justify-center rotate-90">
                  <span className="w-full flex items-center justify-center  font-medium px-2 py-1 whitespace-nowrap -rotate-180 block text-[12px]">
                    ตรวจทุกคันเมื่อเข้าซ่อม
                  </span>
                </div>
              </td>

              <td className="w-[2%] border border-gray-400 p-1 text-center">1</td>
              <td className="w-[30%] border border-gray-400 p-1">ระบบไฟฟ้ารอบคัน</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(1)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(1, 'abnormalChecked')}
                  />{' '}
                  ไฟ{' '}
                  <input
                    disabled={!acceptAll || safetyCheck || !abnormal1}
                    type="text"
                    className="w-[100px] border-b border-gray-200 "
                    {...regAbnormal(1, 'note')}
                  />{' '}
                  ไม่ติด
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">2</td>
              <td className="w-[30%] border border-gray-400 p-1">ระบบไฟฟ้าหน้าปัด</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(2)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(2, 'abnormalChecked')}
                  />{' '}
                  ไฟ{' '}
                  <input
                    disabled={!acceptAll || safetyCheck || !abnormal2}
                    type="text"
                    className="w-[100px] border-b border-gray-200 "
                    {...regAbnormal(2, 'note')}
                  />
                  ติดค้าง
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">3</td>
              <td className="w-[30%] border border-gray-400 p-1">ทดสอบปัดน้ำฝน</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(3)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(3, 'abnormalChecked')}
                  />{' '}
                  ปัดไม่สะอาด
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">4</td>
              <td className="w-[30%] border border-gray-400 p-1">สภาพยางรถยนต์ คู่หน้า</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(4)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(4, 'val1')}
                  />{' '}
                  แตกลายงา
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(4, 'val2')}
                  />{' '}
                  สึกไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(4, 'val3')}
                  />{' '}
                  บาดดำ
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">5</td>
              <td className="w-[30%] border border-gray-400 p-1">สภาพยางรถยนต์ คู่หลัง</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(5)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(5, 'val1')}
                  />{' '}
                  แตกลายงา
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(5, 'val2')}
                  />{' '}
                  สึกไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(5, 'val3')}
                  />{' '}
                  บาดดำ
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">6</td>
              <td className="w-[30%] border border-gray-400 p-1">ผ้าเบรก คู่หน้า</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(6)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(6, 'val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(6, 'val2')}
                  />
                  {''} ลึกเอียง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(6, 'val3')}
                  />
                  {''} บางกว่ามาตรฐาน
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">7</td>
              <td className="w-[30%] border border-gray-400 p-1">ผ้าเบรก คู่หลัง</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(7)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(7, 'val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(7, 'val2')}
                  />
                  {''} ลึกเอียง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(7, 'val3')}
                  />
                  {''} บางกว่ามาตรฐาน
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">8</td>
              <td className="w-[30%] border border-gray-400 p-1">จานเบรก คู่หน้า</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(8)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(8, 'val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(8, 'val2')}
                  />
                  {''} ผิวไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(8, 'val3')}
                  />
                  {''} บางกว่ามาตรฐาน
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">9</td>
              <td className="w-[30%] border border-gray-400 p-1">จานเบรก คู่หลัง</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll || safetyCheck}
                  type="checkbox"
                  {...regNormal(9)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(9, 'val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(9, 'val2')}
                  />
                  {''} ผิวไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...regAbnormal(9, 'val3')}
                  />
                  {''} บางกว่ามาตรฐาน
                </label>
              </td>
            </tr>
            {/* ข้อ 10 */}
            <tr>
              <td
                rowSpan={9}
                className="w-[3%] border border-gray-400 p-0 align-middle bg-blue-600 text-white relative"
              >
                <div className="absolute inset-0 flex items-center justify-center rotate-90">
                  <span className="w-full flex items-center justify-center  font-medium px-2 py-1 whitespace-nowrap -rotate-180 block text-[12px]">
                    กรองแอร์
                  </span>
                </div>
              </td>

              <td className="w-[2%] border border-gray-400 p-1 text-center">10</td>
              <td className="w-[30%] border border-gray-400 p-1">ระบบไฟฟ้ารอบคัน</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(10)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(10, 'abnormalChecked')}
                  />
                  {''} ควรเปลี่ยนเนื่องจาก
                </label>
                (
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(10, 'radioChecked')}
                  />{' '}
                  อุดตัน/ดำ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(10, 'radioChecked')}
                  />{' '}
                  เสียรูป
                </label>
                )
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">11</td>
              <td className="w-[30%] border border-gray-400 p-1">แบตเตอรี่</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(11)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(11, 'val1')}
                  />{' '}
                  เติมน้ำกลั่น
                </label>

                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(11, 'val2')}
                  />{' '}
                  บวม
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(11, 'val3')}
                  />{' '}
                  CCA ต่ำ
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">12</td>
              <td className="w-[30%] border border-gray-400 p-1">น้ำมันเบรก/คลัตซ์ (ถ้ามี)</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(12)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(12, 'val1')}
                  />{' '}
                  พร่องควรเช็กระบบ
                </label>

                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(12, 'val2')}
                  />{' '}
                  ดำ ควรเปลี่ยน
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">13</td>
              <td className="w-[30%] border border-gray-400 p-1">กรองอากาศ</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(13)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(13, 'val1')}
                  />{' '}
                  สกปรก (ทำความสะอาดเรียบร้อย)
                </label>

                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(13, 'val2')}
                  />{' '}
                  อุดตันควรเปลี่ยน
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">14</td>
              <td className="w-[30%] border border-gray-400 p-1">น้ำหล่อเย็น</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(14)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(14, 'abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน (ทำความสะอาดเรียบร้อย)
                </label>
                <div className="flex-col">
                  <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'1'}
                      {...regAbnormal(14, 'radioChecked')}
                    />
                    สีเปลี่ยน
                  </label>
                  <label className="flex items-center gap-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'2'}
                      {...regAbnormal(14, 'radioChecked')}
                    />
                    ควรตรวจสอบรอยรั่วซึม
                  </label>
                </div>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">15</td>
              <td className="w-[30%] border border-gray-400 p-1">น้ำมันเครื่อง</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(15)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(15, 'val1')}
                  />{' '}
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(15, 'val2')}
                  />
                  ขาด/เกิน ควรตรวจสอบระบบ
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">16</td>
              <td className="w-[30%] border border-gray-400 p-1">น้ำมันพวงมาลัยพาวเวอร์</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(16)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(16, 'val1')}
                  />{' '}
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(16, 'val2')}
                  />
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(16, 'radioChecked')}
                  />
                  สีเปลี่ยน
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(16, 'radioChecked')}
                  />
                  ขาดควรตรวจ
                </label>
                )
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">17</td>
              <td className="w-[30%] border border-gray-400 p-1">น้ำมันเกียร์อัตโนมัติ (ถ้ามี)</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(17)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(17, 'val1')}
                  />{' '}
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(17, 'val2')}
                  />
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(17, 'radioChecked')}
                  />
                  สีเปลี่ยน
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(17, 'radioChecked')}
                  />
                  ขาดควรตรวจ
                </label>
                )
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">18</td>
              <td className="w-[30%] border border-gray-400 p-1">สายพานหน้าเครื่อง/ลูกรอก</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(18)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(18, 'abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(18, 'radioChecked')}
                  />
                  แตกลายงา/ขาด
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(18, 'radioChecked')}
                  />
                  จมร่อง
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'3'}
                    {...regAbnormal(18, 'radioChecked')}
                  />
                  เสียงดัง
                </label>
                )
              </td>
            </tr>
            {/* ข้อ 19 */}
            <tr>
              <td
                rowSpan={9}
                className="w-[3%] border border-gray-400 p-0 align-middle bg-gray-400 text-white relative"
              >
                <div className="absolute inset-0 flex items-center justify-center rotate-90">
                  <span className="w-full flex items-center justify-center  font-medium px-2 py-1 whitespace-nowrap -rotate-180 block text-[12px]">
                    ช่วงล่าง
                  </span>
                </div>
              </td>

              <td className="w-[2%] border border-gray-400 p-1 text-center">19</td>
              <td className="w-[30%] border border-gray-400 p-1">ลูกปืนล้อ</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(19)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(19, 'val1')}
                  />{' '}
                  คู่หน้า
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(19, 'val2')}
                  />{' '}
                  คู่หลัง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(19, 'val3')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">20</td>
              <td className="w-[30%] border border-gray-400 p-1">โช๊คอัพ</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(20)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(20, 'val1')}
                  />{' '}
                  คู่หน้า
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(20, 'val2')}
                  />{' '}
                  คู่หลัง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(20, 'val3')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(20, 'radioChecked')}
                  />
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(20, 'radioChecked')}
                  />
                  อื่นๆ
                </label>
                )
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">21</td>
              <td className="w-[30%] border border-gray-400 p-1">ลูกหมากปีกนก</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(21)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <div className="flex-col">
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(21, 'topleft')}
                      />{' '}
                      บนซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(21, 'topright')}
                      />{' '}
                      บนขวา
                    </label>
                  </div>
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(21, 'bottomleft')}
                      />{' '}
                      ล่างซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(21, 'bottomright')}
                      />{' '}
                      ล่างขวา
                    </label>
                  </div>
                </div>
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(21, 'val1')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                <div className="flex-col">
                  <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'1'}
                      {...regAbnormal(21, 'radioChecked')}
                    />
                    หลวม
                  </label>
                  <label className="flex items-center gap-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'2'}
                      {...regAbnormal(21, 'radioChecked')}
                    />
                    ยางกันหุ้มขาด
                  </label>
                </div>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">22</td>
              <td className="w-[30%] border border-gray-400 p-1">ลูกหมากบังคับเลี้ยว</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(22)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <div className="flex-col">
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(22, 'topleft')}
                      />{' '}
                      บนซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(22, 'topright')}
                      />{' '}
                      บนขวา
                    </label>
                  </div>
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(22, 'bottomleft')}
                      />{' '}
                      ล่างซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...regAbnormal(22, 'bottomright')}
                      />{' '}
                      ล่างขวา
                    </label>
                  </div>
                </div>
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(22, 'val1')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                <div className="flex-col">
                  <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'1'}
                      {...regAbnormal(22, 'radioChecked')}
                    />
                    หลวม
                  </label>
                  <label className="flex items-center gap-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'2'}
                      {...regAbnormal(22, 'radioChecked')}
                    />
                    ยางกันหุ้มขาด
                  </label>
                </div>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">23</td>
              <td className="w-[30%] border border-gray-400 p-1">เพลาขับ/หน้า/หลัง(ถ้ามี)</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(23)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    // {...regAbnormal(23, 'val1')}
                    {...register('CheckTheCarCondition.itemsNo23.val1')}
                    onChange={(e) => {
                      setValue("CheckTheCarCondition.itemsNo23.val1", e.target.checked);
                      if (e.target.checked) {
                        setValue("CheckTheCarCondition.itemsNo23.val2", false);
                      }
                      setValue("CheckTheCarCondition.itemsNo23.normalChecked", false);
                    }}
                  />{' '}
                  ควรเปลี่ยน ยางกันฝุ่นขาด
                </label>
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    // {...regAbnormal(23, 'val2')}
                    {...register('CheckTheCarCondition.itemsNo23.val2')}
                    onChange={(e) => {
                      setValue("CheckTheCarCondition.itemsNo23.val2", e.target.checked);
                      if (e.target.checked) {
                        setValue("CheckTheCarCondition.itemsNo23.val1", false);
                      }
                      setValue("CheckTheCarCondition.itemsNo23.normalChecked", false);
                    }}
                  />{' '}
                  ควรซ่อม เนื่องจากเสียงดัง
                </label>
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">24</td>
              <td className="w-[30%] border border-gray-400 p-1">กากบาทเพลากลาง/ลูกปืน</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(24)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(24, 'abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(24, 'radioChecked')}
                  />
                  หลวม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(24, 'radioChecked')}
                  />
                  เสียรูป
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'3'}
                    {...regAbnormal(24, 'radioChecked')}
                  />
                  ดัง
                </label>
                )
              </td>
            </tr>
            <tr>
              <td className="w-[2%] border border-gray-400 p-1 text-center">25</td>
              <td className="w-[30%] border border-gray-400 p-1">บูชต่างๆ</td>
              <td className="w-[5%] border border-gray-400 p-1 text-center">
                <input
                  disabled={!acceptAll}
                  type="checkbox"
                  {...regNormal(25)}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...regAbnormal(25, 'abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...regAbnormal(25, 'radioChecked')}
                  />
                  หลวม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...regAbnormal(25, 'radioChecked')}
                  />
                  เสียรูป
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'3'}
                    {...regAbnormal(25, 'radioChecked')}
                  />
                  ดัง
                </label>
                )
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Note */}
      {/* <div className="-mt-2 bg-green-600 text-white p-2 text-[10px]">
        <div className="flex items-start gap-2">
          <label className="flex items-center gap-1 mx-1">
            <input type="radio" value={'1'} {...register('is_consent_to_use')} />{' '}
            ยินยอมให้ใช้ข้อมูลส่วนบุคคลของท่านเพื่อประโยชน์
            ต่อการรับประกันการบริการและสิทธิประโยชน์ทางการตลาด
          </label>
          <label className="flex items-center gap-1 mx-1 whitespace-nowrap">
            <input type="radio" value={'2'} {...register('is_consent_to_use')} /> ไม่ยินยอม
          </label>
        </div>
      </div> */}
    </div>
  );
}
