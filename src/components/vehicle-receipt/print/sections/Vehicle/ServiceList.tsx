import { useEffect } from 'react'
import { CheckList_value } from '@/types/vehicle-receipt-print';
type props = {
    Data: CheckList_value
}
export default function ServiceList({ Data }: props) {
    useEffect(() => {
        console.log('Received Data in ServiceList:', Data);
    }, [Data]);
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo1.normalChecked} />{' '}
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo1.abnormalChecked} /> ไฟ{' '}
                                <span className="block text-[8px] border-b px-2 truncate w-[100px] min-h-[14px] leading-[14px]">{Data?.itemsNo1.note || '\u00A0'}</span>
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo2.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo2.abnormalChecked} /> ไฟ{' '}
                                <span className="block text-[8px] border-b px-2 truncate w-[100px] min-h-[14px] leading-[14px]">{Data?.itemsNo2.note || '\u00A0'}</span>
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo3.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo3.abnormalChecked} /> ปัดไม่สะอาด
                            </label>
                        </div>
                    </div>
                    <div id="checklist04" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">4.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            สภาพยางรถยนต์ คู่หน้า
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo4.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo4.val1} /> แตกลายงา
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo4.val2} /> สึกไม่เรียบ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo4.val3} /> บาดดำ
                            </label>
                        </div>
                    </div>
                    <div id="checklist05" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">5.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            สภาพยางรถยนต์ คู่หลัง
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo5.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo5.val1} /> แตกลายงา
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo5.val2} /> สึกไม่เรียบ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo5.val3} /> บาดดำ
                            </label>
                        </div>
                    </div>
                    <div id="checklist06" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">6.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            ผ้าเบรก คู่หน้า
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo6.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo6.val1} /> ร้าว
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo6.val2} /> ลึกเอียง
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo6.val3} /> บางกว่ามาตรฐาน
                            </label>
                        </div>
                    </div>
                    <div id="checklist07" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">7.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            ผ้าเบรก คู่หลัง
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo7.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo7.val1} /> ร้าว
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo7.val2} /> ลึกเอียง
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo7.val3} /> บางกว่ามาตรฐาน
                            </label>
                        </div>
                    </div>
                    <div id="checklist08" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">8.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            จานเบรก คู่หน้า
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo8.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo8.val1} /> ร้าว
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo8.val2} /> ผิวไม่เรียบ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo8.val3} /> บางกว่ามาตรฐาน
                            </label>
                        </div>
                    </div>
                    <div id="checklist09" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">9.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            จานเบรก คู่หลัง
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo9.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo9.val1} /> ร้าว
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo9.val2} /> ผิวไม่เรียบ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo9.val3} /> บางกว่ามาตรฐาน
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo10.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo10.abnormalChecked} /> ควรเปลี่ยนเนื่องจาก
                            </label>
                            (
                            <label className="flex items-center gap-1">
                                <input type="radio" readOnly checked={Data?.itemsNo10.radioChecked === 'อุดตัน/ดำ'} /> อุดตัน/ดำ
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="radio" readOnly checked={Data?.itemsNo10.radioChecked === 'เสียรูป'} /> เสียรูป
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo11.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo11.val1} /> เติมน้ำกลั่น
                            </label>

                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo11.val2} /> บวม
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo11.val3} /> CCA ต่ำ
                            </label>
                        </div>
                    </div>
                    <div id="checklist12" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">12.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            น้ำมันเบรก/คลัตซ์ (ถ้ามี)
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo12.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo12.val1} /> พร่องควรเช็กระบบ
                            </label>

                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo12.val2} /> ดำ ควรเปลี่ยน
                            </label>
                        </div>
                    </div>
                    <div id="checklist13" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">13.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            กรองอากาศ
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo13.normalChecked} />{' '}
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo13.val1} /> สกปรก (ทำความสะอาดเรียบร้อย)
                            </label>

                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo13.val2} /> อุดตันควรเปลี่ยน
                            </label>
                        </div>
                    </div>
                    <div id="checklist14" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">14.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            น้ำหล่อเย็น
                        </div>
                        <div className="border-b border-r border-gray-200 flex items-center px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo14.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo14.abnormalChecked} /> ควรเปลี่ยน (ทำความสะอาดเรียบร้อย)
                            </label>
                            <div className="flex-col">
                                <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                    <input type="radio" readOnly checked={Data?.itemsNo14.radioChecked === 'สีเปลี่ยน'} />
                                    สีเปลี่ยน
                                </label>
                                <label className="flex items-center gap-1 whitespace-nowrap">
                                    <input type="radio" readOnly checked={Data?.itemsNo14.radioChecked === 'ควรตรวจสอบรอยรั่วซึม'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo15.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex gap-1 items-center">
                                <input type="checkbox" readOnly checked={Data?.itemsNo15.val1} /> รั่วซึม
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="checkbox" readOnly checked={Data?.itemsNo15.val2} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo16.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex gap-1 items-center">
                                <input type="checkbox" readOnly checked={Data?.itemsNo16.val1} /> รั่วซึม
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="checkbox" readOnly checked={Data?.itemsNo16.val2} />
                                ควรเปลี่ยน
                            </label>
                            (
                            <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo16.radioChecked === 'สีเปลี่ยน'} />
                                สีเปลี่ยน
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo16.radioChecked === 'ขาดควรตรวจ'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo17.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex gap-1 items-center">
                                <input type="checkbox" readOnly checked={Data?.itemsNo17.val1} /> รั่วซึม
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="checkbox" readOnly checked={Data?.itemsNo17.val2} />
                                ควรเปลี่ยน
                            </label>
                            (
                            <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo17.radioChecked === 'สีเปลี่ยน'} />
                                สีเปลี่ยน
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo17.radioChecked === 'ขาดควรตรวจ'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo18.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex gap-1 items-center">
                                <input type="checkbox" readOnly checked={Data?.itemsNo18.abnormalChecked} /> ควรเปลี่ยน
                            </label>
                            (
                            <label className="flex items-center gap-1 mb-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo18.radioChecked === 'แตกลายงา/ขาด'} />
                                แตกลายงา/ขาด
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo18.radioChecked === 'จมร่อง'} />
                                จมร่อง
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo18.radioChecked === 'เสียงดัง'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo19.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo19.val1} /> คู่หน้า
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo19.val2} /> คู่หลัง
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo19.val3} /> ควรเปลี่ยน
                            </label>
                        </div>
                    </div>
                    <div id="checklist20" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">20.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            โช๊คอัพ
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo20.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo20.val1} /> คู่หน้า
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo20.val2} /> คู่หลัง
                            </label>
                            <label className="flex items-center gap-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo20.val3} /> ควรเปลี่ยน
                            </label>
                            (
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo20.radioChecked === 'รั่วซึม'} />
                                รั่วซึม
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo20.radioChecked === 'อื่นๆ'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo21.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <div className="flex-col">
                                <div className="flex gap-1">
                                    <label className="flex items-center gap-1 mb-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo21.topleft} /> บนซ้าย
                                    </label>
                                    <label className="flex items-center gap-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo21.topright} /> บนขวา
                                    </label>
                                </div>
                                <div className="flex gap-1">
                                    <label className="flex items-center gap-1 mb-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo21.bottomleft} /> บนซ้าย
                                    </label>
                                    <label className="flex items-center gap-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo21.bottomright} /> บนขวา
                                    </label>
                                </div>
                            </div>
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo21.abnormalChecked} /> ควรเปลี่ยน
                            </label>
                            <div className="flex-col">
                                <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                                    <input type="radio" readOnly checked={Data?.itemsNo21.radioChecked === 'หลวม'} />
                                    หลวม
                                </label>
                                <label className="flex items-center gap-1 whitespace-nowrap">
                                    <input type="radio" readOnly checked={Data?.itemsNo21.radioChecked === 'ยางกันหุ้มขาด'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo22.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <div className="flex-col">
                                <div className="flex gap-1">
                                    <label className="flex items-center gap-1 mb-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo22.topleft} /> บนซ้าย
                                    </label>
                                    <label className="flex items-center gap-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo22.topright} /> บนขวา
                                    </label>
                                </div>
                                <div className="flex gap-1">
                                    <label className="flex items-center gap-1 mb-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo22.bottomleft} /> บนซ้าย
                                    </label>
                                    <label className="flex items-center gap-1">
                                        <input type="checkbox" readOnly checked={Data?.itemsNo22.bottomright} /> บนขวา
                                    </label>
                                </div>
                            </div>
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo22.abnormalChecked} /> ควรเปลี่ยน
                            </label>
                            <div className="flex-col">
                                <label className="flex items-center gap-1 whitespace-nowrap mb-1">
                                    <input type="radio" readOnly checked={Data?.itemsNo22.radioChecked === 'หลวม'} />
                                    หลวม
                                </label>
                                <label className="flex items-center gap-1 whitespace-nowrap">
                                    <input type="radio" readOnly checked={Data?.itemsNo22.radioChecked === 'ยางกันหุ้มขาด'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo23.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo23.val1} /> ควรเปลี่ยน ยางกันฝุ่นขาด
                            </label>
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo23.val2} /> ควรซ่อม เนื่องจากเสียงดัง
                            </label>
                        </div>
                    </div>
                    <div id="checklist24" className="flex text-[10px] ml-4">
                        <div className="bg-green-50 px-1 py-0.75 w-[3ch]">24.</div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[30ch] overflow-ellipsis">
                            กากบาทเพลากลาง/ลูกปืน
                        </div>
                        <div className="border-b border-r border-gray-200 px-1 py-0.75 w-[5ch]">
                            <input type="checkbox" readOnly checked={Data?.itemsNo24.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo24.abnormalChecked} /> ควรเปลี่ยน
                            </label>
                            (
                            <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                                <input type="radio" readOnly checked={Data?.itemsNo24.radioChecked === 'หลวม'} />
                                หลวม
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo24.radioChecked === 'เสียรูป'} />
                                เสียรูป
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo24.radioChecked === 'ดัง'} />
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
                            <input type="checkbox" readOnly checked={Data?.itemsNo25.normalChecked} />
                        </div>
                        <div className="border-b px-1 py-0.75 w-[70ch] overflow-ellipsis flex gap-1 text-[9px]">
                            <label className="flex items-center gap-1 mx-1">
                                <input type="checkbox" readOnly checked={Data?.itemsNo25.abnormalChecked} /> ควรเปลี่ยน
                            </label>
                            (
                            <label className="flex items-center gap-1 whitespace-nowrap mb-sm-n1">
                                <input type="radio" readOnly checked={Data?.itemsNo25.radioChecked === 'หลวม'} />
                                หลวม
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo25.radioChecked === 'เสียรูป'} />
                                เสียรูป
                            </label>
                            <label className="flex items-center gap-1 whitespace-nowrap">
                                <input type="radio" readOnly checked={Data?.itemsNo25.radioChecked === 'ดัง'} />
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
