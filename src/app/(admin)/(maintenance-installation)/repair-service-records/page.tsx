'use client';
import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Select from '@/components/form/Select';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';

import { encryptId, decryptId } from '@/utils/idEncryption';
import Image from 'next/image';
import SearchForm from './searchForm';

export default function ServiceTypePage() {
  const router = useRouter();

  // State for search filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: '68-03-0001',
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      service_progress: 0,
      status: 'รอผู้จัดการฝ่ายอนุมัติ',
    },
    {
      id: 2,
      service_no: '68-03-0001',
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      service_progress: 100,
      status: 'ดำเนินการเสร็จแล้ว',
    },
  ];

  // Use original data with numeric IDs for display
  const serviceReccords: RowData[] = originalData;

  const handlePrint = (id: string | number) => {
    alert('Data is printed');
  };

  const handleRate = (id: string | number) => {
    alert('Modal will open soon . . .');
  };

  // Handler for deleting user groups
  const handleDelete = (id: string | number) => {
    // If id is an encrypted string, decrypt it to get the original numeric ID
    const numericId = typeof id === 'string' ? decryptId(id) : id;
    console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบประเภทงานซ่อมนี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก',
    }).then((result: SweetAlertResult) => {
      if (result.isConfirmed) {
        // Delete logic here
        console.log(`Confirmed delete for ID: ${id}`);

        // Show success message
        Swal.fire('ลบแล้ว!', 'ประเภทงานซ่อมถูกลบเรียบร้อยแล้ว', 'success');
      }
    });
  };

  // Handler for search
  const handleSearch = () => {
    console.log('Search term:', searchTerm);
    console.log('Status filter:', statusFilter);
    // Implement actual search logic here
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกรายการแจ้งซ่อม"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'บันทึกรายการแจ้งซ่อม']}
        paths={['', '']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push('/service-type/form/new')}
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
            เพิ่มข้อมูล
          </Button>
        </div>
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
                id: 'service_progress',
                label: '% งานแล้วเสร็จ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <ProgressBar value={value as number} height="6" displayText={true} />
                ),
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
                  <TableActions
                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                    viewHref="/repair-service-records/form"
                    editHref="/repair-service-records/form"
                    onPrint={(id) => handlePrint(id)}
                    onDelete={(id) => handleDelete(id)}
                    onRate={(id) => handleRate(id)}
                  />
                ),
              },
            ]}
            data={serviceReccords}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
