'use client';
import * as React from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb'
import callApi, { API_BASE_URL } from '@/services/api';
import { useParams, useRouter } from 'next/navigation';
import Select2 from '@/components/ui/select/Select2';
import Select2Api from '@/components/ui/select/Select2Api';
import { depwn2021Service, ReasonCodeRequest } from '@/services/depwn2021Service'
import { useAuth } from '@/context/auth/AuthContext';
import { getCompanyCode } from '@/utils/getCompanyCode';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import Swal from 'sweetalert2';
import TableActions from '@/components/ui/table/TableActions';
import { encryptId, decryptId } from '@/utils/idEncryption';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import Item from 'antd/es/list/Item';
import '@/components/ui/tooltip/tooltip.css';

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ ticket_no_assign?: string }>
}

const MATERIAL_STATUS_LABELS: Record<string, string> = {
  'A': 'อนุมัติแล้ว',
  'N': 'บันทึกร่าง',
  'W': 'สร้างเอกสาร',
  'W1': 'บันทึกพร้อมขออนุมัติ',
  'W1Y': 'ผจก.แผนก/ฝ่าย อนุมัติแล้ว',
  'W1N': 'ผจก.แผนก/ฝ่าย ไม่อนุมัติ',
  'C': 'ยกเลิก (โดย ผจก.สโตร์)',
  'C0': 'ยกเลิก',
  'M': 'เสร็จสมบูรณ์',
  'R': 'ไม่อนุมัติ',
};

interface PosComponentHandle {
  getSelection: () => { isReady: boolean; item: any | null; pos_data: any | null };
  reset: () => void;
}

interface PosComponentProps {
  companyDetail: any;
  posMemberCode: string;
}

