'use client';
import React, { useEffect, useState, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { useAuth } from '@/context/auth/AuthContext';
//New Import
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Swal from 'sweetalert2';
import { checkTheCarCondition } from '@/schemas/vehicle-receipt/checkTheCarCondition';

import ZoomController from '@/components/vehicle-receipt/ZoomController';
import Header from '@/components/vehicle-receipt/Header';
import ServiceType from '@/components/vehicle-receipt/ServiceType';
import CheckTheCarCondition from '@/components/vehicle-receipt/CheckTheCarCondition';
import OrderRepairInformation from '@/components/vehicle-receipt/OrderRepairInformation';
import CustomerInfo from '@/components/vehicle-receipt/CustomerInfo';
import FooterSignatures from '@/components/vehicle-receipt/FooterSignatures';
import Toast from '@/components/ui/toast/Toast';
import { useToast } from '@/hooks/useToast';
import { useParams, useRouter } from 'next/navigation';
import ModalDevice from '@/components/vehicle-receipt/modal-device';
export default function VehicleReceiptPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { toast, hideToast, error: showError, success: showSuccess } = useToast();
  const [scale, setScale] = useState(1.3);
  const printRef = useRef<HTMLDivElement>(null);
  const [logoUrl, setLogoUrl] = useState<string>('/images/logo/logo.png');
  const [isLoading, setIsLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [equipmentsModalOpen, setEquipmentsModalOpen] = useState(false);
  const [refreshEquipmentsKey, setRefreshEquipmentsKey] = useState(0);
  const id = params?.id as string;
  const [CheckTheCarConditionisLoadsEdit, setCheckTheCarConditionisLoadsEdit] = useState(id === 'create' ? false : true);
  // const isEditMode = id !== 'new';
  // New State
  const now = new Date();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isBelowLg = window.innerWidth < 1024;
    if (isBelowLg) setScale(0.9);
  }, []);

  const formattedDate = now
    .toLocaleDateString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    .split('/')
    // .reverse()
    .join('/'); // แปลงเป็น yyyy/mm/dd

  const formattedTime = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const createItemDefault = (valCount: number) => ({
    ...Object.fromEntries(Array.from({ length: valCount }, (_, i) => [`val${i + 1}`, false])),
    qty: 0,
    unit_price: 0,
    totalprice: 0,
  });
  const ORDER_MASTER = [
    {
      id: 1,
      label: 'ยาง',
      dot_front: '',
      dot_rear: '',
      csRepairList_type_id: '1',
    },
    {
      id: 2,
      label: 'สลับยาง/ถ่วงล้อ',
      csRepairList_type_id: '2',
    },
    {
      id: 3,
      label: 'ตั้งศูนย์',
      csRepairList_type_id: '3',
    },
    {
      id: 4,
      label: 'ถอดใส่ยาง',
      csRepairList_type_id: '4',
    },
    {
      id: 5,
      label: 'ปะยาง',
      csRepairList_type_id: '5',
    },
    {
      id: 6,
      label: 'จุ๊บ',
      csRepairList_type_id: '6',
    },
    {
      id: 7,
      label: 'ยางเก่า',
      csRepairList_type_id: '7',
    },
    {
      id: 8,
      label: 'เติมลม',
      csRepairList_type_id: '8',
    },
    {
      id: 9,
      label: 'ขันปอนด์ล้อ',
      csRepairList_type_id: '9',
    },
    {
      id: 10,
      label: 'น้ำมันเครื่อง',
      csRepairList_type_id: '10',
    },
    {
      id: 11,
      label: 'ไส้กรองน้ำมันเครื่อง',
      csRepairList_type_id: '11',
    },
    {
      id: 12,
      label: 'ไส้กรองอากาศ',
      csRepairList_type_id: '12',
    },
    {
      id: 13,
      label: 'ไส้กรองแอร์',
      csRepairList_type_id: '13',
    },
    {
      id: 14,
      label: 'น้ำมันเกียร์',
      csRepairList_type_id: '14',
    },
    {
      id: 15,
      label: 'น้ำมันเฟืองท้าย',
      csRepairList_type_id: '15',
    },
    {
      id: 16,
      label: 'ผ้าเบรกหน้า',
      csRepairList_type_id: '16',
    },
    {
      id: 17,
      label: 'ผ้าเบรกหลัง',
      csRepairList_type_id: '17',
    },
    {
      id: 18,
      label: 'ตรวจเข็คทำความสะอาดเบรค',
      csRepairList_type_id: '18',
    },
    {
      id: 19,
      label: 'เจียรจาน',
      csRepairList_type_id: '19',
    },
    {
      id: 20,
      label: 'เปลี่ยนจาน',
      csRepairList_type_id: '20',
    },
    {
      id: 21,
      label: 'น้ำมันเบรค DOT',
      csRepairList_type_id: '21',
    },
    {
      id: 22,
      label: 'แบตเตอรี่',
      csRepairList_type_id: '22',
    },
    {
      id: 23,
      label: 'น้ำกลั่น',
      csRepairList_type_id: '13',
    },
    {
      id: 24,
      label: 'หลอดไฟ',
      csRepairList_type_id: '24',
    },
    {
      id: 25,
      label: 'ใบปัดน้ำฝน',
      csRepairList_type_id: '25',
    },
    {
      id: 26,
      label: 'โช๊คอัพหน้า',
      csRepairList_type_id: '26',
    },
    {
      id: 27,
      label: 'โช๊คอัพหลัง',
      csRepairList_type_id: '27',
    },
    {
      id: 28,
      label: 'ยางหลัง',
      csRepairList_type_id: '1',
    },
  ];
  const BasicInspectionMasTer = [
    {
      label: 'ระบบไฟฟ้ารอบคัน',
      optionCount: 1,
    },
    {
      label: 'ระบบไฟฟ้าหน้าปัด',
      optionCount: 1,
    },
    {
      label: 'ทดสอบปัดน้ำฝน',
      optionCount: 1,
    },
    {
      label: 'สภาพยางรถยนต์ คู่หน้า',
      optionCount: 3,
    },
  ];

  // ✅ fallback schema to avoid "Invalid element at key 'toppings'"
  // (lets the page build/run; you can later restore real schema after fixing it)
  // const vehicleReceiptSchema = z.object({}).passthrough();

  const formCheckCarCondition = useForm({
    mode: 'onChange',
    resolver: zodResolver(checkTheCarCondition),
    defaultValues: {
      nextservicedate: '',
      csServiceReq_id: '',
      serviceHistory: '2',
      AcceptDataInfo: false,
      UnAcceptDataInfo: false,
      is_consent_to_use: '',
      is_consent_to_check: false,
      is_sefety_check: false,

      csServiceReq_date: formattedDate,
      csServiceReq_time: formattedTime,
      ServiceType: {
        Equipments_id: '',
        equipmentsDetail: {
          EquipID: '',
          EquipDescription: '',
          xVehicleID_c: '',
          Brand: '',
          xBrand_c: '',
          xColor_c: '',
          color_name: '',
          equipType_code: '',
          xFuelType_c: [],
          carType_id: [],
          tire_fl: 0,
          tire_fr: 0,
          tire_rl: 0,
          tire_rr: 0,
          tire_spare: 0,
        },
      },
      CustomerInfo: {
        value: '',
        label: '',
        details: {
          code: '',
          firstname: '',
          lastname: '',
          sex: '',
          address: '',
          district: '',
          province: '',
          zipcode: '',
          phonenumber: '',
          email: '',
        },
      },
      carCondition: {
        Vehiclecondition: '1', //สภาพรถ
        Wheelcover: '1', //ฝาครอบล้อ
        Sparetire: '1', //ยางอะไหล่
        Currentmileage: '', //เลขไมล์ปัจจุบัน
        Nextmileagere: '', //เลขไมล์ครั้งถัดไป
        FuelLevel: 0, //ระดับเชื้อเพลิง
        Oldtiresize: {
          front: '0',
          rear: '0',
        }, //ขนาดยางเก่าติดรถ
        tirepressure: {
          frontLeft: '0',
          frontRight: '0',
          rearLeft: '0',
          rearRight: '0',
          spare: '0',
        },
      },
      CheckTheCarCondition: {
        itemsNo1: { normalChecked: false, abnormalChecked: false, note: '' },
        itemsNo2: { normalChecked: false, abnormalChecked: false, note: '' },
        itemsNo3: { normalChecked: false, abnormalChecked: false },
        itemsNo4: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo5: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo6: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo7: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo8: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo9: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo10: { normalChecked: false, abnormalChecked: false, radioChecked: '' },
        itemsNo11: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo12: { normalChecked: false, val1: false, val2: false },
        itemsNo13: { normalChecked: false, val1: false, val2: false },
        itemsNo14: { normalChecked: false, abnormalChecked: false, radioChecked: '' },
        itemsNo15: { normalChecked: false, val1: false, val2: false },
        itemsNo16: { normalChecked: false, val1: false, val2: false, radioChecked: '' },
        itemsNo17: { normalChecked: false, val1: false, val2: false, radioChecked: '' },
        itemsNo18: { normalChecked: false, abnormalChecked: false, radioChecked: '' },
        itemsNo19: { normalChecked: false, val1: false, val2: false, val3: false },
        itemsNo20: {
          normalChecked: false,
          val1: false,
          val2: false,
          val3: false,
          radioChecked: '',
        },
        itemsNo21: {
          normalChecked: false,
          topleft: false,
          topright: false,
          bottomleft: false,
          bottomright: false,
          val1: false,
          radioChecked: '',
        },
        itemsNo22: {
          normalChecked: false,
          topleft: false,
          topright: false,
          bottomleft: false,
          bottomright: false,
          val1: false,
          radioChecked: '',
        },
        itemsNo23: { normalChecked: false, val1: false, val2: false },
        itemsNo24: { normalChecked: false, abnormalChecked: false, radioChecked: '' },
        itemsNo25: { normalChecked: false, abnormalChecked: false, radioChecked: '' },
      },
      BasicInspection: BasicInspectionMasTer.map((item) => ({
        checked: false,
        label: item.label,
        options: Array.from({ length: item.optionCount }).map(() => ({
          checked: false,
          text: '',
        })),
      })),
      quotation: {
        member_code: '',
        note: '',
        discount: 0,
        discount_type: 1,
        order_list: ORDER_MASTER.map((item) => ({
          id: item.id,
          label: item.label,
          csRepairList_type_id: item.csRepairList_type_id,
          code: '',
          stock: 0,
          cost: '',
          price: 0,
          total: 0,
          note: '-',
          value_name: '',
          discount: 0,
          discount_type: 1,
          status_serial_number: false,
          serial_number: '',
          attribute_status: false,
          sku_code: '',
          checked: false,
          enable_toppings: false,
          toppings: [],
        })),
      },
      total_amount: 0,
      remark: '',
      csServiceReqStatus_id: 1, // สถานะคำขอบริการ 1=รอรับรถ 2=รับรถแล้ว 3=ยกเลิก
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setValue, // 👈 ต้องมี
    watch, // (แนะนำ)
    getValues,
    trigger,
    formState: { errors },
  } = formCheckCarCondition;

  // End State
  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.1, 2));
  };

  useEffect(() => {
    setLogoUrl(user?.logo || '/images/logo/logo.png');
  }, [user]);
  useEffect(() => {
    if (id && id !== 'create') {
      setEditMode(true);
      // Fetch data from API and populate the form
      const fetchData = async () => {
        try {
          setIsLoading(true);
          const data = await VehicleReceiptApi.getById(id);
          // console.log('Fetched vehicle receipt data:', data);
          Object.entries(data).forEach(([key, value]) => {
            setValue(key as any, value);
          });
        } catch (error) {
          console.error('Error fetching vehicle receipt data:', error);
          showError('เกิดข้อผิดพลาดในการดึงข้อมูล');
        } finally {
          setCheckTheCarConditionisLoadsEdit(false);
          setIsLoading(false);
        }
      };

      fetchData();
    } else {
      setEditMode(false);
    }
  }, [id]);
  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.1, 0.5));
  };

  const handleReset = () => {
    setScale(1);
  };

  // const handlePrint = useReactToPrint({
  //   contentRef: printRef,
  //   documentTitle: 'ใบรับรถเข้าซ่อม',
  //   pageStyle: `
  //           @page {
  //               size: A4;
  //               margin: 3mm;
  //           }
  //           @media print {
  //               body {
  //                   -webkit-print-color-adjust: exact;
  //                   print-color-adjust: exact;
  //               }
  //           }
  //       `,
  // });

  // เริ่มสร้างใหม่
  // const onSave = handleSubmit(
  //   (formData) => {
  // console.log('ข้อมูล CheckTheCarCondition:', formData);
  //   },
  //   (errors) => {
  // console.log('Validation errors:', errors);

  //     // รวบรวม error messages ทั้งหมด
  //     const errorMessages: string[] = [];

  //     // ฟังก์ชันช่วยในการ extract error messages แบบ recursive
  //     const extractErrors = (obj: any, prefix: string = '') => {
  //       Object.entries(obj).forEach(([key, value]: [string, any]) => {
  //         if (value?.message) {
  //           errorMessages.push(`${value.message}`);
  //         } else if (typeof value === 'object' && value !== null) {
  //           extractErrors(value, `${prefix}${key}.`);
  //         }
  //       });
  //     };

  //     extractErrors(errors);

  //     // แสดง error ทั้งหมดในข้อความเดียว
  //     if (errorMessages.length > 0) {
  //       const allErrors = errorMessages.join(' • ');
  //       showError(allErrors);
  //     }
  //   },
  // );
  const handleSubmittion = async (csServiceReqStatus_id: number) => {
    // ตรวจสอบว่าเลือกทะเบียนรถแล้วหรือยัง
    const equipmentsId = getValues('ServiceType.Equipments_id');
    if (!equipmentsId) {
      showError('กรุณาเลือกทะเบียนรถ');
      return;
    }

    // เช็ค required fields ก่อนแสดง Swal
    const isValid = await trigger();
    if (!isValid) {
      const currentErrors = formCheckCarCondition.formState.errors;
      const errorMessages: string[] = [];
      const extractErrors = (obj: any) => {
        Object.entries(obj).forEach(([key, value]: [string, any]) => {
          if (value?.message) {
            errorMessages.push(`${value.message}`);
          } else if (typeof value === 'object' && value !== null) {
            extractErrors(value);
          }
        });
      };
      extractErrors(currentErrors);
      if (errorMessages.length > 0) {
        showError(errorMessages.join(' • '));
      }
      return;
    }

    // ถ้าไม่ใช่แบบร่าง ให้ยืนยันก่อน
    if (csServiceReqStatus_id !== 1) {
      const result = await Swal.fire({
        title: 'ยืนยันการบันทึก',
        text: 'ท่านยืนยันที่จะบันทึกใบรับรถนี้เพื่อส่งไปออกใบเสนอราคา',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#16a34a',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        reverseButtons: true,
      });
      if (!result.isConfirmed) return;
    }

    setValue('csServiceReqStatus_id', csServiceReqStatus_id);

    handleSubmit(
      async (formData) => {
        try {
          setIsLoading(true);
          // console.log('ข้อมูล CheckTheCarCondition:', formData);

          // เรียก API
          const response = await VehicleReceiptApi.saveApi(formData);
          // console.log('Response:', response);

          showSuccess(csServiceReqStatus_id === 1 ? 'บันทึกแบบร่างสำเร็จ' : 'บันทึกข้อมูลสำเร็จ');

          // If this form is opened inside an iframe modal, notify the parent to close the modal.
          try {
            if (window.self !== window.top) {
              window.parent.postMessage(
                {
                  type: 'PMS_VEHICLE_RECEIPT_SAVED',
                  payload: {
                    csServiceReqStatus_id,
                    csServiceReq_id: response?.csServiceReq_id,
                  },
                },
                window.location.origin,
              );
              return;
            }
          } catch {
            // ignore
          }

          // Redirect หรือทำอะไรต่อหลังบันทึกสำเร็จ
          router.push('/CustomerService/CS_historys');
        } catch (error: any) {
          console.error('Error saving data:', error);
          const errorMessage = error?.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล';
          showError(errorMessage);
        } finally {
          setIsLoading(false);
        }
      },
      (errors) => {
        // console.log('Validation errors:', errors);

        const errorMessages: string[] = [];

        const extractErrors = (obj: any, prefix: string = '') => {
          Object.entries(obj).forEach(([key, value]: [string, any]) => {
            if (value?.message) {
              errorMessages.push(`${value.message}`);
            } else if (typeof value === 'object' && value !== null) {
              extractErrors(value, `${prefix}${key}.`);
            }
          });
        };

        extractErrors(errors);

        if (errorMessages.length > 0) {
          const allErrors = errorMessages.join(' • ');
          showError(allErrors);
        }
      },
    )();
  };
  return (
    <div className="min-h-screen bg-gray-100 py-8">
      {/* Zoom Controls */}
      <ZoomController
        scale={scale}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onReset={handleReset}
        onSave={() => handleSubmittion(2)}
        onSaveDraft={() => handleSubmittion(1)}
        isLoading={isLoading}
      />
      {/* A4 Form Container */}
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={hideToast}
        position="top-right"
        duration={3000}
      />
      <div className="flex justify-center items-start overflow-auto p-4">
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'top center',
            transition: 'transform 0.3s ease',
          }}
          className="bg-white shadow-2xl"
        >
          {/* A4 Paper Size: 210mm x 297mm = 794px x 1123px at 96 DPI */}
          <div ref={printRef} className="w-[794px] min-h-[1123px] p-2 relative">
            {/* Header */}
            <Header
              logoUrl={logoUrl}
              register={register}
              control={control}
              setValue={setValue}
              watch={watch}
            ></Header>
            {/* Service Type */}

            <ServiceType
              register={register}
              control={control}
              setValue={setValue}
              refreshEquipmentsKey={refreshEquipmentsKey}
              onOpenEquipmentsModal={() => setEquipmentsModalOpen(true)}
            ></ServiceType>
            {/* Customer Info */}
            <CustomerInfo register={register} control={control} setValue={setValue}></CustomerInfo>
            {/* Vehicle Details */}
            <div className="grid grid-cols-12 gap-1">
              {/* Left Column - Vehicle Diagram */}
              <CheckTheCarCondition
                register={register}
                control={control}
                setValue={setValue}
                errors={errors}
                watch={watch}
                CheckTheCarConditionisLoadsEdit={CheckTheCarConditionisLoadsEdit}
              />
              {/* Right Column - Service Sections with Price Columns */}
              <OrderRepairInformation
                register={register}
                control={control}
                setValue={setValue}
                getValues={getValues}
                watch={watch}
              />
            </div>
            {/* Footer - Signatures */}
            <FooterSignatures register={register} control={control} />
            {/* Footer - Signatures */}
          </div>
        </div>
      </div>
      {/* <Modal
        isOpen={true}
        onClose={() => ''}
        className="w-[96vw] max-w-6xl h-[90vh] overflow-hidden"
        disableBackdropClose
        disableEscClose
      >
        <div className="flex h-[90vh] flex-col">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2">
            <div className="text-sm font-semibold text-gray-800">
              Customer Service / Vehicle Receipt Form
            </div>
            <a
              href="/device-list/form/new"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 underline"
            >
              เปิดในแท็บใหม่
            </a>
          </div>
          <iframe
            key={'#' + Date.now()}
            title="CustomerService Vehicle Receipt Form"
            src="/device-list/form/new"
            className="h-full w-full"
          />
        </div>
      </Modal> */}
      {/* ✅ use modal-device.tsx */}
      {/* ✅ modal root for OrderRepairInformation (ported modals) */}
      <div id="vehicle-receipt-modal-root" />
      {/* // Modal for selecting equipments */}
      <ModalDevice
        open={equipmentsModalOpen}
        onClose={() => setEquipmentsModalOpen(false)}
        onSuccess={() => {
          setRefreshEquipmentsKey((k) => k + 1);
          setEquipmentsModalOpen(false);
        }}
      />
    </div>
  );
}
