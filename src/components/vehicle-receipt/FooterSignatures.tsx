import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth/AuthContext';
import { set } from 'zod';
export default function FooterSignatures({ register, control, setValue }: any) {
  const { user } = useAuth();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const date = new Date();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const dateCurrent = `${hours}:${minutes}`;

  useEffect(() => {
    console.log('CustomerInfo.details.firstname', control._formValues);
    setCurrentUser(user);
    console.log('user => ', user);
  }, [user, control]);
  return (
    <>
      <div className="col-span-12 space-y-2 pt-2 mb-2 mt-2 print:pt-0 print:mb-2">
        <div className="-mt-2 bg-green-600 text-white p-2 text-[10px]">
          <div className="flex items-start gap-2">
            <label className="flex items-center gap-1 mx-1">
              <input type="radio" value={'1'} {...register('is_consent_to_use')} />{' '}
              ยินยอมให้ใช้ข้อมูลส่วนบุคคลของท่านเพื่อประโยชน์
              ต่อการรับประกันการบริการและสิทธิประโยชน์ทางการตลาด
            </label>
            <label className="flex items-center gap-1 mx-1 whitespace-nowrap">
              <input type="radio" value={'2'} {...register('is_consent_to_use')} /> ไม่ยินยอม
            </label>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 text-[10px]">
        <div className="flex w-full justify-center items-center p-2">
          <div className="grid grid-cols-2 gap-0 w-full">
            <div>
              <div className="w-full border border-gray-200 flex flex-col px-0.75 py-2 justify-center items-center">
                <input
                  type="text"
                  className="w-[90%] text-center  border-b border-gray-200 mb-1 mt-2"
                  placeholder=""
                  aria-label="ลงชื่อลูกค้า /เจ้าของรถ"
                  {...register('CustomerInfo.label')}
                />
                ลงชื่อลูกค้า /เจ้าของรถ
                <div className="flex whitespace-nowrap">
                  เวลา
                  <input
                    type="text"
                    className="w-[90%] text-center border-b border-gray-200"
                    placeholder=""
                    aria-label="เวลา"
                    value={dateCurrent}
                  />
                  น.
                </div>
              </div>
              <div className="w-full border border-gray-200 flex flex-col px-0.75 py-2 justify-center items-center">
                <input
                  type="text"
                  className="w-[90%] text-center border-b border-gray-200 mb-1 mt-2"
                  placeholder=""
                  aria-label="ลงชื่อผู้ออกใบรับรถ"
                  value={currentUser?.user_name || ''}
                />
                ลงชื่อผู้ออกใบรับรถ
                <div className="flex whitespace-nowrap">
                  เวลา
                  <input
                    type="text"
                    className="w-[90%] text-center border-b border-gray-200"
                    placeholder=""
                    aria-label="เวลา"
                    value={dateCurrent}
                  />
                  น.
                </div>
              </div>
            </div>
            <div>
              <div className="w-full border border-gray-200 flex flex-col p-0.75 py-2 justify-center items-center">
                <input
                  type="text"
                  className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                  placeholder=""
                  aria-label="ลงชื่อลูกค้าผู้รับรถ"
                />
                ลงชื่อลูกค้าผู้รับรถ
                <div className="flex whitespace-nowrap">
                  เวลา
                  <input
                    type="text"
                    className="w-[90%] text-center border-b border-gray-200"
                    placeholder=""
                    aria-label="เวลา"
                  />
                  น.
                </div>
              </div>
              <div className="w-full border border-gray-200 flex flex-col p-0.75 justify-center items-center">
                <div className="flex justify-center">
                  <div className="w-full flex flex-col p-0.75 justify-center items-center">
                    <input
                      type="text"
                      className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                      placeholder=""
                      aria-label="ผู้ปฏิบัติงาน"
                    />
                    ผู้ปฏิบัติงาน
                    <div className="flex whitespace-nowrap">
                      เวลา
                      <input
                        type="text"
                        className="w-[90%] text-center border-b border-gray-200"
                        placeholder=""
                        aria-label="เวลา"
                      />
                      น.
                    </div>
                  </div>
                  <div className="w-full flex flex-col p-0.75 justify-center items-center">
                    <input
                      type="text"
                      className="w-[90%] text-end border-b border-gray-200 mb-1 mt-2"
                      placeholder=""
                      aria-label="ผู้ตรวจสอบงาน"
                    />
                    ผู้ตรวจสอบงาน
                    <div className="flex whitespace-nowrap">
                      เวลา
                      <input
                        type="text"
                        className="w-[90%] text-center border-b border-gray-200"
                        placeholder=""
                        aria-label="เวลา"
                      />
                      น.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="w-full text-[12px] mt-2">
          บันทึกเพิ่มเติม
          <textarea
            {...register('remark')}
            className="w-full h-28 border border-gray-200"
            aria-label="บันทึกเพิ่มเติม"
          ></textarea>
          <div>
            <div className="footerlabel"></div>
            <div className="flex justify-end text-white pr-2">เอกสารสำหรับช่าง</div>
          </div>
        </div>
      </div>
    </>
  );
}
