import React from 'react'

export default function ServiceList() {
    return (
        <div>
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
                                <input type="text" className="w-[100px] border-b border-gray-200 " />{' '}
                                ไม่ติด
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
                                        <input type="checkbox" /> บนซ้าย
                                    </label>
                                    <label className="flex items-center gap-1">
                                        <input type="checkbox" /> บนขวา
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
                                        <input type="checkbox" /> บนซ้าย
                                    </label>
                                    <label className="flex items-center gap-1">
                                        <input type="checkbox" /> บนขวา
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
        </div>
    )
}
