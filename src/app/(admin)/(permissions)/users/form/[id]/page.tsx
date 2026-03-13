"use client";
import * as React from "react";
import { useState, useRef, useEffect, ChangeEvent } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { useParams, useRouter } from "next/navigation";
import callApi, { API_BASE_URL } from "@/services/api";
import { getAccessToken } from "@/services/authStorage";
import Input from "@/components/form/input/InputField";
import Select2 from "@/components/ui/select/Select2Api";
import Swal from "sweetalert2";
import { useAuth } from "@/context/auth/AuthContext";
import { showApiErrorAlert } from "@/utils/errorHandler";
export interface Option {
  text: string;
  id: string;
  is_mainCompany?: number;
}
interface InsertItem {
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
  subdepartment_id: string;
  positions: string;
  group_id: string;
  hascode: string;
  status: number;
  last_visit_date: string;
  electronic_signature: string;
  password: string;
  username: string;
  empCode: string;
  profile_image?: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface CompanyApiResponseItem {
  id: string;
  text: string;
}

export default function UserFormPage() {
  const params = useParams();
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const id = (params?.id as string) || "new";
  const isEditMode = id !== "new";
  // Form states
  const [insertData, setInsertData] = useState<InsertItem>({
    prefix_id: "",
    firstName_th: "",
    lastName_th: "",
    firstName_en: "",
    lastName_en: "",
    phone: "",
    email: "",
    company_id: "",
    part_id: "",
    department_id: "",
    subdepartment_id: "",
    positions: "",
    group_id: "",
    hascode: "",
    status: 0,
    last_visit_date: "",
    electronic_signature: "",
    password: "",
    username: "",
    empCode: "",
  });
  const [prefixOptions, setPrefixOptions] = useState<Option[]>([]);
  const [prefixEnOptions, setPrefixEnOptions] = useState<Option[]>([]);
  const [groupOptions, setGroupOptions] = useState<Option[] | []>([]);
  const [partOptions, setPartOptions] = useState<Option[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Option[]>([]);
  const [subdepartmentOptions, setSubdepartmentOptions] = useState<Option[]>(
    []
  );

  // State for image upload preview
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDeleteOldImg, setIsDeleteOldImg] = useState<boolean>(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle form submission
  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();

  //   const method = isEditMode ? "POST" : "POST";
  //   const url = isEditMode
  //     ? `${API_BASE_URL}/v1/users/update/${id}`
  //     : `${API_BASE_URL}/v1/users/insert`;

  //   try {
  //     let response;

  //     // If we have an image, use FormData to send multipart/form-data
  //     const formData = new FormData();

  //     // Add all form fields to FormData
  //     Object.entries(insertData).forEach(([key, value]) => {
  //       if (value !== undefined && value !== null) {
  //         formData.append(key, value.toString());
  //       }
  //     });

  //     if (imageFile) {
  //       formData.append("isDeleteOldImg", "1");
  //     } else {
  //       formData.append("isDeleteOldImg", isDeleteOldImg ? "1" : "0");
  //     }

  //     // Add the image file
  //     formData.append("profile_image", imageFile ?? "");

  //     // Send with fetch since callApi might not handle FormData
  //     const accessToken = getAccessToken();
  //     const fetchResponse = await fetch(url, {
  //       method: method,
  //       body: formData,
  //       headers: {
  //         Authorization: `Bearer ${accessToken}`,
  //       },
  //       // Don't set Content-Type header - browser will set it with boundary for FormData
  //     });

  //     if (!fetchResponse.ok) {
  //       throw new Error(`HTTP error! Status: ${fetchResponse.status}`);
  //     }

  //     response = await fetchResponse.json();

  //     if (isEditMode && user?.user_id === response.user_id) {
  //       const profileImageName = response.profile_image ?? "";
  //       updateUser({ profile_image: profileImageName });
  //     }

  //     // For demo purposes, just log and navigate back
  //     if (response) {
  //       setIsDeleteOldImg(false);
  //       setImagePreview(null);
  //       setImageFile(null);
  //       Swal.fire({
  //         title: "สำเร็จ!",
  //         text: `${
  //           isEditMode ? "แก้ไข" : "เพิ่ม"
  //         }ข้อมูลรายชื่อผู้เข้าใช้งานเรียบร้อยแล้ว`,
  //         icon: "success",
  //         showConfirmButton: false,
  //         timer: 1500,
  //         timerProgressBar: true,
  //       }).then(() => {
  //         router.push("/users");
  //       });
  //     }
  //   } catch (error: any) {
  //     console.log(error);
  //     console.log(typeof error);
  //     showApiErrorAlert(error);
  //   }
  // };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const method = "POST"; // ทั้ง insert/update เป็น POST ตาม API
    const url = isEditMode
      ? `${API_BASE_URL}/v1/users/update/${id}`
      : `${API_BASE_URL}/v1/users/insert`;

    try {
      // === สร้าง FormData อย่างระมัดระวัง ===
      const formData = new FormData();

      // แปลงค่าให้เหมาะสมก่อน append
      Object.entries(insertData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (value instanceof Date) {
          formData.append(key, value.toISOString());
        } else if (typeof value === "boolean") {
          formData.append(key, value ? "1" : "0");
        } else if (Array.isArray(value)) {
          // แบ็กเอนด์ของคุณรองรับรูปแบบไหน? สมมติใช้ key[]=v
          value.forEach((v) => formData.append(`${key}[]`, String(v)));
        } else {
          formData.append(key, String(value));
        }
      });

      // ลอจิกลบรูปเก่า
      if (imageFile) {
        formData.append("isDeleteOldImg", "1");
      } else {
        formData.append("isDeleteOldImg", isDeleteOldImg ? "1" : "0");
      }

      // แนบไฟล์เฉพาะเมื่อมีจริง
      if (imageFile) {
        formData.append("profile_image", imageFile);
      }

      const accessToken = getAccessToken();
      const fetchResponse = await fetch(url, {
        method,
        body: formData,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          // อย่าตั้ง Content-Type เอง ให้ browser จัดการ boundary
        },
      });

      // === เตรียม error แบบ Axios-like เพื่อเข้ากับ showApiErrorAlert ===
      const contentType = fetchResponse.headers.get("content-type") || "";
      const hasJson = contentType.includes("application/json");

      if (!fetchResponse.ok) {
        let body: any = null;
        try {
          body = hasJson
            ? await fetchResponse.json()
            : await fetchResponse.text();
        } catch {
          body = null;
        }

        // โยน error ในรูปแบบที่ showApiErrorAlert รองรับ
        throw {
          isAxiosLike: true,
          response: {
            status: fetchResponse.status,
            statusText: fetchResponse.statusText,
            data: body,
          },
        };
      }

      // === สำเร็จ: อ่านผลลัพธ์ (บาง API อาจ 204) ===
      let responseJson: any = {};
      if (fetchResponse.status !== 204) {
        responseJson = hasJson ? await fetchResponse.json() : {};
      }

      // อัปเดต context ของผู้ใช้ถ้าเป็นการแก้ไขตัวเอง
      if (isEditMode && user?.user_id === responseJson?.user_id) {
        updateUser({ profile_image: responseJson?.profile_image ?? "" });
      }

      // reset state & toast
      setIsDeleteOldImg(false);
      setImagePreview(null);
      setImageFile(null);

      Swal.fire({
        title: "สำเร็จ!",
        text: `${isEditMode ? "แก้ไข" : "เพิ่ม"
          }ข้อมูลรายชื่อผู้เข้าใช้งานเรียบร้อยแล้ว`,
        icon: "success",
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      }).then(() => {
        router.push("/users");
      });
    } catch (error: any) {
      // ถ้าเป็น Error ปกติจาก throw new Error(...) แปลงเพิ่มให้คล้าย Axios
      if (!error?.response && error instanceof Error) {
        error = {
          response: {
            status: 0,
            statusText: "Network/Client Error",
            data: { message: error.message },
          },
        };
      }

      console.log("submit error =>", error);
      showApiErrorAlert(error);
    }
  };

  const fetchDropdownData = async () => {
    if (!user) {
      return;
    }
    const responsePrefix = await callApi<Option>(
      `${API_BASE_URL}/v1/select/prefix`,
      "POST"
    );
    const responsePrefixEn = await callApi<Option>(
      `${API_BASE_URL}/v1/select/prefix`,
      "POST",
      {
        lang: "en",
      }
    );

    if (Array.isArray(responsePrefix)) {
      setPrefixOptions(responsePrefix); // ✅ if already Option[]
    }

    if (Array.isArray(responsePrefixEn)) {
      setPrefixEnOptions(responsePrefixEn); // ✅ if already Option[]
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

  const fetchDepartmentData = async (part_id: string) => {
    if (!part_id) {
      setDepartmentOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responseDepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/departmentsBypart/${part_id}`,
        "POST"
      );

      if (Array.isArray(responseDepartment)) {
        setDepartmentOptions(responseDepartment); // ✅ if already Option[]
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
      if (error.response.data.status === 404) {
        setInsertData((prevData) => ({
          ...prevData,
          department_id: "",
        }));
      }
    }
  };

  const fetchSubdepartmentData = async (department_id: string) => {
    if (!department_id) {
      setSubdepartmentOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responseSubdepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/subdepartmentsBydepartment/${department_id}`,
        "POST"
      );
      if (Array.isArray(responseSubdepartment)) {
        setSubdepartmentOptions(responseSubdepartment);
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
      if (error.response.data.status === 404) {
        setInsertData((prevData) => ({
          ...prevData,
          subdepartment_id: "",
        }));
      }
    }
  };

  useEffect(() => {
    fetchDropdownData();

    // Set empCode prefix for non-PTG companies on new user
    if (!isEditMode && user?.is_CompanyByPTG !== "PTG" && user?.company_code) {
      const prefix = `${user.company_code}-`;
      setInsertData((prev) => {
        if (!prev.empCode) {
          return { ...prev, empCode: prefix };
        }
        return prev;
      });
    }
  }, [user]);
  // Load user data if in edit mode
  useEffect(() => {
    const fetchUserData = async () => {
      if (isEditMode && id !== "new") {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/users/view/${id}`,
            "GET"
          );

          console.log("EDIT :: ", responseEditData);
          setInsertData({
            ...responseEditData,
            password: "",
            department_id: responseEditData.department_id ?? "",
            subdepartment_id: responseEditData.subdepartment_id ?? "",
          });

          // If the user has a profile image, set the preview
          if (responseEditData.profile_image) {
            setImagePreview(
              `${API_BASE_URL}/public/uploads/profiles/${responseEditData.profile_image}`
            );
          }

          if (responseEditData.company_id) {
            fetchGroupDataByCompany(responseEditData.company_id);
          }

          if (responseEditData.company_id) {
            fetchPartData(responseEditData.company_id);
          }

          if (responseEditData.part_id) {
            fetchDepartmentData(responseEditData.part_id);
          }

          if (responseEditData.department_id) {
            fetchSubdepartmentData(responseEditData.department_id);
          }
        } catch (error) {
          console.error("Error loading user data:", error);
        }
      }
    };

    fetchUserData();
  }, [isEditMode, id, router]);

  // Handle image file change
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsDeleteOldImg(false);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setImageFile(file);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;

    // Protect prefix for empCode
    const companyPrefix =
      user?.is_CompanyByPTG !== "PTG" ? `${user?.company_code}-` : "";

    if (name === "empCode" && companyPrefix) {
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

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "company_id") {
      fetchPartData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        part_id: "",
      }));
    }

    if (name === "part_id") {
      fetchDepartmentData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        department_id: "",
      }));
    }

    if (name === "department_id") {
      fetchSubdepartmentData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        subdepartment_id: "",
      }));
    }

    setInsertData((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/${user?.is_admin || user?.hasSuperAdminAccess ? "company" : "companysByLogin"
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

  const filteredOptions = groupOptions?.filter(
    (group: Option) => user?.is_admin === 1 || group.is_mainCompany === 0
  );

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายชื่อผู้เข้าใช้งาน"
        pageName={[
          "จัดการผู้ใช้งาน",
          "รายชื่อผู้เข้าใช้งาน",
          isEditMode ? "แก้ไขผู้เข้าใช้งาน" : "เพิ่มผู้เข้าใช้งาน",
        ]}
        paths={["", "/users"]}
      />

      <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex items-start space-x-4">
            <label className="w-1/4 text-gray-700 pt-2">รูปภาพ :</label>
            <div className="flex flex-col items-center space-y-3">
              <div className="relative w-32 h-32 border-2 border-dashed border-gray-300 rounded-md flex items-center justify-center overflow-hidden bg-gray-50">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-gray-400 flex flex-col items-center justify-center text-sm">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-10 w-10"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <span>อัพโหลดรูป</span>
                  </div>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/png, image/jpeg, image/jpg"
                className="hidden"
                onChange={handleImageChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1 bg-blue-50 text-blue-600 rounded-md text-sm hover:bg-blue-100 transition-colors"
              >
                เลือกรูปภาพ
              </button>
              {imagePreview && (
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setImageFile(null);
                    setIsDeleteOldImg(true);
                  }}
                  className="px-3 py-1 bg-red-50 text-red-600 rounded-md text-sm hover:bg-red-100 transition-colors"
                >
                  ลบรูปภาพ
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">
              รหัสพนักงาน :<span className="text-red-500"> *</span>
            </label>
            <input
              type="text"
              className="w-3/12 p-2 border rounded-md"
              name="empCode"
              value={insertData?.empCode ?? ""}
              onChange={handleInputChange}
              placeholder="รหัสพนักงาน"
              required
            />
          </div>
          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">
              ชื่อ-นามสกุล (ไทย) :<span className="text-red-500"> *</span>
            </label>
            <select
              className="w-2/12 p-2 border rounded-md"
              value={insertData?.prefix_id}
              name="prefix_id"
              onChange={handleSelectInputChange}
            >
              <option value="">คำนำหน้าชื่อ</option>
              {prefixOptions &&
                prefixOptions.map((prefix: Option, index: number) => (
                  <option key={index} value={prefix.id}>
                    {prefix.text}
                  </option>
                ))}
            </select>
            <input
              type="text"
              className="w-3/12 p-2 border rounded-md"
              name="firstName_th"
              value={insertData?.firstName_th ?? ""}
              onChange={handleInputChange}
              placeholder="ชื่อ (ไทย)"
              required
            />
            <input
              type="text"
              className="w-3/12 p-2 border rounded-md"
              name="lastName_th"
              value={insertData?.lastName_th ?? ""}
              onChange={handleInputChange}
              placeholder="นามสกุล (ไทย)"
              required
            />
          </div>

          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">
              ชื่อ-นามสกุล (อังกฤษ) :
            </label>
            <select
              className="w-2/12 p-2 border rounded-md"
              name="prefix_id"
              value={insertData?.prefix_id}
              onChange={handleSelectInputChange}
            >
              <option value="">คำนำหน้าชื่อ</option>
              {prefixEnOptions &&
                prefixEnOptions.map((prefix: Option, index: number) => (
                  <option key={index} value={prefix.id}>
                    {prefix.text}
                  </option>
                ))}
            </select>
            <input
              type="text"
              className="w-3/12 p-2 border rounded-md"
              name="firstName_en"
              value={insertData?.firstName_en ?? ""}
              onChange={handleInputChange}
              placeholder="ชื่อ (อังกฤษ)"
            />
            <input
              type="text"
              className="w-3/12 p-2 border rounded-md"
              name="lastName_en"
              value={insertData?.lastName_en ?? ""}
              onChange={handleInputChange}
              placeholder="นามสกุล (อังกฤษ)"
            />
          </div>
          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">อีเมล :</label>
            <input
              type="email"
              className="w-8/12 p-2 border rounded-md"
              name="email"
              value={insertData?.email ?? ""}
              onChange={handleInputChange}
              placeholder="example@mail.com"
            />
          </div>

          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">เบอร์โทรศัพท์ :</label>
            <input
              type="tel"
              className="w-8/12 p-2 border rounded-md"
              name="phone"
              value={insertData?.phone ?? ""}
              onChange={handleInputChange}
              placeholder="0xx-xxx-xxxx"
            />
          </div>
          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">
              บริษัท :<span className="text-red-500"> *</span>
            </label>
            <Select2
              value={insertData.company_id}
              onChange={(value) => {
                setInsertData((prevData) => ({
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
          <div className="flex items-center space-x-4">
            <label className="w-3/12 text-gray-700">
              ฝ่าย :<span className="text-red-500"> *</span>
            </label>
            <select
              className="w-2/12 p-2 border rounded-md"
              name="part_id"
              value={insertData?.part_id ?? ""}
              onChange={handleSelectInputChange}
              required
            >
              <option value="">เลือกฝ่าย</option>
              {partOptions &&
                partOptions.map((part: Option, index: number) => (
                  <option key={index} value={part.id}>
                    {part.text}
                  </option>
                ))}
            </select>
            <label className="pl-2 text-gray-700">แผนก :</label>
            <select
              className="w-2/12 p-2 border rounded-md"
              name="department_id"
              value={insertData?.department_id ?? ""}
              onChange={handleSelectInputChange}
            >
              <option value="">เลือกแผนก</option>
              {departmentOptions &&
                departmentOptions.map((department: Option, index: number) => (
                  <option key={index} value={department.id}>
                    {department.text}
                  </option>
                ))}
            </select>
            <label className="pl-2 text-gray-700">หน่วยงาน :</label>
            <select
              className="w-2/12 p-2 border rounded-md"
              name="subdepartment_id"
              value={insertData?.subdepartment_id ?? ""}
              onChange={handleSelectInputChange}
            >
              <option value="">เลือกหน่วยงาน</option>
              {subdepartmentOptions &&
                subdepartmentOptions.map(
                  (subdepartment: Option, index: number) => (
                    <option key={index} value={subdepartment.id}>
                      {subdepartment.text}
                    </option>
                  )
                )}
            </select>
          </div>

          <div className="flex items-center space-x-4">
            <label className="w-1/4 text-gray-700">ตำแหน่ง :</label>
            <input
              type="text"
              className="w-2/3 p-2 border rounded-md"
              name="positions"
              value={insertData?.positions ?? ""}
              onChange={handleInputChange}
              placeholder="ตำแหน่ง"
            />
          </div>

          <div className="flex  mt-6 mb-6">
            <label className="w-1/4 text-gray-700">ข้อมูลผู้ใช้งาน</label>
            <div className="bg-gray-100 rounded-md p-6 shadow-md w-full">
              <div className="flex items-center space-x-4 mb-2">
                <label className="w-1/6 text-gray-700">
                  ชื่อผู้ใช้งาน :<span className="text-red-500"> *</span>
                </label>
                <div className="w-5/6">
                  <Input
                    type="text"
                    className="w-full px-4 py-2 border bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    name="username"
                    defaultValue={insertData?.username ?? ""}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center space-x-4 mb-2">
                <label className="w-1/6 text-gray-700">
                  รหัสผ่าน :
                  {!isEditMode ? <span className="text-red-500"> *</span> : ""}
                </label>
                <div className="w-5/6">
                  <Input
                    type="password"
                    className="w-full px-4 py-2 border bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    name="password"
                    defaultValue={insertData?.password}
                    onChange={handleInputChange}
                    required={!isEditMode}
                    min="8" // Example of another custom validation rule
                    hint={
                      insertData?.password && insertData?.password.length < 8
                        ? "รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร"
                        : ""
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <label className="w-1/4 text-gray-700">
              กลุ่มผู้ใช้งานระบบ :<span className="text-red-500"> *</span>
            </label>
            <select
              className="w-2/3 p-2 border rounded-md"
              name="group_id"
              value={insertData?.group_id}
              onChange={handleSelectInputChange}
              required
            >
              <option value="">เลือกกลุ่มผู้ใช้งานระบบ</option>
              {filteredOptions &&
                filteredOptions.map((group: Option, index: number) => (
                  <option key={index} value={group.id}>
                    {group.text}
                  </option>
                ))}
            </select>
          </div>
          <div className="flex items-center space-x-4">
            <label className="w-1/4 text-gray-700">
              สถานะ :<span className="text-red-500"> *</span>
            </label>
            <input
              type="radio"
              className="ml-2"
              name="status"
              id="statusOpen"
              value="0"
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
              value="1"
              required
              checked={insertData?.status === 1}
              onChange={handleInputChange}
            />
            <label className="text-gray-700">ปิด</label>
          </div>

          <div className="flex justify-end space-x-2 pt-4 text-sm">
            <button
              type="submit"
              className="px-4 py-2 primary-root text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              {isEditMode ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/users")}
              className="px-4 py-2 rounded-md bg-red-800 hover:bg-gray-200 transition-colors text-white"
            >
              ยกเลิก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
