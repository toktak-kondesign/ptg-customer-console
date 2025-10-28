'use client';
import * as React from "react";
import { useState } from "react";
import Image from "next/image";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import DataTable, { Column, RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';

interface CheckSheetData {
    id: number;
    name: string;
    itemCount: number;
    useSpareParts: boolean;
    createdDate: string;
    createdBy: string;
}

interface InspectionItem {
    id: string;
    point: string;
    standard: string;
    method: string;
    abnormalAction: string;
    priority: string;
    inspectionType: string;
    photo: File | null;
    photoRequired: string;
    measurementRequired: string;
}

interface SparePart {
    id: string;
    name: string;
    quantity: number;
}

interface CheckSheetFormData {
    name: string;
    revisionNo: string;
    inspectionImage: File | null;
    inspectionItems: InspectionItem[];
    spareParts: SparePart[];
    estimatedTime: {
        hours: string;
        minutes: string;
    };
}

export default function PMPCheckSheetPage() {
    // State for active tab
    const [activeTab, setActiveTab] = useState<'checksheet' | 'pmplan'>('checksheet');

    // State for modal
    const [showModal, setShowModal] = useState(false);

    // State for view details modal
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedCheckSheet, setSelectedCheckSheet] = useState<CheckSheetData | null>(null);

    // State for image previews
    const [inspectionImagePreview, setInspectionImagePreview] = useState<string | null>(null);

    // State for form data
    const [formData, setFormData] = useState<CheckSheetFormData>({
        name: '',
        revisionNo: '',
        inspectionImage: null,
        inspectionItems: [{
            id: '1',
            point: '',
            standard: '',
            method: '',
            abnormalAction: '',
            priority: '',
            inspectionType: '',
            photo: null,
            photoRequired: 'บังคับ',
            measurementRequired: 'บังคับ'
        }],
        spareParts: [{
            id: '1',
            name: '',
            quantity: 0
        }],
        estimatedTime: {
            hours: '0',
            minutes: '0'
        }
    });

    // Sample data for checksheet list
    const [checkSheets, setCheckSheets] = useState<CheckSheetData[]>([
        {
            id: 1,
            name: "เช็คชีทรถยนต์ประจำเดือน",
            itemCount: 15,
            useSpareParts: true,
            createdDate: "2024-01-15",
            createdBy: "สมชาย ใจดี"
        },
        {
            id: 2,
            name: "เช็คชีทเครื่องจักรโรงงาน",
            itemCount: 20,
            useSpareParts: false,
            createdDate: "2024-01-10",
            createdBy: "สมหญิง ดีมาก"
        },
        {
            id: 3,
            name: "เช็คชีทระบบไฟฟ้า",
            itemCount: 12,
            useSpareParts: true,
            createdDate: "2024-01-05",
            createdBy: "สมศักดิ์ เก่งการ"
        }
    ]);

    // Define columns for DataTable
    const columns: Column[] = [
        {
            id: 'index',
            label: 'ลำดับ',
            align: 'center',
            width: '80px',
            renderCell: (value, row) => {
                const index = checkSheets.findIndex(item => item.id === row.id);
                return index + 1;
            }
        },
        {
            id: 'name',
            label: 'ชื่อเช็คชีท',
            align: 'left',
            sortable: true
        },
        {
            id: 'itemCount',
            label: 'จำนวนรายการ',
            align: 'center',
            width: '150px',
            sortable: true,
            renderCell: (value, row) => {
                const checksheet = checkSheets.find(item => item.id === row.id);
                return (
                    <button
                        onClick={() => checksheet && handleViewDetails(checksheet)}
                        className="text-blue-600 hover:text-blue-700 underline font-medium"
                    >
                        {value}
                    </button>
                );
            }
        },
        {
            id: 'useSpareParts',
            label: 'ใช้อะไหล่หรือไม่',
            align: 'center',
            width: '150px',
            renderCell: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs ${value ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                    {value ? 'ใช้อะไหล่' : 'ไม่ใช้อะไหล่'}
                </span>
            )
        },
        {
            id: 'createdDate',
            label: 'วันที่บันทึก',
            align: 'center',
            width: '180px',
            sortable: true,
            renderCell: (value) => {
                const date = new Date(value as string);
                return `${date.toLocaleDateString('th-TH')} ${date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
            }
        },
        {
            id: 'createdBy',
            label: 'ผู้บันทึก',
            align: 'center',
            width: '150px'
        },
        {
            id: 'actions',
            label: 'ดำเนินการ',
            align: 'center',
            width: '150px',
            renderCell: (value, row) => (
                <TableActions
                    id={row.id}
                    onEdit={(id) => handleEdit(id)}
                    onDelete={(id) => handleDelete(id)}
                    onView={(id) => handleView(id)}
                    onCopCheckSheet={() => alert(`คัดลอกรายการ ID: ${row.id}`)}
                />
            )
        }
    ];

    // Convert data for DataTable
    const tableData: RowData[] = checkSheets.map(sheet => ({
        id: sheet.id,
        name: sheet.name,
        itemCount: sheet.itemCount,
        useSpareParts: sheet.useSpareParts,
        createdDate: sheet.createdDate,
        createdBy: sheet.createdBy,
        actions: ''
    }));

    // Handler functions
    const handleEdit = (id: string | number) => {
        console.log('Edit checksheet:', id);
        // TODO: Implement edit functionality
    };

    const handleDelete = (id: string | number) => {
        if (confirm('คุณต้องการลบเช็คชีทนี้หรือไม่?')) {
            setCheckSheets(prev => prev.filter(item => item.id !== id));
        }
    };

    const handleView = (id: string | number) => {
        console.log('View checksheet:', id);
        // TODO: Implement view functionality
    };

    const handleViewDetails = (checksheet: CheckSheetData) => {
        setSelectedCheckSheet(checksheet);
        setShowDetailsModal(true);
    };

    const handleAddChecksheet = () => {
        setShowModal(true);
    };

    // Handle inspection image upload with preview
    const handleInspectionImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData(prev => ({ ...prev, inspectionImage: file }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setInspectionImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Remove inspection image
    const removeInspectionImage = () => {
        setFormData(prev => ({ ...prev, inspectionImage: null }));
        setInspectionImagePreview(null);
    };

    // Handle inspection item photo with preview
    const handleInspectionItemPhotoChange = (itemId: string, file: File | null) => {
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                updateInspectionItem(itemId, 'photo', file);
            };
            reader.readAsDataURL(file);
            updateInspectionItem(itemId, 'photo', file);
        }
    };

    // Remove inspection item photo
    const removeInspectionItemPhoto = (itemId: string) => {
        updateInspectionItem(itemId, 'photo', null);
    };

    // Functions for managing inspection items
    const addInspectionItem = () => {
        const newItem: InspectionItem = {
            id: Date.now().toString(),
            point: '',
            standard: '',
            method: '',
            abnormalAction: '',
            priority: '',
            inspectionType: '',
            photo: null,
            photoRequired: 'บังคับ',
            measurementRequired: 'บังคับ'
        };
        setFormData(prev => ({
            ...prev,
            inspectionItems: [...prev.inspectionItems, newItem]
        }));
    };

    const removeInspectionItem = (id: string) => {
        setFormData(prev => ({
            ...prev,
            inspectionItems: prev.inspectionItems.filter(item => item.id !== id)
        }));
    };

    const updateInspectionItem = (id: string, field: keyof InspectionItem, value: any) => {
        setFormData(prev => ({
            ...prev,
            inspectionItems: prev.inspectionItems.map(item =>
                item.id === id ? { ...item, [field]: value } : item
            )
        }));
    };

    // Functions for managing spare parts
    const addSparePart = () => {
        const newPart: SparePart = {
            id: Date.now().toString(),
            name: '',
            quantity: 0
        };
        setFormData(prev => ({
            ...prev,
            spareParts: [...prev.spareParts, newPart]
        }));
    };

    const removeSparePart = (id: string) => {
        setFormData(prev => ({
            ...prev,
            spareParts: prev.spareParts.filter(part => part.id !== id)
        }));
    };

    const updateSparePart = (id: string, field: keyof SparePart, value: any) => {
        setFormData(prev => ({
            ...prev,
            spareParts: prev.spareParts.map(part =>
                part.id === id ? { ...part, [field]: value } : part
            )
        }));
    };

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Form Data:', formData);
        // TODO: Send data to API
        setShowModal(false);
        // Reset form and cleanup preview
        setInspectionImagePreview(null);
        setFormData({
            name: '',
            revisionNo: '',
            inspectionImage: null,
            inspectionItems: [{
                id: '1',
                point: '',
                standard: '',
                method: '',
                abnormalAction: '',
                priority: '',
                inspectionType: '',
                photo: null,
                photoRequired: 'บังคับ',
                measurementRequired: 'บังคับ'
            }],
            spareParts: [{
                id: '1',
                name: '',
                quantity: 0
            }],
            estimatedTime: {
                hours: '0',
                minutes: '0'
            }
        });
    };

    // Handle modal close
    const handleModalClose = () => {
        setShowModal(false);
        setInspectionImagePreview(null);
    };

    return (
        <div>
            <PageBreadCrumb
                pageTitle="สร้างเช็คชีท/สร้างแผน PM"
                pageName={[
                    "วางแผนการบำรุงรักษา",
                    "สร้างเช็คชีท/สร้างแผน PM"
                ]}
                paths={[
                    '',
                    '/pm-plan',
                    '/pm-plan/checksheet-form'
                ]}
            />

            {/* Tab Navigation */}
            <div className="flex items-center gap-0.5 rounded-lg bg-orange-50 border border-orange-100 p-0.5 dark:bg-gray-900 mb-6">
                <button
                    onClick={() => setActiveTab('checksheet')}
                    className={`px-4 py-2 font-medium w-full rounded-md text-lg hover:text-gray-900 dark:hover:text-white transition-all ${activeTab === 'checksheet'
                        ? 'shadow-theme-xs text-gray-900 dark:text-white bg-cyan-500 text-white dark:bg-gray-800'
                        : 'text-gray-500 dark:text-gray-400'
                        }`}
                >
                    สร้างเช็คชีท
                </button>
                <button
                    onClick={() => setActiveTab('pmplan')}
                    className={`px-4 py-2 font-medium w-full rounded-md text-lg hover:text-gray-900 dark:hover:text-white transition-all ${activeTab === 'pmplan'
                        ? 'shadow-theme-xs text-gray-900 dark:text-white bg-white dark:bg-gray-800'
                        : 'text-gray-500 dark:text-gray-400'
                        }`}
                >
                    สร้างแผน PM
                </button>
            </div>

            {/* Tab Content */}
            {activeTab === 'checksheet' ? (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                            รายการเช็คชีท
                        </h2>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleAddChecksheet}
                            startIcon={
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                </svg>
                            }
                        >
                            <Image src="/images/pm-plan/survey-rating.svg" alt="Survey Rating" width={24} height={24} />
                            เพิ่มรายการเช็คชีท
                        </Button>
                    </div>

                    <DataTable
                        columns={columns}
                        data={tableData}
                        hasPagination={true}
                        initialPageSize={10}
                        isLoading={false}
                        emptyMessage="ไม่พบข้อมูลเช็คชีท"
                    />
                </div>
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-sm">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        สร้างแผน PM
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400">
                        ส่วนนี้อยู่ระหว่างการพัฒนา
                    </p>
                </div>
            )}

            {/* Full Screen Modal for Adding Checksheet */}
            {showModal && (
                <div className="fixed inset-0 z-[999999] flex items-start justify-center bg-gray-900/50 backdrop-blur-sm overflow-y-auto">
                    <div className="w-full max-w-[98%] min-h-screen bg-white dark:bg-gray-800 p-6 m-4">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between mb-6 border-b pb-4">
                            <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">
                                เพิ่มเช็คชีทใหม่
                            </h3>
                            <button
                                type="button"
                                onClick={handleModalClose}
                                className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Row 1: Name and Revision No */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                        ชื่อเช็คชีท <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        value={formData.name}
                                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                        required
                                        placeholder="ระบุชื่อเช็คชีท"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                        Revision No. <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        value={formData.revisionNo}
                                        onChange={(e) => setFormData(prev => ({ ...prev, revisionNo: e.target.value }))}
                                        required
                                        placeholder="ระบุ Revision No."
                                    />
                                </div>
                            </div>

                            {/* Row 2: Inspection Image */}
                            <div>
                                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                    ภาพจุดตรวจสอบ
                                </label>
                                {inspectionImagePreview ? (
                                    <div className="flex items-start gap-4">
                                        <div className="relative">
                                            <Image
                                                src={inspectionImagePreview}
                                                alt="Preview"
                                                width={200}
                                                height={200}
                                                className="rounded-lg border border-gray-300 object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={removeInspectionImage}
                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm text-gray-600 dark:text-gray-400">{formData.inspectionImage?.name}</p>
                                            <button
                                                type="button"
                                                onClick={removeInspectionImage}
                                                className="text-sm text-red-600 hover:text-red-700 mt-2"
                                            >
                                                เปลี่ยนรูปภาพ
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            onChange={handleInspectionImageChange}
                                        />
                                        <p className="text-xs text-gray-500 mt-1">รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, GIF)</p>
                                    </>
                                )}
                            </div>

                            {/* Row 3: Inspection Items */}
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="block text-base font-semibold text-gray-900 dark:text-white">
                                        รายการตรวจสอบ <span className="text-red-500">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addInspectionItem}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        เพิ่มรายการตรวจสอบ
                                    </button>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse min-w-[1800px]">
                                        <thead>
                                            <tr className="bg-gray-100 dark:bg-gray-700">
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-12">ลำดับ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">จุดที่ต้องการตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">มาตรฐานการตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">วิธีการตรวจสอบและเครื่องมือ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[180px]">ข้อปฏิบัติเมื่อผิดปกติ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-24">ลำดับความสำคัญ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-32">ประเภทจุดตรวจสอบ</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">รูปถ่าย</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-40">บังคับถ่ายรูป</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-32">บังคับระบุวัด</th>
                                                <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 w-20">ดำเนินการ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {formData.inspectionItems.map((item, index) => (
                                                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center text-sm text-gray-900 dark:text-white">
                                                        {index + 1}
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.point}
                                                            onChange={(e) => updateInspectionItem(item.id, 'point', e.target.value)}
                                                            placeholder="ระบุจุดที่ต้องการตรวจสอบ"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.standard}
                                                            onChange={(e) => updateInspectionItem(item.id, 'standard', e.target.value)}
                                                            placeholder="ระบุมาตรฐาน"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.method}
                                                            onChange={(e) => updateInspectionItem(item.id, 'method', e.target.value)}
                                                            placeholder="ระบุวิธีการและเครื่องมือ"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.abnormalAction}
                                                            onChange={(e) => updateInspectionItem(item.id, 'abnormalAction', e.target.value)}
                                                            placeholder="ระบุข้อปฏิบัติ"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <input
                                                            type="text"
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.priority}
                                                            onChange={(e) => updateInspectionItem(item.id, 'priority', e.target.value)}
                                                            placeholder="เช่น 1, 2, 3"
                                                        />
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <select
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.inspectionType}
                                                            onChange={(e) => updateInspectionItem(item.id, 'inspectionType', e.target.value)}
                                                        >
                                                            <option value="">เลือก</option>
                                                            <option value="pass">Pass</option>
                                                            <option value="not_pass">Not Pass</option>
                                                        </select>
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        {item.photo ? (
                                                            <div className="flex items-center gap-2">
                                                                <div className="relative flex-shrink-0">
                                                                    <Image
                                                                        src={URL.createObjectURL(item.photo)}
                                                                        alt="Photo preview"
                                                                        width={60}
                                                                        height={60}
                                                                        className="rounded border border-gray-300 object-cover"
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeInspectionItemPhoto(item.id)}
                                                                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                                                                    >
                                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                        </svg>
                                                                    </button>
                                                                </div>
                                                                <span className="text-xs text-gray-600 dark:text-gray-400 truncate">{item.photo.name}</span>
                                                            </div>
                                                        ) : (
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                                onChange={(e) => handleInspectionItemPhotoChange(item.id, e.target.files?.[0] || null)}
                                                            />
                                                        )}
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                                                        <select
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.photoRequired}
                                                            onChange={(e) => updateInspectionItem(item.id, 'photoRequired', e.target.value)}
                                                        >
                                                            <option value="บังคับ">บังคับ</option>
                                                            <option value="บังคับเฉพาะกรณีไม่ผ่าน">บังคับเฉพาะกรณีไม่ผ่าน</option>
                                                            <option value="ไม่บังคับ">ไม่บังคับ</option>
                                                        </select>
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 w-[75px]">
                                                        <select
                                                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                            value={item.measurementRequired}
                                                            onChange={(e) => updateInspectionItem(item.id, 'measurementRequired', e.target.value)}
                                                        >
                                                            <option value="บังคับ">บังคับ</option>
                                                            <option value="ไม่บังคับ">ไม่บังคับ</option>
                                                        </select>
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center">
                                                        {formData.inspectionItems.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => removeInspectionItem(item.id)}
                                                                className="text-red-600 hover:text-red-700 p-1"
                                                                title="ลบรายการ"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Row 4: Spare Parts */}
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="block text-base font-semibold text-gray-900 dark:text-white">
                                        อะไหล่ที่ใช้
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addSparePart}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        เพิ่มอะไหล่
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {formData.spareParts.map((part) => (
                                        <div key={part.id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                                            <div className="flex-1">
                                                <label className="block text-xs font-medium mb-1 text-gray-700 dark:text-gray-300">อะไหล่ที่ใช้</label>
                                                <input
                                                    type="text"
                                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={part.name}
                                                    onChange={(e) => updateSparePart(part.id, 'name', e.target.value)}
                                                    placeholder="ระบุชื่ออะไหล่"
                                                />
                                            </div>
                                            <div className="w-40">
                                                <label className="block text-xs font-medium mb-1 text-gray-700 dark:text-gray-300">จำนวน</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                                    value={part.quantity}
                                                    onChange={(e) => updateSparePart(part.id, 'quantity', parseInt(e.target.value) || 0)}
                                                    placeholder="0"
                                                />
                                            </div>
                                            {formData.spareParts.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeSparePart(part.id)}
                                                    className="text-red-600 hover:text-red-700 mt-5"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Row 5: Estimated Time */}
                            <div>
                                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                                    เวลาที่คาดว่าจะทำเสร็จ (ชั่วโมง : นาที)
                                </label>
                                <div className="flex gap-3 items-center">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="ชั่วโมง"
                                            className="w-32 px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                            value={formData.estimatedTime.hours}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                estimatedTime: { ...prev.estimatedTime, hours: e.target.value }
                                            }))}
                                        />
                                        <span className="text-gray-600 dark:text-gray-400">ชั่วโมง</span>
                                    </div>
                                    <span className="text-gray-600 dark:text-gray-400 font-bold">:</span>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            placeholder="นาที"
                                            className="w-32 px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                            value={formData.estimatedTime.minutes}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                estimatedTime: { ...prev.estimatedTime, minutes: e.target.value }
                                            }))}
                                        />
                                        <span className="text-gray-600 dark:text-gray-400">นาที</span>
                                    </div>
                                </div>
                            </div>

                            {/* Form Actions */}
                            <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                                >
                                    บันทึกข้อมูล
                                </button>
                                <button
                                    type="button"
                                    onClick={handleModalClose}
                                    className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
                                >
                                    ยกเลิก
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Details Modal - View Checksheet Items */}
            {showDetailsModal && selectedCheckSheet && (
                <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-[95%] max-h-[90vh] bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden flex flex-col">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                                รายละเอียดเช็คชีท
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowDetailsModal(false)}
                                className="text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-y-auto px-6 py-4">
                            {/* Checksheet Info */}
                            <div className="mb-4">
                                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                    Example: {selectedCheckSheet.name}
                                </h4>
                                <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                                    <span>จำนวนรายการ: <strong className="text-gray-900 dark:text-white">{selectedCheckSheet.itemCount}</strong></span>
                                    <span>สร้างโดย: <strong className="text-gray-900 dark:text-white">{selectedCheckSheet.createdBy}</strong></span>
                                    <span>วันที่สร้าง: <strong className="text-gray-900 dark:text-white">{new Date(selectedCheckSheet.createdDate).toLocaleDateString('th-TH')}</strong></span>
                                </div>
                            </div>

                            {/* Inspection Items Table */}
                            <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="bg-gray-100 dark:bg-gray-700">
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[250px]">
                                                จุดที่ต้องการตรวจสอบ
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[200px]">
                                                มาตรฐานการตรวจสอบ
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[250px]">
                                                วิธีการตรวจสอบและเครื่องจักร/อุปกรณ์ที่ใช้
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-left min-w-[200px]">
                                                ข้อปฏิบัติเมื่อผิดปกติ
                                            </th>
                                            <th className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 text-center w-[150px]">
                                                บังคับถ่ายรูป
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* Mock Data - Replace with actual data from API */}
                                        {selectedCheckSheet.itemCount > 0 ? (
                                            Array.from({ length: Math.min(selectedCheckSheet.itemCount, 15) }, (_, index) => (
                                                <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                        ตรวจสภาพหน้าที่{index + 1} โดยรวม
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                        ไม่เสียหาย, รั่ว
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                        {index % 3 === 0 ? '[ดู,ฟัง]' : index % 3 === 1 ? 'ไฟนิ่ง,เสถียร ความยาวเหมาะสมตามมาตรฐาน' : 'ไม่มากกว่าหรือน้อยกว่ามาตรฐาน'}
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                        แจ้งผู้เกี่ยวข้อง/{index % 2 === 0 ? 'ปิดระบบหากรั่วมาก' : 'ปิดระบบหากเสียหายหนัก'}
                                                    </td>
                                                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-3 text-sm text-gray-900 dark:text-white text-center">
                                                        {index % 2 === 0 ? 'บังคับเฉพาะกรณีไม่ผ่าน' : 'บังคับ'}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="border border-gray-300 dark:border-gray-600 px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                                    ไม่มีรายการตรวจสอบ
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Additional Info */}
                            {selectedCheckSheet.useSpareParts && (
                                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <p className="text-sm text-blue-800 dark:text-blue-300">
                                        <span className="font-semibold">หมายเหตุ:</span> เช็คชีทนี้ใช้อะไหล่ในการบำรุงรักษา
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                            <button
                                type="button"
                                onClick={() => setShowDetailsModal(false)}
                                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium"
                            >
                                ปิด
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}