"use client";
import React, { useState, useEffect, ChangeEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Select2 from "@/components/ui/select/Select2Api";
import Button from "@/components/ui/button/Button";
import { useAuth } from "@/context/auth/AuthContext";
import { Select } from "antd";

interface InsertItem {
  groups_desc: string;
  group_name: string;
  is_status: number;
  company_id: string;
  group_level: number;
}

interface SelectOption {
  value: string;
  label: string;
}

interface CompanyApiResponseItem {
  id: string;
  text: string;
}

export default function UserGroupFormPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || "new";
  const isEditMode = id !== "new";

  // Form states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [insertData, setInsertData] = useState<InsertItem>({
    groups_desc: "",
    group_name: "",
    is_status: 0,
    company_id: "",
    group_level: 1,
  });
  useEffect(() => {
    console.log("insertData:", insertData);
  }, [insertData]);
  useEffect(() => {
    if (!user?.company_id) return;

    if (!isEditMode) {
      setInsertData((prevData) => ({
        ...prevData,
        company_id: user.company_id,
      }));
    }

    const fetchEditData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/user_group/view/${id}`,
            "GET",
          );
          console.log("EDIT :: ", responseEditData);
          setInsertData(responseEditData);
        } catch (error) {
          console.error("Error loading user data:", error);
          // router.push('/users');
        }
      }
    };
    fetchEditData();
  }, [isEditMode, id, user]);
  type InputValue =
    | string
    | number
    | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

  const handleInputChange = (input: InputValue, name?: string) => {
    // กรณี Ant Design Select หรือ Component ที่ส่ง value โดยตรง
    if (typeof input === "string" || typeof input === "number") {
      if (!name) return;
      setInsertData((prev) => ({
        ...prev,
        [name]: input,
      }));
      return;
    }

    // กรณี input / textarea ปกติ
    const {
      name: fieldName,
      value,
      type,
      checked,
      files,
    } = input.target as HTMLInputElement;

    if (type === "file" && files && files.length > 0) {
      setInsertData((prev) => ({
        ...prev,
        [fieldName]: files[0],
      }));
    } else {
      setInsertData((prev) => ({
        ...prev,
        [fieldName]:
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

  // const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
  //   const { name, value, type, checked, files } = e.target as HTMLInputElement;

  //   if (type === 'file' && files && files.length > 0) {
  //     setInsertData((prevData) => ({
  //       ...prevData,
  //       [name]: files[0],
  //     }));
  //   } else {
  //     setInsertData((prevData) => ({
  //       ...prevData,
  //       [name]:
  //         type === 'radio' ? parseInt(value) : type === 'checkbox' ? (checked ? 1 : 0) : value,
  //     }));
  //   }
  // };
  const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/company`,
        "POST",
        { length: "-1", search: query },
      );

      if (!Array.isArray(res)) {
        console.warn("Unexpected API response format.");
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: item.text,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error("Company data not found (404).");
      } else {
        console.error("Failed to fetch companies:", error);
      }

      return [];
    }
  };
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log(insertData);
    setIsLoading(true);
    const method = isEditMode ? "PUT" : "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/user_group/update/${id}`
      : `${API_BASE_URL}/v1/user_group/insert`;
    try {
      const response = await callApi<any>(url, method, insertData);
      // For demo purposes, just log and navigate back
      setIsLoading(false);
      if (response) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}กลุ่มผู้ใช้เรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push("/user-groups"));
      }
    } catch (error: any) {
      setIsLoading(false);
      Swal.fire({
        title: "เกิดข้อผิดพลาด",
        text:
          error.code != "ERR_NETWORK" &&
          error.response.data.messages.error === "Duplicate"
            ? "มีข้อมูลอยู่แล้วในระบบ"
            : JSON.stringify(error.code),
        icon: "error",
      });
    }
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="กลุ่มผู้เข้าใช้งาน"
        pageName={[
          "จัดการผู้ใช้งาน",
          "กลุ่มผู้เข้าใช้งาน",
          isEditMode ? "แก้ไขกลุ่มผู้เข้าใช้งาน" : "เพิ่มกลุ่มผู้เข้าใช้งาน",
        ]}
        paths={["", "/user-groups"]}
      />
      <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label
                htmlFor="group_name"
                className="w-2/12 text-sm font-medium md:w-2/12"
              >
                ชื่อกลุ่ม :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full rounded-md border border-gray-300 px-3 py-2"
                  id="group_name"
                  name="group_name"
                  defaultValue={insertData.group_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-start gap-4">
              <label
                htmlFor="description"
                className="mt-2 w-2/12 text-sm font-medium md:w-2/12"
              >
                คำอธิบาย :
              </label>
              <div className="w-10/12 md:w-10/12">
                <TextArea
                  className="w-full rounded-md border border-gray-300 px-3 py-2"
                  rows={5}
                  placeholder="ระบุคำอธิบาย"
                  value={insertData.groups_desc ?? ""}
                  onChange={(value) => {
                    setInsertData((prevData) => ({
                      ...prevData,
                      groups_desc: value,
                    }));
                  }}
                />
              </div>
            </div>
            {(user?.is_admin || user?.hasSuperAdminAccess) && (
              <div className="flex items-start gap-4">
                <label className="w-2/12 text-sm font-medium md:w-2/12">
                  บริษัท :<span className="text-red-500"> *</span>
                </label>
                <div className="w-10/12 md:w-10/12">
                  <Select2
                    value={insertData.company_id}
                    onChange={(value) => {
                      setInsertData((prevData) => ({
                        ...prevData,
                        company_id: value,
                      }));
                    }}
                    className="w-full"
                    fetchOptions={fetchCompaniesData}
                    isSearchable={true}
                    placeholder="เลือกบริษัท"
                    required={true}
                  />
                </div>
              </div>
            )}
            <div className="flex items-start gap-4">
              <label className="w-2/12 text-sm font-medium md:w-2/12">
                Group level :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Select
                  className="w-full"
                  onChange={(value) => handleInputChange(value, "group_level")}
                  value={insertData.group_level}
                  placeholder="เลือกระดับ"
                >
                  <Select.Option value={1}>ผู้แจ้งซ่อม</Select.Option>
                  <Select.Option value={2}>ผู้จัดการฝ่าย</Select.Option>
                  <Select.Option value={3}>หัวหน้าช่างซ่อม</Select.Option>
                  <Select.Option value={6}>พนักงานซ่อม</Select.Option>
                  <Select.Option value={4}>ผู้บริหาร</Select.Option>
                  <Select.Option value={5}>ผู้ดูแลระบบ</Select.Option>
                  <Select.Option value={7}>ผู้จัดการแผนก</Select.Option>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-2/12 text-sm font-medium md:w-2/12">
                สถานะ :<span className="text-red-500"> *</span>
              </label>
              <div className="flex space-x-6">
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="is_status"
                    id="statusActive"
                    value={0}
                    checked={insertData.is_status === 0}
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
                    name="is_status"
                    id="statusInactive"
                    value={1}
                    checked={insertData.is_status === 1}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="statusInactive" className="text-sm">
                    ปิด
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-4 border-t pt-6">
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
                className="bg-red-800 text-white transition-colors hover:bg-red-600"
                onClick={() => router.push("/user-groups")}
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
