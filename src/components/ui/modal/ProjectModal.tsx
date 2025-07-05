import React, { useState } from 'react';
import Select from '@/components/form/Select';
interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (projectData: { name: string; code: string }) => void;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, onClose, onSave }) => {
  const [projectName, setProjectName] = useState('');
  const [projectCode, setProjectCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: projectName,
      code: projectCode,
    });
    setProjectName('');
    setProjectCode('');
    onClose();
  };

  // Handle form changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  // Form state
  const [formData, setFormData] = useState({
    projectName: '',
    projectID: '',
    address: '',
    province: '',
    district: '',
    subdistrict: '',
    zipCoode: '',
    status: 'active',
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-gray-800/50 backdrop-blur-[3px]">
      <div className="w-full max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800 gap-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">เพิ่มโครงการใหม่</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              ></path>
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="flex items-center gap-4 mb-2">
            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
              รหัสโครงการ :<span className="text-red-500"> *</span>
            </label>
            <div className="w-10/12 md:w-10/12">
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                id="projectID"
                name="projectID"
                value={formData.projectID}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="flex items-center gap-4 mb-2">
            <label htmlFor="name" className="w-2/12 md:w-2/12 text-sm font-medium">
              ชื่อโครงการ :<span className="text-red-500"> *</span>
            </label>
            <div className="w-10/12 md:w-10/12">
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                id="projectName"
                name="projectName"
                value={formData.projectName}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="flex items-center gap-4 mb-2">
            <label htmlFor="address" className="w-2/12 md:w-2/12 text-sm font-medium">
              ที่อยู่ :<span className="text-red-500"> *</span>
            </label>
            <div className="w-10/12 md:w-10/12">
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="flex items-center gap-7 mb-2">
            <label htmlFor="province" className="w-2/12 md:w-2/12 text-sm font-medium">
              จังหวัด :<span className="text-red-500"> *</span>
            </label>
            <div className="w-4/12 md:w-4/12">
              <Select
                placeholder="เลือกจังหวัด"
                options={[{ value: '0', label: 'กรุงเทพมหานคร' }]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                onChange={(value) =>
                  setFormData((prevData) => ({
                    ...prevData,
                    province: value,
                  }))
                }
              />
            </div>

            <label htmlFor="district" className="w-2/12 md:w-2/12 text-sm font-medium text-right">
              อำเภอ :<span className="text-red-500"> *</span>
            </label>
            <div className="w-4/12 md:w-4/12">
              <Select
                placeholder="เลือกอำเภอ"
                options={[{ value: '0', label: 'บางนา' }]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                onChange={(value) =>
                  setFormData((prevData) => ({
                    ...prevData,
                    district: value,
                  }))
                }
              />
            </div>
          </div>
          <div className="flex items-center gap-7 mb-2">
            <label htmlFor="subdistrict" className="w-2/12 md:w-2/12 text-sm font-medium">
              ตำบล :<span className="text-red-500"> *</span>
            </label>
            <div className="w-4/12 md:w-4/12">
              <Select
                placeholder="เลือกตำบล"
                options={[{ value: '0', label: 'บางนาเหนือ' }]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                onChange={(value) =>
                  setFormData((prevData) => ({
                    ...prevData,
                    subdistrict: value,
                  }))
                }
                defaultValue={formData.subdistrict}
              />
            </div>
            <label
              htmlFor="subdistrict"
              className="w-2/12 md:w-2/12 text-sm font-medium text-right"
            >
              รหัสไปรษณีย์ :<span className="text-red-500"> *</span>
            </label>
            <div className="w-4/12 md:w-4/12">
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                id="zipCoode"
                name="zipCoode"
                value={formData.zipCoode}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4 mb-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectModal;
