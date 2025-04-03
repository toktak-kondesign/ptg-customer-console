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
import StatusBadge from '@/components/ui/badges/StatusBadge';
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
      image: '',
      name: 'ยานพาหนะ',
      list: 1,
      status: 'ใช้งาน',
    },
    {
      id: 2,
      image: '',
      name: 'เครื่องจักรโรงงาน',
      list: 1,
      status: 'ใช้งาน',
    },
    {
      id: 3,
      image: '',
      name: 'ระบบไฟฟ้า & แอร์สำนักงาน',
      list: 1,
      status: 'ใช้งาน',
    },
    {
      id: 4,
      image: '',
      name: 'เครื่องคอมพิวเตอร์',
      list: 1,
      status: 'ใช้งาน',
    },
    {
      id: 5,
      image: '',
      name: 'งานซ่อมอาคาร & ก่อสร้าง',
      list: 1,
      status: 'ใช้งาน',
    },
  ];

  // Use original data with numeric IDs for display
  const serviceType: RowData[] = originalData;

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
                id: 'image',
                label: 'รูปภาพ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div className="w-16 h-16 relative">
                    <Image
                      src={
                        value && String(value).trim() !== ''
                          ? String(value)
                          : '/images/no-image.png'
                      }
                      alt="Service Type Image"
                      width={64}
                      height={64}
                      className="object-cover rounded-md"
                    />
                  </div>
                ),
              },
              { id: 'name', label: 'ประเภทงานซ่อม', align: 'left', nowrap: true, sortable: true },
              {
                id: 'list',
                label: 'รายการซ่อมบำรุง',
                align: 'center',
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                    listHref="/service-type/list"
                  />
                ),
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => <StatusBadge status={value as string} />,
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
                    editHref="/service-type/form"
                    onDelete={(id) => handleDelete(id)}
                  />
                ),
              },
            ]}
            data={serviceType}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
