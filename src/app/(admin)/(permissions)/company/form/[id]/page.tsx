"use client";
import * as React from "react";
import { useState, useEffect, ChangeEvent } from "react";
import { useParams, useRouter } from "next/navigation";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select2 from "@/components/ui/select/Select2";
import Input from "@/components/form/input/InputField";
import Button from "@/components/ui/button/Button";
import callApi from "@/services/api";
import { usePermissions } from "@/context/PermissionContext";

import Swal from "sweetalert2";

export interface Select2Option {
  label: string;
  value: string;
}

interface Option {
  text: string;
  id: string;
}

interface Province {
  text: string;
  id: number;
  ProvinceCode: string;
}
interface District {
  text: string;
  id: number;
  DistrictCode: string;
}

interface SubDistrict {
  text: string;
  id: number;
  LocationCode: string;
  ZipCode: string;
}

interface InsertItem {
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
export default function CompanyFormPage() {
  const { add_p, update_p } = usePermissions();
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || "new";
  const isEditMode = id !== "new";
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Form states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [insertData, setInsertData] = useState<InsertItem>({
    parent_company_id: "",
    company_code: "",
    company_name: "",
    tax_id: "",
    contact_name: "",
    email: "",
    phone: "",
    fax: "",
    address: "",
    province_id: "",
    district_id: "",
    subdistrict_id: "",
    zipcode: "",
    status: 0,
    is_mainCompany: 0,
  });

  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [subDistricts, setSubDistricts] = useState<SubDistrict[]>([]);
  const [parentCompanies, setParentCompanies] = useState<Select2Option[]>([]);

  // Load data if in edit mode
  useEffect(() => {
    fetchParentCompaniesData();
    fetchProvincesData();

    const fetchCompanyData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/companys/view/${id}`,
            "GET"
          );

          console.log("EDIT :: ", responseEditData);
          setInsertData(responseEditData);

          if (responseEditData.province_id) {
            fetchDistrictData(responseEditData.province_id);
          }

          if (responseEditData.district_id) {
            fetchSubDistrictData(responseEditData.district_id);
          }
        } catch (error) {
          console.error("Error loading user data:", error);
          // router.push('/users');
        }
      }
    };

    fetchCompanyData();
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

  const fetchParentCompaniesData = async () => {
    const responseParentCompanies = await callApi<Option>(
      `${API_BASE_URL}/v1/select/company`,
      "POST",
      { length: "-1" }
    );
    if (Array.isArray(responseParentCompanies)) {
      setParentCompanies(
        responseParentCompanies.map((element) => ({
          label: element.text,
          value: element.id,
        }))
      );
    }
  };

  const fetchProvincesData = async () => {
    const responseProvinces = await callApi<Option>(
      `${API_BASE_URL}/v1/select/province`,
      "POST",
      {
        length: "-1",
      }
    );
    if (Array.isArray(responseProvinces)) {
      setProvinces(responseProvinces); // ✅ if already Option[]
    }
  };

  const fetchDistrictData = async (provinceCode: string) => {
    const responseDistrict = await callApi<Option>(
      `${API_BASE_URL}/v1/select/district`,
      "POST",
      {
        ProvinceCode: provinceCode,
        length: "-1",
      }
    );

    if (Array.isArray(responseDistrict)) {
      setDistricts(responseDistrict); // ✅ if already Option[]
    }
  };

  const fetchSubDistrictData = async (districtCode: string) => {
    const responseSubDistric = await callApi<Option>(
      `${API_BASE_URL}/v1/select/subDistrict`,
      "POST",
      {
        DistrictCode: districtCode,
        length: "-1",
      }
    );

    if (Array.isArray(responseSubDistric)) {
      setSubDistricts(responseSubDistric); // ✅ if already Option[]
    }
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    console.log("target", e.target);

    if (name === "province_id") {
      fetchDistrictData(value);
      setSubDistricts([]);
      setInsertData((prevParams) => ({
        ...prevParams,
        zipcode: "",
        district_id: "",
        subdistrict_id: "",
      }));
    }

    if (name === "district_id") {
      fetchSubDistrictData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        zipcode: "",
        subdistrict_id: "",
      }));
    }

    if (name === "subdistrict_id") {
      const selectedOption = e.target.options[e.target.selectedIndex];
      const zipCode = selectedOption.getAttribute("data-zipcode");
      setInsertData((prevParams) => ({
        ...prevParams,
        zipcode: zipCode,
      }));
    }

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
      ? `${API_BASE_URL}/v1/companys/update/${id}`
      : `${API_BASE_URL}/v1/companys/insert`;

    try {
      const response = await callApi<Option>(url, method, insertData);
      // For demo purposes, just log and navigate back
      if (response) {
        setIsLoading(false);
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ข้อมูลบริษัทเรียบร้อยแล้ว`,
          icon: "success",
          confirmButtonText: "ตกลง",
        }).then(() => router.push("/company"));
      }
    } catch (error: any) {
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
    <div className="w-full p-4">
      <PageBreadCrumb
        pageTitle={isEditMode ? "แก้ไขข้อมูลบริษัท" : "เพิ่มข้อมูลบริษัท"}
        pageName={[
          "จัดการข้อมูล",
          "ข้อมูลบริษัท",
          isEditMode ? "แก้ไขข้อมูล" : "เพิ่มข้อมูล",
        ]}
        paths={["", "/company", "#"]}
      />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 md:grid-cols-2 gap-6">
            {/* Company Name */}
            <div className="grid grid-cols-2 md:grid-cols-2 gap-2">
              <div className="mb-3">
                <label
                  htmlFor="company_name"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  ชื่อหน่วยงาน <span className="text-red-500">*</span>
                </label>
                <Input
                  required
                  id="company_name"
                  name="company_name"
                  defaultValue={insertData.company_name}
                  onChange={handleInputChange}
                  placeholder="กรุณากรอกชื่อหน่วยงาน"
                />
              </div>
              <div className="mb-3">
                <label
                  htmlFor="company_name"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  เลขประจำตัวผู้เสียภาษี <span className="text-red-500">*</span>
                </label>
                <Input
                  required
                  id="tax_id"
                  name="tax_id"
                  defaultValue={insertData.tax_id}
                  onChange={handleInputChange}
                  placeholder="กรุณากรอกเลขประจำตัวผู้เสียภาษี"
                />
              </div>
            </div>
            <div className="mb-3">
              <label
                htmlFor="parent_company_id"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                สังกัดภายใต้บริษัท
              </label>
              <Select2
                options={parentCompanies}
                value={insertData.parent_company_id || ""}
                onChange={(value) =>
                  setInsertData((prev) => ({
                    ...prev,
                    parent_company_id: value,
                  }))
                }
                placeholder="เลือกบริษัทแม่"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* contact_name */}
            <div className="mb-3">
              <label
                htmlFor="contact_name"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                ชื่อผู้ติดต่อ
              </label>
              <Input
                id="contact_name"
                name="contact_name"
                defaultValue={insertData.contact_name}
                onChange={handleInputChange}
                placeholder="กรุณากรอกชื่อผู้ติดต่อ"
              />
            </div>
            {/* Email */}
            <div className="mb-3">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                อีเมล
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={insertData.email}
                onChange={handleInputChange}
                placeholder="example@company.com"
              />
            </div>
            <div className="mb-3">
              <label
                htmlFor="telephone"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                หมายเลขโทรศัพท์
              </label>
              <Input
                id="phone"
                name="phone"
                defaultValue={insertData.phone}
                onChange={handleInputChange}
                placeholder="กรุณากรอกหมายเลขโทรศัพท์"
              />
            </div>
            <div className="mb-3">
              <label
                htmlFor="fax"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                หมายเลขโทรสาร
              </label>
              <Input
                id="fax"
                name="fax"
                defaultValue={insertData.fax}
                onChange={handleInputChange}
                placeholder="กรุณากรอกหมายเลขโทรสาร"
              />
            </div>
          </div>

          {/* Address (full width) */}
          <div className="mb-3 mt-2">
            <label
              htmlFor="address"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              ที่อยู่
            </label>
            <Input
              id="address"
              name="address"
              placeholder="กรุณากรอกที่อยู่"
              defaultValue={insertData.address}
              onChange={handleInputChange}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* จังหวัด */}
            <div className="mb-3">
              <label
                htmlFor="province_id"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                จังหวัด
              </label>
              <select
                id="province_id"
                name="province_id"
                value={insertData.province_id}
                onChange={handleSelectInputChange}
                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
              >
                <option value="">-- เลือกจังหวัด --</option>
                {provinces.map((province) => (
                  <option key={province.id} value={province.ProvinceCode}>
                    {province.text}
                  </option>
                ))}
              </select>
            </div>

            {/* อำเภอ */}
            <div className="mb-3">
              <label
                htmlFor="amphure_id"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                อำเภอ
              </label>
              <select
                id="district_id"
                name="district_id"
                value={insertData.district_id}
                onChange={handleSelectInputChange}
                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                disabled={!insertData.province_id}
              >
                <option value="">-- เลือกอำเภอ --</option>
                {districts.map((district) => (
                  <option key={district.id} value={district.DistrictCode}>
                    {district.text}
                  </option>
                ))}
              </select>
            </div>

            {/* ตำบล */}
            <div className="mb-3">
              <label
                htmlFor="tambon_id"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                ตำบล
              </label>
              <select
                id="subdistrict_id"
                name="subdistrict_id"
                value={insertData.subdistrict_id}
                onChange={handleSelectInputChange}
                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                disabled={!insertData.district_id}
              >
                <option value="">-- เลือกตำบล --</option>
                {subDistricts.map((subDistrict) => (
                  <option
                    key={subDistrict.id}
                    value={subDistrict.LocationCode}
                    data-zipcode={subDistrict.ZipCode}
                  >
                    {subDistrict.text} ({subDistrict.ZipCode})
                  </option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label
                htmlFor="zip_code"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                รหัสไปรษณีย์
              </label>
              <Input
                id="zipcode"
                name="zipcode"
                type="number"
                className="w-full rounded-lg border border-stroke bg-transparent py-2 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                defaultValue={insertData.zipcode ?? ""}
                onChange={handleInputChange}
                placeholder="กรุณากรอกรหัสไปรษณีย์"
              />
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center gap-4">
            <label className="w-1/12 md:w-1/12 text-sm font-medium">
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
          {/* Button group */}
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
                : "บันทึกข้อมูล"}
            </Button>
            <Button
              type="button"
              className="bg-red-800 hover:bg-red-600 transition-colors text-white"
              onClick={() => router.push("/company")}
              disabled={isLoading}
            >
              ยกเลิก
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
