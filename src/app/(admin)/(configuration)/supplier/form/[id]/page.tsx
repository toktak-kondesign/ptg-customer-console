"use client";
import * as React from "react";
import { useState, useEffect, ChangeEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Input from "@/components/form/input/InputField";
import callApi, { API_BASE_URL } from "@/services/api";
import Button from "@/components/ui/button/Button";
import { showApiErrorAlert } from "@/utils/errorHandler";
import Select, { MultiValue } from "react-select";
import Select2 from "@/components/ui/select/Select2Api";
import { useAuth } from "@/context/auth/AuthContext";
interface Option {
  text: string;
  id: string;
}
interface ReactSelectOption {
  value: string;
  label: string;
}
interface Province extends Option {
  ProvinceCode: string;
}

interface District extends Option {
  DistrictCode: string;
}

interface SubDistrict extends Option {
  LocationCode: string;
  ZipCode: string;
}

interface CompanyApiResponseItem {
  id: string;
  text: string;
}


interface InsertItem {
  company_id: string;
  supplier_code: string;
  supplier_name: string;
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
  repair_type_id: string[];
  group_code: string;
}

const SUPPLIER_TYPES = [
  { value: "S01", label: "บุคคลธรรมดา" },
  { value: "S02", label: "นิติบุคคล" },
  { value: "S03", label: "ราชการ" },
];
export default function UserGroupFormPage() {
  const router = useRouter();
  const { id } = useParams();
  const isEditMode = id !== "new";
 const { user, updateUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
   const [partOptions, setPartOptions] = useState<Option[]>([]);
     const [groupOptions, setGroupOptions] = useState<Option[] | []>([]);
  const [subDistricts, setSubDistricts] = useState<SubDistrict[]>([]);
  const [repairType, setRepairType] = useState<ReactSelectOption[]>([]);
  const [formData, setFormData] = useState<InsertItem>({
    company_id: "",
    supplier_code: "",
    supplier_name: "",
    group_code: "",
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
    repair_type_id: [],
  });

  useEffect(() => {
    fetchRepairType();
    fetchProvinces();
    if (isEditMode) fetchSupplierData();
  }, [id]);

  const fetchProvinces = async () => {
    const response = await callApi<Option>(
      `${API_BASE_URL}/v1/select/province`,
      "POST",
      { length: "-1" }
    );
    if (Array.isArray(response)) setProvinces(response);
  };

   const fetchPartData = async (company_id: string) => {
    if (!company_id) {
      setPartOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responsePart = await callApi<Option>(
        `${API_BASE_URL}/v1/select/partsBycompany/${company_id}`,
        "POST"
      );

      if (Array.isArray(responsePart)) {
        setPartOptions(responsePart); // ✅ if already Option[]
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
    }
  };

  const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/${
          user?.is_admin ? "company" : "companysByLogin"
        }`,
        "POST",
        { length: "-1", search: query }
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

  const fetchGroupDataByCompany = async (company_id: string) => {
    if (!company_id) {
      setGroupOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responseGroup = await callApi<Option[]>(
        `${API_BASE_URL}/v1/select/groupsByCompany`,
        "POST",
        {
          search: "",
          company_id: company_id,
        }
      );

      console.log("responseGroup", responseGroup);
      setGroupOptions(responseGroup ?? []);
    } catch (error: any) {
      console.error("Error fetching group data:", error);

      if (error?.response?.status === 404) {
        setGroupOptions([]); // reset on 404
      }

      // Optionally handle or rethrow
    }
  };


  const fetchRepairType = async () => {
    try {
      const response = await callApi<Option>(
        `${API_BASE_URL}/v1/select/repair_type`,
        "POST",
        { length: "-1" }
      );

      if (Array.isArray(response)) {
        const formattedOptions = response.map(
          (item: { id: string; text: string }) => ({
            value: item.id,
            label: item.text,
          })
        );
        setRepairType(formattedOptions);
      } else {
        console.warn("Unexpected response format", response);
      }
    } catch (error) {
      console.error("Failed to fetch repair types", error);
    }
  };

  const fetchDistricts = async (provinceCode: string) => {
    const response = await callApi<Option>(
      `${API_BASE_URL}/v1/select/district`,
      "POST",
      { ProvinceCode: provinceCode, length: "-1" }
    );
    if (Array.isArray(response)) setDistricts(response);
  };

  const fetchSubDistricts = async (districtCode: string) => {
    const response = await callApi<Option>(
      `${API_BASE_URL}/v1/select/subDistrict`,
      "POST",
      { DistrictCode: districtCode, length: "-1" }
    );
    if (Array.isArray(response)) setSubDistricts(response);
  };

  const fetchSupplierData = async () => {
    try {
      const data = await callApi<InsertItem>(
        `${API_BASE_URL}/v1/supplier/view/${id}`,
        "GET"
      );
      console.log(data);
      setFormData(data);
      if (data.province_id) fetchDistricts(data.province_id);
      if (data.district_id) fetchSubDistricts(data.district_id);
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const method = isEditMode ? "PUT" : "POST";
    const endpoint = isEditMode
      ? `${API_BASE_URL}/v1/supplier/update/${id}`
      : `${API_BASE_URL}/v1/supplier/insert`;

    try {
      const response = await callApi(endpoint, method, formData);
      if (response) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"} Supplier เรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push("/supplier"));
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;
    if (type === "file" && files && files.length > 0) {
      setFormData((prevData) => ({
        ...prevData,
        [name]: files[0],
      }));
    } else {
      setFormData((prevData) => ({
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

    if (name === "province_id") {
      fetchDistricts(value);
      setSubDistricts([]);
      setFormData((prevParams) => ({
        ...prevParams,
        zipcode: "",
        district_id: "",
        subdistrict_id: "",
      }));
    }

    if (name === "district_id") {
      fetchSubDistricts(value);
      setFormData((prevParams) => ({
        ...prevParams,
        zipcode: "",
        subdistrict_id: "",
      }));
    }

    if (name === "subdistrict_id") {
      const selectedOption = e.target.options[e.target.selectedIndex];
      const zipCode = selectedOption.getAttribute("data-zipcode");
      setFormData((prevParams) => ({
        ...prevParams,
        zipcode: zipCode,
      }));
    }

    setFormData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  function RepairTypeMultiSelect() {
    return (
      <Select
        isMulti
        options={repairType}
        value={repairType.filter((opt) =>
          formData.repair_type_id.includes(opt.value)
        )}
        onChange={(value: MultiValue<ReactSelectOption>) => {
          setFormData((prev) => ({
            ...prev,
            repair_type_id: value.map((v) => v.value),
          }));
        }}
        classNamePrefix="select"
        placeholder="เลือกประเภทงานซ่อม..."
        noOptionsMessage={() => "ไม่พบข้อมูลประเภทงานซ่อม"}
        className="basic-multi-select"
      />
    );
  }

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="Supplier"
        pageName={[
          "ตั้งค่าข้อมูลพื้นฐาน",
          "Supplier",
          isEditMode ? "แก้ไข Supplier" : "เพิ่ม Supplier",
        ]}
        paths={["", "/service-type"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
             <div className="flex items-center gap-4">
              <label
                htmlFor="supplier_code"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                บริษัท :<span className="text-red-500"> *</span>
              </label>
             <Select2
              value={formData.company_id}
              onChange={(value) => {
                setFormData((prevData) => ({
                  ...prevData,
                  company_id: value,
                  part_id: "",
                }));
                fetchPartData(value);
                fetchGroupDataByCompany(value);
              }}
              className="w-8/12 p-0"
              fetchOptions={fetchCompaniesData}
              isSearchable={true}
              placeholder="เลือกบริษัท"
              required={true}
            />
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="supplier_code"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                รหัส Supplier :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  id="supplier_code"
                  name="supplier_code"
                  defaultValue={formData.supplier_code}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-8">
              <label
                htmlFor="supplier_name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ชื่อ Supplier :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <Input
                  type="text"
                  id="supplier_name"
                  name="supplier_name"
                  defaultValue={formData.supplier_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                ประเภท :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <select
                  value={formData.group_code}
                  onChange={(e) => {
                    setFormData((prevData) => ({
                      ...prevData,
                      group_code: e.target.value,
                    }));
                  }}
                  className="h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 pr-11 text-sm shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-gray-800 dark:text-white/90"
                >
                  <option value="">-- เลือกประเภท --</option>
                  {SUPPLIER_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                เลขประจำตัวผู้เสียภาษี :<span className="text-red-500"> *</span>
              </label>
              <div className="w-6/12 md:w-6/12">
                <Input
                  type="text"
                  id="tax_id"
                  name="tax_id"
                  defaultValue={formData.tax_id}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="address"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ที่อยู่ :
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  id="address"
                  name="address"
                  defaultValue={formData.address}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="flex items-center gap-7">
              <label
                htmlFor="province"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                จังหวัด :
              </label>
              <div className="w-4/12 md:w-4/12">
                <select
                  id="province_id"
                  name="province_id"
                  value={formData.province_id}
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

              <label
                htmlFor="district"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                อำเภอ :
              </label>
              <div className="w-4/12 md:w-4/12">
                <select
                  id="district_id"
                  name="district_id"
                  value={formData.district_id}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                  disabled={!formData.province_id}
                >
                  <option value="">-- เลือกอำเภอ --</option>
                  {districts.map((district) => (
                    <option key={district.id} value={district.DistrictCode}>
                      {district.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-7">
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ตำบล :
              </label>
              <div className="w-4/12 md:w-4/12">
                <select
                  id="subdistrict_id"
                  name="subdistrict_id"
                  value={formData.subdistrict_id}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                  disabled={!formData.district_id}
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
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                รหัสไปรษณีย์ :
              </label>
              <div className="w-4/12 md:w-4/12">
                <Input
                  type="text"
                  id="zipcode"
                  name="zipcode"
                  defaultValue={formData.zipcode ?? ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="flex items-center gap-7">
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                โทรศัพท์ :
              </label>
              <div className="w-4/12 md:w-4/12">
                <Input
                  type="text"
                  id="phone"
                  name="phone"
                  defaultValue={formData.phone}
                  onChange={handleInputChange}
                />
              </div>
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                โทรสาร :
              </label>
              <div className="w-4/12 md:w-4/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="fax"
                  name="fax"
                  defaultValue={formData.fax}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label
                htmlFor="address"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                อีเมล :
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="email"
                  name="email"
                  defaultValue={formData.email}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label
                htmlFor="address"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ผู้ประสานงาน :
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="contact_name"
                  name="contact_name"
                  defaultValue={formData.contact_name}
                  onChange={handleInputChange}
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
                <RepairTypeMultiSelect />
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
                    checked={formData.status === 0}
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
                    id="statusInactive"
                    value={1}
                    checked={formData.status === 1}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="statusInactive" className="text-sm">
                    ปิด
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-6 border-t">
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
                onClick={() => router.push("/supplier")}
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
