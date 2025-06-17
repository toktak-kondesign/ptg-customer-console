"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { formatDateTime, formatDate } from "@/utils/dateUtils"; // นำเข้าฟังก์ชัน
import callApi, { API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/auth/AuthContext";
import Star from "@/components/ui/badges/StarDisplay";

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

export interface User {
  running_no: number;
  user_id: string;
  prefix_id: string;
  prefix_name: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  fullName_th: string;
  fullName_en: string;
  company_id: string;
  company_code: string;
  company_name: string;
  is_mainCompany: number;
  part_id: string | null;
  part_name: string | null;
  department_id: string | null;
  department_name: string | null;
  subdepartment_id: string | null;
  subdepartment_name: string | null;
  positions: string | null;
  phone: string | null;
  email: string;
  password: string;
  username: string | null;
  group_id: string;
  group_name: string;
  hascode: string | null;
  status: number;
  last_visit_date: string;
  create_date: string | null;
  create_by: string | null;
  createByfullName: string | null;
  update_date: string | null;
  update_by: string | null;
  electronic_signature: string | null;
  action_name: string | null;
  empCode: string;
}
export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
}

export interface Option {
  id: string;
  text: string;
}
export interface EquipmentOption {
  Id: number;
  ref_company: string;
  EquipID: string;
  InActive: number;
  Description: string;
  StatusID: string;
  SerialNum: string;
  Brand: string;
  Model: string;
  equipType_code: string;
  Comments: any;
  xBrand_c: string;
  xFuelType_c: any;
  xFuelType2_c: any;
  xGasTank_c: any;
  xgpS_c: any;
  xHorsepower_c: any;
  xrfiD_c: any;
  xTow_c: any;
  xTrafficCone_c: any;
  xVehicleID_c: string;
  xWheel_c: number;
  xWorkType_c: any;
  xHead_c: any;
  xTrail_c: number;
  xCarTail_c: any;
  xTypeAcc_c: any;
  xGasType_c: any;
  xIsCrane_c: number;
  create_by: any;
  create_date: any;
  update_by: any;
  update_date: any;
  xColor_c: any;
  company_id: string;
  Equipments_id: string;
  empCode: any;
  repair_type_id: string;
  xVehicleIDNGV_c: any;
  XEquipTD_c: any;
  equipType_name: string;
  empPhone: string;
  empName: string;
}

export default function UserGroupFormPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== "new";
  const [createdDate, setCreatedDate] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [requestDate, setRequestDate] = useState<Date>(new Date());
  const [userData, setUserData] = useState<User>();
  const [mainData, setMainData] = useState<ServiceReqData>();
  const [problemDetails, setProblemDetails] = useState<ServiceReqListData[]>(
    []
  );

  useEffect(() => {
    if (!user) return;
    const fetchUserData = async () => {
      try {
        const responseEditData = await callApi<User>(
          `${API_BASE_URL}/v1/users/view/${user.user_id}`,
          "GET"
        );
        setUserData({
          ...responseEditData,
          password: "",
          department_id: responseEditData.department_id ?? "",
          subdepartment_id: responseEditData.subdepartment_id ?? "",
        });
      } catch (error) {
        console.error("Error loading user data:", error);
      }
    };
    fetchUserData();
  }, [user]);

  useEffect(() => {
    const fetchEditData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<ServiceReqData>(
            `${API_BASE_URL}/v1/repair-service-records/view/${id}`,
            "GET"
          );
          setMainData(responseEditData);
          setCreatedDate(responseEditData.create_date);
          setRequestDate(new Date(responseEditData.serviceReq_date));
          setProblemDetails(responseEditData.serviceReqListData);
        } catch (error) {
          console.error("Error loading user data:", error);
        }
      }
    };
    fetchEditData();
  }, [id, isEditMode, router]);

  useEffect(() => {
    if (isEditMode && createdDate) {
      setCurrentTime(new Date(createdDate));
      return;
    }
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timerId);
  }, [isEditMode, createdDate]);

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="บันทึกรายการแจ้งซ่อม"
        pageName={[
          "แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์",
          "บันทึกรายการแจ้งซ่อม",
          isEditMode
            ? "แก้ไขบันทึกรายการแจ้งซ่อม"
            : "เพิ่มบันทึกรายการแจ้งซ่อม",
        ]}
        paths={["", "/repair-service-records"]}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form>
          <div className="space-y-6">
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">วันที่</h2>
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
                    value={user?.user_name ?? ""}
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
                      value={userData?.empCode ?? ""}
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
                      value={userData?.positions ?? ""}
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
                    value={userData?.company_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ฝ่าย:
                  </label>
                  <input
                    type="text"
                    value={userData?.part_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    แผนก:
                  </label>
                  <input
                    type="text"
                    value={userData?.department_name ?? ""}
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
                    value={userData?.subdepartment_name ?? ""}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <div className="mt-4">
                <h3 className="text-md mb-2 font-semibold">
                  รายการที่แจ้งซ่อม
                </h3>
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr>
                      <th className="border bg-gray-200 p-2 text-center">
                        ลำดับ
                      </th>
                      <th className="border bg-gray-200 p-2 text-center">
                        เลขทะเบียนรถ / รายละเอียดอุปกรณ์
                      </th>
                      <th className="border bg-gray-200 p-2 text-center">
                        รายละเอียดของปัญหาที่แจ้งซ่อม
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {problemDetails.length > 0 ? (
                      problemDetails.map((problem, index) => {
                        const item = problem.repair_list; // เพราะเป็น array
                        return (
                          <tr key={problem.running_no}>
                            <td className="border p-2 text-center">
                              {index + 1}
                            </td>
                            <td className="border p-2">
                              <strong>ทะเบียน:</strong>{" "}
                              {problem?.xVehicleID_c ?? "-"}
                              <br />
                              <strong>อุปกรณ์:</strong>{" "}
                              {problem?.EquipDescription ?? "-"}
                              <br />
                              <strong>ผู้รับผิดชอบ:</strong>{" "}
                              {problem?.empName || "-"}
                            </td>
                            <td className="border p-2">
                              {item?.length > 0 ? (
                                <ul className="list-disc pl-4">
                                  {item.map((repair) => (
                                    <li key={repair.repair_list_id}>
                                      {repair.repair_list_name}
                                    </li>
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
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="border p-4 text-center text-gray-500"
                        >
                          ไม่พบรายการ
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            {mainData?.is_assessment === 1 && (
              <div className="rounded-md border p-4">
                <div className="mt-4">
                  <h3 className="text-md mb-2 font-semibold">
                    การประเมินความพึงพอใจ
                  </h3>
                  <Star rating={mainData?.assessment_star ?? 0} />
                  <p>ความเห็นของผู้รับบริการ : {mainData?.assessment_remark}</p>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