// ✅ ประกาศข้างนอก SparePartsPage เพื่อไม่ให้ React สร้างใหม่ทุก Render (ป้องกัน Infinite Loop)
const PosComponent = React.forwardRef<PosComponentHandle, PosComponentProps>(
  ({ companyDetail, posMemberCode }, ref) => {
    const [categoryOptions, setCategoryOptions] = React.useState<Array<{ value: string; label: string }>>([]);
    const [stockOptions, setStockOptions] = React.useState<Array<{ value: string; label: string; raw: any }>>([]);
    const [skuOptions, setSkuOptions] = React.useState<Array<{ value: string; label: string; raw: any }>>([]);
    const [selectedCategory, setSelectedCategory] = React.useState<string>('');
    const [selectedStock, setSelectedStock] = React.useState<string>('');
    const [selectedSku, setSelectedSku] = React.useState<string>('');
    const [loadingCategory, setLoadingCategory] = React.useState(false);
    const [loadingStock, setLoadingStock] = React.useState(false);
    const [unitName, setUnitName] = React.useState<string>('');
    const [loadingUnit, setLoadingUnit] = React.useState(false);

    // เปิดให้ parent เรียก getSelection() และ reset() ผ่าน ref
    React.useImperativeHandle(ref, () => ({
      getSelection() {
        const stockItem = stockOptions.find((s) => s.value === selectedStock);
        const skuItem = skuOptions.find((s) => s.value === selectedSku);
        const hasSkuRequired = skuOptions.length > 0;
        const isReady = !!selectedStock && (!hasSkuRequired || !!selectedSku);

        if (!isReady) return { isReady: false, item: null, pos_data: null };

        let PartNum: string;
        let PartDescription: string;
        let UnitCost: number = 0;

        if (skuItem) {
          PartNum = skuItem.raw?.sku ?? skuItem.value;
          const stockLabel = stockItem?.label ?? '';
          const skuLabel = skuItem.label ?? '';
          PartDescription = skuLabel ? `${stockLabel} (${skuLabel})` : stockLabel;
          UnitCost = skuItem.raw?.price ?? stockItem?.raw?.price ?? 0;
        } else {
          PartNum = stockItem?.raw?._id ?? stockItem?.value ?? '';
          PartDescription = stockItem?.label ?? '';
          UnitCost = stockItem?.raw?.price ?? 0;
        }

        // สร้าง pos_data ตาม structure ของ POS system
        const rawStock = stockItem?.raw ?? {};
        const rawSku = skuItem?.raw ?? null;
        const pos_data: any = {
          code: rawStock.code ?? '',
          stock: rawSku ? (rawSku.stock ?? 0) : (rawStock.stock ?? 0),
          cost: rawSku ? (rawSku.cost ?? 0) : (rawStock.cost ?? 0),
          price: rawSku ? (rawSku.price ?? 0) : (rawStock.price ?? 0),
          note: rawStock.name ?? PartDescription,
          discount: 0,
          discount_type: rawSku ? (rawSku.discount_type ?? 1) : (rawStock.discount_type ?? 1),
          status_serial_number: rawStock.status_serial_number ?? false,
          serial_number: 'false',
          attribute_status: rawStock.attribute_status ?? false,
          sku_code: rawSku ? (rawSku.sku ?? '') : '',
          enable_topping: rawStock.enable_topping ?? false,
          toppings: rawStock.category_toppings?.length
            ? rawStock.category_toppings
            : [],
          // เก็บ reference id ไว้ด้วย
          product_id: rawStock._id ?? '',
          sku_id: rawSku?._id ?? '',
        };

        return {
          isReady: true,
          pos_data,
          member_code: posMemberCode,
          item: {
            PartNum,
            PartDescription,
            name: `${PartNum}<br/>${PartDescription}`,
            quantity: '1',
            treasury: unitName,
            IUM: unitName,
            remaining: null,
            UnitCost,
            UOMDesc: unitName,
            pos_data, // แนบ pos_data ไว้ใน item เพื่อส่งต่อตอน submit

          },
        };
      },
      reset() {
        setSelectedCategory('');
        setSelectedStock('');
        setSelectedSku('');
        setUnitName('');
      },
    }));

    // โหลด category เมื่อ component mount
    React.useEffect(() => {
      const fetchCategory = async () => {
        setLoadingCategory(true);
        try {
          const res = await callApi<any>(`${API_BASE_URL}/v1/ptgpos/category`, 'GET');
          const list = res?.data ?? res ?? [];
          setCategoryOptions(
            (Array.isArray(list) ? list : []).map((item: any) => ({
              value: item._id ?? item.id,
              label: item.name ?? item.category_name ?? item._id,
            }))
          );
        } catch (e) {
          console.error('[PosComponent] fetchCategory error:', e);
        } finally {
          setLoadingCategory(false);
        }
      };
      fetchCategory();
    }, []);

    // โหลด stock เมื่อเลือก category
    React.useEffect(() => {
      if (!selectedCategory) {
        setStockOptions([]);
        setSelectedStock('');
        setSkuOptions([]);
        setSelectedSku('');
        setUnitName('');
        return;
      }
      const fetchStock = async () => {
        setLoadingStock(true);
        try {
          const res = await callApi<any>(
            `${API_BASE_URL}/v1/ptgpos/stock?category_id=${selectedCategory}&page=1&limit=100`,
            'GET'
          );
          const list = res?.data ?? res ?? [];
          setStockOptions(
            (Array.isArray(list) ? list : []).map((item: any) => ({
              value: item._id ?? item.id,
              label: item.name ?? item.stock_name ?? item._id,
              raw: item,
            }))
          );
        } catch (e) {
          console.error('[PosComponent] fetchStock error:', e);
        } finally {
          setLoadingStock(false);
        }
      };
      fetchStock();
    }, [selectedCategory]);

    // สร้าง SKU options เมื่อเลือก stock — ดึงจาก sku_list ของ stock นั้น
    React.useEffect(() => {
      setSelectedSku('');
      if (!selectedStock) {
        setSkuOptions([]);
        return;
      }
      const stockItem = stockOptions.find((s) => s.value === selectedStock);
      const skuList: any[] = stockItem?.raw?.sku_list ?? [];
      setSkuOptions(
        skuList.map((sku: any) => {
          // label: "OptionName1 - OptionName2 (SKU_CODE)"
          const optionNames = (sku.options ?? []).map((o: any) => o.name).join(' - ');
          const label = optionNames ? `${optionNames} (${sku.sku})` : sku.sku;
          return {
            value: sku._id,
            label,
            raw: sku,
          };
        })
      );
    }, [selectedStock, stockOptions]);

    // โหลดชื่อหน่วยนับ (unit) — เรียกตรงๆ จาก onChange ตอนเลือกสินค้า/SKU (ไม่พึ่ง useEffect)
    // เพื่อให้ยิง API ทันทีที่เลือกแบบชัวร์ๆ ไม่มีปัญหาเรื่อง effect dependency/timing
    const loadUnitName = React.useCallback(async (rawUnitInput: any) => {
      let rawUnit = rawUnitInput;

      if (!rawUnit) {
        setUnitName('');
        return;
      }

      // field "unit" บางเคส backend ส่งเป็น string id เฉยๆ, บางเคสเป็น object { _id, name } (populate มาแล้ว)
      if (typeof rawUnit === 'object') {
        if (rawUnit.name) {
          // populate object มาให้แล้ว (มี name ติดมาด้วย) ใช้ได้เลยไม่ต้องยิง API ซ้ำ
          setUnitName(rawUnit.name);
          return;
        }
        // object แต่ไม่มี name (populate ไม่สำเร็จ/บางส่วน) fallback ไปยิง API ด้วย _id แทน
        rawUnit = rawUnit._id;
        if (!rawUnit) {
          setUnitName('');
          return;
        }
      }

      const unitId = String(rawUnit);
      setLoadingUnit(true);
      try {
        const res = await callApi<any>(`${API_BASE_URL}/v1/ptgpos/unit/${unitId}`, 'GET');
        const list = res?.data ?? res ?? [];
        const name = (Array.isArray(list) ? list[0]?.name : list?.name) ?? '';
        setUnitName(name);
      } catch (e) {
        console.error('[PosComponent] fetchUnit error:', e);
        setUnitName('');
      } finally {
        setLoadingUnit(false);
      }
    }, []);

    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
        {/* Category */}
        <div className="">
          <label className="mb-1 block text-sm font-medium">
            หมวดหมู่สินค้า <span className="text-error-500">*</span>
          </label>
          <Select2
            options={categoryOptions}
            value={selectedCategory}
            onChange={(value) => {
              setSelectedCategory(value);
              setSelectedStock('');
              setSelectedSku('');
              setUnitName('');
            }}
            placeholder={loadingCategory ? 'กำลังโหลด...' : 'เลือกหมวดหมู่สินค้า'}
            isSearchable={true}
            disabled={loadingCategory}
          />
        </div>

        {/* Stock */}
        <div className="">
          <label className="mb-1 block text-sm font-medium">
            สินค้า <span className="text-error-500">*</span>
          </label>
          <Select2
            options={stockOptions}
            value={selectedStock}
            onChange={(value) => {
              setSelectedStock(value);
              setSelectedSku('');
              // เรียก API ดึงหน่วยนับทันทีที่เลือกสินค้า — ใช้ unit ของสินค้าตัวนี้ก่อน (ยังไม่มี SKU ให้เลือก ณ จุดนี้)
              const stockItem = stockOptions.find((s) => s.value === value);
              loadUnitName(stockItem?.raw?.unit);
            }}
            placeholder={
              !selectedCategory
                ? 'กรุณาเลือกหมวดหมู่ก่อน'
                : loadingStock
                  ? 'กำลังโหลด...'
                  : 'เลือกสินค้า'
            }
            isSearchable={true}
            disabled={!selectedCategory || loadingStock}
          />
        </div>

        {/* SKU — แสดงเมื่อเลือก stock แล้ว (บังคับเฉพาะรายการที่มี SKU) */}
        <div className="">
          <label className="mb-1 block text-sm font-medium">
            รุ่น / SKU{skuOptions.length > 0 && <span className="text-error-500"> *</span>}
          </label>
          <Select2
            options={skuOptions}
            value={selectedSku}
            onChange={(value) => {
              setSelectedSku(value);
              // sku ปกติไม่มี field unit ของตัวเอง จึง fallback ไปใช้ unit ของสินค้าหลักเสมอ
              // (เผื่อกรณีในอนาคตที่ sku มี unit เฉพาะของตัวเอง ให้ unit ของ sku มาก่อน)
              const skuItem = skuOptions.find((s) => s.value === value);
              const stockItem = stockOptions.find((s) => s.value === selectedStock);
              loadUnitName(skuItem?.raw?.unit ?? stockItem?.raw?.unit);
            }}
            placeholder={
              !selectedStock
                ? 'กรุณาเลือกสินค้าก่อน'
                : skuOptions.length === 0
                  ? 'ไม่มีข้อมูล SKU'
                  : 'เลือกรุ่น / SKU'
            }
            isSearchable={true}
            disabled={!selectedStock || skuOptions.length === 0}
          />
        </div>
      </div>
    );
  });

PosComponent.displayName = 'PosComponent';




