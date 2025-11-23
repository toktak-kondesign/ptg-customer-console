'use client';

import * as React from 'react';
import { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Label from '@/components/form/Label';
import Select2 from '@/components/ui/select/Select2Api';
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import callApi, { API_BASE_URL } from '@/services/api';
import { FiCheckCircle, FiEdit3 } from 'react-icons/fi';

interface CarTypeOption {
    id: string;
    text: string;
    status?: number | string;
    is_cs?: number | string;
    rank_no?: number;
}

interface SelectOption {
    value: string;
    label: string;
}

type ServiceStatus = 'draft' | 'receive' | 'in_repair' | 'closed' | 'cancelled';

interface ServiceHistoryRow extends RowData {
    receiptNo: string;
    serviceDate: string;
    customerName: string;
    customerPhone: string;
    licensePlate: string;
    carTypeName: string;
    brand: string;
    model: string;
    repairDetails: string;
    totalAmount: number;
    status: ServiceStatus;
    issuer: string;
    actions: string;
}

export default function CS_historysPage() {
    const router = useRouter();
    const [keyword, setKeyword] = useState('');
    const [carType, setCarType] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const fetchCarTypeOptions = useCallback(async (search: string): Promise<SelectOption[]> => {
        try {
            const response = await callApi<CarTypeOption[]>(
                `${API_BASE_URL}/v1/select/carType`,
                'POST',
                {
                    length: '-1',
                    search: search ?? ''
                }
            );

            if (!Array.isArray(response)) {
                return [];
            }

            return response
                .filter((item) => {
                    const status = typeof item.status === 'string' ? parseInt(item.status, 10) : item.status;
                    const isCustomerService = typeof item.is_cs === 'string' ? parseInt(item.is_cs, 10) : item.is_cs;
                    return status === 0 && isCustomerService === 1;
                })
                .sort((a, b) => (a.rank_no ?? 0) - (b.rank_no ?? 0))
                .map((item) => ({
                    value: item.id,
                    label: item.text || item.id
                }));
        } catch (error) {
            console.error('Failed to fetch car types:', error);
            return [];
        }
    }, []);

    const handleSearch = () => {
        const filters = {
            keyword,
            carType,
            startDate,
            endDate
        };

        console.log('Search with filters:', filters);
    };

    const handleReset = () => {
        setKeyword('');
        setCarType('');
        setStartDate('');
        setEndDate('');
    };

    const formatDateDisplay = useCallback((isoDate: string) => {
        if (!isoDate) {
            return '-';
        }

        const date = new Date(isoDate);
        if (Number.isNaN(date.getTime())) {
            return isoDate;
        }

        return date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    }, []);

    const formatCurrency = useCallback((amount: number) => {
        if (Number.isNaN(amount)) {
            return '-';
        }

        return new Intl.NumberFormat('th-TH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }, []);

    const statusDisplayMap = useMemo<Record<ServiceStatus, { label: string; className: string }>>(
        () => ({
            draft: { label: 'บันทึกร่าง', className: 'bg-gray-100 text-gray-700' },
            receive: { label: 'รับรถ', className: 'bg-blue-100 text-blue-700' },
            in_repair: { label: 'อนุมัติส่งซ่อม', className: 'bg-amber-100 text-amber-700' },
            closed: { label: 'ปิดงาน', className: 'bg-green-100 text-green-700' },
            cancelled: { label: 'ยกเลิก', className: 'bg-red-100 text-red-600' }
        }),
        []
    );

    const tableData = useMemo<ServiceHistoryRow[]>(
        () => [
            {
                id: 1,
                receiptNo: 'CS-2024-0001',
                serviceDate: '2024-11-10',
                customerName: 'สมชาย ใจดี',
                customerPhone: '081-234-5678',
                licensePlate: '1กข 1234',
                carTypeName: 'รถเก๋ง',
                brand: 'Toyota',
                model: 'Camry',
                repairDetails: 'เปลี่ยนน้ำมันเครื่อง, ตรวจเช็คระบบเบรก',
                totalAmount: 3500,
                status: 'receive',
                issuer: 'กฤษณะ สุขใจ',
                actions: ''
            },
            {
                id: 2,
                receiptNo: 'CS-2024-0002',
                serviceDate: '2024-11-12',
                customerName: 'กมลชนก รัตนศิริ',
                customerPhone: '089-555-1200',
                licensePlate: 'ขก 5678',
                carTypeName: 'รถกระบะ',
                brand: 'Isuzu',
                model: 'D-MAX',
                repairDetails: 'เช็คสภาพช่วงล่างและระบบไฟ',
                totalAmount: 5800,
                status: 'in_repair',
                issuer: 'ภัทรพล พิทักษ์',
                actions: ''
            },
            {
                id: 3,
                receiptNo: 'CS-2024-0003',
                serviceDate: '2024-11-15',
                customerName: 'อรุณรัตน์ พงศ์ไพบูลย์',
                customerPhone: '086-999-4512',
                licensePlate: 'งภ 9012',
                carTypeName: 'รถตู้',
                brand: 'Hyundai',
                model: 'H-1',
                repairDetails: 'ซ่อมแอร์รถยนต์และทำความสะอาดระบบ',
                totalAmount: 7200,
                status: 'closed',
                issuer: 'มนัสนันท์ สายชล',
                actions: ''
            },
            {
                id: 4,
                receiptNo: 'CS-2024-0004',
                serviceDate: '2024-11-20',
                customerName: '',
                customerPhone: '',
                licensePlate: 'กท 7890',
                carTypeName: 'รถเก๋ง',
                brand: 'Honda',
                model: 'Civic',
                repairDetails: 'บันทึกร่าง - รอตรวจสอบเพิ่มเติม',
                totalAmount: 0,
                status: 'draft',
                issuer: 'สมศักดิ์ ดีมาก',
                actions: ''
            }
        ],
        []
    );

    const handleEditHistory = useCallback((id: string | number) => {
        console.log('edit service history', id);
    }, []);

    const handleCancelHistory = useCallback((id: string | number) => {
        console.log('cancel service history', id);
    }, []);

    const columns = useMemo<Column[]>(
        () => [
            {
                id: 'index',
                label: 'ลำดับ',
                align: 'center',
                width: '70px',
                renderCell: (_value, _row, rowNumber) => <span className="font-medium">{rowNumber ?? '-'}</span>
            },
            {
                id: 'receiptNo',
                label: 'เลขที่ใบรับรถ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <span className="font-semibold text-gray-900">{value || '-'}</span>
            },
            {
                id: 'serviceDate',
                label: 'วันที่เข้ารับบริการ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <span className="whitespace-nowrap">{formatDateDisplay(String(value))}</span>
            },
            {
                id: 'customerName',
                label: 'ข้อมูลลูกค้า',
                align: 'left',
                nowrap: true,
                renderCell: (_value, row) => {
                    const record = row as ServiceHistoryRow;
                    return (
                        <div className="space-y-1">
                            <div className="font-medium text-gray-900">{record.customerName || <FiEdit3 title="แก้ไขข้อมูลลูกค้า" className="w-5 h-5 inline cursor-pointer text-blue-600 hover:text-blue-800" onClick={() => alert('แก้ไขข้อมูลลูกค้า', record.id)} />}</div>
                            <div className="text-xs text-gray-500">{record.customerPhone || '-'}</div>
                        </div>
                    );
                }
            },
            {
                id: 'licensePlate',
                label: 'ข้อมูลรถ',
                align: 'left',
                nowrap: true,
                renderCell: (_value, row) => {
                    const record = row as ServiceHistoryRow;
                    return (
                        <div className="space-y-1">
                            <div className="font-medium text-gray-900">{record.licensePlate || '-'}</div>
                            <div className="text-xs text-gray-500">
                                {record.carTypeName || '-'} / {record.brand || '-'} / {record.model || '-'}
                            </div>
                        </div>
                    );
                }
            },
            {
                id: 'repairDetails',
                label: 'ข้อมูลการสั่งซ่อม',
                align: 'left',
                nowrap: true,
                renderCell: (value) => <div className="text-sm text-gray-700 whitespace-pre-line">{value || '-'}</div>
            },
            {
                id: 'totalAmount',
                label: 'จำนวนเงินรวม(บาท)',
                align: 'right',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                    <span className="font-semibold text-gray-900">{formatCurrency(Number(value))}</span>
                )
            },
            {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                nowrap: true,
                renderCell: (value) => {
                    const config = statusDisplayMap[value as ServiceStatus] ?? {
                        label: String(value),
                        className: 'bg-gray-100 text-gray-600'
                    };
                    return (
                        <>
                            <span className={`px-2 py-1 rounded-full block  text-xs font-semibold whitespace-nowrap ${config.className}`}>
                                {config.label}
                            </span>
                            <div className="text-cyan-500">
                                {value === 'receive' && (
                                    <>
                                        <input type="checkbox" className="mr-1 mt-0.5" /><span className="text-xs">อนุมัติส่งซ่อม</span>
                                    </>
                                )}
                            </div>
                        </>
                    );
                }
            },
            {
                id: 'issuer',
                label: 'ผู้ออกใบรับรถ',
                align: 'left',
                nowrap: true,
                renderCell: (value) => <span className="text-sm text-gray-800">{value || '-'}</span>
            },
            {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                width: '130px',
                renderCell: (_value, row) => {
                    const record = row as ServiceHistoryRow;
                    const status = record.status;

                    return (
                        <TableActions
                            id={row.id}
                            onEdit={status === 'draft' ? handleEditHistory : undefined}
                            onPrint={() => alert(`เดี๋ยวใส่ฟังก์ชั่นให้ \nPrint clicked for ID: ${row.id}`)}
                            onCancel={status === 'receive' || status === 'draft' ? handleCancelHistory : undefined}
                        />
                    );
                }
            }
        ],
        [formatCurrency, formatDateDisplay, handleCancelHistory, handleEditHistory, statusDisplayMap]
    );

    return (
        <>
            <div>
                <PageBreadCrumb
                    pageTitle="ศูนย์บริการลูกค้า"
                    pageName={['ศูนย์บริการลูกค้า', 'ประวัติการเข้ารับบริการ']}
                    paths={['', '']}
                />
            </div>
            <div className="mt-6">
                <div className="bg-gray-100 border border-gray-200 p-4 rounded-lg">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div className="lg:col-span-6">
                            <Label className="block text-sm font-medium mb-0">คำค้น</Label>
                            <input
                                type="text"
                                value={keyword}
                                onChange={(event) => setKeyword(event.target.value)}
                                placeholder="ระบุเลขใบรับรถ, ทะเบียนรถ หรือ ชื่อลูกค้า"
                                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                            />
                        </div>

                        <div className="lg:col-span-6">
                            <Label className="block text-sm font-medium mb-0">ประเภทรถ</Label>
                            <Select2
                                value={carType}
                                onChange={(value) => setCarType(value)}
                                fetchOptions={fetchCarTypeOptions}
                                isSearchable
                                placeholder="เลือกประเภทรถ"
                                className="!h-11 bg-white !border-0"
                            />
                        </div>

                        <div className="lg:col-span-4">
                            <Label className="block text-sm font-medium mb-2">วันที่เข้ารับบริการ (เริ่มต้น)</Label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(event) => setStartDate(event.target.value)}
                                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                                max={endDate || undefined}
                            />
                        </div>

                        <div className="lg:col-span-4">
                            <Label className="block text-sm font-medium mb-2">วันที่เข้ารับบริการ (สิ้นสุด)</Label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(event) => setEndDate(event.target.value)}
                                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                                min={startDate || undefined}
                            />
                        </div>
                        <div className="lg:col-span-4 flex flex-wrap gap-3 justify-end items-end">
                            <Button
                                variant="outline"
                                size="sm"
                                className="primary-root text-white h-11 px-6"
                                onClick={handleSearch}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth={1.5}
                                    stroke="currentColor"
                                    className="w-5 h-5"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                                    />
                                </svg>

                                ค้นหา
                            </Button>
                            <Button
                                size="sm"
                                className="bg-orange-500 text-white hover:bg-orange-600 h-11 px-6"
                                onClick={handleReset}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="w-5 h-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                </svg>

                                ล้างค่า
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex justify-end mt-4">

                <div className="w-3/12 gap-6 md:grid-cols-2 flex justify-end -mb-4">

                    <button
                        onClick={() => router.push('/CustomerService/vehicle-receipt/form')}
                        className="inline-flex items-center justify-between w-full px-5 py-2 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
                    >
                        <div className="block">
                            <div className="w-full text-[11px] text-gray-400">คลิกเพื่อทำรายการ</div>
                            <div className="w-full text-base">เพิ่มข้อมูลใบรับรถ</div>
                        </div>
                        <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                        </svg>
                    </button>
                </div>
            </div>
            <div className="mt-6">
                <div className="bg-white border border-gray-200 p-4 rounded-lg shadow-sm">
                    <DataTable
                        id="cs-history-table"
                        className="text-sm"
                        columns={columns}
                        data={tableData}
                        hasPagination
                        initialPageSize={10}
                        stateSave
                    />
                </div>
            </div>
        </>
    );
}