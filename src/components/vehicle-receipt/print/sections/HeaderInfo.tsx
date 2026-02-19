import { HeaderType } from '@/types/vehicle-receipt-print';
type Props = {
    HeaderData: HeaderType;
};
export default function HeaderInfo({ HeaderData }: Props) {
    return (
        <>
            <div className="pdfPMHeader"></div>
            <div className="flex items-start justify-between grid-cols-4 mb-4">
                <div className="flex items-center gap-2 w-[150px] col-span-1">
                    <span className="text-white p-4">
                        {/* <Image
                                        className="dark:hidden"
                                        src={logoUrl}
                                        // src="/images/logo/logo.svg"
                                        alt="Logo"
                                        width={150}
                                        height={40}
                                        priority
                                        style={{ height: 'auto' }}
                                    /> */}
                    </span>
                </div>
                <div className="text-center col-span-2 flex-grow">
                    <h1 className="text-2xl font-bold mt-2 text-white">ใบรับรถ/ใบส่งซ่อมชั่วคราว</h1>
                </div>
                <div className="flex flex-col justify-end justify-items-center mt-1 items-center col-span-1">
                    <div className="flex items-center">
                        <div className="text-xs text-gray-600">Ref. No.</div>
                        <div className="text-4xl font-medium flex items-center">
                            <span className="!text-[10px] !text-orange-500 !font-thin !font-italic ml-4 !-mt-1">
                                {HeaderData?.csTicket_no || ''}
                            </span>
                        </div>
                    </div>
                    <div className="flex gap-1 mt-1 text-[10px] justify-items-end ml-auto">
                        <div className="flex items-center whitespace-nowrap justify-center">
                            <label>วันที่</label><span className='!border-0 !border-b !p-1 rounded-none !w-[70px]'>{HeaderData?.csServiceReq_date}</span>
                        </div>
                        <div className="flex items-center justify-center">
                            <label>เวลา</label><span className='!border-0 !border-b !p-1 rounded-none !w-[45px]'>{HeaderData?.csServiceReq_time}</span>
                        </div>
                    </div>
                </div>
                <div className="pdfPMHeader"></div>
            </div>
        </>
    );
}