export default function SparePartsPage() {
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { user, loading: authLoading } = useAuth();
  const [repairDetail, setRepairDetail] = useState<any>();
  const [selectedReasonCode, setSelectedReasonCode] = useState<string>('');
  const [selectedReasonCodeName, setSelectedReasonCodeName] = useState<string>('');
  const [objectiveDesc, setObjectiveDesc] = useState<string>('');
  const [reasonCodeOptions, setReasonCodeOptions] = useState<Array<{ value: string; label: string; description: string }>>([]);
  const [reasonCodeSearch, setReasonCodeSearch] = useState<string>('');
  const [companyCode, setCompanyCode] = useState<string>('');
  const [companyDetail, setCompanyDetail] = useState<any>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [warehouseOptions, setWarehouseOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [selectedWarehouseCode, setSelectedWarehouseCode] = useState<string>('');
  const [warehouseBinOptions, setWarehouseBinOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [selectedWarehouseBinCode, setSelectedWarehouseBinCode] = useState<string>('');

  // user ที่ไม่ได้อยู่ในเครือ PTG จะไม่มีคลังสินค้าใน SAP
  // จึงซ่อน บริษัท/คลังหลัก/คลังย่อย แล้วให้เลือกสินค้าจากตารางอะไหล่ในระบบ (/v1/service-parts/list) แทน
  //
  // สำคัญ: ระหว่างที่ AuthContext ยังโหลด user ไม่เสร็จ user จะเป็น null ทำให้ is_CompanyByPTG เป็น undefined
  // ถ้าตัดสินตรงๆ จะกลายเป็น "ไม่ใช่ PTG" ชั่วขณะ แล้วยิง API ผิดเส้น/UI กระพริบ
  // จึงให้ default เป็น PTG (พฤติกรรมเดิม) จนกว่าจะโหลด user เสร็จ แล้วค่อยสลับเป็น non-PTG
  const isAuthReady = !authLoading && !!user;
  const isPTGUser = !(isAuthReady && user?.is_CompanyByPTG !== 'PTG');

  const [projectOptions, setProjectOptions] = useState<Array<{ value: string; label: string; detail?: any }>>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [dataSpareParts, setDataSpareParts] = useState<RowData[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<string>('');
  const [equipmentDetails, setEquipmentDetails] = useState<any | null>(null);
  const [selectedEquipmentCode, setSelectedEquipmentCode] = useState<string>('');
  const [posMemberCode, setPosMemberCode] = useState<string>('');
  const [isPosMaterial, setIsPosMaterial] = useState<boolean>(false);
  const posRef = React.useRef<PosComponentHandle>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [dataMaterial, setDataMaterial] = useState<RowData[]>([]);
  const [totalCountMaterial, setTotalCountMaterial] = useState<number>(0);
  const [filterDefault, setFilterDefault] = useState<any>({
    page: 1,
    pageSize: 10,
    sortColumn: 'create_date',
    sortDirection: 'desc',
    include_list: 1,
    ticket_no_assign: id,
  })
  useEffect(() => {
    if (id) {
      getRepairDetail(id)
      fetchData(filterDefault)
      setFilterDefault({
        ...filterDefault,
        ticket_no_assign: id,
      })
    }
  }, [id]);

  // pos_memberCode / is_posMaterial เป็น config ระดับ "บริษัท" (ตั้งค่าที่หน้า company/form)
  // ไม่ใช่ค่าระดับ user — ถ้าดึงจาก AuthContext (localStorage ตอน login) จะเป็นค่าเก่าค้าง
  // เมื่อมีการแก้ไข config บริษัทแล้วผู้ใช้ยังไม่ logout/login ใหม่ จึงต้องอิงจาก companyDetail
  // ที่ยิง API สดๆ ทุกครั้งที่เข้าหน้านี้ (ดู getCompany -> /v1/companys/view/:id) แทนค่าจาก user
  useEffect(() => {
    if (!companyDetail) return;
    setPosMemberCode(companyDetail?.pos_memberCode ?? '')
    // is_posMaterial = 1 หมายถึงเปิดใช้ระบบเบิกจาก POS (backend อาจส่งเป็น number หรือ string จึงเทียบแบบ loose)
    setIsPosMaterial(companyDetail?.is_posMaterial == 1)
  }, [companyDetail])
  // ยิง API เช็คสถานะ 1 ครั้งเมื่อเข้ามาหน้านี้
  useEffect(() => {
    const checkStatusOnLoad = async () => {
      try {
        // ใช้ callApi แทนการ fetch ตรงๆ เพื่อให้จัดการเรื่อง Token และ Base URL อัตโนมัติ
        await callApi(`${API_BASE_URL}/job/check-status-material-requisition`, 'GET');
      } catch (error) {
        console.error('Error checking status on load:', error);
      }
    };
    checkStatusOnLoad();
  }, []);


  useEffect(() => {
    if (user?.company_id && !selectedCompanyId) {
      setSelectedCompanyId(user.company_id);
    }
  }, [user?.company_id])

  useEffect(() => {
    if (selectedCompanyId) {
      getCompany(selectedCompanyId)
    }
  }, [selectedCompanyId])

  useEffect(() => {
    if (companyCode !== '') {
      handleGetByQuery()
      handleGetWarehouse()
    }
  }, [companyCode])

  useEffect(() => {
    setSelectedWarehouseBinCode('')
    setWarehouseBinOptions([])
    setProjectOptions([])
    if (companyCode !== '' && selectedWarehouseCode !== '') {
      handleGetWarehouseBin(selectedWarehouseCode)
    }
  }, [selectedWarehouseCode])

  useEffect(() => {
    // non-PTG ไม่ผูกกับคลัง SAP จึงข้ามการโหลดสินค้าจากคลัง (โหลดจาก service-parts แทนใน effect ด้านล่าง)
    if (!isPTGUser) return;
    if (companyCode !== '' && selectedWarehouseCode !== '' && selectedWarehouseBinCode !== '') {
      handleGetPart()
    } else {
      setProjectOptions([])
    }
  }, [selectedWarehouseBinCode, isPTGUser])

  // user ที่ไม่ใช่ PTG: โหลดรายการสินค้าจากตารางอะไหล่ในระบบตั้งแต่เปิดหน้า (ไม่ต้องเลือกบริษัท/คลังก่อน)
  useEffect(() => {
    if (isPTGUser) return;
    handleGetServiceParts('')
  }, [isPTGUser])

  const getCompany = async (companyId: string) => {
    try {
      const response = await callApi<any>(
        `${API_BASE_URL}/v1/companys/view/${companyId}`,
        'GET',
      );

      const code = getCompanyCode(response.company_code2) || ''
      // console.log('[getCompany]', { companyId, company_code2: response?.company_code2, mappedCode: code })
      if (!code) {
        // console.warn('[getCompany] getCompanyCode() ไม่รู้จัก company_code2 นี้ - ต้องเพิ่ม mapping ใน getCompanyCode.ts:', response?.company_code2)
      }
      setCompanyCode(code)
      setCompanyDetail(response)
    } catch (error) {
      console.error('[getCompany] error:', error)
      setCompanyCode('')
    }
  }

  const fetchCompaniesData = useCallback(async (query: string): Promise<Array<{ value: string; label: string }>> => {
    try {
      const res = await callApi<Array<{ id: string; text: string }>>(
        `${API_BASE_URL}/v1/select/companysByLogin`,
        // `${API_BASE_URL}/v1/select/${user?.is_admin ? 'company' : 'companysByLogin'}`,
        'POST',
        { length: '-1', search: query }
      );

      if (!Array.isArray(res)) {
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: item.text,
      }));
    } catch (error) {
      return [];
    }
  }, [user?.is_admin])

  const handleGetWarehouse = async () => {
    try {
      const result = await depwn2021Service.GetWarehouse({
        company: companyCode,
        filter: '',
      })
      // console.log('[GetWarehouse] request:', { companyCode }, 'response:', result)
      const { data, status } = result
      if (status) {
        const filtered = (data || []).filter((item: any) => item.Company === companyCode)
        setWarehouseOptions(filtered.map((item: any) => ({ value: item.WarehouseCode, label: item.WarehouseName })))
      } else {
        setWarehouseOptions([])
      }
    } catch (error) {
      console.error('[GetWarehouse] error:', error)
      setWarehouseOptions([])
    }
  }

  const handleGetWarehouseBin = async (warehouseCode: string) => {
    try {
      const result = await depwn2021Service.GetWarehouseBin({
        company: companyCode,
        warehouseCode: warehouseCode,
        filter: '',
      })
      // console.log('[GetWarehouseBin] request:', { companyCode, warehouseCode }, 'response:', result)
      const { data, status } = result
      if (status) {
        setWarehouseBinOptions((data || []).map((item: any) => ({ value: item.BinNum, label: item.BinName })))
      } else {
        setWarehouseBinOptions([])
      }
    } catch (error) {
      console.error('[GetWarehouseBin] error:', error)
      setWarehouseBinOptions([])
    }
  }

  const getRepairDetail = async (ticket_no_assign: string) => {
    const query = new URLSearchParams({
      ticket_no_assign: ticket_no_assign,
    })
    const response = await callApi<{ data: any[] }>(`${API_BASE_URL}/v1/repair-service-assign-records/list?${query}&is_assign_work=1`)
    // console.log(" response response : ", response)
    if (response.data.length > 0) {
      setRepairDetail(response.data[0])
      setEquipmentDetails(response.data[0])
      setSelectedEquipmentCode(response.data[0].serviceReq_assignList[0].EquipID)
    }
  }

  const handleGetByQuery = async (searchKeyword = reasonCodeSearch) => {
    // setLoading(true)
    // setError(null)

    try {
      let formData = {
        company: companyCode,
        filter: searchKeyword,
        userID: 'sereephapd'
      }
      const result = await depwn2021Service.getReasonCodeByQuery(formData)
      // const response = await result.json()
      const { data, status } = result
      if (status) {
        setReasonCodeOptions(result.data.map((item: any) => ({ value: item.ReasonCode, label: `${item.ReasonCode} - ${item.xFullName_c}`, description: item.xFullName_c })));
      }
    } catch (err: any) {
      // setError(err.message || 'เกิดข้อผิดพลาดในการเรียก API')
    } finally {
      // setLoading(false)
    }
  }

  const handleGetPart = async () => {
    try {
      const result = await depwn2021Service.GetPart({
        company: companyCode,
        warehouseCode: selectedWarehouseCode,
        binNum: selectedWarehouseBinCode,
        filter: "",
      })
      // console.log('[GetPart] request:', { companyCode, selectedWarehouseCode, selectedWarehouseBinCode }, 'response:', result)
      const { data, status } = result
      if (status) {
        setProjectOptions((data || []).map((item: any) => ({ detail: item, value: item.PartNum, label: `${item.PartNum}:${item.PartDescription}` })))
      } else {
        setProjectOptions([])
      }
    } catch (error) {
      console.error('[GetPart] error:', error)
      setProjectOptions([])
    }
  }

  // ดึงรายการสินค้าจากตารางอะไหล่ในระบบ (ใช้กับ user ที่ไม่ใช่ PTG) — เส้นเดียวกับหน้า /service-part
  const handleGetServiceParts = async (search: string = '') => {
    try {
      const query = new URLSearchParams({
        page: '1',
        perPage: '100',
        order: '',
        sort: 'asc',
        search: search ?? '',
      });
      const result = await callApi<any>(`${API_BASE_URL}/v1/service-parts/list?${query.toString()}`, 'GET');
      const records = Array.isArray(result?.data) ? result.data : [];
      setProjectOptions(
        records.map((item: any) => ({
          detail: item,
          value: String(item.part_SKU ?? item.servicePartID ?? ''),
          label: `${item.part_SKU ?? ''}:${item.part_name ?? ''}`,
        }))
      );
    } catch (error) {
      console.error('[GetServiceParts] error:', error);
      setProjectOptions([]);
    }
  };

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


  const handleChangeEqu = (id: string | number, value: string) => {
    const idStr = id.toString(); // แปลงก่อนใช้
    setDataSpareParts((prev) =>
      prev.map((row) => (row.id.toString() === idStr ? { ...row, quantity: value } : row)),
    );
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


  const clearForm = () => {
    setSelectedReasonCode('');
    setSelectedReasonCodeName('');
    setObjectiveDesc('');
    setSelectedProject('');
    setDataSpareParts([]);
    // setSelectedEquipment('');
    // setSelectedEquipmentCode('');
  };

  const handleCancel = () => {
    clearForm();
  };

  const handleBack = () => {
    router.push('/assign-work');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // ตรวจสอบว่าต้องเลือกทั้ง 3 select ก่อน
    // if (!selectedEquipment) {
    //   Swal.fire({
    //     title: 'กรุณาเลือกรายการแจ้งซ่อม',
    //     text: 'กรุณาเลือกรายการแจ้งซ่อมก่อน',
    //     icon: 'warning',
    //     confirmButtonText: 'ตกลง',
    //   });
    //   return;
    // }

    // PTG เลือกจาก dropdown (ต้องมี ReasonCode) / non-PTG พิมพ์เป็นข้อความอิสระ
    if (isPTGUser && !selectedReasonCode) {
      Swal.fire({
        title: 'กรุณาเลือกเหตุผลการเบิก',
        text: 'กรุณาเลือกเหตุผลการเบิกก่อน',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
      });
      return;
    }

    if (!isPTGUser && !selectedReasonCodeName.trim()) {
      Swal.fire({
        title: 'กรุณาระบุเหตุผลการเบิก',
        text: 'กรุณาระบุเหตุผลการเบิกก่อน',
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
          PartDescription: item.PartDescription,
          Qty: parseInt(item.quantity),
          IUM: item.IUM,
          cost: item.UnitCost,
          units: item.UOMDesc,
        }
      })

      // รวบรวม pos_data เฉพาะรายการที่มาจาก PosComponent (non-PTG / POS flow)
      const pos_data = dataSpareParts
        .filter((item: any) => !!item.pos_data)
        .map((item: any) => ({
          ...item.pos_data,
          stock: parseInt(item.quantity) || 1, // ใช้จำนวนที่กรอกจริง
        }))


      const equipmentDetailsData = equipmentDetails?.serviceReq_assignList?.find((item: any) => item.EquipID === selectedEquipmentCode)
      const equip_desc = equipmentDetailsData ? `${equipmentDetailsData.xVehicleID_c}|${equipmentDetailsData.EquipDescription}` : ''

      // SelectedReasonCode
      // non-PTG ไม่มีรหัสเหตุผลการเบิกของ SAP จึงไม่ส่ง ReasonCode
      // ส่วนข้อความที่พิมพ์เองส่งผ่าน PersonName (ช่องเดียวกับคำอธิบายเหตุผลของฝั่ง PTG)
      //
      // StatusCode: non-PTG ไม่ต้องผ่านขั้นตอนขออนุมัติของคลัง SAP จึงบันทึกเป็น 'M' (เสร็จสมบูรณ์) ทันที
      // ส่วน PTG/ในเครือ ไม่ส่ง key นี้ไปเลย เพื่อให้ backend ใช้ค่า default "W1" เหมือนเดิมทุกประการ
      let dataBody: Record<string, any> = {
        serviceReqAssign_id: repairDetail.serviceReqAssign_id,
        EquipID: selectedEquipmentCode,
        ...(isPTGUser ? { ReasonCode: selectedReasonCode } : { StatusCode: 'M' }),
        PersonName: selectedReasonCodeName,
        ObjectiveDesc: objectiveDesc,
        MaterialList: materialList,
        ticket_no_assign: id,
        equip_desc: equip_desc,

        selectedCompanyId: selectedCompanyId,
        companyCode: companyCode,
        selectedWarehouseCode: selectedWarehouseCode,
        selectedWarehouseBinCode: selectedWarehouseBinCode,
        member_code: posMemberCode,
        // ส่ง pos_data เฉพาะเมื่อมีรายการที่มาจาก POS system
        ...(pos_data.length > 0 && { pos_data }),
      }
      const response = await callApi<any>(`${API_BASE_URL}/v1/material/create`, 'POST', dataBody).then((response) => {

        return response
      }).catch((error) => {
        console.log("error : ", error)
        return error
      })
      if (response?.status === 201) {
        Swal.fire('บันทึกสำเร็จ!', 'คำขอเบิกอะไหล่เรียบร้อยแล้ว', 'success');
        clearForm();
        setTimeout(() => {
          fetchData(filterDefault)
        }, 500)
      } else {
        // response ในที่นี้คือ AxiosError object ที่ .catch() return กลับมา
        const errorMsg = response?.response?.data?.error || response?.response?.data?.message || response?.message || 'เกิดข้อผิดพลาดในการบันทึก';
        Swal.fire('บันทึกไม่สำเร็จ!', errorMsg, 'error');
      }
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'เกิดข้อผิดพลาดในการบันทึก';
      console.log('Error Response Data:', error?.response?.data);
      Swal.fire('บันทึกไม่สำเร็จ!', errorMsg, 'error');
      console.error('Full Error:', error);
    }
  }

  const fetchData = useCallback
    (
      async ({
        page = 1,
        pageSize = 10,
        sortColumn = 'create_date',
        sortDirection = 'desc',
        ...extraFilters
      }: {
        page: number;
        pageSize?: number;
        sortColumn?: string | null;
        sortDirection?: 'asc' | 'desc';
        [key: string]: any;
      }) => {
        setLoading(true);
        const filters: any = {
          page: page,
          pageSize: pageSize || 10,
          sortColumn: sortColumn || 'create_date',
          sortDirection: sortDirection || 'desc',
        }
        try {
          const merged = { ...filters, ...extraFilters };
          if (sortColumn === 'date') {
            sortColumn = 'create_date'
          }
          const query = new URLSearchParams({
            page: page.toString(),
            perPage: pageSize.toString(),
            order: sortColumn || '',
            sort: sortDirection,
            ...(merged.ticket_no_assign && { ticket_no_assign: merged.ticket_no_assign }),
            ...(merged.include_list && { include_list: merged.include_list }),

          });

          const response = await callApi<{
            data: any[];
            total: number;
          }>(
            `${API_BASE_URL}/v1/material/list?${query.toString()}`,
          );
          const enrichedData = response.data.map((item, idx) => {
            let equ = '';
            if (item?.Equipments) {
              let equList = item.Equipments
              equ = `${equList?.xVehicleID_c} |<br/>${equList?.Description} <br /><a href="#"><span style="color:#0000FF">${item?.ticket_no_assign}</span></a>`
            }
            let status = '';
            // status_id ของคำขอเบิกอะไหล่ เป็นรหัสสถานะจากฝั่ง SAP (ไม่ใช่ตัวเลข 1-4)
            // ยกเว้น '4' ที่ระบบนี้เซ็ตเองตอนกดยกเลิก (updateStatusCancel)
            const statusIdRaw = String(item?.status_id ?? '').trim();
            status = MATERIAL_STATUS_LABELS[statusIdRaw] ?? statusIdRaw;
            return {
              ...item,
              id: (page - 1) * (pageSize || 10) + idx + 1,
              request_no: item.serviceReqMaterial_no,
              equ: equ,
              // treasury: item.ObjectiveDesc,
              for: item.ObjectiveDesc,
              name: item.create_by_name,
              date: item.create_date,
              status: status,
            }
          })
          setDataMaterial(enrichedData);
          setTotalCountMaterial(response.total);
        } catch (error) {
          console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
        } finally {
          setLoading(false);
        }
      }, []
    );

  const handlerCancel = async (id: string) => {
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการยกเลิกคำขอเบิกอะไหล่นี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ใช่, ยกเลิก!',
    }).then(async (result) => {
      if (result.isConfirmed) {
        const response = await callApi(`${API_BASE_URL}/v1/material/update-status-cancel/${id}`, 'PUT', {
          status_id: 4,
        })
        if (response) {
          fetchData(filterDefault)
        }
      }
    })
  }

  const handlerCancelWithReason = async (serviceReqMaterial_id: string, viewData: any) => {

    const { request_no } = viewData
    const { value: cancelReason, isConfirmed } = await Swal.fire({
      title: 'ยกเลิกรายการเบิก',
      html: `<p class="text-sm text-gray-500 mb-3">เลขที่คำขอ: <strong>${request_no}</strong></p>`,
      input: 'textarea',
      inputLabel: 'เหตุผลที่ยกเลิก',
      inputPlaceholder: 'กรุณาระบุเหตุผลที่ยกเลิก...',
      inputAttributes: { rows: '3' },
      inputValidator: (value) => {
        if (!value || value.trim() === '') {
          return 'กรุณาระบุเหตุผลที่ยกเลิก'
        }
      },
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'ยืนยันยกเลิก',
      cancelButtonText: 'ปิด',
    })

    if (isConfirmed && cancelReason) {
      const response = await callApi(`${API_BASE_URL}/v1/material/update-status-cancel/${serviceReqMaterial_id}`, 'PUT', {
        status_id: "C0",
        cancel_reason: cancelReason.trim(),
      })
      if (response) {
        Swal.fire('ยกเลิกสำเร็จ!', 'ยกเลิกคำขอเบิกอะไหล่เรียบร้อยแล้ว', 'success')
        fetchData(filterDefault)
      }
    }
  }

  const CardMaterial = (item: any) => {

    const viewData = item.data
    // console.log(viewData.status_id, (viewData.status_id.trim() == "W1"))

    // Tooltip เหตุผลที่ยกเลิก: เปิดได้ทั้ง hover (ชั่วคราว) และคลิก (ค้างไว้จนกว่าจะคลิกที่อื่น)
    const [isCancelReasonHovered, setIsCancelReasonHovered] = useState(false);
    const [isCancelReasonPinned, setIsCancelReasonPinned] = useState(false);
    const cancelReasonRef = useRef<HTMLDivElement | null>(null);
    const isCancelReasonTooltipVisible = isCancelReasonHovered || isCancelReasonPinned;

    useEffect(() => {
      if (!isCancelReasonPinned) return;
      const handleClickOutside = (e: MouseEvent) => {
        if (cancelReasonRef.current && !cancelReasonRef.current.contains(e.target as Node)) {
          setIsCancelReasonPinned(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isCancelReasonPinned]);
    // สร้างข้อมูลใหม่ที่มี order, unique id และคำนวณ "รวม" (ราคา/หน่วย x จำนวน) ต่อรายการ
    const materialListWithOrder = viewData.MaterialList?.map((item: any, index: number) => {
      const unitCost = Number(item.cost) || 0;
      const qty = Number(item.Qty) || 0;
      return {
        ...item,
        order: index + 1,
        uniqueId: `${viewData.serviceReqMaterial_id}-${index}`,
        cost: unitCost,
        total: unitCost * qty,
      };
    }) || []
    return (

      <div style={{
        width: '100%',
        borderRadius: '8px',
        backgroundColor: 'white',
        padding: '20px 32px',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
      }}>
        <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            รายละเอียดคำขอเบิกอะไหล่ [เลขที่แจ้งซ่อม : {viewData?.ticket_no_assign}]
          </h2>
          <div className="flex items-center gap-2">
            {viewData?.cancel_reason ? (
              <div
                ref={cancelReasonRef}
                className="relative inline-flex"
                onMouseEnter={() => setIsCancelReasonHovered(true)}
                onMouseLeave={() => setIsCancelReasonHovered(false)}
              >
                <span
                  className="inline-flex cursor-pointer"
                  onClick={() => setIsCancelReasonPinned(true)}
                >
                  <StatusServiceBadge
                    status={viewData.status as string}
                    showIcon={false}
                    textSizeClassName="text-sm"
                  />
                </span>
                {isCancelReasonTooltipVisible && (
                  <div
                    className="absolute right-0 top-full z-50 mt-2 rounded-lg bg-gray-800/95 px-4 py-3 shadow-xl"
                    style={{ width: 'max-content', minWidth: 200, maxWidth: 320 }}
                  >
                    <div className="mb-1.5 whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-gray-300">
                      เหตุผลที่ยกเลิก
                    </div>
                    <div className="text-sm leading-relaxed text-white break-words whitespace-pre-wrap">
                      {viewData.cancel_reason}
                    </div>
                    <div className="absolute -top-1 right-4 h-2 w-2 rotate-45 bg-gray-800/95" />
                  </div>
                )}
              </div>
            ) : (
              <StatusServiceBadge
                status={viewData.status as string}
                showIcon={false}
                textSizeClassName="text-sm"
              />
            )}
            {/* ปุ่มยกเลิก
                - PTG/ในเครือ: แสดงเฉพาะสถานะ W1 (บันทึกพร้อมขออนุมัติ) เหมือนเดิม
                - นอกเครือ: รายการถูกบันทึกเป็น M (เสร็จสมบูรณ์) ทันที จึงให้ยกเลิกได้ตราบใดที่ยังไม่ถูกยกเลิก */}
            {viewData?.status_id && (
              isPTGUser
                ? viewData.status_id.trim() === "W1"
                : !["C0", "C"].includes(viewData.status_id.trim())
            ) && (
                <button
                  onClick={() => handlerCancelWithReason(viewData.serviceReqMaterial_id, viewData)}
                  type="button"
                  title="ยกเลิกรายการเบิก"
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 border border-red-300 bg-red-50 hover:bg-red-100 hover:border-red-400 transition-colors"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                  ยกเลิก
                </button>
              )}
            {/* ปุ่มตรวจสอบสถานะเบิก — ดึงสถานะจากระบบคลัง SAP จึงแสดงเฉพาะ user ในเครือ PTG */}
            {isPTGUser && (
              <button
                onClick={async () => {
                  const docId = viewData?.docID || viewData?.request_no || 'PTG2608-00015';
                  try {
                    const response = await callApi<any>(
                      `${API_BASE_URL}/v1/material/get-status-material-requisition?doc_id=${docId}`,
                      'GET'
                    );



                    // หาค่าสถานะจาก response (รองรับหลายรูปแบบกรณีโครงสร้างข้อมูลต่างกัน)
                    const rawStatus = response?.data?.data?.StatusCode ?? response?.data?.StatusCode ?? response?.StatusCode ?? '';
                    const mappedStatus = MATERIAL_STATUS_LABELS[String(rawStatus).trim()] || String(rawStatus);

                    Swal.fire({
                      title: 'ข้อมูลสถานะล่าสุด',
                      html: `
                      <div class="text-lg font-semibold text-blue-600 mb-4">สถานะ: ${mappedStatus || '-'}</div>
                      <!-- <pre class="text-left text-xs bg-gray-100 p-2 rounded overflow-auto max-h-60">${JSON.stringify(response, null, 2)}</pre> -->
                    `,
                      icon: 'info',
                    });
                  } catch (error) {
                    console.error('Error fetching status:', error);
                    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถดึงข้อมูลสถานะได้', 'error');
                  }
                }}
                type="button"
                title="เช็คสถานะล่าสุด"
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                ตรวจสอบสถานะเบิก
              </button>
            )}
          </div>
        </div>

        <div className='flex flex-row gap-4 mt-4'>
          <div className="flex flex-col gap-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              เลขที่ขอเบิก : {viewData?.docID || "-"}
            </label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Equipment :
              {viewData?.Equipments?.xVehicleID_c} | {viewData?.Equipments?.Description} <a href="#"><span style={{ color: '#0000FF' }}></span></a>
            </label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">เหตุผลการเบิก : {viewData?.ReasonCode ? `[${viewData?.ReasonCode}]` : ''} {viewData.xFullName_c}</label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">วัตถุประสงค์การใช้ : {viewData.ObjectiveDesc}</label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">ผู้บันทึก : {viewData.create_by_name}</label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">วันที่บันทึก : {viewData.create_date}</label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{viewData.cancel_reason ? `เหตุผลที่ยกเลิก : ${viewData.cancel_reason}` : ''}</label>

          </div>
          <div className="flex flex-row gap-4">
            <div className="md:col-span-2">

            </div>
          </div>
        </div>

        <div className="mt-6">
          <DataTable
            className="w-full text-sm"
            id="material-list-table"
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
                      <div key={`${row.PartNum}-${row.order}`}>
                        <div>{row.PartNum}</div>
                        <div className="text-gray-500">{row.PartDescription}</div>
                      </div>
                    );
                  }
                  return (
                    <div key={`${row.PartNum}-${row.order}`}>
                      <div>{row.PartNum}</div>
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
                renderCell: (value, row) =>
                  row.units ? value == row.IUM ? `${value}` : `${value}/${row.IUM}` : value,
              },
              {
                id: 'cost',
                label: 'ราคา/หน่วย',
                align: 'right',
                sortable: true,
                // renderCell: (value) => Number(value || 0).toLocaleString(),
                renderCell: (value) => Number(value || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })

              },
              {
                id: 'total',
                label: 'รวม',
                align: 'right',
                sortable: true,
                // renderCell: (value) => Number(value || 0).toLocaleString(),
                renderCell: (value) => Number(value || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                }),
                renderSummary: (value) => Number(value || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })
              },
            ]}
            data={materialListWithOrder}
            hasPagination={false}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
            showSummary={true}
            summaryFields="total"
            summaryLabelAll="รวม"
            summaryLabelColumnId="cost"
            emphasizeSummaryDivider={true}
          />
        </div>
      </div>
    )
  }



  // บล็อค "รายการสินค้า" — ใช้ร่วมกันทั้ง PTG และ non-PTG ต่างกันแค่ตำแหน่งที่วาง
  // PTG: อยู่ใต้ วัตถุประสงค์การใช้ (ตำแหน่งเดิม) | non-PTG: ขึ้นไปอยู่บน เหตุผลการเบิก (แทนที่แถวคลัง)
  const renderProductSelectBlock = (position: 'top' | 'bottom') => {
    // pos_memberCode มาจาก companyDetail (ยิง API สดทุกครั้ง) ไม่ใช่ user เดิมที่อาจค้างจาก localStorage
    const isNew = !isPTGUser || !!posMemberCode;
    const shouldRender = (position === 'top' && isNew) || (position === 'bottom' && !isNew);

    if (!shouldRender) return null;

    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
        <div className="">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            รายการสินค้า <span className="text-error-500">*</span>
          </label>
          <Select2
            options={projectOptions}
            value={selectedProject}
            // PTG ต้องเลือกบริษัท/คลังก่อน ส่วน non-PTG เลือกได้เลย (ดึงจาก /v1/service-parts/list)
            disabled={isPTGUser && (!companyCode || !selectedWarehouseCode || !selectedWarehouseBinCode)}
            onChange={(value) => {
              let detail = projectOptions.find((item: any) => item.value === value)

              if (detail) {
                // แปลงข้อมูลให้อยู่ในรูปเดียวกัน ไม่ว่าจะมาจากคลัง SAP หรือตารางอะไหล่ในระบบ
                // service-parts: part_SKU / part_name / part_unit / part_price และไม่มียอดคงเหลือ
                const raw = detail.detail || {};
                const PartNum = isPTGUser ? raw.PartNum : String(raw.part_SKU ?? '');
                const PartDescription = isPTGUser ? raw.PartDescription : String(raw.part_name ?? '');
                const IUM = isPTGUser ? raw.IUM : String(raw.part_unit ?? '');
                const UOMDesc = isPTGUser ? raw.UOMDesc : String(raw.part_unit ?? '');
                const UnitCost = isPTGUser ? raw.UnitCost : (raw.part_price ?? 0);
                // non-PTG ไม่มีข้อมูลสต็อก จึงไม่จำกัดจำนวนที่เบิก (คอลัมน์คงเหลือจะแสดง '-')
                const remaining = isPTGUser ? raw.OnHandQty : null;

                // ตรวจสอบว่ารายการนี้ถูกเลือกไปแล้วหรือไม่
                const isAlreadySelected = dataSpareParts.some(item =>
                  String(item.PartNum ?? '') === String(PartNum)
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

                setDataSpareParts([...dataSpareParts, {
                  id: dataSpareParts.length + 1,
                  PartNum: PartNum,
                  PartDescription: PartDescription,
                  name: `${PartNum}<br/>${PartDescription}`,
                  quantity: '1',
                  treasury: isPTGUser ? `${IUM}/${UOMDesc}` : `${IUM}`,
                  IUM: IUM,
                  remaining: remaining,
                  UnitCost: UnitCost,
                  UOMDesc: UOMDesc,
                }])
              }
            }}
            placeholder="ค้นหา"
            className="flex-1"
            isSearchable={true}
            onInputChange={!isPTGUser ? (value) => handleGetServiceParts(value) : undefined}
          />
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="p-4">
        <PageBreadCrumb
          pageTitle={`บันทึกเบิกอะไหล่ ${id}`}
          pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'งานที่ได้รับมอบหมาย', 'บันทึกเบิกอะไหล่']}
          paths={['', '/assign-work', '']}
        />

        <div className="rounded-lg bg-white p-8 shadow dark:bg-gray-800 text-sm">
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">เลขที่แจ้งซ่อม : </label>
                  <span className="text-sm text-gray-700">{repairDetail?.ticket_no_assign || '-'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">ผู้ขอรับบริการ : </label>
                  <span className="text-sm text-gray-700">{repairDetail?.create_by_name || '-'}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">วันที่แจ้ง : </label>
                  <span className="text-sm text-gray-700">{repairDetail?.create_date || '-'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">วันที่เข้ารับบริการ : </label>
                  <span className="text-sm text-gray-700">
                    {repairDetail?.serviceReq_date ?
                      repairDetail.serviceReq_date.split(' ')[0] :
                      '-'
                    }
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="mb-1">
                  <div className="mb-1">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      ชื่ออุปกรณ์
                    </label>
                    {rennderEquipmentList()}
                  </div>
                </div>
              </div>

              {/* บริษัท/คลังหลัก/คลังย่อย ใช้เฉพาะ user ในเครือ PTG (ที่มีคลังใน SAP) */}
              {isPTGUser && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="">
                    <label className="mb-1 block text-sm font-medium">
                      เลือกบริษัท <span className="text-error-500">*</span>
                    </label>
                    <Select2Api
                      value={selectedCompanyId}
                      onChange={(value) => {
                        if (value === selectedCompanyId) return;
                        setSelectedCompanyId(value)
                        setCompanyCode('')
                        setSelectedWarehouseCode('')
                        setWarehouseOptions([])
                        setSelectedWarehouseBinCode('')
                        setWarehouseBinOptions([])
                      }}
                      placeholder="เลือกบริษัท"
                      className="flex-1"
                      fetchOptions={fetchCompaniesData}
                      isSearchable={true}
                      // ล็อกไว้ไม่ให้เปลี่ยนบริษัท/คลัง ถ้ามีการเลือกรายการสินค้าไว้แล้ว
                      // (ป้องกันข้อมูล คลัง/บริษัท กับรายการสินค้าที่เลือกไว้ไม่ตรงกัน)
                      disabled={dataSpareParts.length > 0}
                    />
                  </div>
                  <div className="">
                    <label className="mb-1 block text-sm font-medium">
                      คลังหลัก <span className="text-error-500">*</span>
                    </label>
                    <Select2
                      options={warehouseOptions}
                      value={selectedWarehouseCode}
                      onChange={(value) => setSelectedWarehouseCode(value)}
                      placeholder="เลือกคลังหลัก"
                      className="flex-1"
                      isSearchable={true}
                      disabled={!companyCode || dataSpareParts.length > 0}
                    />
                  </div>
                  <div className="">
                    <label className="mb-1 block text-sm font-medium">
                      คลังย่อย <span className="text-error-500">*</span>
                    </label>
                    <Select2
                      options={warehouseBinOptions}
                      value={selectedWarehouseBinCode}
                      onChange={(value) => setSelectedWarehouseBinCode(value)}
                      placeholder="เลือกคลังย่อย"
                      className="flex-1"
                      isSearchable={true}
                      disabled={!selectedWarehouseCode || dataSpareParts.length > 0}
                    />
                  </div>
                </div>
              )}

              {/* non-PTG: รายการสินค้าขึ้นมาอยู่ตำแหน่งเดียวกับที่แถวคลังเคยอยู่ (เหนือ เหตุผลการเบิก) */}
              {isPosMaterial
                ? <PosComponent
                  ref={posRef}
                  companyDetail={companyDetail}
                  posMemberCode={posMemberCode}
                />
                : renderProductSelectBlock('top')
              }

              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="">
                  <label className="mb-1 block text-sm font-medium">
                    เหตุผลการเบิก <span className="text-error-500">*</span>
                  </label>
                  {isPTGUser ? (
                    <Select2
                      options={reasonCodeOptions}
                      value={selectedReasonCode}
                      onChange={(value) => {
                        setSelectedReasonCode(value)
                        // เก็บเฉพาะคำอธิบาย (ไม่รวมรหัส ReasonCode) ไว้ส่งเป็น PersonName เหมือนเดิม
                        // ส่วนใน dropdown จะโชว์ "รหัส - คำอธิบาย" ผ่าน label
                        setSelectedReasonCodeName(reasonCodeOptions.find((item: any) => item.value === value)?.description || '')
                      }}
                      placeholder="ค้นหา"
                      className="flex-1"
                      isSearchable={true}
                      onInputChange={(value) => {
                        setReasonCodeSearch(value);
                        handleGetByQuery(value);
                      }}
                    />
                  ) : (
                    // non-PTG ไม่มีรหัสเหตุผลการเบิกของ SAP ให้เลือก จึงพิมพ์เป็นข้อความอิสระ
                    // ข้อความที่พิมพ์จะถูกส่งไปเป็น PersonName (ช่องเดียวกับคำอธิบายเหตุผลของฝั่ง PTG) และไม่ส่ง ReasonCode
                    <textarea
                      value={selectedReasonCodeName}
                      onChange={(e) => setSelectedReasonCodeName(e.target.value)}
                      placeholder="ระบุเหตุผลการเบิก"
                      rows={3}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white text-black focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                <div className="">
                  <label className="mb-1 block text-sm font-medium">
                    วัตถุประสงค์การใช้ <span className="text-error-500">*</span>
                  </label>
                  <textarea
                    value={objectiveDesc}
                    onChange={(e) => setObjectiveDesc(e.target.value)}
                    placeholder="ระบุวัตถุประสงค์การใช้"
                    rows={3}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white text-black focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
              </div>

              {/* เพิ่มลงรายการ — แสดงเพียงตอน isPosMaterial (ผู้ใช้ POS) */}
              {isPosMaterial && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      // ตรวจสอบเหตุผลการเบิก
                      if (isPTGUser && !selectedReasonCode) {
                        Swal.fire({
                          title: 'กรุณาเลือกเหตุผลการเบิก',
                          text: 'กรุณาเลือกเหตุผลการเบิกก่อน',
                          icon: 'warning',
                          confirmButtonText: 'ตกลง',
                        });
                        return;
                      }
                      if (!isPTGUser && !selectedReasonCodeName.trim()) {
                        Swal.fire({
                          title: 'กรุณาระบุเหตุผลการเบิก',
                          text: 'กรุณาระบุเหตุผลการเบิกก่อน',
                          icon: 'warning',
                          confirmButtonText: 'ตกลง',
                        });
                        return;
                      }
                      if (!objectiveDesc.trim()) {
                        Swal.fire({
                          title: 'กรุณาระบุวัตถุประสงค์การใช้',
                          text: 'กรุณาระบุวัตถุประสงค์การใช้ก่อน',
                          icon: 'warning',
                          confirmButtonText: 'ตกลง',
                        });
                        return;
                      }
                      // ตรวจสอบการเลือกสินค้าใน PosComponent
                      const sel = posRef.current?.getSelection();
                      if (!sel?.isReady) {
                        Swal.fire({
                          title: 'กรุณาเลือกสินค้า',
                          text: 'กรุณาเลือกหมวดหมู่/สินค้า(และ SKU ถ้ามี)ก่อนเพิ่ม',
                          icon: 'warning',
                          confirmButtonText: 'ตกลง',
                        });
                        return;
                      }
                      const item = sel.item;
                      const isAlreadySelected = dataSpareParts.some(
                        (s) => String(s.PartNum ?? '') === String(item.PartNum)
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
                      setDataSpareParts((prev) => [...prev, { ...item, id: prev.length + 1, pos_data: sel.pos_data }]);
                      posRef.current?.reset();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    เพิ่มลงรายการ
                  </button>
                </div>
              )}

              {/* PTG: รายการสินค้าอยู่ตำแหน่งเดิม (ใต้ วัตถุประสงค์การใช้) */}
              {renderProductSelectBlock('bottom')}

              <p className="text-sm font-medium text-error-500">
                หมายเหตุ : กรณีต้องการเบิกสินค้ามากกว่า 1 รายการ สามารถค้นและเพิ่มรายการได้มากกว่า 1
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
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
                      renderCell: (_, row) => {
                        // มีข้อมูลสต็อกเฉพาะสินค้าจากคลัง SAP — ถ้าไม่มี (non-PTG) จะไม่จำกัดจำนวน
                        const hasStockLimit = row.remaining !== null && row.remaining !== undefined && row.remaining !== '';
                        return (
                          <input
                            type="number"
                            min="0"
                            max={hasStockLimit ? String(row.remaining) : undefined}
                            value={String(row.quantity || '')}
                            onChange={(e) => {
                              const value = parseInt(e.target.value) || 0;
                              if (!hasStockLimit) {
                                handleChangeEqu(String(row.id), String(Math.max(0, value)));
                                return;
                              }
                              const maxValue = parseInt(String(row.remaining)) || 0;
                              const finalValue = Math.min(value, maxValue);
                              handleChangeEqu(String(row.id), finalValue.toString());
                            }}
                            className="w-20 px-2 py-1 border border-gray-300 rounded bg-white text-black"
                          />
                        );
                      },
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
                      renderCell: (value) => (
                        <div>{value === null || value === undefined || value === '' ? '-' : String(value)}</div>
                      ),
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
                  stateSave={true}
                  stateDuration={0}
                />
              </div>

              <div className="flex justify-end space-x-4 border-t pt-6">
                <button
                  type="submit"
                  className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
                >
                  {`บันทึก`}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
                >
                  เคลียร์ข้อมูล
                </button>

                <button
                  type="button"
                  onClick={handleBack}
                  className="flex items-center rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                >
                  ย้อนกลับ
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                {dataMaterial && [...dataMaterial]
                  .sort((a: any, b: any) => {
                    const aCancel = a.status_id?.trim() === 'C' ? 1 : 0;
                    const bCancel = b.status_id?.trim() === 'C' ? 1 : 0;
                    return aCancel - bCancel;
                  })
                  .map((item: any, index: number) => (
                    <CardMaterial key={index} data={item} />
                  ))}
              </div>

            </div>
          </form>
        </div>
      </div>
    </>
  )
}

