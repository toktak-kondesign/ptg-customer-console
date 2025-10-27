"use client";
import * as React from "react";
import { useState, useEffect, ChangeEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import ImageUpload from "../../component/ImageUpload";
import Button from "@/components/ui/button/Button";
import callApi, { API_BASE_URL } from "@/services/api";
import Swal from "sweetalert2";
import { showApiErrorAlert } from "@/utils/errorHandler";

interface InsertItem {
  type_name: string;
  image_name: File | string;
  responsible: string;
  status: number;
  is_flagtype: number;
  is_manager_not_pprove: number;
  deleteFile?: 0 | 1;
  [key: string]: any;
}

interface ResponsibleItem {
  id: string;
  text: string;
}

export default function ServiceTypeFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || "new";
  const isEditMode = id !== "new";
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [insertData, setInsertData] = useState<InsertItem>({
    type_name: "",
    image_name: "",
    responsible: "",
    deleteFile: 0,
    status: 0,
    is_flagtype: 0,
    is_manager_not_pprove: 0,
  });
  const [responsibleData, setResponsibleData] = useState<ResponsibleItem[]>([]);

  useEffect(() => {
    const fetchServiceTypeData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/servicetype/view/${id}`,
            "GET"
          );

          console.log("EDIT :: ", responseEditData);
          setInsertData(responseEditData);
        } catch (error) {
          console.error("Error loading user data:", error);
          // router.push('/users');
        }
      }
    };

    const fetchServiceResponsibleData = async () => {
      try {
        const responseEditData = await callApi<ResponsibleItem[]>(
          `${API_BASE_URL}/v1/select/groupsBylogin`,
          "POST",
          {
            search: "",
            length: "-1", //ไม่ใส่มาก็ได้
            is_loginonly: "1",
          }
        );

        console.log("EDIT :: ", responseEditData);
        setResponsibleData(responseEditData);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    fetchServiceTypeData();
    fetchServiceResponsibleData();
  }, [id, isEditMode, router]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;
    if (type === "file" && files && files.length > 0) {
      setInsertData((prevData) => ({
        ...prevData,
        [name]: files[0],
      }));
    } else {
      setInsertData((prevData) => ({
        ...prevData,
        [name]:
          type === "radio"
            ? parseInt(value)
            : type === "checkbox"
            ? checked
              ? 1
              : 0
            : value,
      }));
    }
  };

  // const handleInputChangeisflagtype = (e) => {
  //   const { value } = e.target;
  //   setInsertData((prev) => ({
  //     ...prev,
  //     is_flagtype: Number(value), // แปลงเป็น number
  //   }));
  // };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const method = "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/servicetype/update/${id}`
      : `${API_BASE_URL}/v1/servicetype/insert`;

    const formData = new FormData();
    for (const key in insertData) {
      const value = insertData[key];
      if (value !== undefined && value !== null) {
        formData.append(key, value);
      }
    }

    try {
      // Don't set 'Content-Type' header manually for FormData
      const response = await callApi<any>(url, method, formData);

      if (response) {
        setIsLoading(false);
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ประเภทซ่อมเรียบร้อยแล้ว`,
          icon: "success",
          confirmButtonText: "ตกลง",
        }).then(() => router.push("/service-type"));
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    }
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    console.log("target", e.target);

    setInsertData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="ประเภทงานซ่อม"
        pageName={[
          "ตั้งค่าข้อมูลพื้นฐาน",
          "ประเภทงานซ่อม",
          isEditMode ? "แก้ไขประเภทงานซ่อม" : "เพิ่มประเภทงานซ่อม",
        ]}
        paths={["", "/service-type"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ประเภทงานซ่อม :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="type_name"
                  name="type_name"
                  defaultValue={insertData.type_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <label className="w-1/6 text-gray-700">
                กลุ่มอุปกรณ์ :<span className="text-red-500"> *</span>
              </label>
              <input
                type="radio"
                className="ml-2"
                name="is_flagtype"
                id="is_flagtype"
                value={1}
                required
                checked={insertData?.is_flagtype === 1}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">รถ</label>
              <input
                type="radio"
                className="ml-4"
                name="is_flagtype"
                id="is_flagtype"
                value={2}
                required
                checked={insertData?.is_flagtype === 2}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">เครื่องจักร</label>
              <input
                type="radio"
                className="ml-4"
                name="is_flagtype"
                id="is_flagtype"
                value={3}
                required
                checked={insertData?.is_flagtype === 3}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">อาคาร & สิ่งก่อสร้าง</label>
              <input
                type="radio"
                className="ml-4"
                name="is_flagtype"
                id="is_flagtype"
                value={0}
                required
                checked={insertData?.is_flagtype === 0}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">อื่น ๆ</label>
            </div>
            <ImageUpload
              insertData={insertData}
              handleInputChange={handleInputChange}
            />
            <div className="flex items-start gap-4">
              <label
                htmlFor="description"
                className="w-2/12 md:w-2/12 text-sm font-medium mt-2"
              >
                ผู้รับผิดชอบ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <select
                  id="responsible"
                  name="responsible"
                  value={insertData.responsible ?? ""}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                  required
                >
                  <option value="">-- เลือกผู้รับผิดชอบ --</option>
                  {responsibleData.map((responsibleData) => (
                    <option key={responsibleData.id} value={responsibleData.id}>
                      {responsibleData.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <label className="w-1/6 text-gray-700"></label>
              <input
                type="checkbox"
                className="ml-2"
                name="is_manager_not_pprove"
                id="is_manager_not_pprove"
                value={1}
                checked={insertData?.is_manager_not_pprove === 1}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">
                ผู้จัดการฝ่ายไม่ต้องอนุมัติ
              </label>
            </div>
            <div className="flex items-center space-x-4">
              <label className="w-1/6 text-gray-700">
                สถานะ :<span className="text-red-500"> *</span>
              </label>
              <input
                type="radio"
                className="ml-2"
                name="status"
                id="statusOpen"
                value={0}
                required
                checked={insertData?.status === 0}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">เปิดใช้งาน</label>
              <input
                type="radio"
                className="ml-4"
                name="status"
                id="statusOff"
                value={1}
                required
                checked={insertData?.status === 1}
                onChange={handleInputChange}
              />
              <label className="text-gray-700">ปิด</label>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <Button
                variant="secondary"
                className="primary-root text-white"
                disabled={isLoading}
                type="submit"
              >
                {isLoading
                  ? "กำลังบันทึก..."
                  : isEditMode
                  ? "บันทึกการแก้ไข"
                  : "บันทึก"}
              </Button>
              <Button
                type="button"
                className="bg-red-800 hover:bg-red-600 transition-colors text-white"
                onClick={() => router.push("/service-type")}
                disabled={isLoading}
              >
                ยกเลิก
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
