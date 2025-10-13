'use client';
import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      no: 'DR-6804-0001',
      service_no: '68-03-0001',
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
      service_no: '68-03-0002',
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
              className="mt-6"
              onClick={() => router.push('/')}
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
                  row.status === 'ดำเนินการเสร็จแล้ว' ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/daily-work-record/form"
                      onPrint={(id) => handlePrint(id)}
                    />
                  ) : (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/daily-work-record/form"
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
