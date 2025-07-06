'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/modal';
import jsPDF from 'jspdf';
import domtoimage from 'dom-to-image-more';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data?: any;
}

interface UnderlineFieldProps {
  label: string;
  value?: string;
  last_value?: string;
  afterLabel?: string;
  width?: number | string; // optional, default 120
  align?: 'left' | 'center' | 'right';
  multiline?: boolean;
  maxCharsPerLine?: number;
}

export default function PrintModal({ isOpen, onClose, data = {} }: PrintModalProps) {
  const page1Ref = React.useRef<HTMLDivElement>(null);
  const page2Ref = React.useRef<HTMLDivElement>(null);
  const { section1, section2 } = data;
  const [assignList, setAssignList] = useState<any>({});


  useEffect(() => {
    fetchData();
  }, [section1?.id]);

  const fetchData = async () => {
    let res;
    if (section1?.type === 1) {
      res = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-records/listData?serviceReq_id=${section1?.id}`,
        'GET',
      );
    } else {
      res = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-assign-records/list?serviceReq_id=${section1?.id}`,
        'GET',
      );
    }
    const list = res?.data ?? [];
    const matchedRow = section1?.ticket_no_assign
      ? list.find((item: any) => item.ticket_no_assign === section1?.ticket_no_assign)
      : null;
    setAssignList(matchedRow || list[0] || {});
  };

  const handleDownloadPdf = async () => {
    if (!page1Ref.current || !page2Ref.current) return;

    const pdf = new jsPDF({ unit: 'px', format: 'a4' });

    const img1 = await domtoimage.toPng(page1Ref.current, { pixelRatio: 2 });
    const { width: imgW1, height: imgH1 } = pdf.getImageProperties(img1);
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH1 = (imgH1 * pdfW) / imgW1;
    pdf.addImage(img1, 'PNG', 0, 0, pdfW, pdfH1);

    pdf.addPage();

    const img2 = await domtoimage.toPng(page2Ref.current, { pixelRatio: 2 });
    const { width: imgW2, height: imgH2 } = pdf.getImageProperties(img2);
    const pdfH2 = (imgH2 * pdfW) / imgW2;
    pdf.addImage(img2, 'PNG', 0, 0, pdfW, pdfH2);

    const blob = pdf.output('blob');
    const blobURL = URL.createObjectURL(blob);
    window.open(blobURL, '_blank');
  };

  const UnderlineField: React.FC<UnderlineFieldProps> = ({ label, value, last_value, afterLabel, width = '100%', align = 'left', }) => (
    <>
      <style jsx>{`
    .noborder {
      border: none !important;
      background: none !important;
      box-shadow: none !important;
    }
  `}</style>
      <div className='noborder' style={{
        display: 'flex', alignItems: 'center', width, justifyContent:
          align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        textAlignLast: align,
      }}>
        <span className='noborder' style={{ flex: 'none', whiteSpace: 'nowrap' }}>{label}</span>
        <span
          style={{
            border: 'none',
            borderBottom: '2px dotted #333',
            flex: 1,
            marginInline: 8,
            minHeight: 30,
            padding: '0 4px',
            textAlign: 'left',
            display: 'inline-block',
          }}
        >
          {value || <>&nbsp;</>}
        </span>
        {afterLabel && (
          <span className="noborder" style={{ flex: 'none', whiteSpace: 'nowrap' }}>{afterLabel}</span>
        )}
        {last_value && <span className='noborder'>{last_value}</span>}
      </div>
    </>
  );

  const MultilineField: React.FC<UnderlineFieldProps> = ({
    label,
    value = '',
    last_value,
    afterLabel,
    width = '100%',
    align = 'left',
    maxCharsPerLine = 35, // ถ้าไม่ส่งมาก็ใช้ 38 เป็นค่าเริ่มต้น
  }) => {
    const lines: string[] = [];
    let currentLine = '';

    for (let i = 0; i < value.length; i++) {
      currentLine += value[i];

      if (currentLine.length >= maxCharsPerLine) {
        lines.push(currentLine);
        currentLine = '';
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    while (lines.length < 2) lines.push('');

    return (
      <>
        {lines.slice(0, 2).map((line, index) => (
          <UnderlineField
            key={index}
            label={index === 0 ? label : ''}
            value={line}
            last_value={index === 0 ? last_value : undefined}
            afterLabel={index === 0 ? afterLabel : undefined}
            width={width}
            align={align}
            maxCharsPerLine={maxCharsPerLine}
          />
        ))}
      </>
    );
  };

  // Helper function to map estimate_work_time to the correct column index
  function getEstimateHourColumnIndex(estimate_work_time: number) {
    if (estimate_work_time < 1) return 1; // <1
    if (estimate_work_time < 2) return 2; // 1
    if (estimate_work_time < 4) return 3; // 2
    if (estimate_work_time < 8) return 4; // 4
    if (estimate_work_time < 12) return 5; // 8
    if (estimate_work_time < 16) return 6; // 12
    if (estimate_work_time < 24) return 7; // 16
    return 0;
  }

  // ฟังก์ชันคำนวณระยะเวลาซ่อม (days, hours, minutes) แบบเดียวกับหน้าหลัก
  function calculateElapsedTime(assignedDate: string) {
    if (!assignedDate) return '-';
    const now = dayjs();
    // รองรับรูปแบบ dd/MM/yyyy HH:mm และเป็น พ.ศ.
    const buddhistDateRegex = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;
    const match = assignedDate.match(buddhistDateRegex);
    let parsedDate: dayjs.Dayjs;
    if (match) {
      const [, day, month, buddhistYear, hour, minute] = match;
      const gregorianYear = parseInt(buddhistYear, 10) - 543;
      const formatted = `${day}/${month}/${gregorianYear} ${hour}:${minute}`;
      parsedDate = dayjs(formatted, 'DD/MM/YYYY HH:mm');
    } else {
      parsedDate = dayjs(assignedDate);
    }
    if (!parsedDate.isValid()) return '-';
    const diffInMinutes = now.diff(parsedDate, 'minute');
    const days = Math.floor(diffInMinutes / 1440);
    const hours = Math.floor((diffInMinutes % 1440) / 60);
    const minutes = diffInMinutes % 60;
    return `${days} วัน ${hours} ชม. ${minutes} น.`;
  }

  // Helper function สำหรับแสดงชื่อผู้ดำเนินการ (staff_list หรือ supplier_list)
  function getOperatorNames(assignList: any) {
    if (Array.isArray(assignList?.staff_list) && assignList.staff_list.length > 0) {
      return assignList.staff_list
        .map((staff: any) => `${staff.firstName_th || ''} ${staff.lastName_th || ''}`.trim())
        .filter(Boolean)
        .join(', ');
    } else if (Array.isArray(assignList?.supplier_list) && assignList.supplier_list.length > 0) {
      return assignList.supplier_list
        .map((supplier: any) => supplier.supplier_name)
        .filter(Boolean)
        .join(', ');
    }
    return '';
  }


  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-[1200px] p-2 lg:p-4" showCloseButton={false}>
      <div className="modal-body" style={{ overflowY: 'auto', maxHeight: '80vh' }}>
        {/* ปุ่ม Print */}
        <div style={{ marginInline: '35px', textAlign: 'center' }}>
          <button
            className="bg-blue-500 text-white px-4 py-2 rounded-md"
            onClick={handleDownloadPdf}
          >
            Print
          </button>
        </div>

        {/* เนื้อหาเอกสาร */}
        <div
          id="page-1"
          ref={page1Ref}
          style={{
            background: '#fff',
            color: '#000',
            paddingBlock: 60,
            paddingInline: 40,
            fontFamily: 'TH SarabunPSK, Arial, sans-serif',
            fontSize: 16,
            border: 'none',
            boxShadow: 'none',
          }}
        >
          {/* โลโก้ซ้ายบน */}
          <div style={{
            position: 'relative', minHeight: 50, marginBottom: 8,
            border: 'none',
            boxShadow: 'none',
          }}>
            <img
              src={section1?.logoUrl || '/images/logo/logo.png'}
              alt="logo"
              style={{
                height: 48, width: 'auto', position: 'absolute', left: 0, top: 0,
                border: 'none',
                boxShadow: 'none',
              }}
            />
          </div>

          {/* ───────────────────────────────── ส่วนที่ 1 ───────────────────────────────── */}
          <div style={{ border: '1px solid #333' }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: 'none', boxShadow: 'none', }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 8, border: 'none', boxShadow: 'none', }}>
                <div style={{ width: '20%', display: 'flex', alignItems: 'center', border: 'none', boxShadow: 'none', }}>

                  <UnderlineField label="เล่มที่" value="" />
                </div>
                <div style={{ width: '50%', textAlign: 'center', fontWeight: 'bold', fontSize: 18, border: 'none', boxShadow: 'none', }}>
                  ใบแจ้งซ่อมและบำรุงรักษา / ติดตั้งอุปกรณ์
                </div>
                <div style={{ width: '30%', border: 'none', boxShadow: 'none', }}>
                  <UnderlineField label="เลขที่" value={section1?.type === 1 ? section1?.ticket_no : assignList?.ticket_no_assign} />
                </div>
              </div>
            </div>

            {/* ส่วนที่ 1 : ข้อมูลแจ้งซ่อม */}
            <div style={{ borderBlock: '1px solid #333', marginBottom: 8 }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', border: 'none', boxShadow: 'none' }}>
                <div style={{ width: '70%', border: 'none', boxShadow: 'none' }}>
                  <div style={{ display: 'flex', border: 'none', boxShadow: 'none' }}>
                    <div
                      style={{
                        background: '#e6f0fa',
                        border: '1px solid #333',
                        padding: 4,
                        fontWeight: 'bold',
                        width: '300px',
                        height: '40px',
                      }}
                    >
                      ส่วนที่ 1 : สำหรับหน่วยงานที่แจ้งซ่อม
                    </div>
                  </div>
                </div>
                <div style={{ width: '30%', marginTop: 8, border: 'none', boxShadow: 'none' }}>
                  <UnderlineField label="วันที่แจ้ง : " value={assignList?.create_date?.split(' ')[0]} />
                </div>
              </div>

              {/* รายละเอียดผู้แจ้ง */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 8,
                  padding: 8, border: 'none', boxShadow: 'none'
                }}
              >
                <div style={{ display: 'flex', border: 'none', boxShadow: 'none' }}>
                  <div style={{ width: '40%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField label="ชื่อผู้แจ้งซ่อม" value={section1?.type === 1 ? assignList?.action_name : assignList?.create_by_name} />
                  </div>
                  <div style={{ width: '30%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField label="รหัสพนักงาน :" value={assignList?.empCode} />
                  </div>
                  <div style={{ width: '30%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField label="ตำแหน่ง :" value={assignList?.positions} />
                  </div>
                </div>
                <div style={{ display: 'flex', border: 'none', boxShadow: 'none' }}>
                  <div style={{ width: '40%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField label="หน่วยงาน/แผนก" value={assignList?.department_name} />
                  </div>
                  <div style={{ width: '30%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField label="ฝ่าย :" value={assignList?.part_name} />
                  </div>
                  <div style={{ width: '30%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField
                      label="เวลาแจ้ง :"
                      value={assignList?.create_date?.split(' ')[1]}
                      last_value="น."
                    />
                  </div>
                </div>
              </div>

              {/* รายละเอียดการแจ้งซ่อม */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, border: 'none', boxShadow: 'none' }}>
                <div
                  style={{
                    padding: 8,
                    textAlign: 'center',
                    background: '#f5f5f5',
                    border: '1px solid #333',
                    boxShadow: 'none'
                  }}
                >
                  <b style={{ border: 'none', boxShadow: 'none' }}>ระบุรายละเอียดการแจ้งซ่อมและบำรุงรักษา/ติดตั้งอุปกรณ์</b>
                </div>
                {Array.isArray(assignList?.serviceReq_assignList) && assignList.serviceReq_assignList.length > 0 ? (
                  assignList.serviceReq_assignList.map((item: any, idx: number) => (
                    <React.Fragment key={idx}>
                      <div style={{ padding: '4px 8px 0 8px', border: 'none', boxShadow: 'none', marginBottom: 0 }}>ประเภท:
                        &nbsp;<span style={{ border: 'none', boxShadow: 'none' }}>
                          {Array.isArray(item.repair_list) && item.repair_list.length > 0
                            ? item.repair_list.map((r: any) => r.repair_list_name).filter(Boolean).join(', ')
                            : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', padding: '2px 8px 0 8px', border: 'none', boxShadow: 'none', marginBottom: 0 }}>
                        <div style={{ width: '55%', border: 'none', boxShadow: 'none' }}>
                          <UnderlineField label="หมายเลขทะเบียน" value={item.xVehicleID_c || ''} />
                        </div>
                        <div style={{ width: '45%', border: 'none', boxShadow: 'none' }}>
                          <UnderlineField label="เบอร์ :" value={item.EquipDescription || ''} />
                        </div>
                      </div>
                      <div style={{ padding: '2px 8px 8px 8px', display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 0, border: 'none', boxShadow: 'none' }}>
                        <MultilineField label="➤ รายละเอียดของปัญหาที่แจ้งซ่อม" value={
                          (() => {
                            const repairNames = Array.isArray(item.repair_list)
                              ? item.repair_list.map((r: any) => r.repair_list_name).filter(Boolean).join(', ')
                              : '';
                            if (item.problem_detail && repairNames) {
                              return `${item.problem_detail} (${repairNames})`;
                            }
                            if (item.problem_detail) return item.problem_detail;
                            return repairNames;
                          })()
                        } maxCharsPerLine={62} />
                      </div>
                    </React.Fragment>
                  ))
                ) : (
                  <>
                    <div style={{ padding: 8, border: 'none', boxShadow: 'none' }}>ระบุประเภท</div>
                    <div style={{ display: 'flex', padding: 8, border: 'none', boxShadow: 'none' }}>
                      <div style={{ width: '55%', border: 'none', boxShadow: 'none' }}>
                        <UnderlineField
                          label="หมายเลขทะเบียน"
                          value={
                            ""
                          }
                        />
                      </div>
                      <div style={{ width: '45%', border: 'none', boxShadow: 'none' }}>
                        <UnderlineField
                          label="เบอร์ :"
                          value={
                            ""
                          }
                        />
                      </div>
                    </div>
                    <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8, border: 'none', boxShadow: 'none' }}>
                      <UnderlineField
                        label="➤ รายละเอียดของปัญหาที่แจ้งซ่อม"
                        value={
                          ""
                        }
                      />
                      <UnderlineField label="" value=" " />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* ───────────────────────────────── ส่วนที่ 2 ───────────────────────────────── */}
            <div style={{ marginBottom: 8 }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', border: 'none', boxShadow: 'none' }}>
                <div style={{ width: '50%', border: 'none', boxShadow: 'none' }}>
                  <div style={{ display: 'flex', border: 'none', boxShadow: 'none' }}>
                    <div
                      style={{
                        background: '#ffe6cc',
                        border: '1px solid #333',
                        padding: 4,
                        fontWeight: 'bold',
                        width: '300px',
                        height: '40px',
                      }}
                    >
                      ส่วนที่ 2 : สำหรับผู้ดำเนินการ
                    </div>
                  </div>
                </div>
                <div style={{ width: '50%', marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8, border: 'none', boxShadow: 'none' }}>
                  <UnderlineField label="วันที่" value={assignList?.assigned_date?.split(' ')[0]} />
                  <UnderlineField label="ผจก.แผนก/หัวหน้า" value={assignList?.create_by_name} />
                </div>
              </div>

              {/* การวิเคราะห์ & คำสั่ง */}
              <div style={{ display: 'flex', flexDirection: 'column', border: 'none', boxShadow: 'none' }}>
                <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8, border: 'none', boxShadow: 'none' }}>
                  <MultilineField label="การวิเคราะห์" value={assignList?.diagnosis} maxCharsPerLine={76} />
                </div>

                <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8, border: 'none', boxShadow: 'none' }}>
                  <MultilineField
                    label="คำสั่งให้ดำเนินการซ่อม"
                    value={assignList?.carry_out_repairs}
                    maxCharsPerLine={70}
                  />
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8, border: '1px solid #333' }}>
                <thead style={{ border: '1px solid #333' }}>
                  <tr>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 1, width: "80%", textAlign: 'center' }} colSpan={8}>
                      ประมาณการเวลาการซ่อม [ ทำเครื่องหมาย ○ ระยะเวลาประมาณการ ]
                    </td>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 1, width: "20%", textAlign: 'center' }} colSpan={2}>
                      ผลการปฏิบัติงาน
                    </td>
                  </tr>
                </thead>


                <thead style={{ border: '1px solid #333', }}>
                  <tr style={{ background: '#ffffff' }}>
                    <td style={{ border: '1px solid #333', padding: 1, width: '24%', textAlign: 'center', }}>เวลา (ชั่วโมง)</td>
                    {["<1", "1", "2", "4", "8", "12", "16"].map((label, idx) => (
                      <td
                        key={label}
                        style={{
                          border: '1px solid #333',
                          padding: 1,
                          width: '8%',
                          textAlign: 'center',
                        }}
                      >
                        {getEstimateHourColumnIndex(assignList?.estimate_work_time) === idx + 1 ? (
                          <span style={{
                            display: 'inline-block',
                            width: 24,
                            height: 24,
                            lineHeight: '24px',
                            borderRadius: '50%',
                            border: '2px solid #333',
                            textAlign: 'center',
                            verticalAlign: 'middle',
                          }}>{label}</span>
                        ) : label}
                      </td>
                    ))}
                    <td style={{ border: '1px solid #333', padding: 1, width: '10%', textAlign: 'center', }}>เวลา (ชม.)</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '10%', textAlign: 'center', fontSize: "12px" }}>{calculateElapsedTime(assignList?.assigned_date)}</td>
                  </tr>
                </thead>
                <thead style={{ border: '1px solid #333', }}>
                  <tr style={{ background: '#ffffff' }}>
                    <td style={{ border: '1px solid #333', padding: 1, width: '24%', textAlign: 'center', }}>ระดับคะแนน</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>1</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>2</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>3</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>5</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>10</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>15</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '8%', textAlign: 'center', }}>20</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '10%', textAlign: 'center', }}>คะแนนที่ได้</td>
                    <td style={{ border: '1px solid #333', padding: 1, width: '10%', textAlign: 'center', }}></td>
                  </tr>
                </thead>

                <thead style={{ border: '1px solid #333', }}>
                  <tr>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 1, width: "20%", textAlign: 'center' }} colSpan={1}>ผู้ดำเนินการซ่อม</td>
                    <td style={{ border: '1px solid #333', padding: 2, width: "80%", textAlign: "start", paddingLeft: "10px" }} colSpan={9}>
                      ผู้ดำเนินการซ่อม :
                      &nbsp;<span style={{ border: 'none', boxShadow: 'none' }}>
                        {Array.isArray(assignList?.staff_list) && assignList.staff_list.length > 0
                          ? assignList.staff_list
                            .map((staff: any) => `${staff.firstName_th || ''} ${staff.lastName_th || ''}`.trim())
                            .filter(Boolean)
                            .join(', ')
                          : (Array.isArray(assignList?.supplier_list) && assignList.supplier_list.length > 0
                            ? assignList.supplier_list
                              .map((supplier: any) => supplier.supplier_name)
                              .filter(Boolean)
                              .join(', ')
                            : '')}
                      </span>
                    </td>
                  </tr>
                </thead>

                <thead style={{ border: '1px solid #333', textAlign: "center", }}>
                  <tr style={{ background: '#f2f2f2' }}>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 2 }} colSpan={1}>วันที่เริ่มงาน</td>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 2 }} colSpan={3}>เสร็จสิ้นวันที่</td>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 2 }} colSpan={2}>รวมเวลา</td>
                    <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 2 }} colSpan={4}>รายละเอียดการดำเนินการ</td>
                  </tr>
                </thead>

                <tbody style={{ border: '1px solid #333', }}>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: 2, height: 32, textAlign: "center", }} colSpan={1}>
                      {assignList?.assigned_date || ''}
                    </td>
                    <td style={{ border: '1px solid #333', padding: 2, textAlign: "center", }} colSpan={3}>
                      {assignList?.estimate_date || ''}
                    </td>
                    <td style={{ border: '1px solid #333', padding: 2, textAlign: "center", }} colSpan={2}>{calculateElapsedTime(assignList?.assigned_date)}</td>
                    <td style={{ border: '1px solid #333', padding: 2, paddingLeft: "10px" }} colSpan={4}>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div style={{ marginTop: 16, marginRight: 10, marginBottom: 10, display: 'flex', justifyContent: 'end', border: 'none', boxShadow: 'none' }}>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: "end", minWidth: '100%', width: "auto", border: 'none', boxShadow: 'none' }}>
                  <span style={{ minWidth: '40%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField
                      label="ลงชื่อ"
                      value={getOperatorNames(assignList).split(',')[0] || ''}
                      last_value='ผู้ปฏิบัติงาน (ส่งงาน) '
                    />
                  </span>
                  <span style={{ minWidth: '24%', border: 'none', boxShadow: 'none' }}>
                    <UnderlineField
                      label="ว/ด/ป"
                      value={assignList?.finish_date ? assignList.finish_date.split(' ')[0] : ''}
                    />
                  </span>
                </div>
              </div>

            </div>

            {/* ──────────────────────────────── ส่วนที่ 3 และท้ายกระดาษ ──────────────────────────────── */}
            <div style={{ border: '1px solid #333', display: 'flex', marginBottom: 0 }}>
              {/* ช่องที่ 1: ฝั่งซ้าย */}
              <div style={{ width: '33.33%', borderRight: '1px solid #333', padding: 8 }}>
                <div
                  style={{
                    background: '#a5a5a5',
                    border: '1px solid #333',
                    padding: 4,
                    fontWeight: 'bold',
                    marginBottom: 8,
                    textAlign: 'center',
                    width: '300px',
                    height: '40px',
                  }}
                >
                  ส่วนที่ 3 : สำหรับหัวหน้าฯ ตรวจรับงาน
                </div>
                <div style={{ marginBottom: 4, border: 'none', boxShadow: 'none' }}>
                  <input type="checkbox" style={{ marginRight: 4 }} />
                  ยอมรับ ดำเนินการเสร็จสมบูรณ์
                </div>
                <div style={{ marginBottom: 4, border: 'none', boxShadow: 'none' }}>
                  <input type="checkbox" style={{ marginRight: 4 }} />
                  ยอมรับ แต่ยังไม่สมบูรณ์
                </div>
                <div style={{ marginBottom: 4, border: 'none', boxShadow: 'none' }}>
                  <input type="checkbox" style={{ marginRight: 4 }} />
                  ไม่ยอมรับ ควรแก้ไขใหม่
                </div>
                <div style={{ marginTop: 8, border: 'none', boxShadow: 'none' }}>
                  <MultilineField
                    label="Comment"
                    value={
                      Array.isArray(assignList?.serviceReq_assignList)
                        ? assignList.serviceReq_assignList
                          .map((item: any) => {
                            const repairNames = Array.isArray(item.repair_list)
                              ? item.repair_list.map((r: any) => r.repair_list_name).filter(Boolean).join(', ')
                              : '';
                            if (item.problem_detail && repairNames) {
                              return `${item.problem_detail} (${repairNames})`;
                            }
                            if (item.problem_detail) return item.problem_detail;
                            return repairNames;
                          })
                          .filter(Boolean)
                          .join(', ')
                        : ''
                    }
                  />
                </div>
              </div>

              {/* ช่องที่ 2: ตรงกลาง */}
              <div style={{ width: '33.33%', borderRight: '1px solid #333', padding: 8, alignContent: "end" }}>
                <UnderlineField
                  label="ลงชื่อ"
                  value={""}
                  afterLabel="ผู้ตรวจรับงาน"

                />
                <UnderlineField
                  label="("
                  value={getOperatorNames(assignList).split(',')[0] || ''}
                  align="center"
                  afterLabel=")"
                />
                <UnderlineField
                  label="วันที่"
                  value={assignList?.reqClose_date ? assignList.reqClose_date.split(' ')[0] : ''}
                  align='center'
                />
              </div>

              {/* ช่องที่ 3: ขวาสุด */}
              <div style={{ width: '33.33%', padding: 8, alignContent: "end" }}>
                <UnderlineField
                  label="ลงชื่อ"
                  value={""}
                  afterLabel="ผู้ส่งมอบงาน"
                />
                <UnderlineField
                  label="("
                  value={getOperatorNames(assignList).split(',')[0] || ''}
                  align="center"
                  afterLabel=")"
                />
                <UnderlineField
                  label="วันที่"
                  value={assignList?.finish_date ? assignList.finish_date.split(' ')[0] : ''}
                  align='center'
                />
              </div>
            </div>
          </div>
          <div style={{ fontSize: 12, marginTop: 8, border: 'none', boxShadow: 'none' }}>
            FM-MR-31, Rev.04, 31/08/60
          </div>
        </div>

        <div
          id="page-2"
          ref={page2Ref}
          style={{
            background: '#fff',
            color: '#000',
            paddingBlock: 60,
            paddingInline: 40,
            fontFamily: 'TH SarabunPSK, Arial, sans-serif',
            fontSize: 16,
            border: 'none',
            boxShadow: 'none',
          }}
        >

          <div style={{
            position: 'relative', minHeight: 50, marginBottom: 8,
            border: 'none',
            boxShadow: 'none',
          }}>
            <img
              src={section1?.logoUrl || '/images/logo/logo.png'}
              alt="logo"
              style={{
                height: 48, width: 'auto', position: 'absolute', left: 0, top: 0,
                border: 'none',
                boxShadow: 'none',
              }}
            />
          </div>

          <div style={{ border: '1px solid #333' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>

              <thead style={{ border: '1px solid #333' }}>
                <tr>
                  <td style={{ background: '#f2f2f2', border: '1px solid #333', padding: 10, width: "80%", fontWeight: 'bold', textAlign: 'center' }} colSpan={8}>
                    รายการอะไหล่ที่ทำการซ่อม / เปลี่ยนใหม่
                  </td>
                </tr>
              </thead>

              <thead style={{ border: '1px solid #333', }}>
                {/* แถวบนสุด ------------------------------------------------------------ */}
                <tr>
                  <td rowSpan={2} style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center' }}>ว/ด/ป</td>
                  <td rowSpan={2} style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>รายการอะไหล่</td>
                  <td rowSpan={2} style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>จำนวน</td>
                  <td rowSpan={2} style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>บาร์โค้ด</td>

                  {/* ช่อง “ลงชื่อ” แบ่งย่อย 2 คอลัมน์ */}
                  <td colSpan={2} style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>ลงชื่อ</td>

                  <td rowSpan={2} style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>หมายเหตุ</td>
                </tr>

                {/* แถวย่อย (เฉพาะคอลัมน์ “ลงชื่อ”) ----------------------------------- */}
                <tr>
                  <td style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>ผู้อนุมัติการเบิก</td>
                  <td style={{ background: '#f5f5f5', border: '1px solid #333', padding: 4, textAlign: 'center', }}>ผู้เบิก/ผู้รับอะไหล่</td>
                </tr>
              </thead>
              <tbody style={{ border: '1px solid #333', }}>
                {[...Array(7)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(7)].map((_, j) => (
                      <td
                        key={j}
                        style={{
                          border: '1px solid #333',
                          padding: '4px',
                          height: '100px',
                        }}
                      >
                        &nbsp;
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ fontSize: 12, marginTop: 12, background: '#eeece1', border: 'none', boxShadow: 'none', padding: "10px " }}>
            <p style={{ fontWeight: "bold", textDecorationLine: "underline", border: 'none', boxShadow: 'none' }}>คำชี้แจง</p>
            <ol style={{ paddingLeft: 16, margin: 0, border: 'none', boxShadow: 'none' }}>
              <li style={{ border: 'none', boxShadow: 'none' }}>1. ส่วนที่ 1 ผู้แจ้งซ่อมต้องบันทึกรายละเอียดให้ครบถ้วน</li>
              <li style={{ border: 'none', boxShadow: 'none' }}>2. ส่วนที่ 2 กำหนดให้ผู้จัดการแผนกหรือหัวหน้าหน่วยงานที่รับผิดชอบดำเนินการวินิจฉัยและประมาณการระยะเวลาดำเนินการพร้อมทั้งออกคำสั่งแล้วมอบหมาย
                งานให้กับผู้รับผิดชอบใต้บังคับบัญชาปฏิบัติ</li>
              <li style={{ border: 'none', boxShadow: 'none' }}>3. การเบิกอะไหล่ กำหนดให้ผู้จัดการแผนกหรือหัวหน้าหน่วยงานที่รับผิดชอบดำเนินการอนุมัติเบิกทุกครั้ง (ทั้งผู้ขอเบิกและสโตร์)</li>
              <li style={{ border: 'none', boxShadow: 'none' }}>4. ใบแจ้งซ่อม 1 ใบต้องปิดจบงานให้ได้ภายใน 2วัน (นับจากวันที่พิจารณาในส่วนที่ 2) <span style={{ textDecorationLine: "underline", border: 'none', boxShadow: 'none' }}>ยกเว้นงานประเภทโครงการ</span></li>
              <li style={{ border: 'none', boxShadow: 'none' }}>5. เกณฑ์การให้คะแนนพิจารณา จาก คุณภาพของงาน (40%), เวลาดำเนินงาน (40%), และการเอาใจใส่งาน (20%)</li>
            </ol>
          </div>

          <div style={{ fontSize: 12, marginTop: 8, border: 'none', boxShadow: 'none' }}>
            FM-MR-31, Rev.04, 31/08/60
          </div>
        </div>

      </div>
    </Modal>
  );
}