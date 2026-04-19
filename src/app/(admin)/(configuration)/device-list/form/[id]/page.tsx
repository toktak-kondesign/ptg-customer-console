"use client";
import * as React from "react";
import { useState, useEffect, ChangeEvent, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Input from "@/components/form/input/InputField";
import callApi, { API_BASE_URL } from "@/services/api";
import Button from "@/components/ui/button/Button";
import { showApiErrorAlert } from "@/utils/errorHandler";
import Select, { MultiValue } from "react-select";
import { useAuth } from "@/context/auth/AuthContext";
import Select2 from "@/components/ui/select/Select2Api";
import { faL } from "@fortawesome/free-solid-svg-icons";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import ImageUpload from "./ImageUpload";

interface CarTypeApiResponseItem {
  id: string;
  text: string;
}

interface DeviceTypeApiResponseItem {
  code: string;
  text: string;
}

interface CarColorApiResponseItem {
  id: string;
  text: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface CompanyApiResponseItem {
  id: string;
  text: string;
}

interface LocationApiResponseItem {
  id: string;
  text: string;
}

interface EmployeeApiResponseItem {
  id: string;
  text: string;
}

interface OilTypeItem {
  id: string;
  text: string;
}

interface GasTypeItem {
  id: string;
  text: string;
}

interface ReactSelectOption {
  value: string;
  label: string;
  option?: EmployeeOption;
}

export interface Equipment {
  id: string;
  text: string;
  option: EmployeeOption;
}

interface InsertItem {
  EquipID: string;
  InActive: number;
  Description: string;
  StatusID: string;
  SerialNum: string;
  Brand: string;
  Model: string;
  equipType_code: string;
  Comments: string;
  xBrand_c: string;
  xFuelType_c: string;
  xFuelType2_c: string;
  xGasTank_c: string;
  xgpS_c: string;
  xHorsepower_c: string;
  xrfiD_c: string;
  xTow_c: string;
  xTrafficCone_c: string;
  xVehicleID_c: string;
  xWheel_c: string;
  xWorkType_c: string;
  xHead_c: string;
  xTrail_c: number;
  xCarTail_c: string;
  xTypeAcc_c: string;
  xGasType_c: string;
  xIsCrane_c: Number;
  create_by: string;
  create_date: string;
  update_by: string;
  update_date: string;
  xColor_c: string;
  company_id: string;
  Equipments_id: string;
  empCode: string | undefined;
  repair_type_id: string;
  carType_id: string;
  color_id: string;
  XEquipTD_c: string;
  XcarReportGroup_c: string;
  xVehicleIDNGV_c: string;
  fuel_type: string;
  locid: string;
  locName: string;
  userData?: {
    text: string;
    option: EmployeeOption;
  };
  images?: ExistingImage[]; // << เพิ่ม เพื่อรับรูปเดิมจาก API /view
}

export interface EmployeeOption {
  Id: number;
  running_no: number;
  user_id: string;
  prefix_id: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  phone: string;
  email: string;
  company_id: string;
  part_id: string;
  department_id: string;
  subdepartment_id: any;
  positions: string;
  group_id: string;
  hascode: any;
  status: number;
  is_delete: number;
  last_visit_date: string;
  electronic_signature: any;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: number;
  delete_date: any;
  delete_by: any;
  password: string;
  username: string;
  empCode: string;
  department_name: string;
  part_name: string;
}

interface ExistingImage {
  img_id: number | string;
  file_path: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
}

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = (() => {
    const val = params?.id;
    if (Array.isArray(val)) return val[0];
    return val ?? undefined;
  })();
  const isEditMode = id !== "new";
  const { user } = useAuth();
  const imageFilesRef = useRef<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [employeeOptions, setEmployeeOptions] = useState<any[]>([]);
  const [oilTypeData, setOilTypeData] = useState<OilTypeItem[]>([]);
  const [gasTypeData, setGasTypeData] = useState<GasTypeItem[]>([]);
  const [selectedOptionEmployee, setSelectedOptionEmployee] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Equipment>>(null);
  const [formData, setFormData] = useState<InsertItem>({
    EquipID: "",
    InActive: 0,
    Description: "",
    StatusID: "",
    SerialNum: "",
    Brand: "",
    Model: "",
    equipType_code: "",
    Comments: "",
    xBrand_c: "",
    xFuelType_c: "",
    xFuelType2_c: "",
    xGasTank_c: "",
    xgpS_c: "",
    xHorsepower_c: "",
    xrfiD_c: "",
    xTow_c: "",
    xTrafficCone_c: "",
    xVehicleID_c: "",
    xWheel_c: "",
    xWorkType_c: "",
    xHead_c: "",
    xTrail_c: 0,
    xCarTail_c: "",
    xTypeAcc_c: "",
    xGasType_c: "",
    xIsCrane_c: 0,
    create_by: "",
    create_date: "",
    update_by: "",
    update_date: "",
    xColor_c: "",
    company_id: "",
    Equipments_id: "",
    empCode: "",
    repair_type_id: "",
    carType_id: "",
    color_id: "",
    XEquipTD_c: "",
    XcarReportGroup_c: "",
    xVehicleIDNGV_c: "",
    fuel_type: "",
    locid: "",
    locName: "",
  });

  useEffect(() => {
    setFormData((prevData) => ({
      ...prevData,
      userData: undefined,
      empCode: selectedOptionEmployee?.option?.empCode,
    }));
  }, [selectedOptionEmployee]);

  useEffect(() => {
    const fetchOilTypeData = async () => {
      try {
        const responseEditData = await callApi<OilTypeItem[]>(
          `${API_BASE_URL}/v1/select/fuel_type`,
          "POST",
          {
            search: "",
            groupFuelType: 1, //1=น้ำมัน,2=แก๊ส,3=ไฟฟ้า
            length: "", //ไม่ใส่มาก็ได้
            // ********* จะแสดงตามบริษัทที่ Login
          }
        );

        console.log("EDIT :: ", responseEditData);
        setOilTypeData(responseEditData);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    const fetchGasTypeData = async () => {
      try {
        const responseEditData = await callApi<GasTypeItem[]>(
          `${API_BASE_URL}/v1/select/fuel_type`,
          "POST",
          {
            search: "",
            groupFuelType: 2, //1=น้ำมัน,2=แก๊ส,3=ไฟฟ้า
            length: "", //ไม่ใส่มาก็ได้
            // ********* จะแสดงตามบริษัทที่ Login
          }
        );

        console.log("EDIT :: ", responseEditData);
        setGasTypeData(responseEditData);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    fetchOilTypeData();
    fetchGasTypeData();

    const fetchDeviceListData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/devicelist/view/${id}`,
            "GET"
          );
          const data = await callApi<Equipment[]>(
            `${API_BASE_URL}/v1/select/userCompanyLoginByempCode`,
            "POST",
            { search: responseEditData.empCode, length: "1" }
          );
          // setSelectedOptionEmployee(...data);
          console.log("EDIT :: ", data);
          console.log("EDIT1 :: ", responseEditData);
          setFormData(responseEditData);
          setSelectedOptionEmployee({
            value: responseEditData.userData?.text ?? "", // fallback เป็น '' ถ้า undefined
            label: responseEditData.userData?.text ?? "",
            option: responseEditData.userData?.option,
          });
        } catch (error) {
          console.error("Error loading user data:", error);
          // router.push('/users');
        }
      }
    };

    fetchDeviceListData();
  }, [id, isEditMode, router]);

  const fetchDeviceTypeData = async (
    query: string
  ): Promise<SelectOption[]> => {
    try {
      const res = await callApi<DeviceTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/equipType`,
        "POST",
        { length: "-1", search: query }
      );

      if (!Array.isArray(res)) {
        console.warn("Unexpected API response format.");
        return [];
      }

      return res.map((item) => ({
        value: item.code,
        label: `[${item.code}] ${item.text}`,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error("Device Type data not found (404).");
      } else {
        console.error("Failed to fetch DeviceType:", error);
      }

      return [];
    }
  };

  const fetchCarTypeData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CarTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/carType`,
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
        console.error("Car Type data not found (404).");
      } else {
        console.error("Failed to fetch CarType:", error);
      }

      return [];
    }
  };

  const fetchCarColorData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CarColorApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/carColor`,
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
        console.error("Car Color data not found (404).");
      } else {
        console.error("Failed to fetch CarColor:", error);
      }

      return [];
    }
  };

  const fetchLocationData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<LocationApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/equipmentsLocation`,
        "POST",
        { length: "-1", search: query, isCompany: 1 }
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
        console.error("Location data not found (404).");
      } else {
        console.error("Failed to fetch Location:", error);
      }

      return [];
    }
  };

  const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/${user?.is_admin ? "company" : "companysByLogin"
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

  const loadEmployeeOptions = async (
    inputValue: string
  ): Promise<ReactSelectOption[]> => {
    const data = await callApi<Equipment[]>(
      `${API_BASE_URL}/v1/select/userCompanyLoginByempCode`,
      "POST",
      { search: inputValue, length: "-1" }
    );
    return data.map((item: Equipment) => ({
      ...item,
      value: item.id,
      label: item.text, // assuming name is a string
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.equipType_code) return;
    if (!formData.StatusID) return;

    setIsLoading(true);

    const method = "POST";
    const endpoint = isEditMode
      ? `${API_BASE_URL}/v1/devicelist/update/${id}`
      : `${API_BASE_URL}/v1/devicelist/insert`;

    try {
      const fd = new FormData();

      // ข้าม field ที่ไม่ต้องแนบ
      Object.entries(formData || {}).forEach(([k, v]) => {
        if (k === "images" || k === "image_name" || k === "delete_image")
          return;
        if (v === undefined || v === null) return;
        fd.append(k, String(v));
      });

      // ✅ ใช้ไฟล์จาก ref ที่เราเก็บไว้
      const files = imageFilesRef.current ?? [];
      files.forEach((file, idx) => {
        fd.append(`image_name[${idx}]`, file); // ตามสเปก API
      });

      if (isEditMode && (formData as any)?.delete_image) {
        fd.append("delete_image", (formData as any).delete_image);
      }

      // debug ให้เห็นว่ามีกี่ไฟล์จริง
      for (const [k, v] of (fd as any).entries()) {
        console.log("FD:", k, v instanceof File ? v.name : v);
      }

      const res = await callApi(endpoint, method, fd); // ห้ามตั้ง Content-Type เอง

      if (res) {
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"} รายการอุปกรณ์เรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => router.push("/device-list"));
      }
    } catch (error: any) {
      showApiErrorAlert(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;

    if (name === "image_name") {
      imageFilesRef.current = Array.from(files ?? []);
      return;
    }

    if (name === "delete_image") {
      setFormData((prev) => ({ ...prev, delete_image: value } as any));
      return;
    }

    if (type === "file") return;

    // 1. Define the Prefix
    const companyPrefix =
      user?.is_CompanyByPTG !== "PTG" ? `${user?.company_code}-` : "";

    if (name === "EquipID" && companyPrefix) {
      if (value.startsWith(companyPrefix)) {
        setFormData((prev) => ({ ...prev, [name]: value }));
      } else if (companyPrefix.startsWith(value)) {
        setFormData((prev) => ({ ...prev, [name]: companyPrefix }));
      } else {
        setFormData((prev) => ({
          ...prev,
          [name]: `${companyPrefix}${value}`,
        }));
      }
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
    setFormData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  useEffect(() => {
    // Check if user data is loaded and is PTG
    if (user?.is_CompanyByPTG !== "PTG" && user?.company_code) {
      const prefix = `${user.company_code}-`;

      setFormData((prev) => {
        // Only set the prefix if the field is currently empty
        // This prevents overwriting data if this were an Edit form
        if (!prev.EquipID) {
          return { ...prev, EquipID: prefix };
        }
        return prev;
      });
    }
  }, [user]);

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="รายการอุปกรณ์"
        pageName={[
          "ตั้งค่าข้อมูลพื้นฐาน",
          "ข้อมูลอุปกรณ์",
          "รายการอุปกรณ์",
          isEditMode ? "แก้ไขรายการอุปกรณ์" : "เพิ่มรายการอุปกรณ์",
        ]}
        paths={["", "", "/device-list"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form className="text-sm" onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label
                htmlFor="EquipID"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                EquipID :<span className="text-red-500"> *</span>
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="EquipID"
                  name="EquipID"
                  value={formData.EquipID}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <label
                htmlFor="StatusID"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                Status :<span className="text-red-500 "> *</span>
              </label>
              <div className="w-2/12 md:w-2/12">
                <select
                  id="StatusID"
                  name="StatusID"
                  value={formData.StatusID}
                  onChange={handleSelectInputChange}
                  required
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">เลือก</option>
                  <option value="PTG1">สถานะปกติ</option>
                  <option value="PTG2">อยู่ระหว่างซ่อมแซม</option>
                  <option value="PTG3">ยกเลิกการใช้งาน</option>
                </select>
              </div>
              <label className="w-1/12 md:w-1/12 text-sm font-medium text-right">
                Inactive
              </label>
              <div className="flex space-x-6">
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    name="InActive"
                    id="InActive"
                    checked={formData.InActive === 1}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="Description"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ชื่อรถ/เครื่องจักร/อุปกรณ์ :
                <span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="Description"
                  name="Description"
                  defaultValue={formData.Description}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-2 border-t"></div>
            <h1 className="text-blue-500" style={{ fontSize: 17 }}>
              ข้อมูลอุปกรณ์
            </h1>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xVehicleID_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ทะเบียน :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xVehicleID_c"
                  name="xVehicleID_c"
                  defaultValue={formData.xVehicleID_c}
                  onChange={handleInputChange}
                />
              </div>
              <label
                htmlFor="locid"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                สถานที่ตั้ง :
              </label>
              <div className="w-3/12 md:w-3/12">
                <Select2
                  value={formData.locid}
                  onChange={(value) => {
                    setFormData((prevData) => ({
                      ...prevData,
                      locid: value,
                    }));
                  }}
                  fetchOptions={fetchLocationData}
                  isSearchable={true}
                  placeholder="เลือกสถานที่ตั้ง"
                  required={false}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="equipType_code"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                Type : <span className="text-red-500"> *</span>
              </label>
              <div className="w-3/12 md:w-3/12">
                <Select2
                  value={formData.equipType_code}
                  onChange={(value) => {
                    setFormData((prevData) => ({
                      ...prevData,
                      equipType_code: value,
                    }));
                  }}
                  fetchOptions={fetchDeviceTypeData}
                  isSearchable={true}
                  placeholder="เลือกประเภทอุปกรณ์"
                  required={true}
                />
              </div>
              <label
                htmlFor="company_id"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                รถบริษัท :
              </label>
              <div className="w-3/12 md:w-3/12">
                <Select2
                  value={formData.company_id}
                  onChange={(value) => {
                    setFormData((prevData) => ({
                      ...prevData,
                      company_id: value,
                    }));
                  }}
                  fetchOptions={fetchCompaniesData}
                  isSearchable={true}
                  placeholder="เลือกบริษัท"
                  required={false}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="carType_id"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ชนิดรถ :
              </label>
              <div className="w-3/12 md:w-3/12">
                <Select2
                  value={formData.carType_id}
                  onChange={(value) => {
                    setFormData((prevData) => ({
                      ...prevData,
                      carType_id: value,
                    }));
                  }}
                  fetchOptions={fetchCarTypeData}
                  isSearchable={true}
                  placeholder="เลือกชนิดรถ"
                  required={false}
                />
              </div>
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                เบอร์ :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="XEquipTD_c"
                  name="XEquipTD_c"
                  value={formData.XEquipTD_c ?? ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xTypeAcc_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                กลุ่มบัญชี :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xTypeAcc_c"
                  name="xTypeAcc_c"
                  defaultValue={formData.xTypeAcc_c}
                  onChange={handleInputChange}
                />
              </div>
              <label
                htmlFor="xBrand_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                รุ่น :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xBrand_c"
                  name="xBrand_c"
                  defaultValue={formData.xBrand_c}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="Brand"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                Brand / ยี่ห้อ :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="Brand"
                  name="Brand"
                  defaultValue={formData.Brand}
                  onChange={handleInputChange}
                />
              </div>
              <label
                htmlFor="xHorsepower_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                แรงม้า :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xHorsepower_c"
                  name="xHorsepower_c"
                  defaultValue={formData.xHorsepower_c}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="Model"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                เลขเครื่องยนต์ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="Model"
                  name="Model"
                  defaultValue={formData.Model}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <label
                htmlFor="SerialNum"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                Serial Number/เลขตัวถัง :{" "}
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="SerialNum"
                  name="SerialNum"
                  defaultValue={formData.SerialNum}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xColor_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                สี :
              </label>
              <div className="w-3/12 md:w-3/12">
                <Select2
                  value={formData.xColor_c}
                  onChange={(value) => {
                    setFormData((prevData) => ({
                      ...prevData,
                      xColor_c: value,
                    }));
                  }}
                  fetchOptions={fetchCarColorData}
                  isSearchable={true}
                  placeholder="เลือกสี"
                  required={false}
                />
              </div>
              <label
                htmlFor="xWheel_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                จำนวนล้อ :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xWheel_c"
                  name="xWheel_c"
                  defaultValue={formData.xWheel_c}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xrfiD_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                RFID :
              </label>
              <div className="w-2/12 md:w-2/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xrfiD_c"
                  name="xrfiD_c"
                  value={formData.xrfiD_c || ""}
                  onChange={handleInputChange}
                />
              </div>
              <label
                htmlFor="xTrail_c"
                className="w-1/12 md:w-1/12 text-sm font-medium text-right"
              >
                ท้าย
              </label>
              <div className="flex space-x-6">
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    name="xTrail_c"
                    id="xTrail_c"
                    checked={formData.xTrail_c === 1}
                    value={1}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
              <div className="w-2/12 md:w-2/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xCarTail_c"
                  name="xCarTail_c"
                  defaultValue={formData.xCarTail_c}
                  onChange={handleInputChange}
                  disabled={formData.xTrail_c === 0}
                />
              </div>
              <label
                htmlFor="xHead_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                หัว :
              </label>
              <div className="w-2/12 md:w-2/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xHead_c"
                  name="xHead_c"
                  defaultValue={formData.xHead_c}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xIsCrane_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                เครน
              </label>
              <div className="flex space-x-6">
                <div className="flex items-center space-x-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    name="xIsCrane_c"
                    id="xIsCrane_c"
                    checked={formData.xIsCrane_c === 1}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
              <label
                htmlFor="XcarReportGroup_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                กลุ่มรายงานรถ :
              </label>
              <div className="w-2/12 md:w-2/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="XcarReportGroup_c"
                  name="XcarReportGroup_c"
                  value={formData.XcarReportGroup_c || ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="Comments"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                หมายเหตุ :
              </label>
              <div className="w-10/12 md:w-10/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="Comments"
                  name="Comments"
                  value={formData.Comments || ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xgpS_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                GPS :
              </label>
              <div className="w-2/12 md:w-2/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xgpS_c"
                  name="xgpS_c"
                  value={formData.xgpS_c || ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-2 border-t"></div>
            <h1 className="text-blue-500" style={{ fontSize: 17 }}>
              ข้อมูลน้ำมัน
            </h1>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xFuelType_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                ประเภทน้ำมัน 1 :
              </label>
              <div className="w-3/12 md:w-3/12">
                <select
                  id="xFuelType_c"
                  name="xFuelType_c"
                  value={formData.xFuelType_c || ""}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">เลือกประเภทน้ำมัน 1</option>
                  {oilTypeData.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.text}
                    </option>
                  ))}
                </select>
              </div>
              <label
                htmlFor="xFuelType2_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                ประเภทน้ำมัน 2 :
              </label>
              <div className="w-3/12 md:w-3/12">
                <select
                  id="xFuelType2_c"
                  name="xFuelType2_c"
                  value={formData.xFuelType2_c || ""}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">เลือกประเภทน้ำมัน 1</option>
                  {oilTypeData.map((oilTypeData) => (
                    <option key={oilTypeData.id} value={oilTypeData.id}>
                      {oilTypeData.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-2 border-t"></div>
            <h1 className="text-blue-500" style={{ fontSize: 17 }}>
              ข้อมูลแก๊ส
            </h1>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xVehicleIDNGV_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                เลขทะเบียน NGV :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xVehicleIDNGV_c"
                  name="xVehicleIDNGV_c"
                  value={formData.xVehicleIDNGV_c || ""}
                  onChange={handleInputChange}
                />
              </div>
              <label
                htmlFor="xGasType_c"
                className="w-2/12 md:w-2/12 text-sm font-medium text-right"
              >
                ชนิดแก๊ส :
              </label>
              <div className="w-3/12 md:w-3/12">
                <select
                  id="xGasType_c"
                  name="xGasType_c"
                  defaultValue={formData.xGasType_c}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">เลือกชนิดแก็ส</option>
                  {gasTypeData.map((gasTypeData) => (
                    <option key={gasTypeData.id} value={gasTypeData.id}>
                      {gasTypeData.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="xGasTank_c"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                จำนวนถังแก๊ส :
              </label>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="xGasTank_c"
                  name="xGasTank_c"
                  value={formData.xGasTank_c || ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-2 border-t"></div>
            <h1 className="text-blue-500" style={{ fontSize: 17 }}>
              ข้อมูลพนักงาน
            </h1>
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                พนักงาน :
              </label>
              <div className="w-2/12 md:w-2/12">
                <AsyncSelect
                  instanceId="device-list-select"
                  cacheOptions
                  loadOptions={(inputValue) => loadEmployeeOptions(inputValue)}
                  defaultOptions
                  placeholder="ค้นหา..."
                  isClearable={true}
                  value={selectedOptionEmployee}
                  onChange={setSelectedOptionEmployee}
                />
              </div>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="ชื่อ"
                  value={`${selectedOptionEmployee?.option?.firstName_th ?? ""
                    }`}
                  // value={`${selectedOptionEmployee?.option?.firstName_en} ${selectedOptionEmployee?.option?.lastName_th}` }
                  disabled
                />
              </div>
              <div className="w-3/12 md:w-3/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="นามสกุล"
                  value={`${selectedOptionEmployee?.option?.lastName_th ?? ""}`}
                  disabled
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-2/12 md:w-2/12 text-sm font-medium">
                ฝ่าย :
              </label>
              <div className="w-4/12 md:w-4/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={`${selectedOptionEmployee?.option?.part_name ?? ""}`}
                  disabled
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-2/12 md:w-2/12 text-sm font-medium">
                แผนก :
              </label>
              <div className="w-4/12 md:w-4/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={`${selectedOptionEmployee?.option?.department_name ?? ""
                    }`}
                  disabled
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label
                htmlFor="name"
                className="w-2/12 md:w-2/12 text-sm font-medium"
              >
                เบอร์ติดต่อ :
              </label>
              <div className="w-2/12 md:w-2/12">
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={`${selectedOptionEmployee?.option?.phone ?? ""}`}
                  disabled
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-2 border-t"></div>
            <h1 className="text-blue-500" style={{ fontSize: 17 }}>
              รูปภาพ
            </h1>
            <div className="flex items-center gap-4">
              <label className="w-2/12 md:w-2/12 text-sm font-medium self-start pt-1"></label>
              <div className="w-10/12 md:w-10/12">
                <ImageUpload
                  insertData={{ images: formData.images }}
                  handleInputChange={handleInputChange}
                />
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
                onClick={() => router.push("/device-list")}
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
