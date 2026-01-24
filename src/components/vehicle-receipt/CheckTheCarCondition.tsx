import { Control, UseFormRegister, FieldErrors, useWatch, UseFormSetValue } from 'react-hook-form';
import { z } from 'zod';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';
import Image from 'next/image';
type FormValues = z.infer<typeof checkTheCarCondition>;
type Props = {
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  setValue: UseFormSetValue<FormValues>;
  errors: FieldErrors<FormValues>;
  isChecked?: boolean;
};
export default function CheckTheCarCondition({ register, control, setValue }: Props) {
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
  return (
    <div className="col-span-12 space-y-2">
      <div className="col-span-4 border border-gray-400 p-1">
        <div className="mb-2 grid grid-cols-3 gap-1 text-[10px]">
          <div className="flex-col">
            <div className="bg-green-600 text-white text-center text-[12px] font-bold py-1 -m-1 mb-1">
              ตรวจสอบสภาพรถ
            </div>
            <div className="font-semibold -mb-4">ลมยาง</div>
            <div className="flex gap-2 mb-1 items-center justify-center h-[80px]">
              <div className="flex-col gap-4 w-6/12">
                <input
                  {...register('carCondition.tirepressure.frontLeft')}
                  type="text"
                  className="w-full border-b border-gray-200 -mt-2 mt-2 text-center"
                />
                {''}
                <input
                  {...register('carCondition.tirepressure.rearLeft')}
                  type="text"
                  className="w-full border-b border-gray-200 text-center"
                />
                {''}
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
                  className="w-full border-b border-gray-200 text-center"
                />
                {''}
              </div>
              <div className="flex-col gap-4 w-6/12">
                <input
                  {...register('carCondition.tirepressure.frontRight')}
                  type="text"
                  className="w-full border-b border-gray-200 -mt-2 mt-2 text-center"
                />
                {''}
                <input
                  {...register('carCondition.tirepressure.rearRight')}
                  type="text"
                  className="w-full border-b border-gray-200 text-center"
                />
                {''}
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
            <div className="font-medium mb-1 mt-1">เลขไมล์ปัจจุบัน</div>
            <div className="flex gap-1">
              <input
                type="text"
                className="w-full border-b border-gray-200 bg-gray-100"
                {...register('carCondition.Currentmileage')}
              />
              <span className="text-[10px] whitespace-nowrap">กม.</span>
            </div>
            <div className="font-medium mb-1 mt-1">เลขไมล์ครั้งถัดไป</div>
            <div className="flex gap-1">
              <input
                type="text"
                className="w-full border-b border-gray-200 bg-gray-100"
                {...register('carCondition.Nextmileagere')}
              />
              <span className="text-[10px] whitespace-nowrap">กม.</span>
            </div>
            <div className="font-medium mb-1 mt-1">ระดับเชื้อเพลิง</div>

            <div className="flex gap-1 items-end">
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 1, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`w-32 h-1 scale-y-30 origin-bottom cursor-pointer transition-colors ${
                  FuelLevel >= 1 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 2, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`w-32 h-2 scale-y-75 origin-bottom cursor-pointer transition-colors ${
                  FuelLevel >= 2 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 3, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`w-32 h-3 scale-y-100 origin-bottom cursor-pointer transition-colors ${
                  FuelLevel >= 3 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 4, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`w-32 h-4 scale-y-100 origin-bottom cursor-pointer transition-colors ${
                  FuelLevel >= 4 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() =>
                  setValue('carCondition.FuelLevel', 5, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={`w-32 h-5 scale-y-100 origin-bottom cursor-pointer transition-colors ${
                  FuelLevel >= 5 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="text-[10px] grid grid-cols-3">
          <div className="font-semibold mb-1 me-2">ขนาดยางเก่าติดรถ</div>
          <div className="flex gap-2 me-2">
            <label className="flex items-center gap-1">
              หน้า <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
            </label>
          </div>
          <div className="flex gap-2">
            <label className="flex items-center gap-1">
              หลัง <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
            </label>
          </div>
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
                  {...register('CheckTheCarCondition.itemsNo1.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo1.abnormalChecked')}
                  />{' '}
                  ไฟ{' '}
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="text"
                    className="w-[100px] border-b border-gray-200 "
                    {...register('CheckTheCarCondition.itemsNo1.note')}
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
                  {...register('CheckTheCarCondition.itemsNo2.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo2.abnormalChecked')}
                  />{' '}
                  ไฟ{' '}
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="text"
                    className="w-[100px] border-b border-gray-200 "
                    {...register('CheckTheCarCondition.itemsNo2.note')}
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
                  {...register('CheckTheCarCondition.itemsNo3.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo3.abnormalChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo4.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo4.val1')}
                  />{' '}
                  แตกลายงา
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo4.val2')}
                  />{' '}
                  สึกไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo4.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo5.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo5.val1')}
                  />{' '}
                  แตกลายงา
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo5.val2')}
                  />{' '}
                  สึกไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo5.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo6.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo6.val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo6.val2')}
                  />
                  {''} ลึกเอียง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo6.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo7.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo7.val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo7.val2')}
                  />
                  {''} ลึกเอียง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo7.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo8.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo8.val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo8.val2')}
                  />
                  {''} ผิวไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo8.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo9.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo9.val1')}
                  />
                  {''} ร้าว
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo9.val2')}
                  />
                  {''} ผิวไม่เรียบ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll || safetyCheck}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo9.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo10.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo10.abnormalChecked')}
                  />
                  {''} ควรเปลี่ยนเนื่องจาก
                </label>
                (
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo10.radioChecked')}
                  />{' '}
                  อุดตัน/ดำ
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo10.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo11.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo11.val1')}
                  />{' '}
                  เติมน้ำกลั่น
                </label>

                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo11.val2')}
                  />{' '}
                  บวม
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo11.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo12.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo12.val1')}
                  />{' '}
                  พร่องควรเช็กระบบ
                </label>

                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo12.val2')}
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
                  {...register('CheckTheCarCondition.itemsNo13.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo13.val1')}
                  />{' '}
                  สกปรก (ทำความสะอาดเรียบร้อย)
                </label>

                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo13.val2')}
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
                  {...register('CheckTheCarCondition.itemsNo14.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo14.abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน (ทำความสะอาดเรียบร้อย)
                </label>
                <div className="flex-col">
                  <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'1'}
                      {...register('CheckTheCarCondition.itemsNo14.radioChecked')}
                    />
                    สีเปลี่ยน
                  </label>
                  <label className="flex items-center gap-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'2'}
                      {...register('CheckTheCarCondition.itemsNo14.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo15.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo15.val1')}
                  />{' '}
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo15.val2')}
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
                  {...register('CheckTheCarCondition.itemsNo16.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo16.val1')}
                  />{' '}
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo16.val2')}
                  />
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo16.radioChecked')}
                  />
                  สีเปลี่ยน
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo16.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo17.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo17.val1')}
                  />{' '}
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo17.val2')}
                  />
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo17.radioChecked')}
                  />
                  สีเปลี่ยน
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo17.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo18.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex gap-1 items-center">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo18.abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo18.radioChecked')}
                  />
                  แตกลายงา/ขาด
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo18.radioChecked')}
                  />
                  จมร่อง
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'3'}
                    {...register('CheckTheCarCondition.itemsNo18.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo19.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo19.val1')}
                  />{' '}
                  คู่หน้า
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo19.val2')}
                  />{' '}
                  คู่หลัง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo19.val3')}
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
                  {...register('CheckTheCarCondition.itemsNo20.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo20.val1')}
                  />{' '}
                  คู่หน้า
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo20.val2')}
                  />{' '}
                  คู่หลัง
                </label>
                <label className="flex items-center gap-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo20.val3')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo20.radioChecked')}
                  />
                  รั่วซึม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo20.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo21.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <div className="flex-col">
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo21.topleft')}
                      />{' '}
                      บนซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo21.topright')}
                      />{' '}
                      บนขวา
                    </label>
                  </div>
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo21.bottomleft')}
                      />{' '}
                      ล่างซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo21.bottomright')}
                      />{' '}
                      ล่างขวา
                    </label>
                  </div>
                </div>
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo21.val1')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                <div className="flex-col">
                  <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'1'}
                      {...register('CheckTheCarCondition.itemsNo21.radioChecked')}
                    />
                    หลวม
                  </label>
                  <label className="flex items-center gap-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'2'}
                      {...register('CheckTheCarCondition.itemsNo21.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo22.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <div className="flex-col">
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo22.topleft')}
                      />{' '}
                      บนซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo22.topright')}
                      />{' '}
                      บนขวา
                    </label>
                  </div>
                  <div className="flex gap-1">
                    <label className="flex items-center gap-1 mb-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo22.bottomleft')}
                      />{' '}
                      ล่างซ้าย
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        disabled={!acceptAll}
                        type="checkbox"
                        {...register('CheckTheCarCondition.itemsNo22.bottomright')}
                      />{' '}
                      ล่างขวา
                    </label>
                  </div>
                </div>
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo22.val1')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                <div className="flex-col">
                  <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'1'}
                      {...register('CheckTheCarCondition.itemsNo22.radioChecked')}
                    />
                    หลวม
                  </label>
                  <label className="flex items-center gap-1 whitespace-nowrap">
                    <input
                      disabled={!acceptAll}
                      type="radio"
                      value={'2'}
                      {...register('CheckTheCarCondition.itemsNo22.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo23.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo23.val1')}
                  />{' '}
                  ควรเปลี่ยน ยางกันฝุ่นขาด
                </label>
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo23.val2')}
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
                  {...register('CheckTheCarCondition.itemsNo24.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo24.abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo24.radioChecked')}
                  />
                  หลวม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo24.radioChecked')}
                  />
                  เสียรูป
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'3'}
                    {...register('CheckTheCarCondition.itemsNo24.radioChecked')}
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
                  {...register('CheckTheCarCondition.itemsNo25.normalChecked')}
                />
              </td>
              <td className="p-1 flex items-center gap-4 border border-gray-400">
                <label className="flex items-center gap-1 mx-1">
                  <input
                    disabled={!acceptAll}
                    type="checkbox"
                    {...register('CheckTheCarCondition.itemsNo25.abnormalChecked')}
                  />{' '}
                  ควรเปลี่ยน
                </label>
                (
                <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'1'}
                    {...register('CheckTheCarCondition.itemsNo25.radioChecked')}
                  />
                  หลวม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'2'}
                    {...register('CheckTheCarCondition.itemsNo25.radioChecked')}
                  />
                  เสียรูป
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input
                    disabled={!acceptAll}
                    type="radio"
                    value={'3'}
                    {...register('CheckTheCarCondition.itemsNo25.radioChecked')}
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
