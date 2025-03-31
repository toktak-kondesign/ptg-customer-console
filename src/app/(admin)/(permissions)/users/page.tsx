'use client';
import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";


export default function UserStaffPage() {
    const params = useParams();
    const encryptedId = params.id as string;
    const isEditMode = encryptedId !== 'new';

    // Get original ID if we're in edit mode
    return (
        <div className="p-6">
            <PageBreadCrumb
                pageTitle="รายชื่อผู้เข้าใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "ผู้เข้าใช้งาน",
                    isEditMode ? "แก้ไขสิทธิ์การใช้งาน" : "กำหนดสิทธิ์การใช้งาน"
                ]}
                paths={[
                    '',
                    '/user-groups'
                ]}
            />
        </div>
    );
}