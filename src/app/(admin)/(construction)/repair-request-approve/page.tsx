'use client';
import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { Modal } from '@/components/ui/modal';
import TextArea from 'antd/es/input/TextArea';
import { FaPaperclip } from 'react-icons/fa';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';


export default function RepairRequestApprovePage() {
  const router = useRouter();
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [comment, setComment] = useState("");
  const [activeRow, setActiveRow] = useState<RowData | null>(null);
  const [cancelId, setCancelId] = useState<string | number | null>(null);
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: 'JR6803300001',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      problem: (
        <div className="text-start">
          <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
          </span>
          <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
          <Tooltip
            content={
              <div className="text-sm">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
              </div>
            }
            side="top"
          >
            <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
            </p>
          </Tooltip>
        </div>
      ),
      repair_location: 'อาคารโรงโม่ 3 นาพรุ',
      approver: '',
      status: 'รออนุมัติเปิดใบแจ้งซ่อม',
    },
    {
      id: 2,
      service_no: 'JR6803300002',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',

      problem: (
        <div className="text-start">
          <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
          </span>
          <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
          <Tooltip
            content={
              <div className="text-sm">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
              </div>
            }
            side="top"
          >
            <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
            </p>
          </Tooltip>
        </div>
      ),
      repair_location: 'อาคารโรงโม่ 3 นาพรุ',
      approver: 'นายผู้จัดการฝ่าย<br /><span style="color:#858585;font-size:12px">วันที่ 31/03/2568<br />10:25:51<span><br />',
      status: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
    },
  ];
  // Use original data with numeric IDs for display
  const repairRequestApprove: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const handleCancel = (id: string | number) => {
    setIsOpenCancel(true);
  };

  const handleCloseCancelModal = () => {
    setIsOpenCancel(false);
    setComment("");
    setActiveRow(null);
    setCancelId(null);
  };



  return (

    <div className="p-4">
      <Modal
        isOpen={isOpenCancel}
        onClose={handleCloseCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิก
        </h4>
        <p>เลขที่แจ้งซ่อม : JR6810080001</p>
        <p>วันที่แจ้ง : 08/10/2568 17:44</p>
        <p>ผู้ขอรับบริการ : นายคุปติกร ดำเนิน</p>
        <p>ตำแหน่ง : เจ้าหน้าที่</p>
        <p>แผนก : แผนก IT Development</p>
        <p>โทร : 0653911466</p>
        <br />
        {/* กล่องความเห็น */}
        <TextArea
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2 mt-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCloseCancelModal}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}

        <div className="mt-15">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'service_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'service_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'service_contact',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'problem',
                label: 'ปัญหาที่แจ้งซ่อม',
                align: 'center',
                sortable: true,
              },
              {
                id: 'repair_location',
                label: 'สถานที่',
                align: 'left',
                width: '300px',
                minWidth: '300px',
                sortable: true,
              },
              {
                id: 'approver',
                label: 'ผู้อนุมัติ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => <StatusServiceBadge status={value as string} />,
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  row.status === 'รอผู้จัดการฝ่ายอำนายการอนุมัติ' ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref={`/repair-request-approve/view`}
                      onPrint={(id) => handlePrint(id)}
                    />) :
                    (
                      <TableActions
                        id={encryptId(row.id)} // Encrypt the ID for security in URLs
                        viewHref={`/repair-request-approve/view`}
                        onPrint={(id) => handlePrint(id)}
                        approveHref={`/repair-request-approve/form`}
                        onCancel={(id) => handleCancel(id)}
                      />
                    )
                ),
              },
            ]}
            data={repairRequestApprove}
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
