import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
export default function CheckTheCarCondition({ isChecked }: { isChecked: boolean }) {
  const [fuelLevel, setFuelLevel] = useState<number>(0);
  return (
    <div className="col-span-7 space-y-2">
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
                  id="frLeftTyre"
                  type="text"
                  className="w-full border-b border-gray-200 -mt-2 mt-2 text-center"
                />
                <input
                  id="frRightTyre"
                  type="text"
                  className="w-full border-b border-gray-200 text-center"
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
                  id="bkLeftTyre"
                  type="text"
                  className="w-full border-b border-gray-200 text-center"
                />
              </div>
              <div className="flex-col gap-4 w-6/12">
                <input
                  id="bkRightTyre"
                  type="text"
                  className="w-full border-b border-gray-200 -mt-2 mt-2 text-center"
                />
                <input
                  id="equipTyre"
                  type="text"
                  className="w-full border-b border-gray-200 text-center"
                />
              </div>
            </div>
          </div>
          {/* block2 */}
          <div className="flex-col text-[10px] ml-2">
            <div className="font-semibold mb-1 mt-1">สภาพรถ</div>
            <div className="flex gap-2">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ปกติ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ไม่ปกติ
              </label>
            </div>
            <div className="font-semibold mb-1 mt-1">ฝาครอบล้อ</div>
            <div className="flex gap-2">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ปกติ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ไม่ปกติ
              </label>
            </div>
            <div className="font-semibold mb-1 mt-1">ยางอะไหล่</div>
            <div className="flex gap-2">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ปกติ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ไม่ปกติ
              </label>
            </div>
          </div>
          {/* block3 */}
          <div>
            <div className="font-medium mb-1 mt-1">เลขไมล์ปัจจุบัน</div>
            <div className="flex gap-1">
              <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
              <span className="text-[10px] whitespace-nowrap">กม.</span>
            </div>
            <div className="font-medium mb-1 mt-1">เลขไมล์ครั้งถัดไป</div>
            <div className="flex gap-1">
              <input type="text" className="w-full border-b border-gray-200 bg-gray-100" />
              <span className="text-[10px] whitespace-nowrap">กม.</span>
            </div>
            <div className="font-medium mb-1 mt-1">ระดับเชื้อเพลิง</div>

            <div className="flex gap-1 items-end">
              <div
                onClick={() => setFuelLevel(1)}
                className={`w-32 h-1 scale-y-30 origin-bottom cursor-pointer transition-colors ${
                  fuelLevel >= 1 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() => setFuelLevel(2)}
                className={`w-32 h-2 scale-y-75 origin-bottom cursor-pointer transition-colors ${
                  fuelLevel >= 2 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() => setFuelLevel(3)}
                className={`w-32 h-3 scale-y-100 origin-bottom cursor-pointer transition-colors ${
                  fuelLevel >= 3 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() => setFuelLevel(4)}
                className={`w-32 h-4 scale-y-100 origin-bottom cursor-pointer transition-colors ${
                  fuelLevel >= 4 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
                }`}
              />
              <div
                onClick={() => setFuelLevel(5)}
                className={`w-32 h-5 scale-y-100 origin-bottom cursor-pointer transition-colors ${
                  fuelLevel >= 5 ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-300 hover:bg-gray-400'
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
        <input type="checkbox" /> ยินยอมให้ตรวจเช็กห้องโดยสารและห้องเครื่องยนต์ (ข้อ 1-25)
      </div>
      <div className="flex items-center gap-1 text-[12px] mt-0">
        <input type="checkbox" /> ไม่ทำ Safety Check (เฉพาะข้อ 1-9)
      </div>
      {/* Middle Column - Service List */}
      <div className="col-span-4 border border-gray-400 p-2">
        <div className="flex grid-cols-2 gap-0 -m-2">
          <div className="flex">
            <div className="bg-green-600 text-center text-[11px] font-bold  py-1 mb-2 text-white w-[26ch]">
              รายการตรวจเช็กเบื้องต้น
            </div>
            <div className="bg-green-500 text-center text-[11px] font-bold py-1 mb-2 text-white w-[4ch]">
              ปกติ
            </div>
          </div>
          <div className="bg-yellow-400 text-center text-[11px] flex-grow font-bold py-1 mb-2">
            รายละเอียด / ความผิดปกติ
          </div>
        </div>
        <div className="w-full relative">
          <div className="absolute top-0 bottom-0 w-[226px] left-[15px] text-center right-0 bottom-10 h-6 bg-green-500 text-white text-[11px] font-medium  px-1 rotate-90 origin-[0_0]">
            <span className="-rotate-180 block pb-1 font-medium text-xs">
              ตรวจทุกคันเมื่อเข้าซ่อม
            </span>
          </div>
          <div id="checklist01" className="flex text-[10px] ml-4">
            <div className="bg-green-50 p-1 w-[3ch]">1.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ระบบไฟฟ้ารอบคัน
            </div>
            <div className="border-b border-r border-gray-200  p-1 w-[5ch]">
              <input type="checkbox" />{' '}
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ไฟ{' '}
                <input type="text" className="w-[100px] border-b border-gray-200 " /> ไม่ติด
              </label>
            </div>
          </div>
          <div id="checklist02" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">2.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ระบบไฟฟ้าหน้าปัด
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ไฟ{' '}
                <input type="text" className="w-[100px] border-b border-gray-200 " />
                ติดค้าง
              </label>
            </div>
          </div>
          <div id="checklist03" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">3.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ทดสอบปัดน้ำฝน
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ปัดไม่สะอาด
              </label>
            </div>
          </div>
          <div id="checklist04" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">4.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              สภาพยางรถยนต์ คู่หน้า
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> แตกลายงา
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> สึกไม่เรียบ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> บาดดำ
              </label>
            </div>
          </div>
          <div id="checklist05" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">5.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              สภาพยางรถยนต์ คู่หลัง
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> แตกลายงา
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> สึกไม่เรียบ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> บาดดำ
              </label>
            </div>
          </div>
          <div id="checklist06" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">6.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ผ้าเบรก คู่หน้า
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ร้าว
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ลึกเอียง
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> บางกว่ามาตรฐาน
              </label>
            </div>
          </div>
          <div id="checklist07" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">7.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ผ้าเบรก คู่หลัง
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ร้าว
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ลึกเอียง
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> บางกว่ามาตรฐาน
              </label>
            </div>
          </div>
          <div id="checklist08" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">8.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              จานเบรก คู่หน้า
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ร้าว
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ผิวไม่เรียบ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> บางกว่ามาตรฐาน
              </label>
            </div>
          </div>
          <div id="checklist09" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">9.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              จานเบรก คู่หลัง
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ร้าว
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ผิวไม่เรียบ
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> บางกว่ามาตรฐาน
              </label>
            </div>
          </div>
        </div>
        {/* ห้องเครื่องยนต์ */}
        <div className="w-full relative border-t border-gray-400">
          <div className="absolute top-0 bottom-0 w-[232px] left-[15px] text-center right-0 bottom-10 h-6 bg-blue-600 text-white text-[11px] font-medium  px-1 rotate-90 origin-[0_0]">
            <span className="-rotate-180 block pb-1 font-medium text-xs">กรองแอร์</span>
          </div>

          <div id="checklist10" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">10.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ระบบไฟฟ้ารอบคัน
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ควรเปลี่ยนเนื่องจาก
              </label>
              (
              <label className="flex items-center gap-1">
                <input type="radio" /> อุดตัน/ดำ
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" /> เสียรูป
              </label>
              )
            </div>
          </div>
          <div id="checklist11" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">11.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              แบตเตอรี่
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> เติมน้ำกลั่น
              </label>

              <label className="flex items-center gap-1">
                <input type="checkbox" /> บวม
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> CCA ต่ำ
              </label>
            </div>
          </div>
          <div id="checklist12" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">12.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              น้ำมันเบรก/คลัตซ์ (ถ้ามี)
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> พร่องควรเช็กระบบ
              </label>

              <label className="flex items-center gap-1">
                <input type="checkbox" /> ดำ ควรเปลี่ยน
              </label>
            </div>
          </div>
          <div id="checklist13" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">13.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              กรองอากาศ
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />{' '}
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> สกปรก (ทำความสะอาดเรียบร้อย)
              </label>

              <label className="flex items-center gap-1">
                <input type="checkbox" /> อุดตันควรเปลี่ยน
              </label>
            </div>
          </div>
          <div id="checklist14" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">14.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              น้ำหล่อเย็น
            </div>
            <div className="border-b border-r border-gray-200 flex items-center px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex gap-1">
                <input type="checkbox" /> ควรเปลี่ยน (ทำความสะอาดเรียบร้อย)
              </label>
              <div className="flex-col">
                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                  <input type="radio" />
                  สีเปลี่ยน
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input type="radio" />
                  ควรตรวจสอบรอยรั่วซึม
                </label>
              </div>
            </div>
          </div>
          <div id="checklist15" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">15.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              น้ำมันเครื่อง
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex gap-1 items-center">
                <input type="checkbox" /> รั่วซึม
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="checkbox" />
                ขาด/เกิน ควรตรวจสอบระบบ
              </label>
            </div>
          </div>
          <div id="checklist16" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">16.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              น้ำมันพวงมาลัยพาวเวอร์
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex gap-1 items-center">
                <input type="checkbox" /> รั่วซึม
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="checkbox" />
                ควรเปลี่ยน
              </label>
              (
              <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                <input type="radio" />
                สีเปลี่ยน
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                ขาดควรตรวจ
              </label>
              )
            </div>
          </div>
          <div id="checklist17" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">17.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              น้ำมันเกียร์อัตโนมัติ (ถ้ามี)
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex gap-1 items-center">
                <input type="checkbox" /> รั่วซึม
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="checkbox" />
                ควรเปลี่ยน
              </label>
              (
              <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                <input type="radio" />
                สีเปลี่ยน
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                ขาดควรตรวจ
              </label>
              )
            </div>
          </div>
          <div id="checklist18" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">18.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              สายพานหน้าเครื่อง/ลูกรอก
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex gap-1 items-center">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
              (
              <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                <input type="radio" />
                แตกลายงา/ขาด
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                จมร่อง
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                เสียงดัง
              </label>
              )
            </div>
          </div>
        </div>

        {/* ช่วงล่าง */}
        <div className="w-full relative border-t border-gray-400">
          <div className="absolute top-0 bottom-0 w-[205px] left-[15px] text-center right-0 bottom-10 h-6 bg-gray-400 text-white text-[11px] font-medium  px-1 rotate-90 origin-[0_0]">
            <span className="-rotate-180 block pb-1 font-medium text-xs">ช่วงล่าง</span>
          </div>

          <div id="checklist19" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">19.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ลูกปืนล้อ
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> คู่หน้า
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> คู่หลัง
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
            </div>
          </div>
          <div id="checklist20" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">20.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              โช๊คอัพ
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" /> คู่หน้า
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> คู่หลัง
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
              (
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                รั่วซึม
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                อื่นๆ
              </label>
              )
            </div>
          </div>
          <div id="checklist21" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">21.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ลูกหมากปีกนก
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <div className="flex-col">
                <div className="flex gap-1">
                  <label className="flex items-center gap-1 mb-1">
                    <input type="checkbox" /> บนซ้าย
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" /> บนขวา
                  </label>
                </div>
                <div className="flex gap-1">
                  <label className="flex items-center gap-1 mb-1">
                    <input type="checkbox" /> ล่างซ้าย
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" /> ล่างขวา
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-1 mx-1">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
              <div className="flex-col">
                <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                  <input type="radio" />
                  หลวม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input type="radio" />
                  ยางกันหุ้มขาด
                </label>
              </div>
            </div>
          </div>
          <div id="checklist22" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">22.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              ลูกหมากบังคับเลี้ยว
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <div className="flex-col">
                <div className="flex gap-1">
                  <label className="flex items-center gap-1 mb-1">
                    <input type="checkbox" /> บนซ้าย
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" /> บนขวา
                  </label>
                </div>
                <div className="flex gap-1">
                  <label className="flex items-center gap-1 mb-1">
                    <input type="checkbox" /> ล่างซ้าย
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" /> ล่างขวา
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-1 mx-1">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
              <div className="flex-col">
                <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                  <input type="radio" />
                  หลวม
                </label>
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <input type="radio" />
                  ยางกันหุ้มขาด
                </label>
              </div>
            </div>
          </div>
          <div id="checklist23" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">23.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              เพลาขับ/หน้า/หลัง(ถ้ามี)
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1 mx-1">
                <input type="checkbox" /> ควรเปลี่ยน ยางกันฝุ่นขาด
              </label>
              <label className="flex items-center gap-1 mx-1">
                <input type="checkbox" /> ควรซ่อม เนื่องจากเสียงดัง
              </label>
            </div>
          </div>
          <div id="checklist24" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">24.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              กากบาทเพลากลาง/ลูกปืน
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1 mx-1">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
              (
              <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                <input type="radio" />
                หลวม
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                เสียรูป
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                ดัง
              </label>
              )
            </div>
          </div>
          <div id="checklist25" className="flex text-[10px] ml-4">
            <div className="bg-green-50 px-1 py-0.75 w-[3ch]">25.</div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
              บูชต่างๆ
            </div>
            <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
              <input type="checkbox" />
            </div>
            <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
              <label className="flex items-center gap-1 mx-1">
                <input type="checkbox" /> ควรเปลี่ยน
              </label>
              (
              <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                <input type="radio" />
                หลวม
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                เสียรูป
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                <input type="radio" />
                ดัง
              </label>
              )
            </div>
          </div>
        </div>
      </div>
      {/* Note */}
      <div className="-mt-2 bg-green-600 text-white p-2 text-[10px]">
        <div className="flex items-start gap-2">
          <label className="flex items-center gap-1 mx-1">
            <input type="checkbox" /> ยินยอมให้ใช้ข้อมูลส่วนบุคคลของท่านเพื่อประโยชน์
            ต่อการรับประกันการบริการและสิทธิประโยชน์ทางการตลาด
          </label>
          <label className="flex items-center gap-1 mx-1 whitespace-nowrap">
            <input type="checkbox" /> ไม่ยินยอม
          </label>
        </div>
      </div>
    </div>
  );
}
