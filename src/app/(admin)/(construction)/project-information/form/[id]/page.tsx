"use client";
import * as React from "react";
import { useState, useEffect, ChangeEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Swal from "sweetalert2";
import SearchableSelect from "@/components/form/SearchableSelect";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import Button from "@/components/ui/button/Button";
import Select, { SingleValue } from "react-select";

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
  project_code: string;
  project_name: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string | null;
  ref_project_id: string | null;
}
interface ReactSelectOption {
  value: string;
  label: string;
}
export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id as string) || "new";
  const isEditMode = id !== "new";
  //   const [, setStatusFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [insertData, setInsertData] = useState<InsertItem>({
    project_code: "",
    project_name: "",
    address: "",
    province_id: "",
    district_id: "",
    subdistrict_id: "",
    zipcode: "",
    ref_project_id: null
  });
  const [underProject, setUnderProject] = useState<ReactSelectOption[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [subDistricts, setSubDistricts] = useState<SubDistrict[]>([]);
  // Form state

  useEffect(() => {
    fetchUnderProject();
    fetchProvincesData();

    const fetchProjectInfoData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/project-information/view/${id}`,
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

    

    fetchProjectInfoData();
  }, [id, isEditMode, router]);
  
  const fetchUnderProject = async () => {
    try {
      const response = await callApi<Option>(
        `${API_BASE_URL}/v1/select/project-information`,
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
        setUnderProject(formattedOptions);
      } else {
        console.warn("Unexpected response format", response);
      }
    } catch (error) {
      console.error("Failed to fetch repair types", error);
    }
  };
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const method = isEditMode ? "PUT" : "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/project-information/update/${id}`
      : `${API_BASE_URL}/v1/project-information/insert`;

    try {
      const response = await callApi<Option>(url, method, insertData);
      // For demo purposes, just log and navigate back
      if (response) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"} โครงการเรียบร้อยแล้ว`,
          icon: "success",
          confirmButtonText: "ตกลง",
        }).then(() => router.push("/project-information"));
      }
    } catch (error: any) {
      setIsLoading(false);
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

function UnderProjectSelect() {
  return (
    <Select
      isSearchable
      options={underProject}
      value={
        underProject.find(
          (opt) => opt.value === insertData.ref_project_id
        ) || null // ✅ ถ้าไม่มีค่า ให้เป็น null (ไม่ required)
      }
      onChange={(option: SingleValue<ReactSelectOption>) => {
        setInsertData((prev) => ({
          ...prev,
          ref_project_id: option ? option.value : null, // ✅ ถ้าไม่เลือก ให้เก็บเป็นค่าว่าง
        }));
      }}
      classNamePrefix="select"
      placeholder="เลือกโครงการหลัก"
      noOptionsMessage={() => "ไม่พบข้อมูลโครงการหลัก"}
      className="basic-single-select"
      isClearable // ✅ เพิ่มปุ่มกากบาทล้างค่า
    />
  );
}



  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="ข้อมูลโครงการ"
        pageName={[
          "งานซ่อมอาคารและก่อสร้าง",
          "ข้อมูลโครงการ",
          isEditMode ? "แก้ไขข้อมูลโครงการ" : "เพิ่มข้อมูลโครงการ",
        ]}
        paths={["", "", "/project-information"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6 text-sm">
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                รหัสโครงการ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  placeholder="รันอัตโนมัติ"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="project_code"
                  name="project_code"
                  value={insertData.project_code}
                  onChange={handleInputChange}
                  disabled
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ชื่อโครงการ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="project_name"
                  name="project_name"
                  value={insertData.project_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            {/* <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                อยู่ภายใต้โครงการ :
              </label>
              <div className="w-10/12 md:w-10/12">
                <SearchableSelect
                  placeholder="เลือกโครงการหลัก"
                  searchPlaceholder="ค้นหาโครงการ..."
                  options={[
                    { value: "0", label: "โครงการบ้านพักสวัสดิการพนักงาน" },
                  ]}
                  onChange={(value) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      parentprojectName: value,
                    }))
                  }
                  value={formData.parentprojectName}
                  required
                />
              </div>
            </div> */}
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                อยู่ภายใต้โครงการ :
              </label>
              <div className="w-10/12 md:w-10/12">
                <UnderProjectSelect />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="address"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ที่อยู่ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="address"
                  name="address"
                  value={insertData.address}
                  onChange={handleInputChange}
                  required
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
              <label
                htmlFor="subdistrict"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                รหัสไปรษณีย์ :
              </label>
              <div className="w-4/12 md:w-4/12">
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
                onClick={() => router.push("/project-information")}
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
