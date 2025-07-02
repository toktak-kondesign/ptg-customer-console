'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import TableActions from '@/components/ui/table/TableActions';
import Select2 from '@/components/ui/select/Select2';
import ProjectModal from '@/components/ui/modal/ProjectModal';
import { encryptId, decryptId } from '@/utils/idEncryption';
import DataTable, { RowData } from '@/components/ui/table/DataTable';

interface EquipmentData {
  registrationNumber: string;
  engineNumber: string;
  equipmentType: string;
  phoneNumber: string;
  brand: string;
  model: string;
  employeeId: string;
  name: string;
}
export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== 'new';

  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('');

  // ข้อมูล options สำหรับ โครงการ
  const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string }>>([
    { value: 'M01-0001', label: 'M01-0001:xxxxxxxxxxxxxx' },
    { value: 'M01-0002', label: 'M01-0002:xxxxxxxxxxxxxx' },
    { value: 'M01-0003', label: 'M01-0003:xxxxxxxxxxxxxx' },
    { value: 'M01-0004', label: 'M01-0004:xxxxxxxxxxxxxx' },
  ]);

  const [equipmentOptions, setEquipmentOptions] = useState<Array<{ value: string; label: string }>>(
    [
      { value: '001', label: 'xxxxxxxxxxxxxx' },
      { value: '002', label: 'xxxxxxxxxxxxxx' },
      { value: '003', label: 'xxxxxxxxxxxxxx' },
      { value: '004', label: 'xxxxxxxxxxxxxx' },
    ],
  );

  // ฟังก์ชันสำหรับการเพิ่มโครงการใหม่
  const handleAddNewProject = (projectData: { name: string; code: string }) => {
    // สร้าง project ใหม่และเพิ่มลงใน options
    const newProjectValue = `project-${Date.now()}`;
    const newOption = {
      value: newProjectValue,
      label: `${projectData.name} (${projectData.code})`,
    };

    // Update projectOptions และ select โครงการใหม่
    // หมายเหตุ: ในการพัฒนาจริงคุณควรใช้ API เพื่อบันทึกข้อมูลลงฐานข้อมูล
    // จากนั้นค่อยดึงข้อมูลมาแสดงใหม่
    setProjectOptions([...projectOptions, newOption]);
    setSelectedProject(newProjectValue);

    // แสดงข้อความแจ้งเตือนการเพิ่มโครงการสำเร็จ
    Swal.fire({
      title: 'เพิ่มโครงการสำเร็จ',
      text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    });
  };

  const handleDelete = (id: string | number) => {
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบประเภทแก๊สนี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก',
    }).then((result) => {
      if (result.isConfirmed) {
        // ลบข้อมูลใน local state (สมมติข้อมูลเก็บในตัวแปร state ชื่อ data)
        setData((prevData) => prevData.filter((item) => item.id !== id));

        Swal.fire('ลบแล้ว!', 'ข้อมูลประเภทแก๊สถูกลบเรียบร้อยแล้ว', 'success');
      }
    });
  };

  const originalData = [
    {
      id: 1,
      name: 'M01-0001<br/>xxxxxxxxxxxxxx',
      quantity: '1',
      treasury: 'CRT/กล่อง',
      remaining: '4',
    },
    {
      id: 2,
      name: 'M01-0002<br/>xxxxxxxxxxxxxx',
      quantity: '5',
      treasury: 'CRT/กล่อง',
      remaining: '3',
    },
  ];
  const assignTask: RowData[] = originalData;
  const [data, setData] = useState<RowData[]>([]);
  const [equipmentDetails, setEquipmentDetails] = useState<EquipmentData | null>(null);
  const handleChangeEqu = (id: string | number, value: string) => {
    const idStr = id.toString(); // แปลงก่อนใช้
    setData((prev) =>
      prev.map((row) => (row.id.toString() === idStr ? { ...row, equ: value } : row)),
    );
  };

  const equipmentData: { [key: string]: EquipmentData } = {
    REG001: {
      registrationNumber: 'กก-81 สุรินทร์',
      engineNumber: 'ENG-8888',
      equipmentType: 'รถเก๋ง',
      phoneNumber: '081-123-4567',
      brand: 'Toyota',
      model: 'Camry',
      employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
      name: 'ประกาศิต ศรีมุกดา',
    },
    ENG002: {
      registrationNumber: 'กก-99 กรุงเทพมหานคร',
      engineNumber: 'ENG-5678',
      equipmentType: 'รถเก๋ง',
      phoneNumber: '081-123-4567',
      brand: 'Toyota',
      model: 'Yaris',
      employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
      name: 'ประกาศิต ศรีมุกดา',
    },
    // ... ข้อมูลอุปกรณ์อื่น ๆ
  };

  useEffect(() => {
    if (selectedEquipment && equipmentData[selectedEquipment]) {
      setEquipmentDetails(equipmentData[selectedEquipment]);
    } else {
      setEquipmentDetails(null);
    }
  }, [selectedEquipment, equipmentData]);

  useEffect(() => {
    if (isEditMode) {
    }
  }, [isEditMode, id]);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Show success message
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    }).then(() => {
      // Navigate back to the list page
      router.push('/repair-spare-parts');
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/repair-spare-parts');
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกเบิกอะไหล่"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'บันทึกเบิกอะไหล่', 'เพิ่มคำขอเบิก']}
        paths={['', '/repair-spare-parts', '']}
      />

      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
              <div className="mb-2">
                <label className="mb-1 block text-sm font-medium">รายการแจ้งซ่อม</label>
                <div className="relative overflow-visible">
                  <Select2
                    options={equipmentOptions}
                    value={selectedEquipment}
                    onChange={(value) => setSelectedEquipment(value)}
                    placeholder="เลือกรายการแจ้งซ่อม"
                    className="flex-1"
                    isSearchable={true}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
              <div className="mb-2">
                <label className="mb-2 block text-sm font-medium">
                  ชื่ออุปกรณ์ : 82-0145 นศ | A2-1:รถสิบล้อปากโม่
                </label>
                <label className="mb-1 block text-sm font-medium">
                  ต้องการเบิกสินค้าดังต่อไปนี้
                </label>
                <Select2
                  options={projectOptions}
                  value={selectedProject}
                  onChange={(value) => setSelectedProject(value)}
                  placeholder="ค้นหา"
                  className="flex-1"
                  isSearchable={true}
                />
              </div>
            </div>
            <div className="mt-5 mb-5">
              <DataTable
                className="w-full text-sm"
                id="user-groups-table"
                columns={[
                  { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                  {
                    id: 'name',
                    label: 'ชื่ออุปกรณ์',
                    align: 'left',
                    nowrap: true,
                    sortable: true,
                    renderCell: (value) => (
                      <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                    ),
                  },
                  {
                    id: 'quantity',
                    label: 'จำนวน',
                    align: 'left',
                    nowrap: true,
                    sortable: false,
                    renderCell: (_, row) => (
                      <input
                        type="number"
                        value={row.quantity || ''}
                        onChange={(e) => handleChangeEqu(row.id.toString(), e.target.value)}
                        className="w-20 px-2 py-1 border border-gray-300 rounded bg-white text-black"
                      />
                    ),
                  },
                  {
                    id: 'treasury',
                    label: 'หน่วยนับ',
                    align: 'left',
                    nowrap: true,
                    sortable: true,
                    renderCell: (value) => (
                      <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                    ),
                  },
                  {
                    id: 'remaining',
                    label: 'คงเหลือ',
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
                      <TableActions id={encryptId(row.id)} onDelete={(id) => handleDelete(id)} />
                    ),
                  },
                ]}
                data={assignTask}
                hasPagination={false}
                initialPageSize={10}
                pageSizeOptions={[10, 25, 50, 100]}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
            >
              {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
            >
              ยกเลิก
            </button>
          </div>
        </form>
      </div>

      {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />
    </div>
  );
}
