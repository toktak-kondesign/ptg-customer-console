'use client';
import * as React from 'react';
import { useState, useEffect, ChangeEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';

import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Select2 from '@/components/ui/select/Select2';
import Input from '@/components/form/input/InputField';
import TextArea from '@/components/form/input/TextArea';
import Button from '@/components/ui/button/Button';
import callApi from '@/services/api';

import Swal from 'sweetalert2';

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
  company_code: string;
  company_name: string;
  tax_id: string;
  email: string;
  phone: string;
  fax: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string | null;
  status: number;
}

export default function AffiliateCompanyFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || 'new';
  const isEditMode = id !== 'new';
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  // const [, setStatusFilter] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [insertData, setInsertData] = useState<InsertItem>({
    company_code: '',
    company_name: '',
    tax_id: '',
    email: '',
    phone: '',
    fax: '',
    address: '',
    province_id: '',
    district_id: '',
    subdistrict_id: '',
    zipcode: '',
    status: 0,
  });

  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [subDistricts, setSubDistricts] = useState<SubDistrict[]>([]);

  useEffect(() => {
    fetchProvincesData();

    const fetchAffiliateCompanyData = async () => {
      if (isEditMode && id !== 'new') {
        try {
          const responseEditData = await callApi<InsertItem>(
            `${API_BASE_URL}/v1/affiliate_company/view/${id}`,
            'GET',
          );

          console.log('EDIT :: ', responseEditData);
          setInsertData(responseEditData);

          if (responseEditData.province_id) {
            fetchDistrictData(responseEditData.province_id);
          }

          if (responseEditData.district_id) {
            fetchSubDistrictData(responseEditData.district_id);
          }
        } catch (error) {
          console.error('Error loading user data:', error);
          // router.push('/users');
        }
      }
    };

    fetchAffiliateCompanyData();
  }, [id, isEditMode, router]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked, files } = e.target;
    if (type === 'file' && files && files.length > 0) {
      setInsertData((prevData) => ({
        ...prevData,
        [name]: files[0],
      }));
    } else {
      setInsertData((prevData) => ({
        ...prevData,
        [name]:
          type === 'radio' ? parseInt(value) : type === 'checkbox' ? (checked ? 1 : 0) : value,
      }));
    }
  };

  const fetchProvincesData = async () => {
    const responseProvinces = await callApi<Option>(`${API_BASE_URL}/v1/select/province`, 'POST', {
      length: '-1',
    });
    if (Array.isArray(responseProvinces)) {
      setProvinces(responseProvinces); // ✅ if already Option[]
    }
  };

  const fetchDistrictData = async (provinceCode: string) => {
    const responseDistrict = await callApi<Option>(`${API_BASE_URL}/v1/select/district`, 'POST', {
      ProvinceCode: provinceCode,
      length: '-1',
    });

    if (Array.isArray(responseDistrict)) {
      setDistricts(responseDistrict); // ✅ if already Option[]
    }
  };

  const fetchSubDistrictData = async (districtCode: string) => {
    const responseSubDistric = await callApi<Option>(
      `${API_BASE_URL}/v1/select/subDistrict`,
      'POST',
      {
        DistrictCode: districtCode,
        length: '-1',
      },
    );

    if (Array.isArray(responseSubDistric)) {
      setSubDistricts(responseSubDistric); // ✅ if already Option[]
    }
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    console.log('target', e.target);

    if (name === 'province_id') {
      fetchDistrictData(value);
      setSubDistricts([]);
      setInsertData((prevParams) => ({
        ...prevParams,
        zipcode: '',
        district_id: '',
        subdistrict_id: '',
      }));
    }

    if (name === 'district_id') {
      fetchSubDistrictData(value);
      setInsertData((prevParams) => ({
        ...prevParams,
        zipcode: '',
        subdistrict_id: '',
      }));
    }

    if (name === 'subdistrict_id') {
      const selectedOption = e.target.options[e.target.selectedIndex];
      const zipCode = selectedOption.getAttribute('data-zipcode');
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
    const method = isEditMode ? 'PUT' : 'POST';
    const url = isEditMode
      ? `${API_BASE_URL}/v1/affiliate_company/update/${id}`
      : `${API_BASE_URL}/v1/affiliate_company/insert`;

    try {
      const response = await callApi<Option>(url, method, insertData);
      // For demo purposes, just log and navigate back
      if (response) {
        Swal.fire({
          title: 'สำเร็จ!',
          text: `${isEditMode ? 'แก้ไข' : 'เพิ่ม'}บริษัทในเครือเรียบร้อยแล้ว`,
          icon: 'success',
          confirmButtonText: 'ตกลง',
        }).then(() => router.push('/affiliate-company'));
      }
    } catch (error: any) {
      setIsLoading(false);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด',
        text:
          error.code != 'ERR_NETWORK' && error.response.data.message.error === 'Duplicate'
            ? 'มีข้อมูลอยู่แล้วในระบบ'
            : JSON.stringify(error.code),
        icon: 'error',
      });
    }
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="บริษัทในเครือ"
        pageName={[
          'ตั้งค่าข้อมูลพื้นฐาน',
          'บริษัทในเครือ',
          isEditMode ? 'แก้ไขบริษัทในเครือ' : 'เพิ่มบริษัทในเครือ',
        ]}
        paths={['', '/affiliate-company']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                รหัสบริษัท :<span className="text-red-500"> *</span>
              </label>
              <div className="w-3/12 md:w-3/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="company_code"
                  name="company_code"
                  defaultValue={insertData.company_code}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                ชื่อบริษัท :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="company_name"
                  name="company_name"
                  defaultValue={insertData.company_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>{' '}
            <div className="flex items-center gap-4">
              <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
                เลขประจำตัวผู้เสียภาษี :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="tax_id"
                  name="tax_id"
                  defaultValue={insertData.tax_id}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="address" className="w-2/12 md:w-2/12 text-sm font-medium">
                ที่อยู่ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="address"
                  name="address"
                  defaultValue={insertData.address}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="flex items-center gap-7">
              <label htmlFor="province" className="w-2/12 md:w-2/12 text-sm font-medium">
                จังหวัด :<span className="text-red-500"> *</span>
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
                    required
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

              <label htmlFor="district" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
                อำเภอ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <select
                  id="district_id"
                  name="district_id"
                  value={insertData.district_id}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                  disabled={!insertData.province_id}
                  required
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
              <label htmlFor="subdistrict" className="w-2/12 md:w-2/12 text-sm font-medium">
                ตำบล :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <select
                  id="subdistrict_id"
                  name="subdistrict_id"
                  value={insertData.subdistrict_id}
                  onChange={handleSelectInputChange}
                  className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                  disabled={!insertData.district_id}
                  required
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
                รหัสไปรษณีย์ :<span className="text-red-500"> *</span>
              </label>
              <div className="w-4/12 md:w-4/12">
                <Input
                  id="zipcode"
                  name="zipcode"
                  type="number"
                  className="w-full rounded-lg border border-stroke bg-transparent py-2 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                  defaultValue={insertData.zipcode ?? ''}
                  onChange={handleInputChange}
                  placeholder="กรุณากรอกรหัสไปรษณีย์"
                />
              </div>
            </div>
            <div className="flex items-center gap-7">
              <label htmlFor="subdistrict" className="w-2/12 md:w-2/12 text-sm font-medium">
                โทรศัพท์ :
              </label>
              <div className="w-4/12 md:w-4/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="phone"
                  name="phone"
                  defaultValue={insertData.phone}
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
                  defaultValue={insertData.fax}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label htmlFor="address" className="w-2/12 md:w-2/12 text-sm font-medium">
                อีเมล :
              </label>
              <div className="w-10/12 md:w-10/12">
                <Input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  id="email"
                  name="email"
                  defaultValue={insertData.email}
                  onChange={handleInputChange}
                />
              </div>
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
                {isLoading ? 'กำลังบันทึก...' : isEditMode ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
              </Button>
              <Button
                type="button"
                className="bg-red-800 hover:bg-red-600 transition-colors text-white"
                onClick={() => router.push('/affiliate-company')}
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
