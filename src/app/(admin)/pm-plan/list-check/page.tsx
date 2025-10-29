'use client';
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from "next/image";
import { useRouter } from 'next/navigation';
import Select2 from "@/components/ui/select/Select2";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTable';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import thLocale from '@fullcalendar/core/locales/th';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface CheckListData extends RowData {
    id: number;
    workOrderNo: string;
    scheduledDate: string;
    equipmentCode: string;
    equipmentName: string;
    equipmentType: string;
    location: string;
    checksheetName: string;
    status: 'completed' | 'pending' | 'not_performed';
}

export default function ListCheckPage() {
    const router = useRouter();
    const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
    const [searchParams, setSearchParams] = useState({
        searchTerm: '',
        equipmentType: '',
        startDate: '',
        endDate: '',
        status: ''
    });
    const [startCalendarOpen, setStartCalendarOpen] = useState(false);
    const [endCalendarOpen, setEndCalendarOpen] = useState(false);

    // Mock data for check list - October 2025
    const [checkListData] = useState<CheckListData[]>([
        {
            id: 1,
            workOrderNo: 'PM-2025-101',
            scheduledDate: '2025-10-01',
            equipmentCode: 'MT63060163',
            equipmentName: 'ฟีดเดอร์ โรงโม่ 1',
            equipmentType: 'MT001 - ฟีดเดอร์',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็ครายวัน - ฟีดเดอร์',
            status: 'completed'
        },
        {
            id: 2,
            workOrderNo: 'PM-2025-102',
            scheduledDate: '2025-10-02',
            equipmentCode: 'MT63060165',
            equipmentName: 'Jaw Crusher โรงโม่ 2',
            equipmentType: 'MT002 - Jaw crusher',
            location: 'โรงงาน 2',
            checksheetName: 'FM-MT-04 Rev.01 Motor (รายวัน)',
            status: 'completed'
        },
        {
            id: 3,
            workOrderNo: 'PM-2025-103',
            scheduledDate: '2025-10-03',
            equipmentCode: 'MT630601124',
            equipmentName: 'Cone Crusher โรงโม่ 3',
            equipmentType: 'MT003 - Cone Crusher',
            location: 'โรงงาน 3',
            checksheetName: 'ตรวจเช็ครายวัน - Crusher',
            status: 'completed'
        },
        {
            id: 4,
            workOrderNo: 'PM-2025-104',
            scheduledDate: '2025-10-05',
            equipmentCode: 'MT630601201',
            equipmentName: 'สายพานลำเลียง A1',
            equipmentType: 'MT004 - สายพานลำเลียง',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็คสายพาน (ทุก 7 วัน)',
            status: 'completed'
        },
        {
            id: 5,
            workOrderNo: 'PM-2025-105',
            scheduledDate: '2025-10-07',
            equipmentCode: 'MT630601330',
            equipmentName: 'มอเตอร์ไฟฟ้า M-101',
            equipmentType: 'MT005 - มอเตอร์',
            location: 'โรงงาน 1',
            checksheetName: 'FM-MT-04 Rev.01 Motor (รายสัปดาห์)',
            status: 'completed'
        },
        {
            id: 6,
            workOrderNo: 'PM-2025-106',
            scheduledDate: '2025-10-08',
            equipmentCode: 'MT63060163',
            equipmentName: 'ฟีดเดอร์ โรงโม่ 1',
            equipmentType: 'MT001 - ฟีดเดอร์',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็ครายวัน - ฟีดเดอร์',
            status: 'completed'
        },
        {
            id: 7,
            workOrderNo: 'PM-2025-107',
            scheduledDate: '2025-10-10',
            equipmentCode: 'MT630601445',
            equipmentName: 'ระบบไฮดรอลิค H-202',
            equipmentType: 'MT006 - ระบบไฮดรอลิค',
            location: 'โรงงาน 2',
            checksheetName: 'ตรวจเช็คระบบไฮดรอลิค (รายสัปดาห์)',
            status: 'completed'
        },
        {
            id: 8,
            workOrderNo: 'PM-2025-108',
            scheduledDate: '2025-10-12',
            equipmentCode: 'MT630601201',
            equipmentName: 'สายพานลำเลียง A2',
            equipmentType: 'MT004 - สายพานลำเลียง',
            location: 'โรงงาน 2',
            checksheetName: 'ตรวจเช็คสายพาน (ทุก 7 วัน)',
            status: 'pending'
        },
        {
            id: 9,
            workOrderNo: 'PM-2025-109',
            scheduledDate: '2025-10-14',
            equipmentCode: 'MT630601550',
            equipmentName: 'ปั๊มน้ำหล่อเย็น P-301',
            equipmentType: 'MT007 - ปั๊มน้ำ',
            location: 'โรงงาน 3',
            checksheetName: 'ตรวจเช็คปั๊ม (ทุก 7 วัน)',
            status: 'pending'
        },
        {
            id: 10,
            workOrderNo: 'PM-2025-110',
            scheduledDate: '2025-10-15',
            equipmentCode: 'MT63060163',
            equipmentName: 'ฟีดเดอร์ โรงโม่ 1',
            equipmentType: 'MT001 - ฟีดเดอร์',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็ครายวัน - ฟีดเดอร์',
            status: 'pending'
        },
        {
            id: 11,
            workOrderNo: 'PM-2025-111',
            scheduledDate: '2025-10-17',
            equipmentCode: 'MT630601665',
            equipmentName: 'เครื่องกรองอากาศ F-401',
            equipmentType: 'MT008 - เครื่องกรอง',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็คระบบกรอง (รายสัปดาห์)',
            status: 'pending'
        },
        {
            id: 12,
            workOrderNo: 'PM-2025-112',
            scheduledDate: '2025-10-19',
            equipmentCode: 'MT630601201',
            equipmentName: 'สายพานลำเลียง B1',
            equipmentType: 'MT004 - สายพานลำเลียง',
            location: 'โรงงาน 3',
            checksheetName: 'ตรวจเช็คสายพาน (ทุก 7 วัน)',
            status: 'pending'
        },
        {
            id: 13,
            workOrderNo: 'PM-2025-113',
            scheduledDate: '2025-10-21',
            equipmentCode: 'MT630601330',
            equipmentName: 'มอเตอร์ไฟฟ้า M-102',
            equipmentType: 'MT005 - มอเตอร์',
            location: 'โรงงาน 2',
            checksheetName: 'FM-MT-04 Rev.01 Motor (รายสัปดาห์)',
            status: 'pending'
        },
        {
            id: 14,
            workOrderNo: 'PM-2025-114',
            scheduledDate: '2025-10-22',
            equipmentCode: 'MT63060165',
            equipmentName: 'Jaw Crusher โรงโม่ 2',
            equipmentType: 'MT002 - Jaw crusher',
            location: 'โรงงาน 2',
            checksheetName: 'ตรวจเช็ครายวัน - Crusher',
            status: 'pending'
        },
        {
            id: 15,
            workOrderNo: 'PM-2025-115',
            scheduledDate: '2025-10-24',
            equipmentCode: 'MT630601770',
            equipmentName: 'ระบบหล่อลื่น L-501',
            equipmentType: 'MT009 - ระบบหล่อลื่น',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็คระบบหล่อลื่น (รายสัปดาห์)',
            status: 'not_performed'
        },
        {
            id: 16,
            workOrderNo: 'PM-2025-116',
            scheduledDate: '2025-10-26',
            equipmentCode: 'MT630601201',
            equipmentName: 'สายพานลำเลียง C1',
            equipmentType: 'MT004 - สายพานลำเลียง',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็คสายพาน (ทุก 7 วัน)',
            status: 'not_performed'
        },
        {
            id: 17,
            workOrderNo: 'PM-2025-117',
            scheduledDate: '2025-10-28',
            equipmentCode: 'MT630601885',
            equipmentName: 'คอมเพรสเซอร์ C-601',
            equipmentType: 'MT010 - คอมเพรสเซอร์',
            location: 'โรงงาน 3',
            checksheetName: 'ตรวจเช็คคอมเพรสเซอร์ (รายสัปดาห์)',
            status: 'not_performed'
        },
        {
            id: 18,
            workOrderNo: 'PM-2025-118',
            scheduledDate: '2025-10-29',
            equipmentCode: 'MT630601124',
            equipmentName: 'Cone Crusher โรงโม่ 3',
            equipmentType: 'MT003 - Cone Crusher',
            location: 'โรงงาน 3',
            checksheetName: 'ตรวจเช็ครายวัน - Crusher',
            status: 'not_performed'
        },
        {
            id: 19,
            workOrderNo: 'PM-2025-119',
            scheduledDate: '2025-10-31',
            equipmentCode: 'MT63060163',
            equipmentName: 'ฟีดเดอร์ โรงโม่ 1',
            equipmentType: 'MT001 - ฟีดเดอร์',
            location: 'โรงงาน 1',
            checksheetName: 'ตรวจเช็ครายเดือน - ฟีดเดอร์',
            status: 'not_performed'
        }
    ]);

    // Handle search
    const handleSearch = () => {
        console.log('Search params:', searchParams);
        // TODO: Call API to search
    };

    // Handle reset
    const handleReset = () => {
        setSearchParams({
            searchTerm: '',
            equipmentType: '',
            startDate: '',
            endDate: '',
            status: ''
        });
    };

    // Convert data to calendar events
    const calendarEvents = checkListData.map(item => ({
        id: String(item.id),
        title: `${item.workOrderNo} - ${item.equipmentName}`,
        start: item.scheduledDate,
        backgroundColor:
            item.status === 'completed' ? '#10b981' :
                item.status === 'pending' ? '#3b82f6' :
                    '#ef4444',
        borderColor:
            item.status === 'completed' ? '#10b981' :
                item.status === 'pending' ? '#3b82f6' :
                    '#ef4444',
        extendedProps: {
            ...item
        }
    }));

    // Define columns for DataTable
    const columns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            verticalAlign: 'top',
            renderCell: (value, row) => {
                const index = checkListData.findIndex(item => item.id === row.id);
                return <div className="whitespace-nowrap">{index + 1}</div>;
            }
        },
        {
            id: 'workOrderNo',
            label: 'เลขที่ใบงาน PM',
            align: 'center',
            verticalAlign: 'top',
            sortable: true,
            nowrap: true,
            renderCell: (value, row) => (
                <a
                    href={`/pm-plan/checkup-history/view/${row.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline cursor-pointer"
                >
                    {value}
                </a>
            )
        },
        {
            id: 'scheduledDate',
            label: 'วันที่กำหนดตรวจเช็ค',
            align: 'center',
            verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">
                    {dayjs(value as string).format('DD/MM/BBBB')}
                </div>
            )
        },
        {
            id: 'equipment',
            label: 'อุปกรณ์',
            align: 'left',
            verticalAlign: 'top',
            minWidth: '150px',
            renderCell: (value, row) => (
                <div className="min-w-[200px]">
                    <div className="font-medium text-gray-900 dark:text-white">{row.equipmentCode}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{row.equipmentName}</div>
                </div>
            )
        },
        {
            id: 'equipmentType',
            label: 'ประเภทอุปกรณ์',
            align: 'left',
            verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'location',
            label: 'ตำแหน่งที่ตั้ง',
            align: 'center',
            verticalAlign: 'top',
            sortable: true,
            nowrap: true,
            renderCell: (value) => (
                <div className="whitespace-nowrap">{value}</div>
            )
        },
        {
            id: 'checksheetName',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            verticalAlign: 'top',
            sortable: true,
            renderCell: (value) => (
                <div className="max-w-xs truncate" title={value as string}>
                    {value}
                </div>
            )
        },
        {
            id: 'status',
            label: 'สถานะ',
            align: 'center',
            verticalAlign: 'top',
            minWidth: '150px',
            renderCell: (value) => {
                const status = value as string;
                const statusConfig = {
                    completed: { label: 'ดำเนินการเรียบร้อย', className: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
                    pending: { label: 'รอดำเนินการตามแผน', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
                    not_performed: { label: 'ไม่ได้ดำเนินการ', className: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' }
                };
                const config = statusConfig[status as keyof typeof statusConfig];
                return (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${config.className}`}>
                        {config.label}
                    </span>
                );
            }
        }
    ];

    return (
        <>
            <div className="w-full p-4">
                <PageBreadCrumb
                    pageTitle="ตรวจสอบรายการตามแผน"
                    pageName={[
                        "วางแผนการบำรุงรักษา",
                        "ตรวจสอบรายการตามแผน"
                    ]}
                    paths={[
                        '',
                        '/pm-plan',
                        '/pm-plan/list-check'
                    ]}
                />
            </div>
            <div className="w-full p-4 mt-0">
                {/* Search Form */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        ค้นหาข้อมูล
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* คำค้น */}
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                คำค้น
                            </Label>
                            <input
                                type="text"
                                value={searchParams.searchTerm}
                                onChange={(e) => setSearchParams(prev => ({ ...prev, searchTerm: e.target.value }))}
                                placeholder="ระบุเลขที่ใบงาน PM, เลขอุปกรณ์"
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                            />
                        </div>

                        {/* ประเภทอุปกรณ์ */}
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                ประเภทอุปกรณ์
                            </Label>
                            <Select2
                                options={[
                                    { value: '', label: 'ทั้งหมด' },
                                    { value: 'MT001', label: 'MT001 - ฟีดเดอร์' },
                                    { value: 'MT002', label: 'MT002 - Jaw crusher' },
                                    { value: 'MT003', label: 'MT003 - Cone Crusher' },
                                    { value: 'MT004', label: 'MT004 - สายพานลำเลียง' }
                                ]}
                                value={searchParams.equipmentType}
                                onChange={(value) => setSearchParams(prev => ({ ...prev, equipmentType: value }))}
                                placeholder="เลือกประเภทอุปกรณ์"
                                isSearchable={true}
                            />
                        </div>
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                สถานะ
                            </Label>
                            <Select2
                                options={[
                                    { value: '', label: 'ทั้งหมด' },
                                    { value: 'completed', label: 'ดำเนินการเรียบร้อย' },
                                    { value: 'pending', label: 'รอดำเนินการตามแผน' },
                                    { value: 'not_performed', label: 'ไม่ได้ดำเนินการ' }
                                ]}
                                value={searchParams.status}
                                onChange={(value) => setSearchParams(prev => ({ ...prev, status: value }))}
                                placeholder="เลือกสถานะ"
                                isSearchable={false}
                            />
                        </div>

                        {/* วันที่ตรวจเช็ค (เริ่มต้น) */}
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                วันที่เริ่มต้น
                            </Label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={searchParams.startDate}
                                    readOnly
                                    onClick={() => setStartCalendarOpen(true)}
                                    placeholder="เลือกวันที่"
                                    className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2.5 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                <div
                                    className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                    onClick={() => setStartCalendarOpen(true)}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="20"
                                        height="20"
                                        fill="currentColor"
                                        viewBox="0 0 16 16"
                                    >
                                        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* วันที่ตรวจเช็ค (สิ้นสุด) */}
                        <div>
                            <Label className="block text-sm font-medium mb-2">
                                วันที่สิ้นสุด
                            </Label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={searchParams.endDate}
                                    readOnly
                                    onClick={() => setEndCalendarOpen(true)}
                                    placeholder="เลือกวันที่"
                                    className="w-full rounded-md border border-gray-300 !bg-white px-3 py-2.5 text-sm cursor-pointer dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                <div
                                    className="calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer"
                                    onClick={() => setEndCalendarOpen(true)}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="20"
                                        height="20"
                                        fill="currentColor"
                                        viewBox="0 0 16 16"
                                    >
                                        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* สถานะ */}
                        {/* Action Buttons */}
                        <div className="flex justify-end gap-3 mt-6">

                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleSearch}
                                className="primary-root text-white px-6 py-2.5"
                            >
                                <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                ค้นหา
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleReset}
                                className="px-6 py-2.5 !bg-orange-500 !text-white"
                            >
                                ล้างข้อมูล
                            </Button>
                        </div>
                    </div>
                </div>

                {/* View Toggle Buttons */}
                <div className="flex justify-end gap-2 mb-6">
                    <button
                        onClick={() => setViewMode('calendar')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${viewMode === 'calendar'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        มุมมองปฏิทิน
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${viewMode === 'list'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                        </svg>
                        มุมมองลิสต์รายการ
                    </button>
                </div>

                {/* Calendar View */}
                {viewMode === 'calendar' && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-2 text-xs">
                        <FullCalendar
                            plugins={[dayGridPlugin, interactionPlugin]}
                            initialView="dayGridMonth"
                            locale={thLocale}
                            events={calendarEvents}
                            headerToolbar={{
                                left: 'prev,next today',
                                center: 'title',
                                right: 'dayGridMonth,dayGridWeek'
                            }}
                            buttonText={{
                                today: 'วันนี้',
                                month: 'เดือน',
                                week: 'สัปดาห์'
                            }}
                            height="auto"
                            eventClick={(info) => {
                                console.log('Event clicked:', info.event.extendedProps);
                                // TODO: Show event details or navigate
                            }}
                            eventContent={(arg) => {
                                return (
                                    <div className="p-1 text-xs">
                                        <div className="font-semibold truncate">{arg.event.title}</div>
                                    </div>
                                );
                            }}
                        />
                    </div>
                )}

                {/* List View */}
                {viewMode === 'list' && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-2 text-sm">
                        <DataTable
                            columns={columns}
                            data={checkListData}
                            hasPagination={true}
                            isLoading={false}
                            emptyMessage="ไม่พบข้อมูลรายการตรวจเช็ค"
                        />
                    </div>
                )}
            </div>

        </>
    );
}