'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Swal from 'sweetalert2';
import TableActions from '@/components/ui/table/TableActions';
import Select2 from '@/components/ui/select/Select2';
import ProjectModal from '@/components/ui/modal/ProjectModal';
import { encryptId, decryptId } from '@/utils/idEncryption';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import { depwn2021Service, ReasonCodeRequest } from '@/services/depwn2021Service'
import callApi from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';
import { getCompanyCode } from '@/utils/getCompanyCode';

interface EquipmentData {
  registrationNumber: string;
  engineNumber: string;
  equipmentType: string;
  phoneNumber: string;
  brand: string;
  model: string;
  employeeId: string;
  name: string;
}
export default function BuildingNConstructionFormPage() {
  const router = useRouter();
  const {  user } = useAuth();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const isEditMode = id !== 'new';
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const isViewMode = searchParams.get('mode') === 'view';

  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [selectedReasonCode, setSelectedReasonCode] = useState<string>('');
  const [selectedReasonCodeName, setSelectedReasonCodeName] = useState<string>('');
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('');

  const [serviceReqAssignId, setServiceReqAssignId] = useState<string>('');
  const [selectedEquipmentCode, setSelectedEquipmentCode] = useState<string>('');
  const [dataReasonCode, setDataReasonCode] = useState<any>(null);
  const [ticketNoAssign, setTicketNoAssign] = useState<string>('');
  const [error, setError] = useState<string | null>(null)
  const [dataSpareParts, setDataSpareParts] = useState<RowData[]>([]);
  const [equipmentDetails, setEquipmentDetails] = useState<any | null>(null);
  const [urlID, setUrlID] = useState<string | null>(null);
  const [data, setData] = useState<any>({});
  const [companyCode, setCompanyCode] = useState<string>('');

  const [reasonCodeOptions, setReasonCodeOptions] = useState<Array<{ value: string; label: string }>>([]);
  // ข้อมูล options สำหรับ โครงการ
  const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string; detail?: any }>>([
  ]);

  const [equipmentOptions, setEquipmentOptions] = useState<Array<{ value: string; label: string; detail?: any }>>([]
  );

  const repairList = async () => {
    const query = new URLSearchParams({
      page: '1',
      perPage: '1000',
      order: 'create_date',
      sort: 'desc',
      status: '3,6,8',
    })
    const response = await callApi<{ data: any[]; total: number }>(
      `${API_BASE_URL}/v1/repair-service-assign-records/list?${query.toString()}`
    );
    // console.log('response', response)
    if (response?.data) {
      setEquipmentOptions(response.data.map((item: any) => ({ detail: item, value: item.running_no, label: `${item.ticket_no_assign} [ ${item?.serviceReq_assignList[0]?.xVehicleID_c} | ${item?.serviceReq_assignList[0]?.EquipDescription} ]` })))
    }
  }
  // ฟังก์ชันสำหรับการเพิ่มโครงการใหม่
  const handleAddNewProject = (projectData: { name: string; code: string }) => {
    // สร้าง project ใหม่และเพิ่มลงใน options
    const newProjectValue = `project-${Date.now()}`;
    const newOption = {
      value: newProjectValue,
      label: `${projectData.name} (${projectData.code})`,
      detail: projectData,
    };

    // Update projectOptions และ select โครงการใหม่
    // หมายเหตุ: ในการพัฒนาจริงคุณควรใช้ API เพื่อบันทึกข้อมูลลงฐานข้อมูล
    // จากนั้นค่อยดึงข้อมูลมาแสดงใหม่
    setProjectOptions([...projectOptions, newOption]);
    setSelectedProject(newProjectValue);

    // แสดงข้อความแจ้งเตือนการเพิ่มโครงการสำเร็จ
    Swal.fire({
      title: 'เพิ่มโครงการสำเร็จ',
      text: `เพิ่มโครงการ ${projectData.name} เรียบร้อยแล้ว`,
      icon: 'success',
      confirmButtonText: 'ตกลง',
    });
  };

  const handleDelete = (id: string | number) => {
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบรายการนี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก',
    }).then((result) => {
      if (result.isConfirmed) {
        // ลบข้อมูลใน local state
        const decryptedId = decryptId(id.toString());
        setDataSpareParts((prevData) => prevData.filter((item) => item.id.toString() !== decryptedId.toString()));

        Swal.fire('ลบแล้ว!', 'รายการถูกลบเรียบร้อยแล้ว', 'success');
      }
    });
  };



  const handleChangeEqu = (id: string | number, value: string) => {
    // console.log('id', id)
    // console.log('value', value)
    const idStr = id.toString(); // แปลงก่อนใช้
    setDataSpareParts((prev) =>
      prev.map((row) => (row.id.toString() === idStr ? { ...row, quantity: value } : row)),
    );
  };

  const equipmentData: { [key: string]: EquipmentData } = {
    REG001: {
      registrationNumber: 'กก-81 สุรินทร์',
      engineNumber: 'ENG-8888',
      equipmentType: 'รถเก๋ง',
      phoneNumber: '081-123-4567',
      brand: 'Toyota',
      model: 'Camry',
      employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
      name: 'ประกาศิต ศรีมุกดา',
    },
    ENG002: {
      registrationNumber: 'กก-99 กรุงเทพมหานคร',
      engineNumber: 'ENG-5678',
      equipmentType: 'รถเก๋ง',
      phoneNumber: '081-123-4567',
      brand: 'Toyota',
      model: 'Yaris',
      employeeId: 'EMP123', // ข้อมูลผู้ใช้สมมติ
      name: 'ประกาศิต ศรีมุกดา',
    },
    // ... ข้อมูลอุปกรณ์อื่น ๆ
  };

  // useEffect(() => {
  //   if (selectedEquipment && equipmentData[selectedEquipment]) {
  //     setEquipmentDetails(equipmentData[selectedEquipment]);
  //   } else {
  //     setEquipmentDetails(null);
  //   }
  // }, [selectedEquipment, equipmentData]);

  useEffect(() => {
    if (isEditMode) {
      // fetchData()
    } if (id) {
      // fetchData()
      setUrlID(id)
    }
  }, [isEditMode, id]);

  useEffect(() => {
    if (companyCode !== '') {
    handleGetByQuery()
    handleGetPart()
    repairList()
    }
  }, [companyCode])

  useEffect(() => {
    if (companyCode === '') {
      getCompany()
    }
  }, [user?.company_id])

  const getCompany = async () => {
    if (user?.company_id) {
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/companys/view/${user?.company_id}`,
        'GET',
      );
      console.log('response', response)
      const companyCode = getCompanyCode(response.company_code2) || ''
      console.log('companyCode', companyCode)
      setCompanyCode(companyCode || '')
    }
  }

  const fetchData = async () => {
    const response = await callApi<any>(
      `${API_BASE_URL}/v1/material/view/${id}`,
      'GET',
    );


    if (response) {
      setData(response)
    }
  };

  const materialListWithOrder = (data.MaterialList || []).map((item: any, idx: any) => ({
    ...item,
    order: idx + 1,
  }));
  // console.log(data, "aaaa");
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ตรวจสอบว่าต้องเลือกทั้ง 3 select ก่อน
    if (!selectedEquipment) {
      Swal.fire({
        title: 'กรุณาเลือกรายการแจ้งซ่อม',
        text: 'กรุณาเลือกรายการแจ้งซ่อมก่อน',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    if (!selectedReasonCode) {
      Swal.fire({
        title: 'กรุณาเลือกเหตุผลการเบิก',
        text: 'กรุณาเลือกเหตุผลการเบิกก่อน',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    if (dataSpareParts.length === 0) {
      Swal.fire({
        title: 'กรุณาเลือกรายการอะไหล่',
        text: 'กรุณาเลือกรายการอะไหล่อย่างน้อย 1 รายการ',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }
    try {
      let materialList = await dataSpareParts.map((item: any) => {
        return {
          PartNum: item.PartNum,
          Qty: parseInt(item.quantity),
          IUM: item.IUM,
        }
      })

      let dataBody = {
        serviceReqAssign_id: serviceReqAssignId,
        EquipID: selectedEquipmentCode,
        ReasonCode: selectedReasonCode,
        PersonName: selectedReasonCodeName,
        MaterialList: materialList,
        ticket_no_assign: ticketNoAssign,
      }
      // console.log('materialList', materialList)
      const response = await callApi(`${API_BASE_URL}/v1/material/create`, 'POST', dataBody)
      // console.log('response', response)
      if (response) {
        Swal.fire('บันทึกสำเร็จ!', 'คำขอเบิกอะไหล่เรียบร้อยแล้ว', 'success');
        setTimeout(() => {
          router.push('/request-spare-parts');
        }, 1000);
      }
      return;
    } catch (error) {
      // console.log('error', error)
      Swal.fire('บันทึกไม่สำเร็จ!', 'เกิดข้อผิดพลาดในการบันทึก', 'error');
      // setTimeout(() => {
      //   router.push('/request-spare-parts');
      // }, 5000);
    }

  };

  // Handle cancel
  const handleCancel = () => {
    router.push('/request-spare-parts');
  };

  const handleGetByQuery = async () => {
    // setLoading(true)
    setError(null)

    try {
      let formData = {
        company: companyCode,
        filter: '',
        userID: 'sereephapd'
      }
      const result = await depwn2021Service.getReasonCodeByQuery(formData)
      // const response = await result.json()
      const { data, status } = result
      // console.log(result)
      if (status) {
        // console.log(result.data)
        setDataReasonCode(result.data)
        setReasonCodeOptions(result.data.map((item: any) => ({ value: item.ReasonCode, label: item.Description })))

      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการเรียก API')
    } finally {
      // setLoading(false)
    }
  }

  // GetPart
  const handleGetPart = async () => {
    const result = await depwn2021Service.GetPart({
      company: companyCode,
      warehouseCode: "WH01",
      binNum: "WH01-01",
      filter: "",
    })
    // console.log(result)
    const { data, status } = result
    if (status) {
      setProjectOptions(data.map((item: any) => ({ detail: item, value: item.PartNum, label: `${item.PartNum}:${item.PartDescription}` })))
    }
    // { value: 'M01-0001', label: 'M01-0001:xxxxxxxxxxxxxx' },
    // setProjectOptions(result.data.map((item: any) => ({ value: item.ReasonCode, label: item.Description })))
  }

  const rennderEquipmentList = () => {
    if (equipmentDetails) {
      return (
        <div className="mt-2 space-y-2">
          {equipmentDetails.serviceReq_assignList.map((item: any) => (
            <div
              key={item.EquipID}
              className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
              onClick={() => setSelectedEquipmentCode(item.EquipID)}
            >
              <input
                type="radio"
                name="equipment"
                value={item.EquipID}
                checked={selectedEquipmentCode === item.EquipID}
                onChange={(e) => {
                  setSelectedEquipmentCode(e.target.value)
                }}
                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 focus:ring-2"
              />
              <label className="flex-1 text-sm font-medium text-gray-700 cursor-pointer">
                <span className="font-semibold text-blue-600">{item.xVehicleID_c}</span>
                <span className="mx-2 text-gray-400">|</span>
                <span>{item.EquipDescription}</span>
              </label>
            </div>
          ))}
        </div>
      )
    }
    return (
      <div className="mt-2 text-sm text-gray-500 italic">
        ไม่มีข้อมูลอุปกรณ์
      </div>
    );
  }
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="บันทึกเบิกอะไหล่"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'บันทึกเบิกอะไหล่', 'เพิ่มคำขอเบิก']}
        paths={['', '/repair-spare-parts', '']}
      />

      {isViewMode ?
        <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              <div className="mb-3">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  เลขที่แจ้งซ่อม : {data?.ticket_no_assign}
                </label>

              </div>
              {/* ข้อมูลผู้แจ้งซ่อม */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="">
                  <label className="mb-1 block text-sm font-medium">รายการแจ้งซ่อม</label>
                  <div className="relative overflow-visible">
                    <div className="py-2 px-3 bg-gray-100 rounded">
                      {
                        (() => {
                          const found = equipmentOptions.find(
                            (item: any) => item.detail?.serviceReq_assignList?.[0]?.EquipID === data?.EquipID
                          );
                          return found
                            ? found.label
                            : data?.EquipID || "-";
                        })()
                      }
                    </div>
                  </div>
                </div>
                <div className="">
                  <label className="mb-1 block text-sm font-medium">
                    เหตุผลการเบิก
                  </label>
                  <div className="py-2 px-3 bg-gray-100 rounded">
                    {
                      (() => {
                        const found = reasonCodeOptions.find(
                          (item: any) => item.value === data?.ReasonCode
                        );
                        return found ? found.label : (reasonCodeOptions.length > 0 ? reasonCodeOptions[0].label : data?.ReasonCode || "-");
                      })()
                    }
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mb-1">
                  <div className="mb-1">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      ชื่ออุปกรณ์
                    </label>
                    <div className="mt-2 space-y-2">
                      {
                        (() => {
                          if (!equipmentOptions.length) return <div>กำลังโหลด...</div>;
                          const found = equipmentOptions.find(
                            (item: any) =>
                              item.detail?.serviceReq_assignList?.some(
                                (equip: any) => equip.EquipID === data?.EquipID
                              )
                          );
                          const equip = found
                            ? found.detail.serviceReq_assignList.find(
                              (equip: any) => equip.EquipID === data?.EquipID
                            )
                            : null;
                          return equip ? (
                            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="text-sm font-medium text-gray-700">
                                <span className="font-semibold text-blue-600">{equip.xVehicleID_c}</span>
                                <span className="mx-2 text-gray-400">|</span>
                                <span>{equip.EquipDescription}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-500 italic">ไม่พบข้อมูลอุปกรณ์</div>
                          );
                        })()
                      }
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 mb-5">
                <DataTable
                  className="w-full text-sm"
                  id="user-groups-table"
                  columns={[
                    {
                      id: 'order',
                      label: 'ลำดับ',
                      align: 'center',
                      sortable: false,
                    },
                    {
                      id: 'PartNum',
                      label: 'ชื่ออุปกรณ์',
                      align: 'left',
                      sortable: true,
                      renderCell: (value, row) => {
                        if (row.PartDescription) {
                          return (
                            <div>
                              <div>{row.PartNum}</div>
                              <div className="text-gray-500">{row.PartDescription}</div>
                            </div>
                          );
                        }
                        const found = projectOptions.find(
                          (item: any) => item.detail?.PartNum === row.PartNum
                        );
                        const desc = found ? found.detail?.PartDescription : '';
                        return (
                          <div>
                            <div>{row.PartNum}</div>
                            <div className="text-gray-500">{desc}</div>
                          </div>
                        );
                      },
                    },
                    {
                      id: 'Qty',
                      label: 'จำนวน',
                      align: 'left',
                      sortable: false,
                    },
                    {
                      id: 'IUM',
                      label: 'หน่วยนับ',
                      align: 'left',
                      sortable: true,
                      renderCell: (value, row) => {
                        if (row.UOMDesc) return `${row.IUM || value}/${row.UOMDesc}`;
                        const found = projectOptions.find(
                          (item: any) => item.detail?.PartNum === row.PartNum
                        );
                        const uomDesc = found ? found.detail?.UOMDesc : '';
                        return `${row.IUM || value}${uomDesc ? '/' + uomDesc : ''}`;
                      }
                    },
                  ]}
                  data={isViewMode ? materialListWithOrder : dataSpareParts}
                  hasPagination={false}
                  initialPageSize={10}
                  pageSizeOptions={[10, 25, 50, 100]}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-4 border-t pt-6">
              {/* <button
              type="submit"
              className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
            >
              {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
            </button> */}

              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
              >
                ย้อนกลับ
              </button>
            </div>
          </form>
        </div> :
        <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {/* ข้อมูลผู้แจ้งซ่อม */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="">
                  <label className="mb-1 block text-sm font-medium">รายการแจ้งซ่อม</label>
                  <div className="relative overflow-visible">
                    <Select2
                      options={equipmentOptions}
                      value={selectedEquipment}
                      onChange={async (value) => {
                        setSelectedEquipment(value)
                        let detail = equipmentOptions.find((item: any) => item.value === value)
                        if (detail) {
                          // console.log('detail', detail)
                          setSelectedEquipmentCode(detail?.detail?.serviceReq_assignList[0]?.EquipID)
                          setEquipmentDetails(detail?.detail)
                          setServiceReqAssignId(detail?.detail?.serviceReqAssign_id)
                          setTicketNoAssign(detail?.detail?.ticket_no_assign)
                        } else {
                          setEquipmentDetails(null)
                        }
                      }}
                      placeholder="เลือกรายการแจ้งซ่อม"
                      className="flex-1"
                      isSearchable={true}
                    />
                  </div>
                </div>
                <div className="">
                  <label className="mb-1 block text-sm font-medium">
                    เหตุผลการเบิก
                  </label>
                  <Select2
                    options={reasonCodeOptions}
                    value={selectedReasonCode}
                    onChange={(value) => {
                      setSelectedReasonCode(value)
                      setSelectedReasonCodeName(reasonCodeOptions.find((item: any) => item.value === value)?.label || '')
                    }}
                    placeholder="ค้นหา"
                    className="flex-1"
                    isSearchable={true}
                  />
                </div>
              </div>


              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mb-4">
                  <div className="mb-3">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      ชื่ออุปกรณ์
                    </label>
                    {rennderEquipmentList()}
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      ต้องการเบิกสินค้าดังต่อไปนี้
                    </label>
                    <Select2
                      options={projectOptions}
                      value={selectedProject}
                      onChange={(value) => {
                        let detail = projectOptions.find((item: any) => item.value === value)
                        // console.log('detail', detail)
                        if (detail) {
                          // ตรวจสอบว่ารายการนี้ถูกเลือกไปแล้วหรือไม่
                          const isAlreadySelected = dataSpareParts.some(item =>
                            item.name.includes(detail.detail.PartNum)
                          );

                          if (isAlreadySelected) {
                            Swal.fire({
                              title: 'รายการนี้ถูกเลือกแล้ว',
                              text: 'กรุณาลบรายการเดิมก่อนเลือกใหม่',
                              icon: 'warning',
                              confirmButtonText: 'ตกลง',
                            });
                            return;
                          }

                          const { PartNum, PartDescription, OnHandQty, IUM, UOMDesc } = detail.detail
                          setDataSpareParts([...dataSpareParts, {
                            id: dataSpareParts.length + 1,
                            PartNum: PartNum,
                            name: `${PartNum}<br/>${PartDescription}`,
                            quantity: '1',
                            treasury: `${IUM}/${UOMDesc}`,
                            IUM: IUM,
                            remaining: OnHandQty,
                          }])
                        }
                      }}
                      placeholder="ค้นหา"
                      className="flex-1"
                      isSearchable={true}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 mb-5">
                <DataTable
                  className="w-full text-sm"
                  id="user-groups-table"
                  columns={[
                    { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                    {
                      id: 'name',
                      label: 'ชื่ออุปกรณ์',
                      align: 'left',
                      nowrap: true,
                      sortable: true,
                      renderCell: (value, row) => (
                        <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                      ),
                    },
                    {
                      id: 'quantity',
                      label: 'จำนวน',
                      align: 'left',
                      nowrap: true,
                      sortable: false,
                      renderCell: (_, row) => (
                        <input
                          type="number"
                          min="0"
                          max={row.remaining || 0}
                          value={row.quantity || ''}
                          onChange={(e) => {
                            const value = parseInt(e.target.value) || 0;
                            const maxValue = parseInt(row.remaining) || 0;
                            const finalValue = Math.min(value, maxValue);
                            handleChangeEqu(row.id.toString(), finalValue.toString());
                          }}
                          className="w-20 px-2 py-1 border border-gray-300 rounded bg-white text-black"
                        />
                      ),
                    },
                    {
                      id: 'treasury',
                      label: 'หน่วยนับ',
                      align: 'left',
                      nowrap: true,
                      sortable: true,
                      renderCell: (value) => (
                        <div dangerouslySetInnerHTML={{ __html: String(value) }} />
                      ),
                    },
                    {
                      id: 'remaining',
                      label: 'คงเหลือ',
                      align: 'center',
                      nowrap: true,
                      sortable: true,
                    },
                    {
                      id: 'actions',
                      label: 'ดำเนินการ',
                      align: 'center',
                      nowrap: true,
                      sortable: false,
                      renderCell: (_, row) => (
                        <TableActions id={encryptId(row.id)} onDelete={(id) => handleDelete(id)} />
                      ),
                    },
                  ]}
                  data={dataSpareParts}
                  hasPagination={false}
                  initialPageSize={10}
                  pageSizeOptions={[10, 25, 50, 100]}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-4 border-t pt-6">
              <button
                type="submit"
                className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
              >
                {isEditMode ? 'บันทึกการเปลี่ยนแปลง' : 'บันทึก'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
              >
                ย้อนกลับ
              </button>
            </div>
          </form>
        </div>}

      {/* Modal สำหรับเพิ่มโครงการใหม่ - แยกออกมาไว้นอก form เพื่อป้องกันปัญหา nested form */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleAddNewProject}
      />
    </div>
  );
}
