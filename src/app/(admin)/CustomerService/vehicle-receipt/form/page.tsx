'use client';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useReactToPrint } from 'react-to-print';
import { useAuth } from '@/context/auth/AuthContext';
//New Import
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
import { EquipmentsProps } from '@/types/vehicle-receipt';

import ZoomController from '@/components/vehicle-receipt/ZoomController';
import Header from '@/components/vehicle-receipt/Header';
import ServiceType from '@/components/vehicle-receipt/ServiceType';
import CheckTheCarCondition from '@/components/vehicle-receipt/CheckTheCarCondition';
import OrderRepairInformation from '@/components/vehicle-receipt/OrderRepairInformation';
import CustomerInfo from '@/components/vehicle-receipt/CustomerInfo';
import FooterSignatures from '@/components/vehicle-receipt/FooterSignatures';

export default function VehicleReceiptPage() {
  const { user } = useAuth();
  const [scale, setScale] = useState(1.3);
  const [receiptDate, setReceiptDate] = useState<string>('');
  const [receiptTime, setReceiptTime] = useState<string>('');
  const printRef = useRef<HTMLDivElement>(null);
  const [logoUrl, setLogoUrl] = useState<string>('/images/logo/logo.png');

  // New State
  const [equipmentsID, setEquipmentsID] = useState<string>('');
  const [equipmentsOptions, setEquipmentsOptions] = useState<EquipmentsProps[]>([]);
  const [equipmentsDetail, setEquipmentsDetail] = useState<EquipmentsProps | null>(null);
  const [serviceTypeData, setServiceTypeData] = useState({
    brand: '',
    model: '',
    color: '',
    fuelType: [] as string[],
    vehicleType: [] as string[],
  });
  // End State

  const handleServiceTypeDataChange = (field: string, value: string | string[]) => {
    setServiceTypeData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };
  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.1, 2));
  };

  useEffect(() => {
    setLogoUrl(user?.logo || '/images/logo/logo.png');
  }, [user]);

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.1, 0.5));
  };

  const handleReset = () => {
    setScale(1);
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: 'ใบรับรถเข้าซ่อม',
    pageStyle: `
            @page {
                size: A4;
                margin: 3mm;
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            }
        `,
  });

  // เริ่มสร้างใหม่

  const fetchEquipments = useCallback(async (query: string) => {
    const data = await VehicleReceiptApi.fetchEquipments(query);
    setEquipmentsOptions(data);
    return data.map((item) => ({
      value: item.EquipID,
      label: `${item.xVehicleID_c} | ${item.Description}`,
    }));
  }, []);

  const handlEquipmentsSelect = (value: string) => {
    console.log('Selected EquipID:', value);
    setEquipmentsID(value);
    const equipmentsSelect = equipmentsOptions.find((item) => item.EquipID === value);
    console.log(`equipmentsSelect :: `, equipmentsSelect);
    setEquipmentsDetail(equipmentsSelect || null);
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      {/* Zoom Controls */}
      <ZoomController
        scale={scale}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onReset={handleReset}
        onSave={handlePrint}
        onSaveDraft={handlePrint}
      />
      {/* A4 Form Container */}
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
              receiptDate={receiptDate}
              receiptTime={receiptTime}
              onDateChange={setReceiptDate}
              onTimeChange={setReceiptTime}
            ></Header>
            {/* Service Type */}
            <ServiceType
              keysearch={equipmentsID}
              // equipmentsVehicleReceiptOptions={equipmentsVehicleReceiptOptions}
              onEquipmentsSelect={handlEquipmentsSelect}
              onFetchEquipments={fetchEquipments}
              equipmentsDetail={equipmentsDetail}
              onVehicleDataChange={handleServiceTypeDataChange}
            ></ServiceType>
            {/* Customer Info */}
            <CustomerInfo isChecked={true} />
            {/* Vehicle Details */}
            <div className="grid grid-cols-12 gap-1">
              {/* Left Column - Vehicle Diagram */}
              <CheckTheCarCondition isChecked={true} />
              {/* Right Column - Service Sections with Price Columns */}
              <OrderRepairInformation isChecked={true} />
            </div>
            {/* Footer - Signatures */}
            <FooterSignatures isChecked={true} />
            {/* Footer - Signatures */}
          </div>
        </div>
      </div>
    </div>
  );
}
