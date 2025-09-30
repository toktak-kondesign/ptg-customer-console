'use client';
import { useState, useCallback } from 'react';
import { usePermissions } from '@/context/PermissionContext';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import callApi, { API_BASE_URL } from '@/services/api';

interface EmPosition {
  id: string;
  originalId?: string;
  positionCode: string;
  positionName: string;
}

export interface ResponseData {
  data: EmPosition[];
  total: number;
  perPage: number;
  page: string;
}

interface ModalData {
  id?: string;
  positionCode: string;
  positionName: string;
}

export default function EmPositionPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [positions, setPositions] = useState<EmPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<ModalData>({
    positionCode: '',
    positionName: '',
  });
  const [isEditing, setIsEditing] = useState(false);

  const [search, setSearch] = useState({
    search: '',
  });

  const fetchData = useCallback(
    async ({
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: sortColumn || '',
          sort: sortDirection,
          ...search,
        });

        const response = await callApi<ResponseData>(
          `${API_BASE_URL}/v1/emPosition/list?${query.toString()}`,
        );
        const enrichedData = response.data.map((position, index) => ({
          ...position,
          originalId: position.id, // เก็บ id จริงจากฐานข้อมูล
          id: ((page - 1) * pageSize + index + 1).toString(), // id สำหรับแสดงลำดับ
        }));
        setPositions(enrichedData);
        setTotalCount(response.total);
      } catch (error) {
        console.error('Error fetching positions:', error);
      } finally {
        setLoading(false);
      }
    },
    [search],
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setRefetchTrigger((prev) => prev + 1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch({
      search: e.target.value,
    });
  };

  const handleClearSearch = () => {
    setSearch({
      search: '',
    });
    setRefetchTrigger((prev) => prev + 1);
  };

  const handleOpenModal = (position?: EmPosition) => {
    if (position) {
      setModalData({
        id: position.originalId || position.id,
        positionCode: position.positionCode,
        positionName: position.positionName,
      });
      setIsEditing(true);
    } else {
      setModalData({
        positionCode: '',
        positionName: '',
      });
      setIsEditing(false);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalData({
      positionCode: '',
      positionName: '',
    });
    setIsEditing(false);
  };

  const handleSavePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await callApi(`${API_BASE_URL}/v1/emPosition/update/${modalData.id}`, 'POST', modalData);
      } else {
        await callApi(`${API_BASE_URL}/v1/emPosition/insert`, 'POST', modalData);
      }
      handleCloseModal();
      setRefetchTrigger((prev) => prev + 1);
    } catch (error) {
      console.error('Error saving position:', error);
    }
  };

  const handleDeletePosition = async (id: string) => {
    if (confirm('คุณต้องการลบข้อมูลนี้หรือไม่?')) {
      try {
        await callApi(`${API_BASE_URL}/v1/emPosition/delete/${id}`, 'DELETE');
        setRefetchTrigger((prev) => prev + 1);
      } catch (error) {
        console.error('Error deleting position:', error);
      }
    }
  };

  return (
    <div className="p-2">
      <PageBreadCrumb
        pageTitle="ตำแหน่งพนักงาน"
        pageName={['จัดการผู้ใช้งาน', 'ตำแหน่งพนักงาน']}
        paths={['', '/emPosition']}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
          <form onSubmit={handleSearch}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div className="md:col-span-3">
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="search"
                >
                  ค้นหา
                </label>
                <input
                  id="search"
                  name="search"
                  className="w-full p-2 border rounded-md bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={search.search}
                  placeholder="รหัสตำแหน่ง หรือ ชื่อตำแหน่ง"
                  onChange={handleSearchChange}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button size="sm" className="primary-root" type="submit">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="size-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                    />
                  </svg>
                  ค้นหา
                </Button>
                <Button
                  size="sm"
                  type="button"
                  className="bg-orange-500 text-white hover:bg-orange-600"
                  onClick={handleClearSearch}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                  <span className="text-sm whitespace-nowrap">ล้างค่า</span>
                </Button>
              </div>
            </div>
          </form>
        </div>

        <div className="mt-3">
          <div className="flex justify-end mb-3">
            {add_p === 1 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-4"
                onClick={() => handleOpenModal()}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="size-6"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                เพิ่มข้อมูล
              </Button>
            )}
          </div>
          <DataTable
            key={refetchTrigger}
            className="text-sm"
            id="positions-table"
            columns={[
              {
                id: 'id',
                label: 'ลำดับ',
                align: 'center',
                sortable: true,
                sortField: 'id',
              },
              {
                id: 'positionCode',
                label: 'รหัสตำแหน่ง',
                align: 'left',
                nowrap: true,
                sortable: true,
                sortField: 'positionCode',
              },
              {
                id: 'positionName',
                label: 'ชื่อตำแหน่ง',
                align: 'left',
                nowrap: true,
                sortable: true,
                sortField: 'positionName',
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_: unknown, row: RowData) => {
                  const position = row as EmPosition;
                  return (
                    <TableActions
                      id={row.id}
                      editHref={update_p ? undefined : undefined}
                      onEdit={update_p ? () => handleOpenModal(position) : undefined}
                      onDelete={
                        delete_p
                          ? () => handleDeletePosition(position.originalId || position.id)
                          : undefined
                      }
                    />
                  );
                },
              },
            ]}
            data={positions}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/20  flex items-center justify-center z-9999">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold dark:text-white">
                {isEditing ? 'แก้ไขตำแหน่ง' : 'เพิ่มตำแหน่งใหม่'}
              </h2>
              <button
                onClick={handleCloseModal}
                title="ปิด"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSavePosition}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    รหัสตำแหน่ง
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded-md bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    value={modalData.positionCode}
                    onChange={(e) =>
                      setModalData((prev) => ({ ...prev, positionCode: e.target.value }))
                    }
                    placeholder="กรุณาระบุรหัสตำแหน่ง"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ชื่อตำแหน่ง
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded-md bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    value={modalData.positionName}
                    onChange={(e) =>
                      setModalData((prev) => ({ ...prev, positionName: e.target.value }))
                    }
                    placeholder="กรุณาระบุชื่อตำแหน่ง"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end mt-6">
                <Button type="button" variant="outline" onClick={handleCloseModal}>
                  ยกเลิก
                </Button>
                <Button type="submit" className="primary-root">
                  {isEditing ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูล'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
