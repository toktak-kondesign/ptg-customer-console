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


export default function RepairRequestApprovePage() {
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
      service_no: '68-03-0001',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      project_no: 'PTG6612-00001',
      project_name: 'xxxxxxx',
      approver : '',
      status: 'รอผู้จัดการฝ่ายอนุมัติ',
    },
    {
        id: 2,
        service_no: '68-03-0002',
        service_items: 1,
        service_date: '30/03/2568 10:25:51',
        service_contact:
          'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
        project_no: 'PTG6612-00001',
        project_name: 'xxxxxxx',
        approver : 'นายผู้จัดการฝ่าย<br /><span style="color:#858585;font-size:12px">วันที่ 31/03/2568<br />10:25:51<span><br />',
        status: 'รอผู้จัดการฝ่ายอำนายการอนุมัติ',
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
    console.log(id)
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/repair-service-approve/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id)
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่าย)']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push('//repair-request-approve/form/new')}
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
        </div>รายการแจ้งซ่อม
        <div className="mt-3">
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
                id: 'project_no',
                label: 'เลขที่โครงการ',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'project_name',
                label: 'ชื่อโครงการ',
                align: 'center',
                nowrap: true,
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
                    viewHref="//repair-request-approve/form"
                    onPrint={(id) => handlePrint(id) }
                  />) :
                  (
                    <TableActions
                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                    viewHref="//repair-request-approve/form"
                    onPrint={(id) => handlePrint(id) }
                    approveHref="/"
                  />
                  )
                ),
              },
            ]}
            data={repairRequestApprove}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
