'use client';
import * as React from "react";
import { useState, useEffect } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import Select, { SingleValue } from 'react-select';
import { useRouter, useSearchParams } from 'next/navigation';
import SelectComponent from "@/components/form/Select";
import Label from "@/components/form/Label";


export default function ListByClassified() {

    const [selectedEquipmentCategory, setSelectedEquipmentCategory] = useState("EQ01");
    const router = useRouter();
    const searchParams = useSearchParams();
    const label = searchParams.get('label') || 'รายการ';
    // Helper function to format date from YYYY-MM-DD to DD/MM/YYYY
    const formatDateThai = (dateString: string): string => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear() + 543; // Convert to Buddhist year
        return `${day}/${month}/${year}`;
    };

    // Helper function to allow only numbers and decimal point
    const handleNumericInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const allowedKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
        const key = e.key;

        // Allow special keys
        if (allowedKeys.includes(key)) return;

        // Allow Ctrl/Cmd + A, C, V, X
        if ((e.ctrlKey || e.metaKey) && ['a', 'c', 'v', 'x'].includes(key.toLowerCase())) return;

        // Allow numbers
        if (/^[0-9]$/.test(key)) return;

        // Allow decimal point only once
        if (key === '.' && !(e.currentTarget as HTMLInputElement).value.includes('.')) return;

        // Prevent all other keys
        e.preventDefault();
    };

    const handleHistoryBack = () => {
        router.back();
    };

    interface MaintenanceRecord {
        id: number;
        registrationNumber: string;
        vehicleType: string;
        responsiblePerson: string;
        maintenanceID: string;
        maintenanceItem: string;
        status: string;
        mileage: string;
        lastCheckDate: string;
        nextDate: string;
        lastMileage: string;
        settingMileage: string;
        settingPeriod: string;
    }
    // Define table columns
    const columns: Column[] = [
        { id: 'id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true },
        {
            id: 'registrationNumber', label: 'เลขที่/ชื่ออุปกรณ์', align: 'left', sortable: true, renderCell: (value, row: RowData) => {
                return (
                    <div>
                        <div>{row.registrationNumber}</div>
                        <div className="text-xs text-blue-500">{row.vehicleType}</div>
                    </div>
                );
            }
        },
        { id: 'responsiblePerson', label: 'พนักงาน', align: 'left', sortable: true },
        {
            id: 'maintenanceItem',
            label: 'รายการ',
            align: 'left',
            sortable: true,
            renderCell: (value, row: RowData) => {
                // Use type assertion to access MaintenanceRecord properties
                const maintenanceRow = row as MaintenanceRecord & RowData;
                let notiBadge = 'bg-gray-100 border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                switch (maintenanceRow.maintenanceID) {
                    case 'no-change':
                        notiBadge = 'bg-[#b8feb4] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                        break;
                    case 'close-change':
                        notiBadge = 'bg-[#fcee21] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                        break;
                    case 'must-change':
                        notiBadge = 'bg-[#ff9f9f] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
                        break;
                }

                return (
                    <div className="flex items-start">
                        {maintenanceRow.maintenanceID === 'no-change' && (
                            <div className="me-2 w-20 justify-center items-center"><Image src="/images/no-change.svg" alt="Maintenance" width={64} height={64} /> </div>
                        )}
                        {maintenanceRow.maintenanceID === 'close-change' && (
                            <div className="me-2 w-20 justify-center items-center"><Image src="/images/close-change.svg" alt="Maintenance" width={64} height={64} /> </div>
                        )}
                        {maintenanceRow.maintenanceID === 'must-change' && (
                            <div className="me-2 w-20 justify-center items-center"><Image src="/images/must-change.svg" alt="Maintenance" width={64} height={64} /> </div>
                        )}

                        <div>
                            <div className="font-medium"><span className={`${notiBadge}`} > {maintenanceRow.maintenanceItem} </span></div>
                            <div className="text-xs text-blue-500 mt-2 -mb-1">บริการล่าสุด : {formatDateThai(maintenanceRow.lastCheckDate)} </div>
                            <div className="text-xs text-yellow-600">นัดหมายครั้งถัดไป : {formatDateThai(maintenanceRow.nextDate)} |  <span className="text-lg text-gray-400 ">{maintenanceRow.mileage}</span></div>

                        </div>
                    </div>
                );
            }
        }
        // {
        //     id: 'actions',
        //     label: 'จัดการ',
        //     align: 'center',
        //     width: '120px',
        //     renderCell: (_, row: RowData) => {
        //         // Type assertion for TableActions
        //         return (
        //             <TableActions
        //                 id={row.id}
        //                 onEdit={() => alert(`แก้ไขรายการ ID: ${row.id}`)}
        //                 onDelete={() => alert(`ลบรายการ ID: ${row.id}`)}
        //             />
        //         );
        //     }
        // }
    ];
    // Convert maintenance records to match RowData interface
    const tableData: RowData[] = [
        {
            id: 1,
            registrationNumber: 'กฉ 4488',
            vehicleType: 'A10-40 : เก๋ง',
            responsiblePerson: 'พขร.พงศ์พันธ์ รัตนมุสิก',
            maintenanceID: 'no-change',
            maintenanceItem: 'ยังไม่มีรายการเปลี่ยน',
            lastCheckDate: '2025-10-28',
            status: 'เปลี่ยนถ่ายครั้งถัดไป',
            nextDate: '2025-10-28',
            mileage: '60,0001 กม.',
            lastMileage: '60,0001 กม.',
            settingMileage: '10,000',
            settingPeriod: '6 เดือน'
        },
        {
            id: 2,
            registrationNumber: 'กฉ 4488 นศ',
            vehicleType: 'C7-11 : เก๋ง',
            responsiblePerson: 'พขร.วิมล ไชยศร',
            maintenanceID: 'close-change',
            maintenanceItem: 'ใกล้ถึงกำหนดเปลี่ยน',
            lastCheckDate: '2025-10-28',
            status: 'เปลี่ยนถ่ายครั้งถัดไป"',
            nextDate: '2025-10-28',
            mileage: '335,183 กม.',
            lastMileage: '335,183 กม.',
            settingMileage: '10,000',
            settingPeriod: '6 เดือน'
        },
        {
            id: 3,
            registrationNumber: 'กฉ 4488 นศ',
            vehicleType: 'C7-11 : เก๋ง',
            responsiblePerson: 'พขร.วิมล ไชยศร',
            maintenanceID: 'must-change',
            maintenanceItem: 'ครบกำหนดเปลี่ยน',
            lastCheckDate: '2025-10-28',
            status: 'เปลี่ยนถ่ายครั้งถัดไป"',
            nextDate: '2025-10-28',
            mileage: '335,183 กม.',
            lastMileage: '335,183 กม.',
            settingMileage: '10,000',
            settingPeriod: '6 เดือน'
        }
    ];



    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="ตั้งค่าข้อมูล"
                    pageName={['วางแผนการบำรุงรักษา', 'ตั้งค่าข้อมูล']}
                    paths={['', '']}
                />
            </div>

            <div className="mt-6">
                <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
                    <h1 className="flex text-lg dark:text-white/90 border-b">
                        <div className="flex-1"><span className="font-medium">รายการ </span>:: <span className="text-blue-500">{label}</span></div>
                        <Button className="ml-2 -mt-4 mb-2" variant="outline" size="sm" onClick={handleHistoryBack}>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                            </svg>
                            ย้อนกลับ
                        </Button>
                    </h1>
                    <div className="mt-6">
                        <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                {/* คำค้น - ขยายให้กว้างขึ้น */}
                                <div className="md:col-span-7">
                                    <Label className="block text-sm font-medium mb-2">คำค้น</Label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="ค้นหาจากเลขที่/ชื่ออุปกรณ์"
                                            onChange={(e) => console.log("Searching for:", e.target.value)}
                                            className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-3">
                                    <Label className="block text-sm font-medium mb-2">สถานะ</Label>
                                    <div className="relative">
                                        <select
                                            onChange={(e) => console.log("Searching for:", e.target.value)}
                                            className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                                        >
                                            <option value="">ทั้งหมด</option>
                                            <option value="no-change">ยังไม่มีรายการเปลี่ยน</option>
                                            <option value="close-change">ใกล้ถึงกำหนดเปลี่ยน</option>
                                            <option value="must-change">ครบกำหนดเปลี่ยน</option>
                                        </select>
                                    </div>
                                </div>

                                {/* ปุ่มค้นหา - ลดขนาดลง */}
                                <div className="md:col-span-2 flex items-end">
                                    <Button variant="outline" size="sm" className="primary-root text-white w-full h-[45px]">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 mr-1">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                                        </svg>
                                        ค้นหา
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        {/* ตารางรายการ */}
                        <div className="card">
                            <div className="card-body text-sm">
                                <DataTable
                                    columns={columns}
                                    data={tableData}
                                    hasPagination={true}
                                    id="maintenance-records-table"
                                    emptyMessage="ไม่พบรายการซ่อมบำรุง"
                                    stateSave={true}
                                    stateDuration={0}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}