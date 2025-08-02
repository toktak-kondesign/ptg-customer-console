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

    const isValid = (val: any) => val !== null && val !== "" && val !== undefined;

    useEffect(() => {
        const fetchEditData = async () => {
            try {
                const responseEditData = await callApi<ServiceReqData>(
                    `${API_BASE_URL}/v1/repair-service-approve/view/${id}`,
                    "GET"
                );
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

    // Handle cancel
    const handleCancel = () => {
        // Close window since this is for LINE approval
        window.close();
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
                }).then(() => window.close());
            }
        } catch (error: any) {
            showApiErrorAlert(error);
        }
    };

    return (
        <div className="p-4 md:p-6 bg-gray-100 min-h-screen">
            <div className="rounded-lg bg-white p-4 md:p-8 shadow">
                <h1 className="text-2xl font-bold mb-6 text-center">อนุมัติใบแจ้งซ่อม (ผจก.ฝ่าย)</h1>

                <div className="space-y-6">
                    <div className="rounded-md border p-2 md:p-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">
                                    วันที่แจ้งซ่อม:
                                </label>
                                <input
                                    type="text"
                                    value={formatDateTime(currentTime)}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">
                                    วันที่ต้องการเข้ารับบริการ :
                                </label>
                                <input
                                    type="text"
                                    value={formatDate(requestDate)}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                        </div>
                    </div>

                    {/* ข้อมูลผู้แจ้งซ่อม */}
                    <div className="rounded-md border p-4">
                        <h2 className="mb-4 text-lg font-semibold">ข้อมูลผู้แจ้งซ่อม</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">
                                    ชื่อผู้แจ้งซ่อม:
                                </label>
                                <input
                                    type="text"
                                    value={mainData?.create_by_name ?? ""}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                            <div className="mb-2 flex gap-4 grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">
                                        รหัสพนักงาน:
                                    </label>
                                    <input
                                        type="text"
                                        value={mainData?.empCode ?? ""}
                                        disabled
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="mb-1 block text-sm font-medium">
                                        ตำแหน่ง :
                                    </label>
                                    <input
                                        type="text"
                                        value={mainData?.positions ?? ""}
                                        disabled
                                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                                    />
                                </div>
                            </div>
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">
                                    บริษัท:
                                </label>
                                <input
                                    type="text"
                                    value={companyData?.company_name ?? ""}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                                <input
                                    type="text"
                                    value={partData?.part_name ?? ""}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">แผนก:</label>
                                <input
                                    type="text"
                                    value={departmentData?.department_name ?? ""}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                            <div className="mb-2">
                                <label className="mb-1 block text-sm font-medium">
                                    หน่วยงาน:
                                </label>
                                <input
                                    type="text"
                                    value={subDepartmentData?.subdepartment_name ?? ""}
                                    disabled
                                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-md border p-4">
                        <div className="mt-4 overflow-scroll">
                            <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3>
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
                                                        {problem.FileData?.length > 0
                                                            ? problem.FileData.map(
                                                                (att: any, idx: number) => (
                                                                    <a
                                                                        key={idx}
                                                                        href={att?.linkFile}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="block text-blue-600 underline hover:text-blue-800 cursor-pointer"
                                                                    >
                                                                        {att.file_name}
                                                                    </a>
                                                                )
                                                            )
                                                            : ""}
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
                    </div>
                </div>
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
                    <div className="flex justify-end space-x-4 border-t pt-6">
                        {!isViewMode && (
                            <button
                                type="submit"
                                className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
                            >
                                บันทึก
                            </button>
                        )}

                        {isViewMode ? (
                            <button
                                type="button"
                                onClick={() => window.close()}
                                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
                            >
                                ปิด
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
                            >
                                ยกเลิก
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
