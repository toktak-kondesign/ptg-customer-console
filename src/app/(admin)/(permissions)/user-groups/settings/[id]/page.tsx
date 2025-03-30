'use client';
import * as React from "react";
import { useState, useEffect, ReactNode } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { Accordion, AccordionItem as Item } from "@szhsin/react-accordion";
import Swal from "sweetalert2";
import Button from "@/components/ui/button/Button";
import { decryptId } from "@/utils/idEncryption";
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import { FaPlus } from "react-icons/fa";

export default function UserGroupSettingsPage() {
    const router = useRouter();
    const params = useParams();
    const encryptedId = params.id as string;
    const isEditMode = encryptedId !== 'new';

    // Get original ID if we're in edit mode
    const originalId = isEditMode ? decryptId(encryptedId) : null;
    // State for user group details
    const [groupDetails, setGroupDetails] = useState({
        name: '',
        description: '',
        status: 'ใช้งาน',
    });

    // State to track permissions
    const [permissions, setPermissions] = useState({
        // Dashboard permissions
        viewDashboard: false,

        // User management permissions
        viewUsers: false,
        createUsers: false,
        editUsers: false,
        deleteUsers: false,

        // User group permissions
        viewUserGroups: false,
        createUserGroups: false,
        editUserGroups: false,
        deleteUserGroups: false,

        // System settings permissions
        viewSettings: false,
        editSettings: false
    });

    // Load user group data if in edit mode
    useEffect(() => {
        if (isEditMode && originalId) {
            // In a real app, this would be an API call
            console.log(`Loading user group with ID: ${originalId}`);

            // Mock data for demonstration
            if (originalId === 1) {
                setGroupDetails({
                    name: 'เจ้าหน้าที่',
                    description: 'กลุ่มเจ้าหน้าที่ทั่วไปที่ใช้งานระบบ',
                    status: 'ใช้งาน',
                });

                setPermissions({
                    // Dashboard permissions
                    viewDashboard: true,

                    // User management permissions
                    viewUsers: true,
                    createUsers: false,
                    editUsers: false,
                    deleteUsers: false,

                    // User group permissions
                    viewUserGroups: true,
                    createUserGroups: false,
                    editUserGroups: false,
                    deleteUserGroups: false,

                    // System settings permissions
                    viewSettings: false,
                    editSettings: false
                });
            } else if (originalId === 2) {
                // Admin permissions
                setGroupDetails({
                    name: 'ผู้ดูแลระบบ',
                    description: 'กลุ่มผู้ดูแลระบบที่มีสิทธิ์เต็ม',
                    status: 'ใช้งาน',
                });

                // Set all permissions to true for admin
                setPermissions({
                    viewDashboard: true,
                    viewUsers: true,
                    createUsers: true,
                    editUsers: true,
                    deleteUsers: true,
                    viewUserGroups: true,
                    createUserGroups: true,
                    editUserGroups: true,
                    deleteUserGroups: true,
                    viewSettings: true,
                    editSettings: true
                });
            }
        }
    }, [isEditMode, originalId]);

    // Handle input changes for group details
    // const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    //     const { name, value } = e.target;
    //     setGroupDetails(prev => ({
    //         ...prev,
    //         [name]: value
    //     }));
    // };

    // Handle permission changes
    const handlePermissionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setPermissions(prev => ({
            ...prev,
            [name]: checked
        }));
    };

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Log the data that would be sent to the API
        console.log('Group Details:', groupDetails);
        console.log('Permissions:', permissions);

        // Show success message
        Swal.fire({
            title: 'สำเร็จ!',
            text: `บันทึกสิทธิ์การใช้งานสำหรับกลุ่ม '${groupDetails.name}' เรียบร้อยแล้ว`,
            icon: 'success',
            confirmButtonText: 'ตกลง'
        }).then(() => {
            // Navigate back to the user groups page
            router.push('/user-groups');
        });
    };

    // Define types for the AccordionItem props
    interface AccordionItemProps {
        header: ReactNode;
        className?: string;
        children?: ReactNode;
        initialEntered?: boolean;
    }

    // Custom AccordionItem component with proper styling
    const AccordionItem: React.FC<AccordionItemProps> = ({ header, children, ...rest }) => (
        <Item
            {...rest}
            header={({ state: { isEnter } }) => (
                <>
                    <div className="flex flex-1">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4 me-2 mt-1">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 0 1 1.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.559.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 0 1-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 0 1-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 0 1 .12-1.45l.773-.773a1.125 1.125 0 0 1 1.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894Z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                        </svg>



                        {header}</div>
                    {isEnter ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                        </svg>
                    )}
                </>
            )}
            className="border-b"
            buttonProps={{
                className: ({ isEnter }) =>
                    `flex w-full p-4 text-left hover:bg-slate-100 ${isEnter && "bg-slate-200"}`
            }}
            contentProps={{
                className: "transition-height duration-200 ease-out"
            }}
            panelProps={{ className: "p-4" }}
        >
            {children}
        </Item>
    );

    // มอดูลสำหรับการวางแผนบำรุงรักษา
    const [modulesPm] = useState([
        { id: 1, name: "จัดการแผนบำรุงรักษา" },
        { id: 2, name: "ตรวจสอบรายการตามแผน" },
        { id: 3, name: "บันทึกแจ้งซ่อม" },
        { id: 4, name: "จัดการงานซ่อม" },
        { id: 5, name: "บันทึกผลการซ่อม" },
    ]);
    // มอดูลสำหรับการตั้งค่าระบบ
    const [modulesSetting] = useState([
        { id: 1, name: "ประเภทงานซ่อม" },
        {
            id: 2,
            name: "ข้อมูลอุปกรณ์",
            children: [
                { id: 21, name: "ประเภทอุปกรณ์" },
                { id: 22, name: "ข้อมูล Brand" },
                { id: 23, name: "รายการอุปกรณ์" }
            ]
        },
        { id: 3, name: "Supplier" },
        { id: 4, name: "บริษัทในเครือ" },
        { id: 5, name: "บริษัทผู้รับเหมา" },
    ]);

    // Permission checkbox component to standardize the UI
    const PermissionCheckbox = ({
        label,
        name,
        checked,
        onChange
    }: {
        label: string;
        name: string;
        checked: boolean;
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    }) => (
        <div className="flex items-center mb-3">
            <input
                id={name}
                name={name}
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
            />
            <label htmlFor={name} className="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300">
                {label}
            </label>
        </div>
    );

    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="กำหนดสิทธิ์การใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "กลุ่มผู้เข้าใช้งาน",
                    isEditMode ? "แก้ไขสิทธิ์การใช้งาน" : "กำหนดสิทธิ์การใช้งาน"
                ]}
                paths={[
                    '',
                    '/user-groups'
                ]}
            />

            <form onSubmit={handleSubmit}>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <p className="text-base font-medium">กลุ่ม : {groupDetails.name}</p>
                            <span className="text-gray-500 text-sm italic">{groupDetails.description}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <h2 className="text-lg font-medium mb-4">กำหนดสิทธิ์การใช้งาน</h2>

                    <Accordion transition transitionTimeout={200}>
                        {/* Dashboard Permission Section */}
                        <AccordionItem header="วางแผนการบำรุงรักษา" initialEntered>
                            <div>
                                <table className="w-full border-collapse text-sm border border-gray-200">
                                    <thead className="bg-gray-200">
                                        <tr>
                                            <th className="text-center p-1 border">ลำดับ</th>
                                            <th className="text-center p-1 border">Module Name</th>
                                            <th className="text-center p-1 border w-16">Read</th>
                                            <th className="text-center p-1 border w-16">Add</th>
                                            <th className="text-center p-1 border w-16">Update</th>
                                            <th className="text-center p-1 border w-16">Delete</th>
                                            <th className="text-center p- border w-20">ดำเนินการ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {modulesPm.map((module, index) => (
                                            <tr key={module.id} className="border">
                                                <td className="text-center p-2 border">{index + 1}</td>
                                                <td className="text-left p-2 border">{module.name}</td>
                                                {[...Array(4)].map((_, i) => (
                                                    <td key={i} className="text-center p-2 border">
                                                        <input type="checkbox" className="w-4 h-4" />
                                                    </td>
                                                ))}
                                                <td className="flex justify-center p-2">
                                                    <Tooltip content="ลบ">
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                        </svg>
                                                    </Tooltip>
                                                </td>
                                            </tr>
                                        ))}
                                        <tr className="bg-gray-100">
                                            <td className="text-center p-2 border"></td>
                                            <td className="text-left p-2 border">
                                                <select className="w-full p-1 border rounded">
                                                    <option>--- Select Module ---</option>
                                                </select>
                                            </td>
                                            {[...Array(4)].map((_, i) => (
                                                <td key={i} className="text-center p-2 border">
                                                    <input type="checkbox" className="w-4 h-4" />
                                                </td>
                                            ))}
                                            <td className="text-center p-2 border">
                                                <Tooltip content="เพิ่มระบบงาน">
                                                    <button type="button" className="text-green-600 hover:text-green-800">
                                                        <FaPlus />
                                                    </button>
                                                </Tooltip>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </AccordionItem>

                        {/* User Management Permission Section */}
                        <AccordionItem header="ตั้งค่าข้อมูลพื้นฐาน">
                            <div>
                                <table className="w-full border-collapse text-sm border border-gray-200">
                                    <thead className="bg-gray-200">
                                        <tr>
                                            <th className="text-center p-1 border">ลำดับ</th>
                                            <th className="text-center p-1 border">Module Name</th>
                                            <th className="text-center p-1 border w-16">Read</th>
                                            <th className="text-center p-1 border w-16">Add</th>
                                            <th className="text-center p-1 border w-16">Update</th>
                                            <th className="text-center p-1 border w-16">Delete</th>
                                            <th className="text-center p- border w-20">ดำเนินการ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {modulesSetting.map((module, index) => (
                                            <React.Fragment key={module.id}>
                                                <tr className="border">
                                                    <td className="text-center p-2 border">{index + 1}</td>
                                                    <td className="text-left p-2 border font-medium">{module.name}</td>
                                                    {[...Array(4)].map((_, i) => (
                                                        <td key={i} className="text-center p-2 border">
                                                            <input type="checkbox" className="w-4 h-4" />
                                                        </td>
                                                    ))}
                                                    <td className="flex justify-center p-2">
                                                        <Tooltip content="ลบ">
                                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                            </svg>
                                                        </Tooltip>
                                                    </td>
                                                </tr>
                                                {/* Render child modules if they exist */}
                                                {module.children && module.children.map((child) => (
                                                    <tr key={child.id} className="border bg-gray-50">
                                                        <td className="text-center p-2 border"></td>
                                                        <td className="text-left p-2 border pl-6">
                                                            <div className="flex items-center">
                                                                <span className="text-gray-500 mr-2">└</span>
                                                                {child.name}
                                                            </div>
                                                        </td>
                                                        {[...Array(4)].map((_, i) => (
                                                            <td key={i} className="text-center p-2 border">
                                                                <input type="checkbox" className="w-4 h-4" />
                                                            </td>
                                                        ))}
                                                        <td className="flex justify-center p-2">
                                                            <Tooltip content="ลบ">
                                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                                </svg>
                                                            </Tooltip>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </React.Fragment>
                                        ))}
                                        <tr className="bg-gray-100">
                                            <td className="text-center p-2 border"></td>
                                            <td className="text-left p-2 border">
                                                <select className="w-full p-1 border rounded">
                                                    <option>--- Select Module ---</option>
                                                </select>
                                            </td>
                                            {[...Array(4)].map((_, i) => (
                                                <td key={i} className="text-center p-2 border">
                                                    <input type="checkbox" className="w-4 h-4" />
                                                </td>
                                            ))}
                                            <td className="text-center p-2 border">
                                                <Tooltip content="เพิ่มระบบงาน">
                                                    <button type="button" className="text-green-600 hover:text-green-800">
                                                        <FaPlus />
                                                    </button>
                                                </Tooltip>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </AccordionItem>

                        {/* User Group Permission Section */}
                        <AccordionItem header="การจัดการกลุ่มผู้ใช้งาน (User Group Management)">
                            <div className="ml-4">
                                <PermissionCheckbox
                                    label="ดูรายการกลุ่มผู้ใช้งาน"
                                    name="viewUserGroups"
                                    checked={permissions.viewUserGroups}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="เพิ่มกลุ่มผู้ใช้งาน"
                                    name="createUserGroups"
                                    checked={permissions.createUserGroups}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="แก้ไขกลุ่มผู้ใช้งาน"
                                    name="editUserGroups"
                                    checked={permissions.editUserGroups}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="ลบกลุ่มผู้ใช้งาน"
                                    name="deleteUserGroups"
                                    checked={permissions.deleteUserGroups}
                                    onChange={handlePermissionChange}
                                />
                            </div>
                        </AccordionItem>

                        {/* System Settings Permission Section */}
                        <AccordionItem header="การตั้งค่าระบบ (System Settings)">
                            <div className="ml-4">
                                <PermissionCheckbox
                                    label="ดูการตั้งค่าระบบ"
                                    name="viewSettings"
                                    checked={permissions.viewSettings}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="แก้ไขการตั้งค่าระบบ"
                                    name="editSettings"
                                    checked={permissions.editSettings}
                                    onChange={handlePermissionChange}
                                />
                            </div>
                        </AccordionItem>
                    </Accordion>

                    <div className="flex gap-4 justify-end mt-6">

                        <Button
                            variant="primary"
                            size="sm"
                            className="primary-root"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>

                            บันทึก
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push('/user-groups')}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                            </svg>

                            ยกเลิก
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}