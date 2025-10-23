'use client';
import * as React from 'react';
// import { useState } from 'react';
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

export default function RepairRequestApprovePage() {
  const router = useRouter();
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
      status: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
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
      approver:
        'นายผู้จัดการฝ่ายอำนวยการ<br /><span style="color:#858585;font-size:12px">วันที่ 31/03/2568<br />10:25:51<span><br />',
      status: 'รอมอบหมายงาน',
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

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/approve-repair-request/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่ายอำนวยการ)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่ายอำนวยการ)']}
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
                align: 'center',
                sortable: true,
                minWidth: '200px',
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
                renderCell: (_, row) =>
                  row.status === 'รอมอบหมายงาน' ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/approve-repair-request/view"
                      onPrint={(id) => handlePrint(id)}
                    />
                  ) : (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/approve-repair-request/view"
                      onPrint={(id) => handlePrint(id)}
                      approveHref="/approve-repair-request/form"
                    />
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
