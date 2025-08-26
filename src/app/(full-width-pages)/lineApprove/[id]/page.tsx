"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import TextArea from "@/components/form/input/TextArea";
import Radio from "@/components/form/input/Radio";
import { formatDateTime, formatDate } from "@/utils/dateUtils";
import callApi, { API_BASE_URL } from "@/services/api";
import { useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { showApiErrorAlert } from "@/utils/errorHandler";
import Image from "next/image";

interface FileAttachment {
    file_id: string;
    file_name: string;
    file_path: string;
    linkFile: string;
    file_type: string;
    file_size: number;
    create_date?: string;
    create_by?: number;
}

interface LightboxProps {
    isOpen: boolean;
    imageUrl: string;
    onClose: () => void;
}

const Lightbox = ({ isOpen, imageUrl, onClose }: LightboxProps) => {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div className="relative max-w-4xl max-h-[90vh] overflow-auto">
                <button
                    className="absolute top-2 right-2 bg-white rounded-full p-2 text-black hover:bg-gray-200"
                    onClick={onClose}
                >
                    ✕
                </button>
                <img
                    src={imageUrl}
                    alt="Full size image"
                    className="max-w-full max-h-[90vh] object-contain"
                />
            </div>
        </div>
    );
};

interface ServiceReqData {
    running_no: number;
    serviceReq_id: string;
    ticket_no: string;
    serviceReq_date: string;
    create_date: string;
    create_by: number;
    create_by_name: string;
    empCode: string;
    positions: string;
    company_id: string;
    part_id: string;
    department_id: string;
    subdepartment_id: string;
    update_date: string;
    update_by: any;
    cancel_date_date: any;
    cancel_date_by: any;
    cancel_reason: string;
    is_assessment: any;
    serviceStatus_id: number;
    repair_type_id: string;
    approve_date: any;
    approve_by: any;
    approve_remark: any;
    send_back_date: string;
    send_back_by: number;
    send_back_reason: string;
    assessment_remark: string;
    assessment_star: string | number | null;
    serviceReqListData: ServiceReqListData[];
    FileData?: FileAttachment[];
}

interface ServiceReqListData {
    running_no: number;
    serviceReqList_id: string;
    EquipID: string;
    EquipDescription: string;
    xVehicleID_c: string;
    EquipEmpCode: string;
    empName: string;
    repair_list_id: string;
    problem_detail: string;
    create_date: string;
    create_by: number;
    update_date: string;
    update_by: any;
    repair_type_id: string;
    serviceReq_id: string;
    is_assign: number;
    FileData: any[];
    repair_list: RepairList[];
}

interface RepairList {
    running_no?: number;
    repair_list_id: string;
    repair_type_id?: string;
    repair_list_name: string;
    image_name?: string;
    hour?: number;
    minute?: number;
    status?: number;
    create_date?: any;
    create_by?: any;
    update_date?: string;
    update_by?: number;
    is_delete?: number;
    delete_date?: any;
    delete_by?: any;
}

interface Company {
    parent_company_id: string;
    company_code: string;
    company_name: string;
    tax_id: string;
    contact_name: string;
    email: string;
    phone: string;
    fax: string;
    address: string;
    province_id: string;
    district_id: string;
    subdistrict_id: string;
    zipcode: string | null;
    status: number;
    is_mainCompany: number;
}

interface Part {
    id: number;
    running_no: number;
    part_id: string;
    company_id: string;
    part_code: string;
    part_name: string;
    status: number;
    create_date: any;
    create_by: any;
    update_date: any;
    update_by: any;
    ref_OrgUnitID: any;
}

interface Department {
    id: number;
    running_no: number;
    department_id: string;
    part_id: string;
    department_code: string;
    department_name: string;
    status: number;
    create_date: any;
    create_by: any;
    update_date: any;
    update_by: any;
}

interface SubDepartment {
    id: number;
    running_no: number;
    subdepartment_id: string;
    department_id: string;
    subdepartment_code: string;
    subdepartment_name: string;
    status: number;
    create_date: string;
    create_by: number;
    update_date: string;
    update_by: any;
}

