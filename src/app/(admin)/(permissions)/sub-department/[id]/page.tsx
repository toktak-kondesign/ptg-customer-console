'use client';
import * as React from "react";
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import { useRouter } from 'next/navigation';
import { decryptId, encryptId } from '@/utils/idEncryption';
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import DataTable, { RowData } from "@/components/ui/table/DataTable";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import { Modal } from '@/components/ui/modal';
import { useModal } from '@/hooks/useModal';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import Radio from '@/components/form/input/Radio';
interface DepartmentFormData {
    id?: number;
    sub_department_code: string;
    sub_department_name: string;
    status: string;
}

export default function DepartmentPage() {
    const router = useRouter();
    const { isOpen, openModal, closeModal } = useModal();
    const [formData, setFormData] = React.useState<DepartmentFormData>({
        sub_department_code: '',
        sub_department_name: '',
        status: 'ใช้งาน'
    });
    const [isEditMode, setIsEditMode] = React.useState(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        if (type === 'radio') {
            setFormData(prev => ({ ...prev, [name]: value }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleStatusChange = (status: string) => {
        setFormData(prev => ({ ...prev, status }));
    };

    const handleOpenModal = (data?: RowData) => {
        if (data) {
            setFormData({
                id: data.id as number,
                sub_department_code: data.sub_department_code as string,
                sub_department_name: data.sub_department_name as string,
                status: data.status as string
            });
            setIsEditMode(true);
        } else {
            setFormData({
                sub_department_code: '',
                sub_department_name: '',
                status: 'ใช้งาน'
            });
            setIsEditMode(false);
        }
        openModal();
    };

    const handleSaveForm = () => {
        // Here you would implement the logic to save the form data
        console.log('Saving department data:', formData);

        // Show success message
        Swal.fire({
            title: 'สำเร็จ!',
            text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}ข้อมูลฝ่ายเรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง'
        });

        closeModal();
    };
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
            cancelButtonText: 'ยกเลิก'
        }).then((result: SweetAlertResult) => {
            if (result.isConfirmed) {
                // Delete logic here
                console.log(`Confirmed delete for ID: ${id}`);

                // Show success message
                Swal.fire(
                    'ลบแล้ว!',
                    'กลุ่มผู้ใช้ถูกลบเรียบร้อยแล้ว',
                    'success'
                );
            }
        });
    };

    return (
        <div className="w-full p-4">
            <PageBreadCrumb
                pageTitle="ข้อมูลฝ่าย"
                pageName={[
                    "จัดการผู้ใช้งาน",
                    "ข้อมูลหน่วยงาน",
                    "ข้อมูลฝ่าย"
                ]}
                paths={[
                    '',
                    '/department',
                    '/sub-department'
                ]}
            />

            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
                <div className="flex justify-between mb-2 mt-6 gap-2">
                    <div>
                        <h1 className="text-lg font-semibold">บริษัท พีทีจี เอ็นเนอร์ยี จำกัด (มหาชน)</h1>
                    </div>
                    <Button
                        size="sm"
                        variant="secondary"
                        className="primary-root text-white"
                        onClick={() => handleOpenModal()}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        เพิ่มข้อมูล
                    </Button>
                </div>
                <DataTable
                    className="text-sm"
                    columns={[
                        { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                        { id: 'sub_department_code', label: 'รหัสฝ่าย', align: 'left', nowrap: true, sortable: true },
                        { id: 'sub_department_name', label: 'ชื่อฝ่าย', align: 'left', sortable: true },
                        {
                            id: 'party_id',
                            label: 'ฝ่าย',
                            align: 'center',
                            renderCell: (value: string | number, row: RowData) => (
                                <Tooltip content="จัดการข้อมูลฝ่าย">
                                    <button
                                        onClick={() => router.push(`/department/detail/${encryptId(row.id)}`)}
                                        className="text-blue-600 hover:text-blue-800"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
                                        </svg>
                                    </button>
                                </Tooltip>
                            ),
                            sortable: false,
                        },
                        {
                            id: 'status',
                            label: 'สถานะ',
                            align: 'center',
                            sortable: true,
                            nowrap: true,
                            renderCell: (value) => <StatusBadge status={value as string} />
                        },
                        {
                            id: 'actions',
                            label: 'ดำเนินการ',
                            align: 'center',
                            width: '100px',
                            renderCell: (value: string | number, row: RowData) => (
                                <div className="flex gap-2 justify-center">
                                    <Tooltip content="แก้ไข">
                                        <button
                                            onClick={() => handleOpenModal(row)}
                                            className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 hover:text-white"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                                            </svg>
                                        </button>
                                    </Tooltip>

                                    <Tooltip content="ลบ">
                                        <button
                                            onClick={() => handleDelete(row.id)}
                                            className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                            </svg>
                                        </button>
                                    </Tooltip>
                                </div>
                            ),
                            nowrap: true,
                            sortable: false,
                        },
                    ]}
                    data={[
                        {
                            id: 1,
                            sub_department_code: 'PTG-SALE0001',
                            sub_department_name: 'ฝ่ายบริหารงานขาย',
                            party_id: 1,
                            status: 'ใช้งาน'
                        },
                        {
                            id: 2,
                            sub_department_code: 'PTG-SALE0002',
                            sub_department_name: 'ฝ่ายบริหารงานขาย',
                            party_id: 1,
                            status: 'ใช้งาน'
                        }
                    ]}
                />
            </div>

            {/* Department Form Modal */}
            <Modal
                isOpen={isOpen}
                onClose={closeModal}
                className="max-w-[584px] p-5 lg:p-8"
            >
                <form>
                    <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
                        {isEditMode ? 'แก้ไขข้อมูลฝ่าย' : 'เพิ่มข้อมูลฝ่าย'}
                    </h4>

                    <h1 className="mb-4 text-base font-semibold text-gray-700">บริษัท พีทีจี เอ็นเนอร์ยี จำกัด (มหาชน)</h1>

                    <div className="grid grid-cols-1 gap-x-6 gap-y-5">
                        <div className="col-span-1">
                            <Label>รหัสฝ่าย</Label>
                            <Input
                                type="text"
                                name="sub_department_code"
                                defaultValue={(formData.sub_department_code as string)}
                                onChange={handleInputChange}
                                placeholder="รหัสฝ่าย"
                            />
                        </div>

                        <div className="col-span-1">
                            <Label>ชื่อฝ่าย</Label>
                            <Input
                                type="text"
                                name="sub_department_name"
                                defaultValue={(formData.sub_department_name as string)}
                                onChange={handleInputChange}
                                placeholder="ชื่อฝ่าย"
                            />
                        </div>

                        <div className="col-span-1">
                            <Label>สถานะ</Label>
                            <div className="flex gap-6 mt-2">
                                <Radio
                                    id="status-active"
                                    name="status"
                                    value="ใช้งาน"
                                    label="เปิด"
                                    checked={formData.status === 'ใช้งาน'}
                                    onChange={() => handleStatusChange('ใช้งาน')}
                                />
                                <Radio
                                    id="status-inactive"
                                    name="status"
                                    value="ไม่ใช้งาน"
                                    label="ปิด"
                                    checked={formData.status === 'ไม่ใช้งาน'}
                                    onChange={() => handleStatusChange('ไม่ใช้งาน')}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-end w-full gap-3 mt-6">

                        <Button size="sm" onClick={handleSaveForm}>
                            {isEditMode ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
                        </Button>
                        <Button size="sm" variant="outline" onClick={closeModal}>
                            ยกเลิก
                        </Button>
                    </div>
                </form>
            </Modal>

        </div>
    );
}