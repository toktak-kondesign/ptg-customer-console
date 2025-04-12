'use client';
import * as React from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import StatusBadge from '@/components/ui/badges/StatusBadge';
import Button from '@/components/ui/button/Button';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import { encryptId, decryptId } from '@/utils/idEncryption';

import SearchForm from './searchForm';

export default function UserStaffPage() {
  const router = useRouter();

  // State for search filters
  //const [searchTerm, setSearchTerm] = useState<string>('');
  //const [statusFilter, setStatusFilter] = useState<string>('');

  const handleDelete = (id: string | number) => {
    // If id is an encrypted string, decrypt it to get the original numeric ID
    const numericId = typeof id === 'string' ? decryptId(id) : id;
    console.log(`Delete user group with ID: ${id} (decrypted: ${numericId})`);
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบกลุ่มผู้ใช้นี้ใช่หรือไม่?',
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
        Swal.fire('ลบแล้ว!', 'กลุ่มผู้ใช้ถูกลบเรียบร้อยแล้ว', 'success');
      }
    });
  };
  const originalData = [
    {
      id: 1,
      thai_name: 'คุปติกร ดำเนิน',
      eng_name: 'Kupthikorn Damnoen',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'kupthikorn@example.com',
      user_group: 'ผู้ดูแลระบบ',
      status: 'ใช้งาน',
      record_date: '10/03/2567',
      last_login: '31/03/2567 19:30 น.',
      creator: 'ผู้ดูแลระบบ',
      created_at: '10/03/2567 09:15 น.',
    },
    {
      id: 2,
      thai_name: 'สมชาย ใจดี',
      eng_name: 'Somchai Jaidee',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'somchai@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ใช้งาน',
      record_date: '12/03/2567',
      last_login: '30/03/2567 15:45 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '12/03/2567 14:30 น.',
    },
    {
      id: 3,
      thai_name: 'สมศรี มีสุข',
      eng_name: 'Somsri Meesuk',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'somsri@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ใช้งาน',
      record_date: '15/03/2567',
      last_login: '31/03/2567 10:15 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '15/03/2567 08:45 น.',
    },
    {
      id: 4,
      thai_name: 'วิชัย รักเรียน',
      eng_name: 'Wichai Rakriean',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'wichai@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ใช้งาน',
      record_date: '17/03/2567',
      last_login: '29/03/2567 14:22 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '17/03/2567 09:30 น.',
    },
    {
      id: 5,
      thai_name: 'นภาพร ใจเย็น',
      eng_name: 'Napaporn Jaiyen',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'napaporn@example.com',
      user_group: 'ผู้จัดการ',
      status: 'ใช้งาน',
      record_date: '18/03/2567',
      last_login: '31/03/2567 08:55 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '18/03/2567 10:40 น.',
    },
    {
      id: 6,
      thai_name: 'ธนวัฒน์ มั่งมี',
      eng_name: 'Thanawat Mangmee',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'thanawat@example.com',
      user_group: 'ผู้จัดการ',
      status: 'ไม่ใช้งาน',
      record_date: '20/03/2567',
      last_login: '25/03/2567 16:10 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '20/03/2567 11:25 น.',
    },
    {
      id: 7,
      thai_name: 'กรรณิการ์ พร้อมสุข',
      eng_name: 'Kannika Promsuk',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'kannika@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ใช้งาน',
      record_date: '21/03/2567',
      last_login: '30/03/2567 09:45 น.',
      creator: 'สมชาย ใจดี',
      created_at: '21/03/2567 13:15 น.',
    },
    {
      id: 8,
      thai_name: 'อนุชา วงศ์สวัสดิ์',
      eng_name: 'Anucha Wongsawat',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'anucha@example.com',
      user_group: 'ผู้จัดการ',
      status: 'ใช้งาน',
      record_date: '22/03/2567',
      last_login: '31/03/2567 11:30 น.',
      creator: 'สมชาย ใจดี',
      created_at: '22/03/2567 14:20 น.',
    },
    {
      id: 9,
      thai_name: 'พิมพ์ชนก แสนดี',
      eng_name: 'Pimchanok Saendee',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'pimchanok@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ใช้งาน',
      record_date: '23/03/2567',
      last_login: '30/03/2567 13:50 น.',
      creator: 'สมชาย ใจดี',
      created_at: '23/03/2567 09:50 น.',
    },
    {
      id: 10,
      thai_name: 'สุทธิพงษ์ พงษ์สุทธิ',
      eng_name: 'Suttipong Pongsuthi',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'suttipong@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ไม่ใช้งาน',
      record_date: '24/03/2567',
      last_login: '27/03/2567 10:05 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '24/03/2567 15:40 น.',
    },
    {
      id: 11,
      thai_name: 'มนตรี ศรีสุข',
      eng_name: 'Montree Srisuk',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'montree@example.com',
      user_group: 'เจ้าหน้าที่',
      status: 'ใช้งาน',
      record_date: '25/03/2567',
      last_login: '31/03/2567 14:15 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '25/03/2567 11:10 น.',
    },
    {
      id: 12,
      thai_name: 'รัตนา เจริญศรี',
      eng_name: 'Rattana Jaroensri',
      company: 'xxxxxxxxxxx',
      division: 'xxxxxxxxxxx',
      department: 'xxxxxxxxxxx',
      agency: 'xxxxxxxxxxx',
      email: 'rattana@example.com',
      user_group: 'ผู้จัดการ',
      status: 'ใช้งาน',
      record_date: '28/03/2567',
      last_login: '31/03/2567 16:40 น.',
      creator: 'คุปติกร ดำเนิน',
      created_at: '28/03/2567 08:30 น.',
    },
  ];

  // Use original data with numeric IDs for display
  const userGroups: RowData[] = originalData;

  return (
    <div className="p-2">
      <PageBreadCrumb
        pageTitle="รายชื่อผู้เข้าใช้งาน"
        pageName={['จัดการผู้ใช้งาน', 'รายชื่อผู้เข้าใช้งาน']}
        paths={['', '/user-groups']}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <SearchForm />

        <div className="mt-3">
          <div className="flex justify-end mb-3">
            <Button
              size="sm"
              variant="secondary"
              className="mt-4"
              onClick={() => router.push('/users/form/new')}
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
          <DataTable
            className="text-sm"
            id="users-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'thai_name',
                label: 'ชื่อ-นามสกุล (ไทย)',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'eng_name',
                label: 'ชื่อ-นามสกุล (อังกฤษ)',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'company',
                label: 'บริษัท',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'division',
                label: 'ฝ่าย',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'department',
                label: 'แผนก',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'agency',
                label: 'หน่วยงาน',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              { id: 'email', label: 'อีเมล', align: 'left', nowrap: true, sortable: true },
              {
                id: 'user_group',
                label: 'กลุ่มผู้ใช้งานระบบ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => (
                  <StatusBadge
                    className="text-center whitespace-nowrap px-4"
                    status={value as string}
                  />
                ),
              },
              {
                id: 'record_date',
                label: 'วันที่บันทึก',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'last_login',
                label: 'เข้าใช้งานล่าสุด',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'creator',
                label: 'ผู้บันทึกรายการ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'created_at',
                label: 'วันที่ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: true,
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
                    editHref="/users/form"
                    onDelete={(id) => handleDelete(id)}
                  />
                ),
              },
            ]}
            data={userGroups}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