export default function LineApproveForm() {
    const searchParams = useSearchParams();
    const mode = searchParams.get("mode"); // 'view'
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const isViewMode = mode === "view";
    const [checked, setChecked] = useState<number>(1);
    const [reason, setReason] = useState<string>(""); // textarea value
    const [createdDate, setCreatedDate] = useState<string | null>(null);
    const [currentTime, setCurrentTime] = useState<Date>(new Date());
    const [requestDate, setRequestDate] = useState<Date>(new Date());
    const [companyData, setCompanyData] = useState<Company>();
    const [partData, setPartData] = useState<Part>();
    const [departmentData, setDepartmentData] = useState<Department>();
    const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
    const [mainData, setMainData] = useState<ServiceReqData>();
    const [problemDetails, setProblemDetails] = useState<ServiceReqListData[]>(
        []
    );
    const [lightbox, setLightbox] = useState<{ isOpen: boolean, imageUrl: string }>({ isOpen: false, imageUrl: "" });
    const liffId = process.env.NEXT_PUBLIC_LIFF_ID
    const isValid = (val: any) => val !== null && val !== "" && val !== undefined;

    /* init line liff */
    useEffect(() => {
        // Define async function inside
        const initLiff = async () => {
            const liff = (await import('@line/liff')).default
            try {
                await liff.init({ liffId });
            } catch (error) {
                console.error('liff init error', error instanceof Error ? error.message : 'Unknown error occurred');
            }
            if (!liff.isLoggedIn()) {
                liff.login();
            }
        }

        // Call the async function
        initLiff();
    }, [liffId]) // Add empty dependency array to run only once
    /* init line liff */
    useEffect(() => {
        const fetchEditData = async () => {
            try {
                const responseEditData = await callApi<ServiceReqData>(
                    `${API_BASE_URL}/v1/repair-service-approve/view/${id}`,
                    "GET"
                );
                //console.log('check response:::', responseEditData);
                setMainData(responseEditData);
                setCreatedDate(responseEditData.create_date);
                setRequestDate(new Date(responseEditData.serviceReq_date));
                setProblemDetails(responseEditData.serviceReqListData);

                if (isValid(responseEditData.part_id)) {
                    fetchPartData(responseEditData.part_id);
                }
                if (isValid(responseEditData.company_id)) {
                    fetchCompanyData(responseEditData.company_id);
                }
                if (isValid(responseEditData.department_id)) {
                    fetchDepartmentData(responseEditData.department_id);
                }
                if (isValid(responseEditData.subdepartment_id)) {
                    fetchSubDepartmentData(responseEditData.subdepartment_id);
                }
            } catch (error) {
                console.error("Error loading user data:", error);
            }
        };
        fetchEditData();
    }, [id, router]);

    const fetchCompanyData = async (id: string) => {
        try {
            const responseEditData = await callApi<Company>(
                `${API_BASE_URL}/v1/companys/view/${id}`,
                "GET"
            );
            setCompanyData(responseEditData);
        } catch (error) {
            console.error("Error loading data:", error);
        }
    };

    const fetchPartData = async (id: string) => {
        try {
            const responseEditData = await callApi<Part>(
                `${API_BASE_URL}/v1/parts/view/${id}`,
                "GET"
            );
            setPartData(responseEditData);
        } catch (error) {
            console.error("Error loading data:", error);
        }
    };

    const fetchDepartmentData = async (id: string) => {
        try {
            const responseDepartmentData = await callApi<Department>(
                `${API_BASE_URL}/v1/departments/view/${id}`,
                "GET"
            );
            setDepartmentData(responseDepartmentData);
        } catch (error) {
            console.error("Error loading user data:", error);
        }
    };

    const fetchSubDepartmentData = async (id: string) => {
        try {
            const responseDepartmentData = await callApi<SubDepartment>(
                `${API_BASE_URL}/v1/subdepartment/view/${id}`,
                "GET"
            );
            setSubDepartmentData(responseDepartmentData);
        } catch (error) {
            console.error("Error loading user data:", error);
        }
    };

    useEffect(() => {
        if (createdDate) {
            setCurrentTime(new Date(createdDate));
            return;
        }
    }, [createdDate]);

    // Handle window closing with LIFF support
    const handleCloseWindow = async () => {
        try {
            // Import and check if we're in Line browser
            const liff = (await import('@line/liff')).default;
            const isInClient = await liff.isInClient();
            if (isInClient) {
                // We're in Line browser, use LIFF API
                liff.closeWindow();
            } else {
                // Regular browser
                window.close();
            }
        } catch (error) {
            console.error('Error closing window:', error instanceof Error ? error.message : 'Unknown error');
            // Fallback to window.close() if error occurs
            window.close();
        }
    };

    // Handle cancel
    const handleCancel = () => {
        // Close window since this is for LINE approval
        handleCloseWindow();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (checked === 1) {
            Swal.fire({
                icon: "warning",
                title: "ระบุสถานะ",
                text: "กรุณาระบุสถานะ อนุมัติ หรือ ไม่อนุมัติ",
            });
            return;
        }

        const formData = new FormData();
        formData.append("serviceStatus_id", checked.toString());
        formData.append("approve_remark", reason.trim());

        const method = "POST";
        const url = `${API_BASE_URL}/v1/repair-service-approve/update/${id}`;

        try {
            const response = await callApi<any>(url, method, formData);
            if (response) {
                Swal.fire({
                    title: "สำเร็จ!",
                    text: `บันทึกสถานะอนุมัติใบแจ้งซ่อมเรียบร้อยแล้ว`,
                    icon: "success",
                    showConfirmButton: false,
                    timer: 1500,
                    timerProgressBar: true,
                }).then(() => handleCloseWindow());
            }
        } catch (error: any) {
            showApiErrorAlert(error);
        }
    };

    return (
        <div className="p-2 md:p-6 bg-gray-100 min-h-screen">
            <Lightbox
                isOpen={lightbox.isOpen}
                imageUrl={lightbox.imageUrl}
                onClose={() => setLightbox({ isOpen: false, imageUrl: "" })}
            />
            <div className="flex justify-center items-center mb-3 mt-5">
                <Image
                    width={154}
                    height={32}
                    className="dark:hidden"
                    src="/images/logo/logo.svg"
                    alt="Logo"
                    priority
                    style={{ height: 'auto' }}
                />
            </div>
            <div className="rounded-lg bg-white p-2 md:p-8 shadow">
                <h1 className="text-2xl font-bold mb-6 text-center">อนุมัติใบแจ้งซ่อม (ผจก.ฝ่าย)</h1>


                {
                    (mainData === undefined) ? (
                        <div className="rounded-lg border border-green-200 bg-green-50 p-6 mb-6">
                            <div className="flex flex-col items-center text-center">
                                <div className="rounded-full bg-green-100 p-3 text-red-500 mb-3">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="18" y1="6" x2="6" y2="18"></line>
                                        <line x1="6" y1="6" x2="18" y2="18"></line>
                                    </svg>
                                </div>
                                <h3 className="text-lg font-semibold text-red-700 mb-1">&quot;ไม่พบข้อมูลใบแจ้งซ่อม&quot;</h3>
                                <button
                                    type="button"
                                    onClick={handleCloseWindow}
                                    className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                                >
                                    ปิดหน้านี้
                                </button>
                            </div>
                        </div>
                    ) :
                        mainData?.serviceStatus_id === 10 ? (
                            <div className="rounded-lg border border-red-200 bg-red-50 p-6 mb-6">
                                <div className="flex flex-col items-center text-center">
                                    <div className="rounded-full bg-red-100 p-3 text-red-500 mb-3">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-red-700 mb-1">ไม่อนุมัติ</h3>
                                    <p className="text-gray-600 mb-4">ใบแจ้งซ่อมนี้ไม่ได้รับการอนุมัติจากผู้จัดการฝ่าย</p>
                                    {mainData?.approve_remark && (
                                        <blockquote className="text-sm italic text-gray-900 dark:text-white mt-2 mb-4">
                                            <p>&ldquo;{mainData.approve_remark}&rdquo;</p>
                                        </blockquote>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => window.close()}
                                        className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                                    >
                                        ปิดหน้านี้
                                    </button>
                                </div>
                            </div>
                        ) : mainData?.serviceStatus_id !== 1 ? (
                            <div className="rounded-lg border border-green-200 bg-green-50 p-6 mb-6">
                                <div className="flex flex-col items-center text-center">
                                    <div className="rounded-full bg-green-100 p-3 text-green-500 mb-3">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M20 6L9 17l-5-5"></path>
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-green-700 mb-1">สถานะใบแจ้งซ่อมปัจจุบัน {mainData?.serviceStatus_id}</h3>
                                    <p className="text-gray-600 mb-4">ใบแจ้งซ่อมนี้ไม่ได้อยู่ในสถานะ <br></br>&quot;รอผู้จัดการฝ่ายอนุมัติ&quot;</p>
                                    <button
                                        type="button"
                                        onClick={handleCloseWindow}
                                        className="flex items-center justify-center rounded-md bg-gray-600 hover:bg-gray-700 px-4 py-2 text-white"
                                    >
                                        ปิดหน้านี้
                                    </button>
                                </div>
                            </div>
                        ) : null}




                {mainData?.serviceStatus_id === 1 && (
                    <div className="space-y-3">
                        <div className="rounded-md border p-2 md:p-4">
                            <div className="grid grid-cols-1 gap-1 md:grid-cols-2">
                                <div className="mb-0">
                                    <label className="block text-sm font-medium">
                                        <h6 className="text-md mb-2 font-semibold">เลขที่เอกสาร : <span className="text-[#fa8c2a]">{mainData?.ticket_no ?? ""}</span></h6>
                                    </label>
                                </div>
                                <div className="mb-0">
                                    <label className="block text-sm font-medium">
                                        <span className="text-[#8E8E8EFF]">วันที่แจ้งซ่อม : </span>{formatDateTime(currentTime)}
                                    </label>
                                </div>
                                <div className="mb-1">
                                    <label className="block text-sm font-medium">
                                        <span className="text-[#8E8E8EFF]">ชื่อผู้แจ้งซ่อม : </span>{mainData?.create_by_name ?? ""} [{mainData?.empCode ?? ""}]
                                    </label>
                                </div>
                                <div className="mb-2">
                                    <label className="block text-sm font-medium text-[#399CFFFF]">
                                        วันที่ต้องการเข้ารับบริการ :
                                    </label>
                                    <input
                                        type="text"
                                        value={formatDate(requestDate)}
                                        disabled
                                        className="w-full rounded-md border border-gray-300 px-3 py-1"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md border p-2">
                            <div className="mt-2">
                                <h6 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h6>

                                {/* Table for desktop (hidden on small screens) */}
                                <div className="hidden md:block overflow-auto">
                                    <table className="w-full text-sm border-collapse table-fixed">
                                        <thead>
                                            <tr>
                                                <th className="border bg-gray-200 p-2 text-center w-8">ลำดับ</th>
                                                <th className="border bg-gray-200 p-2 text-center min-w-[180px] w-1/4">เลขทะเบียนรถ / รายละเอียดอุปกรณ์</th>
                                                <th className="border bg-gray-200 p-2 text-center max-w-[500px] w-1/2">รายละเอียดของปัญหาที่แจ้งซ่อม</th>
                                                <th className="border bg-gray-200 p-2 text-center w-32">เอกสารแนบ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {problemDetails.length > 0 ? (
                                                problemDetails.map((problem, index) => {
                                                    const item = problem.repair_list; // เพราะเป็น array
                                                    return (
                                                        <tr key={problem.running_no}>
                                                            <td className="border p-2 text-center w-8">{index + 1}</td>
                                                            <td className="border p-2 align-top min-w-[180px] w-1/4">
                                                                <strong>ทะเบียน:</strong>{" "}
                                                                {problem?.xVehicleID_c ?? "-"}
                                                                <br />
                                                                <strong>อุปกรณ์:</strong>{" "}
                                                                {problem?.EquipDescription ?? "-"}
                                                                <br />
                                                                <strong>ผู้รับผิดชอบ:</strong>{" "}
                                                                {problem?.empName || "-"}
                                                            </td>
                                                            <td className="border p-2 align-top max-w-[500px] w-1/2 break-words whitespace-pre-line">
                                                                {item?.length > 0 ? (
                                                                    <ul className="list-disc pl-4">
                                                                        {item.map((repair) => (
                                                                            <li key={repair.repair_list_id}>{repair.repair_list_name}</li>
                                                                        ))}
                                                                    </ul>
                                                                ) : (
                                                                    <span>-</span>
                                                                )}
                                                                <div>
                                                                    <strong>รายละเอียดเพิ่มเติม:</strong>{" "}
                                                                    {problem?.problem_detail || "-"}
                                                                </div>
                                                            </td>
                                                            <td className="border border-gray-300 p-2 w-32 break-words whitespace-pre-line">
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    {problem.FileData?.length > 0
                                                                        ? problem.FileData.map((att: FileAttachment, idx: number) => {
                                                                            // Check if file is an image
                                                                            const isImage = att.file_type?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/i);

                                                                            return (
                                                                                <div key={idx} className="flex flex-col items-center">
                                                                                    {isImage ? (
                                                                                        // For images
                                                                                        <>
                                                                                            <div
                                                                                                className="cursor-pointer w-full h-20 relative overflow-hidden rounded border border-gray-200"
                                                                                                onClick={() => setLightbox({ isOpen: true, imageUrl: att.linkFile })}
                                                                                            >
                                                                                                <img
                                                                                                    src={att.linkFile}
                                                                                                    alt={att.file_name}
                                                                                                    className="w-full h-full object-cover"
                                                                                                />
                                                                                            </div>
                                                                                            <span className="text-xs mt-1 text-center line-clamp-1 w-full">
                                                                                                {att.file_name}
                                                                                            </span>
                                                                                        </>
                                                                                    ) : (
                                                                                        // For documents
                                                                                        <>
                                                                                            <a
                                                                                                href={att.linkFile}
                                                                                                target="_blank"
                                                                                                rel="noopener noreferrer"
                                                                                                className="w-full flex flex-col items-center"
                                                                                            >
                                                                                                <div className="w-full h-16 relative overflow-hidden rounded border border-gray-200 flex items-center justify-center bg-gray-50">
                                                                                                    <img
                                                                                                        src="/images/filesAttach.jpg"
                                                                                                        alt="Document"
                                                                                                        className="w-8 h-8 object-contain"
                                                                                                    />
                                                                                                </div>
                                                                                                <span className="text-xs mt-1 text-center line-clamp-1 w-full text-blue-600">
                                                                                                    {att.file_name}
                                                                                                </span>
                                                                                            </a>
                                                                                        </>
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        })
                                                                        : ""
                                                                    }
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            ) : (
                                                <tr>
                                                    <td colSpan={4} className="border p-4 text-center text-gray-500">
                                                        ไม่พบรายการ
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Card view for mobile */}
                                <div className="md:hidden space-y-4">
                                    {problemDetails.length > 0 ? (
                                        problemDetails.map((problem, index) => {
                                            const item = problem.repair_list;
                                            return (
                                                <div key={problem.running_no} className="bg-white rounded-lg shadow p-2 border border-gray-200">
                                                    <div className="flex justify-between items-center mb-3">
                                                        <div className="bg-blue-100 text-blue-800 font-semibold px-3 py-1 rounded-full text-xs">
                                                            รายการที่ {index + 1}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-3">
                                                        {/* Vehicle/Equipment info */}
                                                        <div className="bg-gray-50 p-1 rounded-md">
                                                            <h4 className="font-medium text-sm text-gray-500 mb-2">ข้อมูลอุปกรณ์</h4>
                                                            <div className="text-sm">
                                                                <div>
                                                                    <span className="text-gray-500">ทะเบียน:</span>
                                                                    <div className="font-medium">{problem?.xVehicleID_c ?? "-"} | {problem?.EquipDescription ?? "-"}</div>
                                                                </div>
                                                                <div>
                                                                    <span className="text-gray-500">ผู้รับผิดชอบ:</span>
                                                                    <div className="font-medium">{problem?.empName || "-"}</div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Problem details */}
                                                        <div>
                                                            <h4 className="font-medium text-sm mb-2">ปัญหา</h4>
                                                            {item?.length > 0 ? (
                                                                <ul className="list-disc pl-4 text-sm">
                                                                    {item.map((repair) => (
                                                                        <li key={repair.repair_list_id}>{repair.repair_list_name}</li>
                                                                    ))}
                                                                </ul>
                                                            ) : (
                                                                <span className="text-sm text-gray-500">-</span>
                                                            )}

                                                            <div className="mt-2 text-sm">
                                                                <span className="text-gray-500">รายละเอียดปัญหา</span>
                                                                <div className="whitespace-pre-line">{problem?.problem_detail || "-"}</div>
                                                            </div>
                                                        </div>

                                                        {/* Attachments */}
                                                        {problem.FileData && problem.FileData.length > 0 && (
                                                            <div>
                                                                <h4 className="font-medium text-sm mb-2">เอกสารแนบ</h4>
                                                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                                                    {problem.FileData.map((att: FileAttachment, idx: number) => {
                                                                        // Check if file is an image
                                                                        const isImage = att.file_type?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/i);

                                                                        return (
                                                                            <div key={idx} className="flex flex-col items-center">
                                                                                {isImage ? (
                                                                                    // For images
                                                                                    <>
                                                                                        <div
                                                                                            className="cursor-pointer w-full h-24 relative overflow-hidden rounded border border-gray-200"
                                                                                            onClick={() => setLightbox({ isOpen: true, imageUrl: att.linkFile })}
                                                                                        >
                                                                                            <img
                                                                                                src={att.linkFile}
                                                                                                alt={att.file_name}
                                                                                                className="w-full h-full object-cover"
                                                                                            />
                                                                                        </div>
                                                                                        <span className="text-xs mt-1 text-center line-clamp-1 w-full">
                                                                                            {att.file_name}
                                                                                        </span>
                                                                                    </>
                                                                                ) : (
                                                                                    // For documents
                                                                                    <>
                                                                                        <a
                                                                                            href={att.linkFile}
                                                                                            target="_blank"
                                                                                            rel="noopener noreferrer"
                                                                                            className="w-full flex flex-col items-center"
                                                                                        >
                                                                                            <div className="w-full h-20 relative overflow-hidden rounded border border-gray-200 flex items-center justify-center bg-gray-50">
                                                                                                <img
                                                                                                    src="/images/filesAttach.jpg"
                                                                                                    alt="Document"
                                                                                                    className="w-10 h-10 object-contain"
                                                                                                />
                                                                                            </div>
                                                                                            <span className="text-xs mt-1 text-center line-clamp-1 w-full text-blue-600">
                                                                                                {att.file_name}
                                                                                            </span>
                                                                                        </a>
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="bg-white rounded-lg shadow p-4 text-center text-gray-500">
                                            ไม่พบรายการ
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {mainData?.serviceStatus_id === 1 && (
                    <form onSubmit={handleSubmit}>
                        {!isViewMode && (
                            <div className="rounded-md mt-5 border p-4">
                                <h2 className="mb-4 text-lg font-semibold">สถานะ</h2>
                                <div className="mb-2 flex items-center space-x-4">
                                    <Radio
                                        label="รออนุมัติ"
                                        value="1"
                                        id="1"
                                        name="1"
                                        checked={checked === 1}
                                        onChange={() => setChecked(1)}
                                    />
                                    <Radio
                                        label="อนุมัติ"
                                        value="2"
                                        id="2"
                                        name="2"
                                        checked={checked === 2}
                                        onChange={() => setChecked(2)}
                                    />
                                    <Radio
                                        label="ไม่อนุมัติ"
                                        value="10"
                                        id="10"
                                        name="10"
                                        checked={checked === 10}
                                        onChange={() => setChecked(10)}
                                    />
                                </div>

                                <TextArea
                                    className="mt-2 w-full px-3 py-2"
                                    placeholder="ระบุเหตุผล"
                                    rows={4}
                                    value={reason}
                                    onChange={(value) => setReason(value)}
                                />
                            </div>
                        )}
                        <div className="flex justify-center space-x-4 border-t pt-6">

                            {isViewMode ? (
                                <button
                                    type="button"
                                    onClick={handleCloseWindow}
                                    className="flex items-center w-1/3 rounded-lg border border-gray-300 bg-gray-600 px-3 py-3 text-sm font-medium text-white justify-center transition hover:bg-gray-500"
                                >
                                    ปิด
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="flex items-center w-1/3 rounded-lg border border-gray-300 bg-gray-600 px-3 py-3 text-sm font-medium text-white justify-center transition hover:bg-gray-500"
                                >

                                    <img
                                        src="/images/cancel.svg"
                                        width={24}
                                        height={24}
                                        alt="Cancel"
                                        className="mr-2"
                                    />

                                    ยกเลิก
                                </button>
                            )}

                            {!isViewMode && (
                                <button
                                    type="submit"
                                    className="primary-root flex justify-center items-center w-2/3 rounded-lg px-3 py-3 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
                                >
                                    <img
                                        src="/images/approved.svg"
                                        width={24}
                                        height={24}
                                        alt="Approved"
                                        className="mr-2"
                                    />
                                    บันทึก
                                </button>
                            )}
                        </div>
                    </form>
                )}
            </div>
        </div >
    );
}
