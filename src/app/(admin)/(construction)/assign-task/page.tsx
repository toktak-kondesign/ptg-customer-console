'use client';
import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { FaPaperclip } from 'react-icons/fa';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';

interface TaskData {
  id: number;
  service_no: string;
  service_items: number;
  service_date: string;
  service_contact: string;
  project_no: string;
  project_name: string;
  engineer: string;
  PCTechnician: string;
  status: string;
}

export default function AssignTaskPage() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);

  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: 'JR6810080001',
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
      PCTechnician: '',
      status: 'รอมอบหมายงาน',
      engineer: '',
    },
    {
      id: 2,
      service_no: 'JR6810080002',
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
      status: 'รอตรวจสอบ BOQ',
      engineer: 'นายวิศวกร ขยันมาก',
    },
  ];
  // Use original data with numeric IDs for display
  const assignTask: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/assign-task/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  // Handler for accepting task by engineer
  const handleAcceptTask = (id: string | number) => {
    console.log('Engineer accepting task:', id);
    const task = originalData.find(item => item.id === id);
    if (task) {
      setSelectedTask(task);
      setIsModalOpen(true);
    }
  };

  // Handler for confirming task acceptance
  const handleConfirmAccept = () => {
    if (selectedTask) {
      // TODO: Call API to assign engineer to this task
      console.log('Confirming task acceptance for:', selectedTask);

      // Navigate to the specified URL
      const encryptedId = encryptId(selectedTask.id);
      router.push(`/assign-task/form/step4/${encryptedId}/?mode=approve&no=${selectedTask.service_no}`);
    }
  };

  // Handler for canceling modal
  const handleCancelModal = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="วิศวกรรับงาน/มอบหมายงาน/บันทึก BOQ"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'วิศวกรรับงาน/มอบหมายงาน/บันทึก BOQ']}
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
                id: 'PCTechnician',
                label: 'ช่างซ่อม',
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
                id: 'engineer',
                label: 'วิศวกร',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row) => {
                  if (!value || value === '') {
                    return (
                      <button
                        onClick={() => handleAcceptTask(row.id)}
                        className="px-4 py-2 bg-green-500 text-white text-sm rounded-md hover:bg-green-600 transition-colors duration-200 flex items-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        กดรับงาน
                      </button>
                    );
                  }
                  return <div dangerouslySetInnerHTML={{ __html: String(value) }} />;
                },
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.status === 'รอตรวจสอบ BOQ' ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/assign-task/view/step4"
                      onPrint={(id) => handlePrint(id)}
                    />
                  ) : (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/assign-task/view/step4"
                      onPrint={(id) => handlePrint(id)}
                      acceptHref="/assign-task/form/step4"
                    />
                  ),
              },
            ]}
            data={assignTask}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>

      {/* Confirmation Modal */}
      {isModalOpen && selectedTask && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-green-600 dark:text-green-400 text-center">
                ยืนยันการรับงาน
              </h2>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <p className="text-center text-orange-700 dark:text-orange-300 mb-6 rouned text-lg">
                ท่านต้องการยืนยันการรับงานนี้หรือไม่?
              </p>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">เลขที่แจ้งซ่อม : </span>
                  <span className="text-gray-600 dark:text-gray-400">{selectedTask.service_no}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">วันที่แจ้ง : </span>
                  <span className="text-gray-600 dark:text-gray-400">{selectedTask.service_date}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">โครงการ : </span>
                  <span className="text-gray-600 dark:text-gray-400">{selectedTask.project_no} {selectedTask.project_name}</span>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                  <div className="font-semibold text-gray-700 dark:text-gray-300 mb-2">ผู้ขอรับบริการ :</div>
                  <div className="pl-4 space-y-1">
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">นายธีระ พงษ์จีน</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">ตำแหน่ง : พนักงานขับรถหินวิ่งนอก</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">แผนก : แผนกยานพาหนะ</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">โทร : -</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-center gap-4">
              <button
                onClick={handleConfirmAccept}
                className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors duration-200 font-medium min-w-[100px]"
              >
                บันทึก
              </button>
              <button
                onClick={handleCancelModal}
                className="px-6 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors duration-200 font-medium min-w-[100px]"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
