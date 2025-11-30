"use client";
import * as React from "react";
import { useState, useEffect, ChangeEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/auth/AuthContext";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select2 from "@/components/ui/select/Select2";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import callApi, { API_BASE_URL } from "@/services/api";

import Swal from "sweetalert2";

interface InsertItem {
  equipType_code: string;
  equipType_name: string;
  repair_type: string;
  status: number;
}

interface Option {
  text: string;
  id: string;
}

export default function DeviceTypeFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || "new";
  const isEditMode = id !== "new";
  const { user } = useAuth();

  console.log("user", user);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Form states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [insertData, setInsertData] = useState<InsertItem>({
    equipType_code: "",
    equipType_name: "",
    repair_type: "",
    status: 0,
  });

  const [repairType, setRepairType] = useState<Option[]>([]); // Load data if in edit mode
  useEffect(() => {
    fetchRepairTypeData();
    const fetchCompanyData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/devicetype/view/${id}`,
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

    fetchCompanyData();
  }, [id, isEditMode, router]);

  const fetchRepairTypeData = async () => {
    const responseRepairType = await callApi<Option>(
      `${API_BASE_URL}/v1/select/repair_type`,
      "POST",
      {
        length: "-1",
      }
    );
    if (Array.isArray(responseRepairType)) {
      setRepairType(responseRepairType); // ✅ if already Option[]
    }
  };

  useEffect(() => {
    if (user?.is_CompanyByPTG !== "PTG" && user?.company_code) {
      const prefix = `${user.company_code}-`;

      setInsertData((prev) => {
        if (!prev.equipType_code) {
          return { ...prev, equipType_code: prefix };
        }
        return prev;
      });
    }
  }, [user]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;

    // 1. Define the Prefix
    const companyPrefix =
      user?.is_CompanyByPTG !== "PTG" ? `${user?.company_code}-` : "";

    if (name === "equipType_code" && companyPrefix) {
      if (value.startsWith(companyPrefix)) {
        setInsertData((prev) => ({ ...prev, [name]: value }));
      } else if (companyPrefix.startsWith(value)) {
        setInsertData((prev) => ({ ...prev, [name]: companyPrefix }));
      } else {
        setInsertData((prev) => ({
          ...prev,
          [name]: `${companyPrefix}${value}`,
        }));
      }
    } else if (type === "file" && files && files.length > 0) {
      setInsertData((prevData) => ({ ...prevData, [name]: files[0] }));
    } else {
      // Standard handling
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

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    console.log("target", e.target);

    setInsertData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const method = isEditMode ? "PUT" : "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/devicetype/update/${id}`
      : `${API_BASE_URL}/v1/devicetype/insert`;

    try {
      const response = await callApi<Option>(url, method, insertData);

      // For demo purposes, just log and navigate back
      if (response) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ประเภทอุปกรณ์เรียบร้อยแล้ว`,
          icon: "success",
          confirmButtonText: "ตกลง",
        }).then(() => router.push("/device-type"));
      }
    } catch (error: any) {
      setIsLoading(false);
      console.log("ERROR ❌", error);
      Swal.fire({
        title: "เกิดข้อผิดพลาด",
        text:
          error.code != "ERR_NETWORK" &&
          error.response.data.message.error === "Duplicate"
            ? "มีข้อมูลอยู่แล้วในระบบ"
            : JSON.stringify(error.code),
        icon: "error",
      });
    }
  };
  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="ประเภทอุปกรณ์"
        pageName={[
          "ตั้งค่าข้อมูลพื้นฐาน",
          "ข้อมูลอุปกรณ์",
          "ประเภทอุปกรณ์",
          isEditMode ? "แก้ไขประเภทอุปกรณ์" : "เพิ่มประเภทอุปกรณ์",
        ]}
        paths={["", "", "/device-type"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                รหัสประเภทอุปกรณ์ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="equipType_code"
                  name="equipType_code"
                  // CHANGE THIS: Use 'value' instead of 'defaultValue'
                  value={insertData.equipType_code || ""}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ชื่อประเภทอุปกรณ์ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="equipType_name"
                  name="equipType_name"
                  defaultValue={insertData.equipType_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ประเภทงานซ่อม :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <select
                  id="repair_type"
                  name="repair_type"
                  required
                  value={insertData.repair_type}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">-- เลือกประเภทงานซ่อม --</option>
                  {repairType.map((repair_type) => (
                    <option key={repair_type.id} value={repair_type.id}>
                      {repair_type.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-2/12 md:w-2/12 text-sm font-medium">
                สถานะ :<span className="text-red-500"> *</span>
              </label>
              <div className="flex space-x-6">
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="status"
                    id="statusActive"
                    value={0}
                    checked={insertData.status === 0}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="statusActive" className="text-sm">
                    เปิดใช้งาน
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="status"
                    id="statusActive"
                    value={1}
                    checked={insertData.status === 1}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="statusInactive" className="text-sm">
                    ปิด
                  </label>
                </div>
              </div>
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
                onClick={() => router.push("/device-type")}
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
