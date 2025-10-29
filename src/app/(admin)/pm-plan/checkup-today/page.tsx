'use client';
import * as React from "react";
import { useState } from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from "@/components/ui/button/Button";
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface CheckupTask {
    id: number;
    type: string;
    date: string;
    checksheetName: string;
    equipmentName: string;
    companyName: string;
    qrCode: string;
    barcode: string;
    department: string;
    workOrderNo: string;
    location: string;
    status: 'pending' | 'completed';
}

interface InspectionItem {
    id: number;
    name: string;
    status: 'pass' | 'fail' | null;
    standard: string;
    method: string;
    abnormalAction: string;
}

export default function PMCheckupToday() {
    // View mode state
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<CheckupTask | null>(null);

    // Mock data for today's tasks
    const [tasks] = useState<CheckupTask[]>([
        {
            id: 1,
            type: 'PM',
            date: dayjs().format('DD ต.ค. BBBB'),
            checksheetName: 'FM-MT-04 Rev.01 โรงโม่ 1 (รายวัน)',
            equipmentName: 'อุปกรณ์ : 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
            companyName: 'รอมอบหมาย',
            qrCode: 'MT630600070',
            barcode: '0002030928',
            department: '-',
            workOrderNo: 'PM_29/10/2025_0008',
            location: 'โรงโม่ 1',
            status: 'completed'
        },
        {
            id: 2,
            type: 'PM',
            date: dayjs().format('DD ต.ค. BBBB'),
            checksheetName: 'FM-MT-04 Rev.01 Motor (ทุก 7 วัน)',
            equipmentName: 'อุปกรณ์ : 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
            companyName: 'นาย สมชาย สมสิงห์',
            qrCode: 'MT630600071',
            barcode: '0002030929',
            department: 'แผนกซ่อมบำรุง',
            workOrderNo: 'PM_29/10/2025_0009',
            location: 'โรงโม่ 2',
            status: 'pending'
        },
        {
            id: 3,
            type: 'PM',
            date: dayjs().format('DD ต.ค. BBBB'),
            checksheetName: 'PM เครื่องจักรโซ่ลำเลียง (ทุก 2 เดือน)',
            equipmentName: 'อุปกรณ์ : MT 3GrizzlyfeederWVF4F*16F45คิว30HP970RPM',
            companyName: 'นาย สมชาย สมสิงห์',
            qrCode: 'MT630600072',
            barcode: '0002030930',
            department: 'แผนกผลิต',
            workOrderNo: 'PM_29/10/2025_0010',
            location: 'โรงโม่ 3',
            status: 'pending'
        }
    ]);

    const handleCardClick = (taskId: number) => {
        console.log('Card clicked:', taskId);
        // TODO: Navigate to task details or start checkup
    };

    const handleStartRecording = (task: CheckupTask) => {
        setSelectedTask(task);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedTask(null);
    };

    // Mock inspection items with additional info
    const [inspectionItems, setInspectionItems] = useState<InspectionItem[]>([
        {
            id: 1,
            name: 'สายพานลำเลียง',
            status: 'pass',
            standard: 'สายพานต้องไม่มีรอยฉีกขาด ไม่หลวม',
            method: 'ตรวจสอบด้วยสายตา ใช้มือทดสอบความตึง',
            abnormalAction: 'แจ้งช่างซ่อมทันที หยุดการใช้งาน'
        },
        {
            id: 2,
            name: 'เรือ',
            status: 'fail',
            standard: 'ต้องไม่มีรอยร่วงรั่ว ไม่มีสนิม',
            method: 'ตรวจสอบด้วยสายตาและเครื่องมือวัด',
            abnormalAction: 'ทำความสะอาดและทาสีกันสนิม'
        },
        {
            id: 3,
            name: 'มอเตอร์',
            status: null,
            standard: 'ไม่มีเสียงผิดปกติ อุณหภูมิไม่เกิน 80°C',
            method: 'ฟังเสียง วัดอุณหภูมิด้วย Thermometer',
            abnormalAction: 'หยุดเครื่อง ตรวจสอบสาเหตุ แจ้งช่างทันที'
        },
        {
            id: 4,
            name: 'มูเล่ย์หัวคอนเวย์',
            status: null,
            standard: 'หมุนได้อย่างราบรื่น ไม่มีเสียงดัง',
            method: 'ตรวจสอบการหมุน ทดสอบการทำงาน',
            abnormalAction: 'ตรวจสอบและหล่อลื่นตามกำหนด'
        },
    ]);

    const [expandedItems, setExpandedItems] = useState<number[]>([]);

    const toggleItemStatus = (itemId: number, newStatus: 'pass' | 'fail') => {
        setInspectionItems(items =>
            items.map(item =>
                item.id === itemId
                    ? { ...item, status: item.status === newStatus ? null : newStatus }
                    : item
            )
        );
    };

    const toggleItemInfo = (itemId: number) => {
        setExpandedItems(prev =>
            prev.includes(itemId)
                ? prev.filter(id => id !== itemId)
                : [...prev, itemId]
        );
    };

    return (
        <div>
            <PageBreadCrumb
                pageTitle="งานตรวจเช็กวันนี้"
                pageName={[
                    "วางแผนการบำรุงรักษา",
                    "งานตรวจเช็กวันนี้"
                ]}
                paths={[
                    '',
                    '/pm-plan',
                    '/pm-plan/checkup-today'
                ]}
            />

            {/* View Toggle Buttons */}
            <div className="flex justify-end gap-2 mt-6 mb-4">
                <button
                    onClick={() => setViewMode('grid')}
                    className={`px-4 py-2 rounded-lg transition-colors ${viewMode === 'grid'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                        }`}
                    title="แสดงแบบ Grid"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                </button>
                <button
                    onClick={() => setViewMode('list')}
                    className={`px-4 py-2 rounded-lg transition-colors ${viewMode === 'list'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                        }`}
                    title="แสดงแบบ List"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
            </div>

            {/* Grid View */}
            {viewMode === 'grid' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {tasks.map((task) => (
                        <div
                            key={task.id}
                            onClick={() => handleCardClick(task.id)}
                            className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
                        >
                            <div className="p-6">
                                {/* Header with badges */}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        {/* PM Badge */}
                                        <span className="bg-orange-500 text-white px-4 py-2 rounded-full font-semibold text-sm">
                                            {task.type}
                                        </span>
                                        {/* Date Badge */}
                                        <span className="border-2 border-gray-300 dark:border-gray-600 px-4 py-2 rounded-full font-medium text-sm text-gray-700 dark:text-gray-300">
                                            {task.date}
                                        </span>
                                    </div>
                                    {/* Status Badge */}
                                    {task.status === 'completed' && (
                                        <span className="bg-blue-600 text-white px-4 py-2 rounded-full font-semibold text-sm">
                                            มอบหมายงาน
                                        </span>
                                    )}
                                </div>

                                {/* Checksheet Name */}
                                <h3 className="text-md font-bold text-blue-600 dark:text-blue-400 mb-4">
                                    {task.checksheetName}
                                </h3>

                                {/* Equipment Name */}
                                <p className="text-gray-800 dark:text-gray-200 font-medium mb-4 text-md">
                                    {task.equipmentName}
                                </p>

                                {/* Details */}
                                <div className="space-y-2 text-sm">
                                    <div className="flex">
                                        <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">เลขที่ใบงาน PM</span>
                                        <span className="text-gray-800 dark:text-gray-200">: {task.workOrderNo}</span>
                                    </div>
                                    <div className="flex">
                                        <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">ผู้รับผิดชอบ</span>
                                        <span className="text-gray-800 dark:text-gray-200">: {task.companyName}</span>
                                    </div>
                                    <div className="flex">
                                        <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">เลขที่อุปกรณ์</span>
                                        <span className="text-gray-800 dark:text-gray-200">: {task.qrCode}</span>
                                    </div>

                                    <div className="flex">
                                        <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">แผนก</span>
                                        <span className="text-gray-800 dark:text-gray-200">: {task.department}</span>
                                    </div>

                                </div>

                                {/* Location */}
                                <div className="flex items-center gap-2 mt-4 text-sm text-gray-700 dark:text-gray-300">
                                    <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                    </svg>
                                    <span>{task.location}</span>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-2 mt-4 justify-end" onClick={(e) => e.stopPropagation()}>

                                    <Button
                                        variant="outline"
                                        onClick={() => window.open(`/pm-plan/checkup-history/view/${task.id}`, '_blank')}
                                        className="flex items-center gap-2 !py-1 !px-3 !text-xs !rounded-sm"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                        </svg>
                                        พิมพ์
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => handleStartRecording(task)}
                                        className="flex items-center gap-2 !py-1 !px-3 !text-xs !rounded-sm"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                        </svg>
                                        เริ่มบันทึก
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
                <div className="space-y-4">
                    {tasks.map((task) => (
                        <div
                            key={task.id}
                            onClick={() => handleCardClick(task.id)}
                            className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
                        >
                            <div className="p-6">
                                <div className="flex flex-col md:flex-row md:items-center gap-4">
                                    {/* Left Section - Badges and Title */}
                                    <div className="flex-1">
                                        {/* Header with badges */}
                                        <div className="flex items-center gap-3 mb-3">
                                            {/* PM Badge */}
                                            <span className="bg-orange-500 text-white px-4 py-2 rounded-full font-semibold text-sm">
                                                {task.type}
                                            </span>
                                            {/* Date Badge */}
                                            <span className="border-2 border-gray-300 dark:border-gray-600 px-4 py-2 rounded-full font-medium text-sm text-gray-700 dark:text-gray-300">
                                                {task.date}
                                            </span>
                                            {/* Status Badge */}
                                            {task.status === 'completed' && (
                                                <span className="bg-blue-600 text-white px-4 py-2 rounded-full font-semibold text-sm">
                                                    มอบหมายงาน
                                                </span>
                                            )}
                                        </div>

                                        {/* Checksheet Name */}
                                        <h3 className="text-md font-bold text-blue-600 dark:text-blue-400 mb-2">
                                            {task.checksheetName}
                                        </h3>

                                        {/* Equipment Name */}
                                        <p className="text-gray-800 dark:text-gray-200 font-medium mb-3 text-md">
                                            {task.equipmentName}
                                        </p>

                                        {/* Location */}
                                        <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                            <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                            </svg>
                                            <span>{task.location}</span>
                                        </div>
                                    </div>

                                    {/* Right Section - Details */}
                                    <div className="md:w-96 space-y-2 text-sm">
                                        <div className="flex">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">เลขที่ใบงาน PM</span>
                                            <span className="text-gray-800 dark:text-gray-200">: {task.workOrderNo}</span>
                                        </div>
                                        <div className="flex">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">ผู้รับผิดชอบ</span>
                                            <span className="text-gray-800 dark:text-gray-200">: {task.companyName}</span>
                                        </div>
                                        <div className="flex">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">เลขที่อุปกรณ์</span>
                                            <span className="text-gray-800 dark:text-gray-200">: {task.qrCode}</span>
                                        </div>

                                        <div className="flex">
                                            <span className="text-gray-600 dark:text-gray-400 min-w-[120px]">แผนก</span>
                                            <span className="text-gray-800 dark:text-gray-200">: {task.department}</span>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex gap-2 mt-4" onClick={(e) => e.stopPropagation()}>
                                            <Button
                                                variant="primary"
                                                onClick={() => handleStartRecording(task)}
                                                className="primary-root text-white flex items-center gap-2 text-sm"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                                </svg>
                                                เริ่มบันทึก
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => window.open(`/pm-plan/checkup-history/view/${task.id}`, '_blank')}
                                                className="flex items-center gap-2 text-sm"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                                </svg>
                                                พิมพ์
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => console.log('View details:', task.id)}
                                                className="flex items-center gap-2 text-sm"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                </svg>
                                                ดูรายละเอียด
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Empty state */}
            {tasks.length === 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 mt-6">
                    <p className="text-gray-500 dark:text-gray-400 text-center">
                        ไม่มีงานตรวจเช็คสำหรับวันนี้
                    </p>
                </div>
            )}

            {/* Recording Modal */}
            {isModalOpen && selectedTask && (
                <div className="fixed inset-0 z-[1060] flex items-start justify-center bg-black bg-opacity-50 overflow-y-auto p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl mt-8 mb-8">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-start mb-4">
                                <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                    {selectedTask.date}
                                </h2>
                                <button
                                    onClick={handleCloseModal}
                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400 mb-3">
                                {selectedTask.checksheetName}
                            </h3>

                            <div className="text-sm space-y-1 text-gray-700 dark:text-gray-300">
                                <p>{selectedTask.equipmentName}</p>
                                <p>QRCode : {selectedTask.qrCode}</p>
                                <p>Barcode : {selectedTask.barcode}</p>
                                <p>เลขที่ใบงาน PM : {selectedTask.workOrderNo}</p>
                            </div>
                        </div>

                        {/* Modal Body - Inspection Items */}
                        <div className="p-6">
                            <div className="space-y-4">
                                {inspectionItems.map((item: InspectionItem) => (
                                    <div key={item.id}>
                                        <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                                            <div className="flex-1">
                                                <h4 className="font-medium text-gray-900 dark:text-gray-100">
                                                    {item.name}
                                                </h4>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => toggleItemStatus(item.id, 'pass')}
                                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${item.status === 'pass'
                                                            ? 'bg-green-500 text-white'
                                                            : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                                        }`}
                                                >
                                                    ผ่าน
                                                </button>
                                                <button
                                                    onClick={() => toggleItemStatus(item.id, 'fail')}
                                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${item.status === 'fail'
                                                            ? 'bg-red-500 text-white'
                                                            : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                                        }`}
                                                >
                                                    ไม่ผ่าน
                                                </button>
                                                <button
                                                    onClick={() => toggleItemInfo(item.id)}
                                                    className="px-4 py-2 border-2 border-blue-500 text-blue-500 rounded-lg text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900"
                                                >
                                                    info
                                                </button>
                                                <button
                                                    onClick={() => toggleItemInfo(item.id)}
                                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                                >
                                                    <svg
                                                        className={`w-5 h-5 transition-transform ${expandedItems.includes(item.id) ? 'rotate-90' : ''}`}
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Expandable Info Section */}
                                        {expandedItems.includes(item.id) && (
                                            <div className="mt-2 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                                                <div className="space-y-3 text-sm">
                                                    <div>
                                                        <h5 className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                                            มาตรฐานการตรวจสอบ:
                                                        </h5>
                                                        <p className="text-gray-600 dark:text-gray-400">
                                                            {item.standard}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <h5 className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                                            วิธีการตรวจสอบและอุปกรณ์ที่ใช้:
                                                        </h5>
                                                        <p className="text-gray-600 dark:text-gray-400">
                                                            {item.method}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <h5 className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                                            ข้อปฏิบัติเมื่อผิดปกติ:
                                                        </h5>
                                                        <p className="text-gray-600 dark:text-gray-400">
                                                            {item.abnormalAction}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={handleCloseModal}
                            >
                                ปิด
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleCloseModal}
                                className="primary-root text-white"
                            >
                                บันทึก
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
