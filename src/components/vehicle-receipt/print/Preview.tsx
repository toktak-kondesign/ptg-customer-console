import { forwardRef } from 'react';
import { HeaderType, EquipmentsType, CustomerType, CarInspectionType, Quotation, CheckList_value, FooterData } from '@/types/vehicle-receipt-print';
import HeaderInfo from './sections/HeaderInfo';
import CarInfo from './sections/CarInfo';
import CustomerInfo from './sections/CustomerInfo';
import VehicleInfo from './sections/VehicleInfo';
import FooterSignatures from './sections/FooterSignatures';
type PreviewProps = {
  data: {
    HeaderData: HeaderType;
    Equipments: EquipmentsType;
    Customer: CustomerType;
    VehicleData: {
      CarInspectionData: CarInspectionType;
      Quotation: Quotation
      CheckList_value: CheckList_value
      is_consent_to_check: boolean
      is_sefety_check: boolean
      is_consent_to_use: boolean
    },
    FooterData: FooterData
  };
};
const Preview = forwardRef<HTMLDivElement, PreviewProps>(({ data }, ref) => {
  return (
    <div ref={ref} className="w-[794px] min-h-[1123px] p-2 relative">
      <HeaderInfo HeaderData={data?.HeaderData} />
      <CarInfo Equipments={data?.Equipments} />
      <CustomerInfo CustomerData={data?.Customer} />
      <VehicleInfo VehicleData={data?.VehicleData} />
      <FooterSignatures Data={data.FooterData} />
    </div>
  );
});
Preview.displayName = "Preview";
export default Preview;
