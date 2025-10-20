'use client';
import * as React from 'react';
import { useState } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { FaPaperclip } from 'react-icons/fa';

export default function RepairBuildingConstructPage() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [isOpenAddWork, setIsOpenAddWork] = useState<boolean>(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');

  // Form states for Add Work Modal
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedWeather, setSelectedWeather] = useState('');
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [selectAllWorkers, setSelectAllWorkers] = useState(false);
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      no: 'DR-6804-0001',
      service_no: 'JR6810080001',
      service_items: 1,
      date: '30/03/2568',
      time: '08:00 - 17:00 น.',
      employees_no: '4',
      service_contact:
        'นายโฟร์แมน<br/>วันที่ 01/04/2568<br />08:00:51',
      project_no: 'PTG6612-00001',
      project_name: 'xxxxxxxxxxxxx',
      problem: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          xxxxxxx <FaPaperclip />
        </span>
      ),
      status: 'ส่งงานแล้ว',
    },
    {
      id: 2,
      no: 'DR-6804-0002',
      service_no: 'JR6810080002',
      service_items: 1,
      date: '31/03/2568',
      time: '08:00',
      employees_no: '2',
      service_contact:
        'นายโฟร์แมน<br/>วันที่ 01/04/2568<br />08:00:51',
      project_no: 'PTG6612-00002',
      project_name: 'xxxxxxxxxxxxxxxxx',
      problem: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          xxxxxxx <FaPaperclip />
        </span>
      ),
      status: 'check in เข้างาน',
    },
  ];
  // Use original data with numeric IDs for display
  const repairBuildingConstruct: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const handleSaveed = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  // Handler for rating
  const handleRate = (id: string | number) => {
    setIsOpen(true);
  };

  // Handler for deleting
  const handleCancel = (id: string | number) => {
    setIsOpenCancel(true);
  };

  // Mock project data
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
    {
      id: '3',
      name: '[PTG6612-00003] โครงการซ่อมแซมหลังคาโรงงานระยอง',
      location: 'เลขที่ 345 หมู่ 7 ต.มาบตาพุด อ.เมือง จ.ระยอง 21150',
      manager: 'นายอนุชา พัฒนา',
      supervisor: 'นายสุรชัย เข้มแข็ง'
    },
    {
      id: '4',
      name: '[PTG6612-00004] โครงการปรับปรุงระบบไฟฟ้าอาคารสำนักงานสาขาพระราม 4',
      location: 'เลขที่ 456 ถ.พระราม 4 แขวงคลองเตย เขตคลองเตย กรุงเทพฯ 10110',
      manager: 'นายชาญชัย วิชาการ',
      supervisor: 'นายพงศ์ศักดิ์ มีทักษะ'
    },
    {
      id: '5',
      name: '[PTG6612-00005] โครงการติดตั้งระบบปรับอากาศสาขาเชียงใหม่',
      location: 'เลขที่ 78 หมู่ 3 ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200',
      manager: 'นายธนากร พึ่งดี',
      supervisor: 'นายสมศักดิ์ รอบรู้'
    }
  ];

  // Mock worker data
  const workers = [
    { id: 1, name: 'นายวรินทร์ เมืองลาย', wage: 600, activity: 1, normalStart: '8.00', normalEnd: '', otStart: '', otEnd: '', totalLabor: 1.00, totalWage: 600 },
    { id: 2, name: 'นายชาวีรัช ทองสุข', wage: 550, activity: 1, normalStart: '8.00', normalEnd: '', otStart: '', otEnd: '', totalLabor: 1.00, totalWage: 550 },
    { id: 3, name: 'นายสำเริง จางรัง', wage: 550, activity: 1, normalStart: '8.00', normalEnd: '', otStart: '', otEnd: '', totalLabor: 1.00, totalWage: 550 },
    { id: 4, name: 'นายสุดใจ บัวเศษ', wage: 440, activity: 1, normalStart: '8.00', normalEnd: '', otStart: '', otEnd: '', totalLabor: 1.00, totalWage: 440 },
    { id: 5, name: 'นายสมรักษ์ แก้วดวน', wage: 490, activity: 1, normalStart: '8.00', normalEnd: '', otStart: '', otEnd: '', totalLabor: 1.00, totalWage: 490 },
    { id: 6, name: 'นายบรรจง รอดสีแก', wage: 400, activity: 1, normalStart: '8.00', normalEnd: '', otStart: '', otEnd: '', totalLabor: 1.00, totalWage: 400 }
  ];

  // Weather options
  const weatherOptions = [
    { value: 'sunny', label: 'แจ่มใส', bgColor: 'bg-yellow-300', textColor: 'text-gray-900' },
    { value: 'partly_cloudy', label: 'มีเมฆเล็กน้อย', bgColor: 'bg-gray-400', textColor: 'text-white' },
    { value: 'light_rain', label: 'ฝนตกน้อย', bgColor: 'bg-blue-400', textColor: 'text-white' },
    { value: 'heavy_rain', label: 'ฝนตกหนัก', bgColor: 'bg-red-500', textColor: 'text-white' },
  ];

  // Get current date
  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear() + 543; // Buddhist year
    return `${day}/${month}/${year}`;
  };

  // Get selected project details
  const getSelectedProjectDetails = () => {
    return projects.find(p => p.id === selectedProject);
  };

  // Toggle worker selection
  const toggleWorkerSelection = (workerId: number) => {
    setSelectedWorkers(prev => {
      const newSelection = prev.includes(workerId)
        ? prev.filter(id => id !== workerId)
        : [...prev, workerId];

      // Update selectAll state based on selection
      setSelectAllWorkers(newSelection.length === workers.length);
      return newSelection;
    });
  };

  // Handle select all workers
  const handleSelectAllWorkers = () => {
    if (selectAllWorkers) {
      setSelectedWorkers([]);
      setSelectAllWorkers(false);
    } else {
      setSelectedWorkers(workers.map(w => w.id));
      setSelectAllWorkers(true);
    }
  };

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setUploadedImages(prev => [...prev, ...filesArray]);
    }
  };

  // Remove uploaded image
  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Handle form submission
  const handleSubmitWorkRecord = () => {
    console.log('Form Data:', {
      date: getCurrentDate(),
      selectedProject,
      selectedWeather,
      selectedWorkers,
      uploadedImages
    });
    // Reset form and close modal
    setSelectedProject('');
    setSelectedWeather('');
    setSelectedWorkers([]);
    setUploadedImages([]);
    setIsOpenAddWork(false);
  };

  // Handle cancel
  const handleCancelWorkRecord = () => {
    setSelectedProject('');
    setSelectedWeather('');
    setSelectedWorkers([]);
    setUploadedImages([]);
    setIsOpenAddWork(false);
  };

  return (
    <div className="p-4">
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} className="max-w-[584px] p-5 lg:p-8">
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ประเมินความพึงพอใจ
        </h4>
        {/* ดาวให้คะแนน */}
        <div className="mb-4 flex items-center justify-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="focus:outline-none"
            >
              <svg
                className={`h-8 w-8 transition-colors ${(hover || rating) >= star ? 'text-yellow-400' : 'text-gray-300'
                  }`}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.176 3.617a1 1 0 00.95.69h3.8c.969 0 1.371 1.24.588 1.81l-3.073 2.234a1 1 0 00-.364 1.118l1.176 3.617c.3.921-.755 1.688-1.54 1.118l-3.073-2.234a1 1 0 00-1.176 0l-3.073 2.234c-.784.57-1.838-.197-1.539-1.118l1.175-3.617a1 1 0 00-.364-1.118L2.535 9.044c-.783-.57-.38-1.81.588-1.81h3.8a1 1 0 00.95-.69l1.176-3.617z" />
              </svg>
            </button>
          ))}
        </div>
        {/* กล่องความเห็น */}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ความเห็นของผู้บริหาร..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpen(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={isOpenCancel}
        onClose={() => setIsOpenCancel(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">ยกเลิก</h4>

        {/* กล่องความเห็น */}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenCancel(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      {/* Add Work Record Modal */}
      <Modal
        isOpen={isOpenAddWork}
        onClose={() => setIsOpenAddWork(false)}
        disableBackdropClose={true}
        disableEscClose={true}
        className="max-w-6xl p-5 lg:p-8 max-h-[90vh] overflow-y-auto"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          เพิ่มรายการปฏิบัติงาน
        </h4>

        <div className="space-y-4">
          {/* 1. วันที่และเวลา */}
          <div className="grid grid-cols-2 gap-4">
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
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                เริ่มปฏิบัติงาน
              </label>
              <input
                type="time"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-2xl"
                defaultValue={new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })}
              />
            </div>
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
            <div className="space-y-2 grid grid-cols-4 gap-4">
              {weatherOptions.map((weather) => (
                <label
                  key={weather.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-md px-4 py-2 h-full ${weather.bgColor} ${weather.textColor}`}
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
              รายการชุดช่างที่เลือกมาปฏิบัติงาน
            </label>
            <div className="overflow-x-auto rounded-md border border-gray-300">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">เลือก</th>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">no.</th>
                    <th className="border-r border-gray-300 px-4 py-2 text-left">รายชื่อ</th>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">ค่าแรง</th>
                    <th className="border-r border-gray-300 px-2 py-2 text-center">กิจกรรม</th>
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
                      <td className="border-r border-gray-300 px-2 py-2 text-center">{worker.activity}</td>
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

          {/* 8. รูปภาพก่อนปฏิบัติงาน */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              รูปภาพก่อนปฏิบัติงาน
            </label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            {uploadedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {uploadedImages.map((file, index) => (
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
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleSubmitWorkRecord}
            className="primary-root flex items-center rounded-lg px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCancelWorkRecord}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="บันทึกการปฎิบัติงานประจำวัน"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'บันทึกการปฎิบัติงานประจำวัน']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        {/* <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push('/daily-work-record/form/new')}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="size-6"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            เพิ่มรายการแจ้งซ่อม
          </Button>
        </div> */}


        <div className="mt-3 pt-5">
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="secondary"
              className="mt-0 mb-4"
              onClick={() => setIsOpenAddWork(true)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              เพิ่มรายการปฏิบัติงาน
            </Button>
          </div>
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'no',
                label: 'เลขที่บันทึกประจำวัน',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'service_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'project_no',
                label: 'เลขที่โครงการ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'project_name',
                label: 'ชื่อโครงการ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'date',
                label: 'วันที่ปฏิบัติงาน',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'time',
                label: 'เวลา',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'employees_no',
                label: 'จำนวนพนักงาน',
                align: 'center',
                nowrap: true,
                sortable: true,
              },

              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => <StatusServiceBadge status={value as string} />,
              },
              {
                id: 'service_contact',
                label: 'ผู้บันทึก',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.status === 'ส่งงานแล้ว' ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref={`/daily-work-record/view`}
                      onPrint={(id) => handlePrint(id)}
                    />
                  ) : (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref={`/daily-work-record/view`}
                      onSaveed={(id) => handleSaveed(id)}
                      onPrint={(id) => handlePrint(id)}
                    />
                  ),
              },
            ]}
            data={repairBuildingConstruct}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
