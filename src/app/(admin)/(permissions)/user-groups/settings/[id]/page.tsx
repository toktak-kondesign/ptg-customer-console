'use client';
import * as React from "react";
import { useState, useEffect, ReactNode } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { Accordion, AccordionItem as Item } from "@szhsin/react-accordion";
import Swal from "sweetalert2";
import Button from "@/components/ui/button/Button";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import { decryptId } from "@/utils/idEncryption";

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
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setGroupDetails(prev => ({
            ...prev,
            [name]: value
        }));
    };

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
                    <div className="flex flex-1">{header}</div>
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
                    <h2 className="text-lg font-medium mb-4">ข้อมูลกลุ่มผู้ใช้งาน</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <Label>ชื่อกลุ่ม</Label>
                            <Input
                                name="name"
                                defaultValue={groupDetails.name}
                                onChange={handleInputChange}
                                disabled={isEditMode} // Can't change the name in edit mode
                                placeholder="ชื่อกลุ่มผู้ใช้งาน"
                            />
                        </div>

                        <div>
                            <Label>คำอธิบาย</Label>
                            <Input
                                name="description"
                                defaultValue={groupDetails.description}
                                onChange={handleInputChange}
                                placeholder="คำอธิบายกลุ่มผู้ใช้งาน"
                            />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <h2 className="text-lg font-medium mb-4">กำหนดสิทธิ์การใช้งาน</h2>

                    <Accordion transition transitionTimeout={200}>
                        {/* Dashboard Permission Section */}
                        <AccordionItem header="แดชบอร์ด (Dashboard)" initialEntered>
                            <div className="ml-4">
                                <PermissionCheckbox
                                    label="ดูแดชบอร์ด"
                                    name="viewDashboard"
                                    checked={permissions.viewDashboard}
                                    onChange={handlePermissionChange}
                                />
                            </div>
                        </AccordionItem>

                        {/* User Management Permission Section */}
                        <AccordionItem header="การจัดการผู้ใช้งาน (User Management)">
                            <div className="ml-4">
                                <PermissionCheckbox
                                    label="ดูรายการผู้ใช้งาน"
                                    name="viewUsers"
                                    checked={permissions.viewUsers}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="เพิ่มผู้ใช้งาน"
                                    name="createUsers"
                                    checked={permissions.createUsers}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="แก้ไขผู้ใช้งาน"
                                    name="editUsers"
                                    checked={permissions.editUsers}
                                    onChange={handlePermissionChange}
                                />
                                <PermissionCheckbox
                                    label="ลบผู้ใช้งาน"
                                    name="deleteUsers"
                                    checked={permissions.deleteUsers}
                                    onChange={handlePermissionChange}
                                />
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
                            variant="outline"
                            onClick={() => router.push('/user-groups')}
                        >
                            ยกเลิก
                        </Button>
                        <Button
                            variant="primary"
                        >
                            บันทึก
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}