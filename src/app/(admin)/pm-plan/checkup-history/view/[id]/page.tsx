'use client';
import * as React from "react";
// import { useParams } from "next/navigation"; // TODO: Uncomment when implementing API fetch
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface InspectionItem {
    no: number;
    item: string;
    standard: string;
    method: string;
    resultName: string;
    resultValue: string;
    minValue: string;
    maxValue: string;
    result: string;
    note: string;
    img: string;
}

interface CheckupReportData {
    id: number;
    workOrderNo: string;
    equipmentCode: string;
    equipmentName: string;
    equipmentType: string;
    location: string;
    department: string;
    checksheetName: string;
    operatedBy: string;
    employee: string;
    performedBy: string;
    completionDate: string;
    startTime: string;
    endTime: string;
    usedTime: string;
    calculatedTime: string;
    inspectionItems: InspectionItem[];
    signature: string;
}

export default function PMCheckupReportView() {
    // TODO: Use params.id to fetch data from API
    // const params = useParams();
    // const id = params.id as string;

    // Mock data - replace with API call
    const [reportData] = React.useState<CheckupReportData>({
        id: 1,
        workOrderNo: 'PM_29/10/2025_0008',
        equipmentCode: 'MT630600070',
        equipmentName: 'Feed : (3GrizzlyfeederWVF4F*16F45คิว30HP970RPM)',
        equipmentType: 'MT001 - ฟีดเดอร์',
        location: 'Example : โรงงานผลิต',
        department: 'แผนก',
        checksheetName: 'FM-MT-04 Rev.01 โซ่ไม่ 1 (รายวัน)',
        operatedBy: '',
        employee: 'No operator',
        performedBy: '',
        completionDate: '29 ต.ค. 2568',
        startTime: '29/10/2568 10:13',
        endTime: '-',
        usedTime: '- minute',
        calculatedTime: '- minute',
        inspectionItems: [
            {
                no: 1, item: 'สายพานลำเลียง', standard: 'ไม่มีรอยฉีกขาด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: ''
            },
            { no: 2, item: 'เรือ', standard: 'ไม่มีรอยฉีกขาด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '/images/pm-plan/images/img_test001.jpg' },
            { no: 3, item: 'มอเตอร์', standard: 'ไม่มีรอยร้าว', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '/images/pm-plan/images/img_test002.jpg' },
            { no: 4, item: 'มูเล่ย์หัวคอนเวย์', standard: 'ไม่มีรอยร้าว', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'fail', note: '', img: '' },
            { no: 5, item: 'สายพานร่อง', standard: 'ต้องตึงไม่ฉีกขาด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '' },
            { no: 6, item: 'เกียร์ทด', standard: 'ไม่มีรอยรั่วซึม', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '' },
            { no: 7, item: 'ลูกกลิ้งกลับ', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '' },
            { no: 8, item: 'ลูกกลิ้งลำเลียงบนคอนเวย์', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '' },
            { no: 9, item: 'ขารับลูกกลิ้ง', standard: 'ไม่รั่วซึม', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'fail', note: '', img: '' },
            { no: 10, item: 'ลูกกลิ้งลำเลียงบนสวมยาง', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '' },
            { no: 11, item: 'มูเล่ย์ท้ายคอนเวย์', standard: 'ไม่มีแตกชำรุด', method: 'ดูด้วยตา', resultName: '', resultValue: '', minValue: '', maxValue: '', result: 'pass', note: '', img: '' },
            { no: 12, item: 'ลูกปืนตุ๊กตา', standard: 'มีจารบีหล่อลื่น', method: 'อัดจารบี', resultName: '', resultValue: '', minValue: '', maxValue: '', result: '', note: '', img: '' }
        ],
        signature: ''
    });

    const handlePrint = () => {
        window.print();
    };

    const handleClose = () => {
        window.close();
    };

    return (
        <div className="min-h-screen bg-gray-100">
            {/* Print Controls - Hidden when printing */}
            <div className="bg-white shadow-sm p-4 no-print sticky top-0 z-10">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <h1 className="text-lg font-semibold text-gray-900">ใบบันทึกผล PM</h1>
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={handleClose}
                            className="px-4 py-2"
                        >
                            ปิด
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePrint}
                            className="primary-root text-white px-4 py-2"
                        >
                            <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            พิมพ์
                        </Button>
                    </div>
                </div>
            </div>

            {/* Report Content */}
            <div className="max-w-[210mm] mx-auto bg-white shadow-lg my-8 print:my-0 print:shadow-none print:max-w-full">
                <div className="p-3 text-xs text-end">
                    <span className="font-medium">เลขที่ใบ PM : </span>
                    <span>{reportData.workOrderNo}</span>
                </div>
                <div className="-mt-3 p-8 print:p-6">
                    {/* Header */}
                    <div className="text-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">ผาทองทุ่งสง จำกัด</h1>
                        <h2 className="text-lg font-semibold text-cyan-600">ใบบันทึกผล PM</h2>
                    </div>

                    {/* Work Order Info */}
                    <div className="mb-6 text-xs">


                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <span className="font-medium text-cyan-600">ประเภทอุปกรณ์</span>
                                <div>{reportData.equipmentType}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">อุปกรณ์</span>
                                <div>{reportData.equipmentCode} - {reportData.equipmentName}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">ตำแหน่งที่ตั้ง</span>
                                <div>{reportData.location}</div>
                                <div className="text-gray-600">{reportData.department}</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <span className="font-medium text-cyan-600">ชื่อเช็คชีท</span>
                                <div>{reportData.checksheetName}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">บันทึกผลโดย</span>
                                <div>{reportData.operatedBy || '-'}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">มอบหมายโดย</span>
                                <div>{reportData.employee}</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <span className="font-medium text-cyan-600">วันที่กำหนดการตรวจ</span>
                                <div>{reportData.completionDate}</div>
                            </div>
                            <div>
                                <span className="font-medium text-cyan-600">วันเวลาที่ดำเนินการจริง</span>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><span className="text-blue-600"></span> {reportData.startTime}</div>
                                </div>
                            </div>
                            <div></div>
                        </div>

                        <div className="w-full mb-3">
                            <div className="flex-1">
                                <span className="font-medium text-cyan-600">ผลการปฏิบัติงาน/เสนอแนะ</span>
                                <div>{reportData.performedBy || '-'}</div>
                            </div>
                        </div>
                    </div>

                    {/* Inspection Table */}
                    <div className="mb-8 text-xs">
                        <table className="w-full border-collapse border border-gray-300 text-xs">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border border-gray-300 p-2 text-center">ผลลัพธ์</th>
                                    <th className="border border-gray-300 p-2 text-center">รายการ</th>
                                    <th className="border border-gray-300 p-2 text-center">มาตรฐานการตรวจสอบ</th>
                                    <th className="border border-gray-300 p-2 text-center">วิธีการตรวจสอบ</th>
                                    <th className="border border-gray-300 p-2 text-center">ค่าที่วัดได้</th>
                                    <th className="border border-gray-300 p-2 text-center">หมายเหตุ</th>
                                </tr>

                            </thead>
                            <tbody>
                                {reportData.inspectionItems.map((item) => (
                                    <tr key={item.no}>
                                        <td className="border border-gray-300 p-2 text-center">
                                            {item.result === 'pass' && (
                                                <div className="flex justify-center">
                                                    <Image
                                                        src="/images/approved.svg"
                                                        alt="ผ่าน"
                                                        width={18}
                                                        height={18}
                                                        className="brightness-75"
                                                    />
                                                </div>
                                            )}
                                            {item.result === 'fail' && (
                                                <div className="flex justify-center">
                                                    <Image
                                                        src="/images/cancel.svg"
                                                        alt="ไม่ผ่าน"
                                                        width={18}
                                                        height={18}
                                                    />
                                                </div>
                                            )}
                                            {!item.result && <span>-</span>}
                                        </td>
                                        <td className="border border-gray-300 p-2">{item.item}

                                            {item.img && (
                                                <div className="flex justify-center">
                                                    <Image
                                                        src={item.img}
                                                        alt="รูปภาพ"
                                                        width={100}
                                                        height={100}
                                                        className="max-w-full max-h-24 object-contain mt-2"
                                                    />
                                                </div>
                                            )}
                                        </td>
                                        <td className="border border-gray-300 p-2">{item.standard}</td>
                                        <td className="border border-gray-300 p-2">{item.method}</td>
                                        <td className="border border-gray-300 p-2">{item.resultName}</td>
                                        <td className="border border-gray-300 p-2">{item.resultValue}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Signature Section */}
                    <div className="mt-12 text-right text-sm">
                        <div className="inline-block">
                            <div className="mb-16">ลายชื่อผู้บันทึก</div>
                            <div className="border-t border-gray-400 pt-2">
                                เลขที่เอกสารควบคุมใบ PM : {reportData.signature || '-'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Print Styles */}
            <style jsx global>{`
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                    @page {
                        margin: 1cm;
                        size: A4;
                    }
                }
            `}</style>
        </div>
    );
}
