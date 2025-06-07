"use client";
import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import { formatDateTime } from "@/utils/dateUtils"; // นำเข้าฟังก์ชัน
import TableActions from "@/components/ui/table/TableActions";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import Datepicker from "@/components/form/Datepicker";
import callApi, { API_BASE_URL } from "@/services/api";
import dayjs from "dayjs";
import { useAuth } from "@/context/auth/AuthContext";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import TextArea from "@/components/form/input/TextArea";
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

interface Problem {
  id: number;
  equipment: Equipment | null;
  description: string;
  additionalDetails: string;
  repairItem: string[];
  repairType: ReactSelectOption | null;
  attachedFiles?: File[];
}
interface ReactSelectOption {
  value: string;
  label: string;
  option?: EquipmentOption;
}

export default function UserGroupFormPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEditMode = id !== "new";
  const [fileError, setFileError] = useState("");
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [repairItems, setRepairItems] = useState<string[]>([]);
  const [repairOptions, setRepairOptions] = useState<any[]>([]);
  const [userData, setUserData] = useState<User>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [requestDate, setRequestDate] = useState<string>(
    dayjs().format("YYYY-MM-DD")
  );

  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [problemDetails, setProblemDetails] = useState<Problem[]>([]);
  const [newProblem, setNewProblem] = useState<Problem>({
    id: 0,
    equipment: null,
    description: "",
    additionalDetails: "",
    repairItem: [],
    repairType: null,
  });

  useEffect(() => {
    if (!user) return;
    const fetchUserData = async () => {
      try {
        const responseEditData = await callApi<User>(
          `${API_BASE_URL}/v1/users/view/${user.user_id}`,
          "GET"
        );
        console.log("EDIT :: ", responseEditData);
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

  // useEffect(() => {
  //   if (isEditMode) {
  //   }
  // }, [isEditMode, id]);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Show success message
    Swal.fire({
      title: "บันทึกสำเร็จ!",
      text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ประเภทงานซ่อมเรียบร้อยแล้ว`,
      icon: "success",
      confirmButtonText: "ตกลง",
    }).then(() => {
      // Navigate back to the list page
      router.push("/repair-service-records");
    });
  };

  // Handle cancel
  const handleCancel = () => {
    router.push("/repair-service-records");
  };

  const handleAddProblem = () => {
    if (equipmentDetail) {
      setProblemDetails([
        ...problemDetails,
        {
          ...newProblem,
          id: problemDetails.length + 1,
          equipment: equipmentDetail,
          repairItem: repairItems,
          repairType: selectedOptionRepairType,
          attachedFiles: attachedFiles,
        },
      ]);
      setNewProblem({
        id: 0,
        equipment: null,
        description: "",
        additionalDetails: "",
        repairItem: [],
        repairType: null,
      });
      setAttachedFiles([]);
      setEquipmentDetail(null);
      setSelectedOptionRepairType(null);
      setRepairItems([]);
      setRepairOptions([]);
    }
  };

  const handleDeleteProblem = (id: number | string) => {
    setProblemDetails(problemDetails.filter((item) => item.id !== id));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return; // nothing selected or input cleared
    }

    const file = fileList[0];

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
      "image/png",
      "image/jpeg",
    ];

    const maxSizeMB = 25;

    if (!allowedTypes.includes(file.type)) {
      setFileError("ไฟล์ไม่รองรับ กรุณาเลือก .PDF .XLSX .DOCX .PNG .JPG");
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      setFileError(`ขนาดไฟล์ต้องไม่เกิน ${maxSizeMB}MB`);
      return;
    }

    setFileError("");
    if (event.target.files) {
      setAttachedFiles([...attachedFiles, ...Array.from(event.target.files)]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number | string) => {
    setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
  };

  // ใช้ useEffect เพื่อตั้งค่า Interval สำหรับอัปเดตเวลาทุกวินาที
  useEffect(() => {
    // ตั้งค่า Interval เพื่ออัปเดต currentTime ทุกๆ 1000 มิลลิวินาที (1 วินาที)
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    // ฟังก์ชัน Cleanup: ล้าง Interval เมื่อคอมโพเนนต์ถูกถอดออกจาก DOM
    return () => clearInterval(timerId);
  }, []);

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/repair_type`,
      "POST",
      {
        search: inputValue,
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const loadEquipmentOptions = async (
    inputValue: string,
    repairTypeId: string
  ): Promise<Equipment[]> => {
    if (!repairTypeId) return [];
    const data = await callApi<Equipment[]>(
      `${API_BASE_URL}/v1/select/EquipmentsByRepair_list/${repairTypeId}`,
      "POST",
      { search: inputValue, length: "-1" }
    );
    return data.map((item: Equipment) => ({
      ...item,
      value: item.id,
      label: item.text, // assuming name is a string
    }));
  };

  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return [];
    const data = await callApi<any[]>(
      `${API_BASE_URL}/v1/select/repairListByRepairType/${repairTypeId}`,
      "POST"
    );
    setRepairOptions(data);
  };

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
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* <div className="w-full max-w-2xl"> */}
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
                  <Datepicker
                    defaultDate={requestDate}
                    formatCallback={formatDateToGregorian}
                    onDateChange={(date) => setRequestDate(date)}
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
              <h2 className="mb-4 text-lg font-semibold">
                รายละเอียดการแจ้งซ่อม
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    ระบุประเภท: <span className="text-red-500"> *</span>
                  </label>
                  <AsyncSelect<ReactSelectOption, false>
                    instanceId="my-repair-type-select"
                    cacheOptions
                    defaultOptions
                    loadOptions={loadRepairTypeOptions}
                    onChange={(option) => {
                      setSelectedOptionRepairType(option);
                      setEquipmentDetail(null);
                      loadRepairItemOptions(option?.value || "");
                    }}
                    value={selectedOptionRepairType}
                    placeholder="ค้นหา..."
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    เลขทะเบียน/เลขเครื่องยนต์:{" "}
                    <span className="text-red-500"> *</span>
                  </label>
                  <AsyncSelect
                    instanceId="my-equipment-select"
                    cacheOptions
                    loadOptions={(inputValue) =>
                      loadEquipmentOptions(
                        inputValue,
                        selectedOptionRepairType?.value || ""
                      )
                    }
                    defaultOptions
                    placeholder="ค้นหา..."
                    value={equipmentDetail}
                    onChange={setEquipmentDetail}
                    isDisabled={!selectedOptionRepairType}
                  />
                </div>
              </div>

              {/* ข้อมูลอุปกรณ์ */}
              {equipmentDetail && (
                <div className="mt-4">
                  <h3 className="text-md mb-2 font-semibold">ข้อมูลอุปกรณ์</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เลขทะเบียน:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.xVehicleID_c ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เลขเครื่องยนต์:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.Model ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        ประเภทอุปกรณ์:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.equipType_name ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        เบอร์:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.empPhone ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        ยี่ห้อ:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.Brand ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    <div className="mb-2">
                      <label className="mb-1 block text-sm font-medium">
                        รุ่น:
                      </label>
                      <input
                        type="text"
                        value={equipmentDetail.option.xBrand_c ?? ""}
                        disabled
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                  </div>

                  {/* ผู้ครอบครอง */}
                  <div className="mt-4">
                    <label className="mb-1 block text-sm font-medium">
                      ผู้ครอบครอง:
                    </label>
                    <input
                      type="text"
                      value={equipmentDetail.option.empName ?? ""}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>
              )}

              <div className="mt-4">
                <h2 className="mb-4 text-lg font-semibold">
                  รายละเอียดของปัญหาที่แจ้งซ่อม{" "}
                  <span className="text-red-500"> *</span>
                </h2>
                {repairOptions.map((item) => (
                  <div key={item.id}>
                    <input
                      type="checkbox"
                      value={item.id}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setRepairItems([...repairItems, item.id]);
                        } else {
                          setRepairItems(
                            repairItems.filter((i) => i !== item.id)
                          );
                        }
                      }}
                    />
                    <label className="ml-2">{item.text}</label>{" "}
                    {/* <-- use item.text here */}
                  </div>
                ))}
                <TextArea
                  placeholder="ระบุรายละเอียดเพิ่มเติม"
                  value={newProblem.additionalDetails}
                  onChange={(value) =>
                    setNewProblem({
                      ...newProblem,
                      additionalDetails: value,
                    })
                  }
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
                ></TextArea>
                {/* <div className="rounded-md border p-4"> */}
                <h2 className="mb-4 text-lg font-semibold">เอกสารแนบ</h2>
                <div className="mt-4">
                  {/* <label className="block text-sm font-medium">เอกสารแนบ:</label> */}
                  <div className="flex flex-col gap-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".pdf,.xlsx,.docx,.png,.jpg"
                      onChange={handleFileUpload}
                      className="w-full rounded-md border p-2"
                    />
                    <p className="text-xs text-grey-200">
                      ** เอกสารแนบต้องเป็นไฟล์ .PDF .XLSX .DOCX .PNG .JPG
                      ขนาดไม่เกิน 25MB
                    </p>
                    {fileError && (
                      <p className="text-xs text-red-600 font-medium">
                        {fileError}
                      </p>
                    )}
                  </div>
                  <table className="mt-2 w-6/12 table-auto border-collapse">
                    <thead>
                      <tr className="text-left text-sm font-semibold text-gray-600">
                        <th className="border bg-gray-200 p-2 text-center">
                          #
                        </th>
                        <th className="border bg-gray-200 p-2">ชื่อไฟล์</th>
                        <th className="border bg-gray-200 p-2 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {attachedFiles.map((file, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="border p-2 text-sm text-gray-700 text-center">
                            {index + 1}
                          </td>
                          <td className="border p-2 text-sm text-gray-700 truncate">
                            {file.name}
                          </td>
                          <td className="border p-2 text-center">
                            <Tooltip content="ลบ">
                              <button
                                type="button"
                                onClick={() => removeFile(index)}
                                className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  strokeWidth={1.5}
                                  stroke="currentColor"
                                  className="h-5 w-5"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                  />
                                </svg>
                              </button>
                            </Tooltip>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* <ul className="mt-5"> */}
                  {/* <ul className="mt-2 space-y-2">
                      {attachedFiles.map((file, index) => (
                        <li
                          key={index}
                          className="justify-left flex items-center rounded-lg p-1"
                        >
                          <span className="truncate py-1 text-sm font-medium text-gray-700">
                            {++index}. {file.name} &nbsp;&nbsp;
                          </span>
                          
                          <div className={`flex justify-center gap-2`}>
                            <Tooltip content="ลบ">
                              <button
                                type="button"
                                onClick={() => removeFile(index)}
                                className="inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-red-600 hover:text-white dark:bg-red-600 dark:hover:bg-red-700"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  strokeWidth={1.5}
                                  stroke="currentColor"
                                  className="h-5 w-5"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                  />
                                </svg>
                              </button>
                            </Tooltip>
                          </div>
                        </li>
                      ))}
                    </ul> */}
                  {/* </ul> */}
                </div>
                <div className="mt-4 flex justify-start">
                  <button
                    type="button"
                    onClick={handleAddProblem}
                    className="rounded-md bg-blue-500 px-4 py-2 text-white"
                  >
                    [+] เพิ่มรายการ
                  </button>
                </div>
              </div>

              <hr className="my-4" />
              <div className="mt-4">
                <h3 className="text-md mb-2 font-semibold">
                  รายการที่แจ้งซ่อม
                </h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="border bg-gray-200 p-2">ลำดับ</th>
                      <th className="border bg-gray-200 p-2">
                        เลขทะเบียนรถ/เลขเครื่องยนต์
                      </th>
                      <th className="border bg-gray-200 p-2">
                        รายละเอียดของปัญหาที่แจ้งซ่อม
                      </th>
                      <th className="border bg-gray-200 p-2">ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {problemDetails.length > 0 &&
                      problemDetails.map((problem) => (
                        <tr key={problem.id}>
                          <td className="border p-2 text-center">
                            {problem.id}
                          </td>
                          <td className="border p-2">
                            {problem.equipment?.option.xVehicleID_c}
                            <br />
                            {problem.equipment?.option.Model} :{" "}
                            {problem.equipment?.option.equipType_name}
                            <br />
                            {problem.equipment?.option.Brand}
                          </td>
                          <td className="border p-2">
                            {problem.additionalDetails}
                          </td>
                          <td className="border p-2">
                            <TableActions
                              id={problem.id} // Encrypt the ID for security in URLs
                              onDelete={(id) => handleDeleteProblem(id)}
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="flex justify-end space-x-4 border-t pt-6">
            <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
            >
              {isEditMode ? "บันทึกการเปลี่ยนแปลง" : "บันทึก"}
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
    </div>
  );
}
