'use client';
import * as React from 'react';
import { Modal } from '@/components/ui/modal';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any;
}

interface UnderlineFieldProps {
  label: string;
  value?: string;
  last_value?: string;
  width?: number | string; // optional, default 120
}

export default function PrintModal({ isOpen, onClose, data = {} }: PrintModalProps) {
  const printRef = React.useRef<HTMLDivElement>(null);
  const { section1, section2 } = data;
  const handleDownloadPdf = async () => {
    const element = printRef.current;
    if (element) {
      const canvas = await html2canvas(element);
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: 'a4' });
      const imgProperties = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProperties.height * pdfWidth) / imgProperties.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      // pdf.save('report.pdf');
      const pdfBlob = pdf.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      window.open(url, '_blank');
    }
  };

  const UnderlineField: React.FC<UnderlineFieldProps> = ({ label, value, last_value, width = "100%" }) => (
    <div style={{ display: 'flex', alignItems: 'center', width }}>
      <span style={{ flex: 'none', whiteSpace: 'nowrap' }}>{label}</span>
      <span
        style={{
          borderBottom: '2px dotted #333',
          flex: 1,
          marginLeft: 8,
          display: 'inline-block',
          lineHeight: 1.5,
          padding: '0 4px',
          textAlign: 'left',
          minWidth: 0,
          minHeight: 30, // ให้สูงพอสำหรับเส้น
          position: 'relative',
        }}
      >
        {value || <>&nbsp;</>}
      </span>
      {last_value && <span>
        {last_value}
      </span>}
    </div>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-[1200px]  p-2 lg:p-4" showCloseButton={false}>
      <div className="modal-body" style={{ overflowY: 'auto', maxHeight: '80vh' }}>
        <div style={{ marginInline: '35px', textAlign: 'center' }}>
          <button
            className='bg-blue-500 text-white px-4 py-2 rounded-md'
            onClick={handleDownloadPdf}
          >
            Print
          </button>
        </div>
        <div ref={printRef}
          style={{
            background: '#fff',
            color: '#000',
            paddingBlock: 60,
            paddingInline: 40,
            fontFamily: 'TH SarabunPSK, Arial, sans-serif',
            fontSize: 16,
            // width: 794, 
            // minHeight: 1123, 
          }}>
          {/* โลโก้ที่หัวกระดาษซ้ายบน นอกสุดของตาราง */}
          <div style={{ position: 'relative', minHeight: 50, marginBottom: 8 }}>
            <img
              src={section1?.logoUrl || '/images/logo/logo.svg'}
              alt="logo"
              style={{ height: 48, width: 'auto', position: 'absolute', left: 0, top: 0 }}
            />
          </div>
          <div style={{ border: '1px solid #333' }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 8 }}>
                <div style={{ width: '20%', display: 'flex', alignItems: 'center' }}>
                  <UnderlineField label="เล่มที่" value="" />
                </div>
                <div style={{ width: '50%', textAlign: 'center', fontWeight: 'bold', fontSize: 18 }}>
                  ใบแจ้งซ่อมและบำรุงรักษา / ติดตั้งอุปกรณ์
                </div>
                <div style={{ width: '30%' }}><UnderlineField label="เลขที่" value={section1?.ticket_no} /></div>
              </div>
            </div>
            {/* ส่วนที่ 1 */}
            <div style={{ borderBlock: '1px solid #333', marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: '70%' }}>
                  <div style={{ display: 'flex' }}>
                    <div style={{ background: '#e6f0fa', border: '1px solid #333', padding: 4, fontWeight: 'bold', width: '300px', height: '40px' }}>

                      ส่วนที่ 1 : สำหรับหน่วยงานที่แจ้งซ่อม
                    </div>
                  </div>
                </div>
                <div style={{ width: '30%' }}>
                  <div style={{ marginTop: 8 }}>
                    <UnderlineField label="วันที่แจ้ง : วันที่" value={section1?.create_date} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8, marginBottom: 8, padding: 8 }}>
                <div style={{ display: 'flex' }}>
                  <div style={{ width: '40%' }}>
                    <UnderlineField label="ชื่อผู้แจ้งซ่อม" value={section1?.username} />
                  </div>
                  <div style={{ width: '30%' }}>
                    <UnderlineField label="รหัสพนักงาน :" value={section1?.user_code} />
                  </div>
                  <div style={{ width: '30%' }}>
                    <UnderlineField label="ตำแหน่ง :" value={section1?.position} />
                  </div>
                </div>
                <div style={{ display: 'flex' }}>
                  <div style={{ width: '40%' }}>
                    <UnderlineField label="หน่วยงาน/แผนก" value={section1?.department} />
                  </div>
                  <div style={{ width: '30%' }}>
                    <UnderlineField label="ฝ่าย :" value={section1?.part_name} />
                  </div>
                  <div style={{ width: '30%' }}>
                    <UnderlineField label="เวลาแจ้ง :" value={section1?.create_time} last_value='น.' />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ padding: 8, textAlign: 'center', background: '#f5f5f5', borderBlock: '1px solid #333' }} >
                  <b>ระบุรายละเอียดการแจ้งซ่อมและบำรุงรักษา/ติดตั้งอุปกรณ์</b>
                </div>
                <div style={{ padding: 8 }}>
                  ระบุประเภท
                </div>
                <div style={{ display: 'flex', padding: 8 }}>
                  <div style={{ width: '70%' }}>
                    <UnderlineField
                      label="หมายเลขทะเบียน"
                      value={
                        Array.isArray(section1?.serviceReq_assignList)
                          ? section1.serviceReq_assignList.map((item: any) => item.xVehicleID_c).filter(Boolean).join(', ')
                          : ''
                      }
                    />
                  </div>
                  <div style={{ width: '30%' }}>
                    <UnderlineField label="เบอร์ :" value={section1?.phone} />
                  </div>
                </div>
                <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
                  <UnderlineField
                    label="➤ รายละเอียดของปัญหาที่แจ้งซ่อม"
                    value={
                      Array.isArray(section1?.serviceReq_assignList)
                        ? section1.serviceReq_assignList
                          .flatMap((item: any) =>
                            Array.isArray(item.repair_list)
                              ? item.repair_list.map((r: any) => r.repair_list_name)
                              : []
                          )
                          .filter(Boolean)
                          .join(', ')
                        : ''
                    }
                  />
                  <UnderlineField label="" value=" " />
                </div>
              </div>
            </div>
            {/* ส่วนที่ 2 */}
            <div style={{ border: '1px solid #333', marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: '50%' }}>
                  <div style={{ display: 'flex' }}>
                    <div style={{ background: '#ffe6cc', border: '1px solid #333', padding: 4, fontWeight: 'bold', width: '300px', height: '40px' }}>
                      ส่วนที่ 2 : สำหรับผู้ดำเนินการ
                    </div>
                  </div>
                </div>
                <div style={{ width: '50%' }}>
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <UnderlineField label="วันที่" value="" />
                    <UnderlineField label="ผจก.แผนก/หัวหน้า" value="" />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <UnderlineField label="การวิเคราะห์" value={section1?.diagnosis} />
                  <UnderlineField label="" value="" />
                </div>
                <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8, }}>
                  <UnderlineField label="คำสั่งให้ดำเนินการซ่อม" value={section1?.carry_out_repairs} />
                  <UnderlineField label="" value="" />
                </div>
              </div>
              {/* ตารางประเมินเวลา */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8, border: '1px solid #333' }}>
                <thead>
                  <tr style={{ background: '#f5f5f5 !important' }}>
                    <th style={{ border: '1px solid #333', padding: 2, background: '#f5f5f5 !important' }}>ประมาณการเวลาการซ่อม [ ทำเครื่องหมาย ○ ระยะเวลาประมาณการ ] </th>
                    <th style={{ border: '1px solid #333', padding: 2, background: '#f5f5f5 !important' }}>ผลการปฏิบัติงาน</th>
                    <th style={{ border: '1px solid #333', padding: 2, background: '#f5f5f5 !important', display: 'none' }}>xxx</th>
                  </tr>

                </thead>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: 2 }}>
                      <table style={{ borderCollapse: 'collapse', width: '100%', }}>
                        <tr style={{ background: '#f5f5f5 !important' }}>
                          <td style={{ width: '30%', textAlign: 'center', borderBottom: '1px solid #333', padding: 2 }}>เวลา (ชั่วโมง)</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}> {`<1`}</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}>1</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}>2</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}>4</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}>8</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}>12</td>
                          <td style={{ width: '10%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}>16</td>
                        </tr>
                        <tr>
                          <td style={{ textAlign: 'center' }}>คะแนนเทียบได้</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>1</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>2</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>3</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>5</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>10</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>15</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}>20</td>
                        </tr>
                      </table>
                    </td>
                    <td style={{ border: '1px solid #333', padding: 2 }}>
                      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                        <tr>
                          <td style={{ width: '50%', textAlign: 'center', borderBottom: '1px solid #333', padding: 2 }}>เวลา (ชม.)</td>
                          <td style={{ width: '50%', textAlign: 'center', borderBottom: '1px solid #333', borderLeft: '1px solid #333', padding: 2 }}> </td>
                        </tr>
                        <tr>
                          <td style={{ width: '10%', textAlign: 'center', padding: 2 }}> คะแนนที่ได้</td>
                          <td style={{ width: '10%', textAlign: 'center', borderLeft: '1px solid #333', padding: 2 }}> </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* ตารางผู้ดำเนินการ */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8, border: '1px solid #333' }}>
                <thead>
                  <tr style={{ background: '#f5f5f5' }}>
                    <th style={{ border: '1px solid #333', padding: 2 }}>ผู้ดำเนินการซ่อม</th>
                    <th style={{ border: '1px solid #333', padding: 2 }}>ชื่อช่าง</th>
                    <th style={{ border: '1px solid #333', padding: 2 }}>Comment (ถ้ามีรายละเอียด)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: 2, height: 32 }}></td>
                    <td style={{ border: '1px solid #333', padding: 2 }}></td>
                    <td style={{ border: '1px solid #333', padding: 2 }}></td>
                  </tr>
                </tbody>
              </table>
              {/* ตารางบันทึกเวลา */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8, border: '1px solid #333' }}>
                <thead>
                  <tr style={{ background: '#f5f5f5' }}>
                    <th style={{ border: '1px solid #333', padding: 2 }}>ว/ด/ป</th>
                    <th style={{ border: '1px solid #333', padding: 2 }}>เวลา (จาก-ถึง)</th>
                    <th style={{ border: '1px solid #333', padding: 2 }}>รวมเวลา</th>
                    <th style={{ border: '1px solid #333', padding: 2 }}>รายละเอียดการดำเนินการ</th>
                    <th style={{ border: '1px solid #333', padding: 2 }}>หมายเหตุ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: 2, height: 32 }}></td>
                    <td style={{ border: '1px solid #333', padding: 2 }}></td>
                    <td style={{ border: '1px solid #333', padding: 2 }}></td>
                    <td style={{ border: '1px solid #333', padding: 2 }}></td>
                    <td style={{ border: '1px solid #333', padding: 2 }}></td>
                  </tr>
                </tbody>
              </table>
              <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between' }}>
                <div>ลงชื่อ.................................................... ผู้ปฏิบัติงาน (ช่างงาน) วันที่....................../....................../.......................</div>
                <div>ลงชื่อ.................................................... ผู้แจ้งงาน วันที่....................../....................../.......................</div>
              </div>
            </div>
            {/* ส่วนที่ 3 */}
            <div style={{ border: '1px solid #333', marginBottom: 8 }}>
              <div style={{ background: '#e6f0fa', borderBottom: '1px solid #333', padding: 4, fontWeight: 'bold' }}>
                ส่วนที่ 3 : สำหรับผู้แจ้งซ่อม ตรวจสอบงาน
              </div>
              <div style={{ padding: 8 }}>
                <div style={{ marginBottom: 4 }}>
                  <input type="checkbox" style={{ marginRight: 4 }} /> ยอมรับ ดำเนินการเสร็จสมบูรณ์
                </div>
                <div style={{ marginBottom: 4 }}>
                  <input type="checkbox" style={{ marginRight: 4 }} /> ยอมรับ แต่ยังมีไม่สมบูรณ์
                </div>
                <div style={{ marginBottom: 4 }}>
                  <input type="checkbox" style={{ marginRight: 4 }} /> ไม่ยอมรับ ควรแก้ไขใหม่
                </div>
                <div style={{ marginBottom: 4 }}>
                  Comment....................................................................................................................
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                  <div>
                    ลงชื่อ.................................................... ผู้ตรวจรับงาน<br />วันที่....................../....................../.......................
                  </div>
                  <div>
                    ลงชื่อ.................................................... ผู้มอบงาน<br />วันที่....................../....................../.......................
                  </div>
                </div>
              </div>
            </div>
            <div style={{ fontSize: 12, textAlign: 'right', marginTop: 8 }}>
              FM-MR-31, Rev.04, 31/08/60
            </div>
          </div>

        </div>

      </div>

    </Modal>
  );
}