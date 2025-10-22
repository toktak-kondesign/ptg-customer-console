'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import { decryptId } from '@/utils/idEncryption';
import { FiPlus, FiX } from 'react-icons/fi';

interface WorkItem {
    id: string;
    categoryId: string;
    categoryName: string;
    detail: string;
    images: File[];
    progress: string;
}

export default function DailyWorkRecordFormPage() {
    const router = useRouter();
    const params = useParams();
    const recordId = params?.id ? decryptId(params.id as string) : null;

    const getCurrentDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, '0');
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const year = today.getFullYear() + 543;
        return `${day}/${month}/${year}`;
    };

    // States
    const [selectedProject, setSelectedProject] = useState('');
    const [selectedWeather, setSelectedWeather] = useState('');
    const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
    const [selectAllWorkers, setSelectAllWorkers] = useState(false);
    const [workItems, setWorkItems] = useState<WorkItem[]>([]);
    const [currentCategory, setCurrentCategory] = useState('');
    const [currentDetail, setCurrentDetail] = useState('');
    const [currentImages, setCurrentImages] = useState<File[]>([]);
    const [currentProgress, setCurrentProgress] = useState('0');
    const [currentQuantity, setCurrentQuantity] = useState('');
    const [currentUnit, setCurrentUnit] = useState('');

    // Mock data
    const projects = [
        {
            id: '1',
            name: '[PTG6612-00001] โครงการปรับปรุงอาคารสำนักงานใหญ่',
            location: 'เลขที่ 1 ถ.วิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900',
            manager: 'นายสมชาย ใจดี',
            supervisor: 'นายประยุทธ์ รักงาน'
        },
        {
            id: '2',
            name: '[PTG6612-00002] โครงการก่อสร้างคลังสินค้าสาขาชลบุรี',
            location: 'เลขที่ 99 หมู่ 5 ต.บางละมุง อ.บางละมุง จ.ชลบุรี 20150',
            manager: 'นายวีระ สร้างสรรค์',
            supervisor: 'นายธนา มั่นคง'
        },
    ];

    const workers = [
        { id: 1, name: 'นายวรินทร์ เมืองลาย', wage: 600, activity: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalLabor: 8.00, totalWage: 600 },
        { id: 2, name: 'นายชาวีรัช ทองสุข', wage: 550, activity: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalLabor: 8.00, totalWage: 550 },
        { id: 3, name: 'นายสำเริง จางรัง', wage: 550, activity: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalLabor: 8.00, totalWage: 550 },
        { id: 4, name: 'นายสุดใจ บัวเศษ', wage: 440, activity: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalLabor: 8.00, totalWage: 440 },
        { id: 5, name: 'นายสมรักษ์ แก้วดวน', wage: 490, activity: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalLabor: 8.00, totalWage: 490 },
        { id: 6, name: 'นายบรรจง รอดสีแก', wage: 400, activity: 1, normalStart: '8.00', normalEnd: '17.00', otStart: '', otEnd: '', totalLabor: 8.00, totalWage: 400 }
    ];

    const workCategories = [
        { id: '1', name: 'งานโครงสร้าง', description: 'งานเสาเข็ม คานเหล็ก โครงสร้างอาคาร' },
        { id: '2', name: 'งานสถาปัตยกรรม', description: 'งานฝ้า ผนัง ปูพื้น ทาสี' },
        { id: '3', name: 'งานระบบไฟฟ้า', description: 'งานติดตั้งระบบไฟฟ้า ไฟส่องสว่าง' },
        { id: '4', name: 'งานระบบสุขาภิบาล', description: 'งานประปา ท่อน้ำทิ้ง ระบบบำบัด' },
        { id: '5', name: 'งานระบบปรับอากาศ', description: 'งานติดตั้งแอร์ ระบายอากาศ' },
    ];

    const weatherOptions = [
        { value: 'sunny', label: 'แจ่มใส', bgColor: 'bg-yellow-300', textColor: 'text-gray-900' },
        { value: 'partly_cloudy', label: 'มีเมฆเล็กน้อย', bgColor: 'bg-gray-400', textColor: 'text-white' },
        { value: 'light_rain', label: 'ฝนตกน้อย', bgColor: 'bg-blue-400', textColor: 'text-white' },
        { value: 'heavy_rain', label: 'ฝนตกหนัก', bgColor: 'bg-red-500', textColor: 'text-white' },
    ];

    const units = [
        { id: '1', name: 'ตารางเมตร (ตร.ม.)', abbr: 'ตร.ม.', type: 'area' },
        { id: '2', name: 'เมตร (ม.)', abbr: 'ม.', type: 'length' },
        { id: '3', name: 'ลูกบาศก์เมตร (ลบ.ม.)', abbr: 'ลบ.ม.', type: 'volume' },
        { id: '4', name: 'จุด', abbr: 'จุด', type: 'count' },
        { id: '5', name: 'ชุด', abbr: 'ชุด', type: 'set' },
        { id: '6', name: 'อัน', abbr: 'อัน', type: 'piece' },
        { id: '7', name: 'แผ่น', abbr: 'แผ่น', type: 'piece' },
        { id: '8', name: 'ต้น', abbr: 'ต้น', type: 'count' },
        { id: '9', name: 'กิโลกรัม (กก.)', abbr: 'กก.', type: 'weight' },
        { id: '10', name: 'ตัน', abbr: 'ตัน', type: 'weight' },
        { id: '11', name: 'ลิตร (ล.)', abbr: 'ล.', type: 'volume' },
        { id: '12', name: 'ถุง', abbr: 'ถุง', type: 'package' },
        { id: '13', name: 'กระสอบ', abbr: 'กระสอบ', type: 'package' },
        { id: '14', name: 'เส้น', abbr: 'เส้น', type: 'count' },
        { id: '15', name: 'งาน', abbr: 'งาน', type: 'task' },
    ];

    // Helper functions
    const getSelectedProjectDetails = () => {
        return projects.find(p => p.id === selectedProject);
    };

    const toggleWorkerSelection = (workerId: number) => {
        setSelectedWorkers(prev => {
            const newSelection = prev.includes(workerId)
                ? prev.filter(id => id !== workerId)
                : [...prev, workerId];
            setSelectAllWorkers(newSelection.length === workers.length);
            return newSelection;
        });
    };

    const handleSelectAllWorkers = () => {
        if (selectAllWorkers) {
            setSelectedWorkers([]);
            setSelectAllWorkers(false);
        } else {
            setSelectedWorkers(workers.map(w => w.id));
            setSelectAllWorkers(true);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const filesArray = Array.from(e.target.files);
            setCurrentImages(prev => [...prev, ...filesArray]);
        }
    };

    const removeImage = (index: number) => {
        setCurrentImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleAddWorkItem = () => {
        if (!currentCategory || !currentDetail.trim()) {
            alert('กรุณาเลือกหมวดงานและกรอกรายละเอียดการปฏิบัติงาน');
            return;
        }

        const category = workCategories.find(c => c.id === currentCategory);
        if (!category) return;

        const newWorkItem: WorkItem = {
            id: Date.now().toString(),
            categoryId: currentCategory,
            categoryName: `${category.name} - ${category.description}`,
            detail: currentDetail,
            images: currentImages,
            progress: currentProgress,
        };

        setWorkItems(prev => [...prev, newWorkItem]);
        setCurrentCategory('');
        setCurrentDetail('');
        setCurrentImages([]);
        setCurrentProgress('0');
        setCurrentQuantity('');
        setCurrentUnit('');
    };

    const handleRemoveWorkItem = (itemId: string) => {
        setWorkItems(prev => prev.filter(item => item.id !== itemId));
    };

    const handleSubmit = () => {
        if (!selectedProject || !selectedWeather || selectedWorkers.length === 0) {
            alert('กรุณากรอกข้อมูลให้ครบถ้วน');
            return;
        }

        if (workItems.length === 0) {
            alert('กรุณาเพิ่มรายการปฏิบัติงานอย่างน้อย 1 รายการ');
            return;
        }

        const formData = {
            recordId,
            date: getCurrentDate(),
            selectedProject,
            selectedWeather,
            selectedWorkers,
            workItems,
        };

        console.log('Submit Form Data:', formData);
        alert('บันทึกข้อมูลเรียบร้อยแล้ว');
        router.push('/daily-work-record');
    };

    const handleCancel = () => {
        if (confirm('คุณต้องการยกเลิกการบันทึกหรือไม่?')) {
            router.push('/daily-work-record');
        }
    };

    useEffect(() => {
        if (recordId) {
            console.log('Fetching data for record ID:', recordId);
            setSelectedProject('1');
            setSelectedWeather('sunny');
            setSelectedWorkers([1, 2, 3]);
        }
    }, [recordId]);

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="บันทึกปิดงาน"
                pageName={['งานซ่อมอาคารและก่อสร้าง', 'บันทึกการปฎิบัติงานประจำวัน', 'ช่างบันทึกส่งงานการปฏิบัติงาน']}
                paths={['', 'daily-work-record', 'daily-work-record/form']}
            />

            <div className="mt-6 rounded-lg bg-white p-6 shadow-sm dark:bg-gray-800">
                <div className="space-y-6">
                    {/* 1. วันที่ */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            วันที่
                        </label>
                        <input
                            type="text"
                            value={getCurrentDate()}
                            readOnly
                            className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-2xl"
                        />
                    </div>

                    {/* 2. ชื่อโครงการ */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            ชื่อโครงการ <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={selectedProject}
                            onChange={(e) => setSelectedProject(e.target.value)}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        >
                            <option value="">-- เลือกโครงการ --</option>
                            {projects.map(project => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* 3. สถานที่หน่วยงาน */}
                    {selectedProject && (
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                สถานที่หน่วยงาน
                            </label>
                            <input
                                type="text"
                                value={getSelectedProjectDetails()?.location || ''}
                                readOnly
                                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
                            />
                        </div>
                    )}

                    {/* 4. พนักงานบริหารโครงการ */}
                    {selectedProject && (
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                พนักงานบริหารโครงการ
                            </label>
                            <input
                                type="text"
                                value={getSelectedProjectDetails()?.manager || ''}
                                readOnly
                                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
                            />
                        </div>
                    )}

                    {/* 5. ผู้ควบคุมงาน */}
                    {selectedProject && (
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                ผู้ควบคุมงาน
                            </label>
                            <input
                                type="text"
                                value={getSelectedProjectDetails()?.supervisor || ''}
                                readOnly
                                className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
                            />
                        </div>
                    )}

                    {/* 6. สภาพอากาศ */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            สภาพอากาศ <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-4 gap-4">
                            {weatherOptions.map((weather) => (
                                <label
                                    key={weather.value}
                                    className={`flex h-full cursor-pointer items-center gap-3 rounded-md px-4 py-2 ${weather.bgColor} ${weather.textColor}`}
                                >
                                    <input
                                        type="radio"
                                        name="weather"
                                        value={weather.value}
                                        checked={selectedWeather === weather.value}
                                        onChange={(e) => setSelectedWeather(e.target.value)}
                                        className="h-4 w-4"
                                    />
                                    <span className="font-medium">{weather.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* 7. รายการชุดช่าง */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            รายการชุดช่างที่เลือกมาปฏิบัติงาน <span className="text-red-500">*</span>
                        </label>
                        <div className="overflow-x-auto rounded-md border border-gray-300">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-100">
                                    <tr>
                                        <th className="border-r border-gray-300 px-2 py-2 text-center">เลือก</th>
                                        <th className="border-r border-gray-300 px-2 py-2 text-center">no.</th>
                                        <th className="border-r border-gray-300 px-4 py-2 text-left">รายชื่อ</th>
                                        <th className="border-r border-gray-300 px-2 py-2 text-center">ค่าแรง</th>
                                        <th className="border-r border-gray-300 px-2 py-2 text-center" colSpan={2}>
                                            เวลาทำงานปกติ
                                        </th>
                                        <th className="border-r border-gray-300 px-2 py-2 text-center" colSpan={2}>
                                            ต่อ OT
                                        </th>
                                        <th className="border-r border-gray-300 px-2 py-2 text-center">จำนวน ชม.</th>
                                        <th className="px-2 py-2 text-center">ค่าแรง / กิจกรรม</th>
                                    </tr>
                                    <tr className="bg-gray-50">
                                        <th className="border-r border-t border-gray-300">
                                            <input
                                                type="checkbox"
                                                checked={selectAllWorkers}
                                                onChange={handleSelectAllWorkers}
                                                className="h-4 w-4 cursor-pointer"
                                            />
                                        </th>
                                        <th className="border-r border-t border-gray-300"></th>
                                        <th className="border-r border-t border-gray-300"></th>
                                        <th className="border-r border-t border-gray-300"></th>
                                        <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">เวลาเริ่ม</th>
                                        <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">เวลาสิ้นสุด</th>
                                        <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">เวลาเริ่ม</th>
                                        <th className="border-r border-t border-gray-300 px-2 py-1 text-center text-xs">เวลาสิ้นสุด</th>
                                        <th className="border-r border-t border-gray-300"></th>
                                        <th className="border-t border-gray-300"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {workers.map((worker, index) => (
                                        <tr key={worker.id} className="border-t border-gray-300 hover:bg-gray-50">
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedWorkers.includes(worker.id)}
                                                    onChange={() => toggleWorkerSelection(worker.id)}
                                                    className="h-4 w-4"
                                                />
                                            </td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{index + 1}</td>
                                            <td className="border-r border-gray-300 px-4 py-2">{worker.name}</td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.wage}</td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.normalStart}</td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.normalEnd}</td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.otStart}</td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.otEnd}</td>
                                            <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.totalLabor.toFixed(2)}</td>
                                            <td className="px-2 py-2 text-center">{worker.totalWage}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* 8. เพิ่มรายการปฏิบัติงาน */}
                    <div className="rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 p-6">
                        <h3 className="mb-4 text-lg font-medium text-gray-800">เพิ่มรายการปฏิบัติงาน</h3>

                        <div className="space-y-4">
                            {/* เลือกหมวดงาน */}
                            <div className="grid grid-cols-[2fr_1fr_1fr] gap-4">
                                <div className="">
                                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        หมวดการปฏิบัติงาน <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={currentCategory}
                                        onChange={(e) => setCurrentCategory(e.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                                    >
                                        <option value="">-- เลือกหมวดงาน --</option>
                                        {workCategories.map(category => (
                                            <option key={category.id} value={category.id}>
                                                {category.name} - {category.description}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="">
                                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        ปริมาณงานที่ทำได้จริง
                                    </label>
                                    <input
                                        type="number"
                                        value={currentQuantity}
                                        onChange={(e) => setCurrentQuantity(e.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                                        placeholder="กรอกปริมาณงานที่ทำได้จริง"
                                        min={0}
                                    />
                                </div>
                                <div className="">
                                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        หน่วย
                                    </label>
                                    <select
                                        value={currentUnit}
                                        onChange={(e) => setCurrentUnit(e.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                                    >
                                        <option value="">-- เลือกหน่วย --</option>
                                        {units.map(unit => (
                                            <option key={unit.id} value={unit.id}>
                                                {unit.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            {/* รายละเอียดการปฏิบัติงาน */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    รายละเอียดการปฏิบัติงาน <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={currentDetail}
                                    onChange={(e) => setCurrentDetail(e.target.value)}
                                    rows={5}
                                    placeholder="ระบุรายละเอียดการปฏิบัติงาน, ข้อสังเกต, หรือหมายเหตุ..."
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                                />
                            </div>

                            {/* ความคืบหน้างาน (Progress Bar) */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    ความคืบหน้างาน (%)
                                </label>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-gray-600"></span>
                                        <span className="text-2xl font-bold text-blue-600">{currentProgress}%</span>
                                    </div>

                                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-gray-200">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-300"
                                            style={{ width: `${currentProgress}%` }}
                                        ></div>
                                    </div>

                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={currentProgress}
                                        onChange={(e) => setCurrentProgress(e.target.value)}
                                        className="w-full cursor-pointer accent-blue-600"
                                        style={{
                                            background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${currentProgress}%, #e5e7eb ${currentProgress}%, #e5e7eb 100%)`
                                        }}
                                    />

                                    <div className="flex gap-2">
                                        {[0, 25, 50, 75, 100].map((percentage) => (
                                            <button
                                                key={percentage}
                                                type="button"
                                                onClick={() => setCurrentProgress(percentage.toString())}
                                                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${currentProgress === percentage.toString()
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {percentage}%
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* รูปภาพประกอบ */}
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    รูปภาพประกอบการปฏิบัติงาน
                                </label>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
                                />
                                {currentImages.length > 0 && (
                                    <div className="mt-3 grid grid-cols-4 gap-3">
                                        {currentImages.map((file, index) => (
                                            <div key={index} className="relative">
                                                <img
                                                    src={URL.createObjectURL(file)}
                                                    alt={`Preview ${index + 1}`}
                                                    className="h-24 w-full rounded-md object-cover"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => removeImage(index)}
                                                    className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                                                >
                                                    <FiX className="h-4 w-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* ปุ่มเพิ่มรายการ */}
                            <div className="flex justify-end">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="primary"
                                    onClick={handleAddWorkItem}
                                    className="flex items-center gap-2"
                                >
                                    <FiPlus className="h-4 w-4" />
                                    เพิ่มรายการปฏิบัติงาน
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* 9. รายการปฏิบัติงานที่บันทึกแล้ว */}
                    {workItems.length > 0 && (
                        <div>
                            <h3 className="mb-4 text-lg font-medium text-gray-800">
                                รายการปฏิบัติงานที่บันทึก ({workItems.length} รายการ)
                            </h3>
                            <div className="space-y-4">
                                {workItems.map((item, index) => (
                                    <div key={item.id} className="relative rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveWorkItem(item.id)}
                                            className="absolute right-2 top-2 rounded-full bg-red-500 p-1.5 text-white hover:bg-red-600"
                                            title="ลบรายการนี้"
                                        >
                                            <FiX className="h-4 w-4" />
                                        </button>

                                        <div className="mr-8">
                                            <div className="mb-2 flex items-center gap-2">
                                                <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800">
                                                    รายการที่ {index + 1}
                                                </span>
                                                <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
                                                    ความคืบหน้า {item.progress}%
                                                </span>
                                            </div>

                                            <h4 className="mb-2 font-medium text-gray-900">{item.categoryName}</h4>
                                            <p className="mb-3 whitespace-pre-wrap text-sm text-gray-700">{item.detail}</p>

                                            {item.images.length > 0 && (
                                                <div>
                                                    <p className="mb-2 text-sm font-medium text-gray-700">
                                                        รูปภาพประกอบ ({item.images.length} รูป)
                                                    </p>
                                                    <div className="grid grid-cols-6 gap-2">
                                                        {item.images.map((file, imgIndex) => (
                                                            <img
                                                                key={imgIndex}
                                                                src={URL.createObjectURL(file)}
                                                                alt={`Work ${index + 1} - Image ${imgIndex + 1}`}
                                                                className="h-20 w-full rounded-md object-cover"
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* 10. ปุ่มบันทึกและยกเลิก */}
                    <div className="flex justify-end gap-3 border-t border-gray-200 pt-6">

                        <Button
                            type="button"
                            size="md"
                            variant="primary"
                            onClick={handleSubmit}
                            className="px-2 primary-root py-2"
                        >
                            บันทึกส่งงาน
                        </Button>
                        <Button
                            type="button"
                            size="md"
                            onClick={handleCancel}
                            className="px-2 flex items-center rounded-lg border bg-red-800 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                        >
                            ยกเลิก
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}