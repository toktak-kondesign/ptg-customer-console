'use client';
import * as React from "react";
import { useState, useRef, useEffect } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { useParams, useRouter } from "next/navigation";
import { decryptId } from "@/utils/idEncryption";

// Mock data for demo purposes
const MOCK_USER_DATA = {
    id: '1',
    thaiTitle: 'นาย',
    thaiName: 'คุปติกร ดำเนิน',
    engTitle: 'Mr',
    engName: 'Kuptikon Damnoen',
    email: 'kuptikon@example.com',
    phone: '0812345678',
    department: 'IT',
    position: 'Developer',
    userGroup: 'Admin',
    status: 'active',
    profileImage: null // would be a URL in a real application
};

export default function UserFormPage() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string || 'new';
    const isEditMode = id !== 'new';

    // Form states
    const [thaiTitle, setThaiTitle] = useState<string>('');
    const [thaiName, setThaiName] = useState<string>('');
    const [engTitle, setEngTitle] = useState<string>('');
    const [engName, setEngName] = useState<string>('');
    const [email, setEmail] = useState<string>('');
    const [phone, setPhone] = useState<string>('');
    const [department, setDepartment] = useState<string>('');
    const [position, setPosition] = useState<string>('');
    const [userGroup, setUserGroup] = useState<string>('');
    const [bureau, setBureau] = useState<string>('');
    const [group, setGroup] = useState<string>('');
    const [emailVerification, setEmailVerification] = useState<boolean>(true);
    const [status, setStatus] = useState<string>('active');
    const [username, setUsername] = useState<string>('');
    const [password, setPassword] = useState<string>('');

    // State for image upload preview
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Handle form submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Create user data object
        const userData = {
            id: isEditMode ? id : undefined,
            thaiTitle,
            thaiName,
            engTitle,
            engName,
            email,
            phone,
            department,
            position,
            userGroup,
            bureau,
            group,
            emailVerification,
            status,
            profileImage: imagePreview,
        };

        console.log('Form submitted with data:', userData);

        // In a real application, you would send this data to your API
        // For demo purposes, just log and navigate back
        alert(isEditMode ? 'ข้อมูลถูกบันทึกการแก้ไขเรียบร้อย' : 'ข้อมูลถูกบันทึกเรียบร้อย');
        router.push('/users');
    };

    // Load user data if in edit mode
    useEffect(() => {
        if (isEditMode && id !== 'new') {
            // In a real application, you would fetch data from API
            // For demo, using mock data
            try {
                // Attempt to decrypt ID if it's encrypted
                const actualId = id.includes('-') ? decryptId(id) : id;

                // Simulate API call with mock data
                // In production, this would be an actual API call
                console.log(`Loading user data for ID: ${actualId}`);

                // Simulating data load
                setTimeout(() => {
                    setThaiTitle(MOCK_USER_DATA.thaiTitle);
                    setThaiName(MOCK_USER_DATA.thaiName);
                    setEngTitle(MOCK_USER_DATA.engTitle);
                    setEngName(MOCK_USER_DATA.engName);
                    setEmail(MOCK_USER_DATA.email);
                    setPhone(MOCK_USER_DATA.phone);
                    setDepartment(MOCK_USER_DATA.department);
                    setPosition(MOCK_USER_DATA.position);
                    setUserGroup(MOCK_USER_DATA.userGroup);
                    setStatus(MOCK_USER_DATA.status);

                    // If user has profile image
                    if (MOCK_USER_DATA.profileImage) {
                        setImagePreview(MOCK_USER_DATA.profileImage);
                    }
                }, 300);
            } catch (error) {
                console.error('Error loading user data:', error);
                router.push('/users');
            }
        }
    }, [isEditMode, id, router]);

    // Handle image file change
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="รายชื่อผู้เข้าใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "รายชื่อผู้เข้าใช้งาน",
                    isEditMode ? "แก้ไขผู้เข้าใช้งาน" : "เพิ่มผู้เข้าใช้งาน"
                ]}
                paths={[
                    '',
                    '/users'
                ]}
            />

            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm">
                <form className="space-y-4" onSubmit={handleSubmit}>
                    <div className="flex items-start space-x-4">
                        <label className="w-1/4 text-gray-700 pt-2">รูปภาพ :</label>
                        <div className="flex flex-col items-center space-y-3">
                            <div className="relative w-32 h-32 border-2 border-dashed border-gray-300 rounded-md flex items-center justify-center overflow-hidden bg-gray-50">
                                {imagePreview ? (
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="text-gray-400 flex flex-col items-center justify-center text-sm">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        <span>อัพโหลดรูป</span>
                                    </div>
                                )}
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                accept="image/png, image/jpeg, image/jpg"
                                className="hidden"
                                onChange={handleImageChange}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-3 py-1 bg-blue-50 text-blue-600 rounded-md text-sm hover:bg-blue-100 transition-colors">
                                เลือกรูปภาพ
                            </button>
                            {imagePreview && (
                                <button
                                    type="button"
                                    onClick={() => setImagePreview(null)}
                                    className="px-3 py-1 bg-red-50 text-red-600 rounded-md text-sm hover:bg-red-100 transition-colors">
                                    ลบรูปภาพ
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">ชื่อ-นามสกุล (ไทย) :<span className="text-red-500"> *</span></label>
                        <select
                            className="w-1/6 p-2 border rounded-md"
                            value={thaiTitle}
                            onChange={(e) => setThaiTitle(e.target.value)}
                        >
                            <option value="">คำนำหน้าชื่อ</option>
                            <option value="นาย">นาย</option>
                            <option value="นาง">นาง</option>
                            <option value="นางสาว">นางสาว</option>
                        </select>
                        <input
                            type="text"
                            className="w-1/2 p-2 border rounded-md"
                            value={thaiName}
                            onChange={(e) => setThaiName(e.target.value)}
                            placeholder="ชื่อ-นามสกุล (ไทย)"
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">ชื่อ-นามสกุล (อังกฤษ) :<span className="text-red-500"> *</span></label>
                        <select
                            className="w-1/6 p-2 border rounded-md"
                            value={engTitle}
                            onChange={(e) => setEngTitle(e.target.value)}
                        >
                            <option value="">คำนำหน้าชื่อ</option>
                            <option value="Mr">Mr</option>
                            <option value="Mrs">Mrs</option>
                            <option value="Miss">Miss</option>
                        </select>
                        <input
                            type="text"
                            className="w-1/2 p-2 border rounded-md"
                            value={engName}
                            onChange={(e) => setEngName(e.target.value)}
                            placeholder="ชื่อ-นามสกุล (อังกฤษ)"
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">อีเมล :<span className="text-red-500"> *</span></label>
                        <input
                            type="email"
                            className="w-2/3 p-2 border rounded-md"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="example@mail.com"
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">เบอร์โทรศัพท์ :<span className="text-red-500"> *</span></label>
                        <input
                            type="tel"
                            className="w-2/3 p-2 border rounded-md"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0xx-xxx-xxxx"
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">แผนก/ฝ่าย :<span className="text-red-500"> *</span></label>
                        <input
                            type="text"
                            className="w-2/3 p-2 border rounded-md"
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            placeholder="แผนก/ฝ่าย"
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">ตำแหน่ง :<span className="text-red-500"> *</span></label>
                        <input
                            type="text"
                            className="w-2/3 p-2 border rounded-md"
                            value={position}
                            onChange={(e) => setPosition(e.target.value)}
                            placeholder="ตำแหน่ง"
                        />
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">สำนักกอง :<span className="text-red-500"> *</span></label>
                        <select
                            className="w-1/4 p-2 border rounded-md"
                            value={bureau}
                            onChange={(e) => setBureau(e.target.value)}
                            required
                        >
                            <option value="">เลือกสำนักกอง</option>
                            <option value="bureau1">สำนักกอง 1</option>
                            <option value="bureau2">สำนักกอง 2</option>
                        </select>
                        <label className="pl-2 text-gray-700">กลุ่ม :<span className="text-red-500"> *</span></label>
                        <select
                            className="w-1/4 p-2 border rounded-md"
                            value={group}
                            onChange={(e) => setGroup(e.target.value)}
                            required
                        >
                            <option value="">เลือกกลุ่ม</option>
                            <option value="group1">กลุ่ม 1</option>
                            <option value="group2">กลุ่ม 2</option>
                        </select>
                    </div>


                    <div className="flex  mt-6 mb-6">
                        <label className="w-1/4 text-gray-700">ข้อมูลผู้ใช้งาน</label>
                        <div className="bg-gray-100 rounded-md p-6 shadow-md w-full">
                            <div className="flex items-center space-x-4 mb-4">
                                <label className="w-1/6 text-gray-700">ชื่อผู้ใช้งาน :<span className="text-red-500"> *</span></label>
                                <input
                                    type="text"
                                    className="w-3/4 px-4 py-2 border bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="flex items-center space-x-4">
                                <label className="w-1/6 text-gray-700">รหัสผ่าน :<span className="text-red-500"> *</span></label>
                                <input
                                    type="text"
                                    className="w-3/4 px-4 py-2 border bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">กลุ่มผู้ใช้งานระบบ :<span className="text-red-500"> *</span></label>
                        <select
                            className="w-2/3 p-2 border rounded-md"
                            value={userGroup}
                            onChange={(e) => setUserGroup(e.target.value)}
                            required
                        >
                            <option value="">เลือกกลุ่มผู้ใช้งานระบบ</option>
                            <option value="Admin">ผู้ดูแลระบบ</option>
                            <option value="Staff">เจ้าหน้าที่</option>
                            <option value="User">ผู้ใช้งานทั่วไป</option>
                        </select>
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">ยืนยันตัวตนผ่านอีเมล :</label>
                        <input
                            type="checkbox"
                            className="ml-2"
                            checked={emailVerification}
                            onChange={(e) => setEmailVerification(e.target.checked)}
                        />
                        <label className="text-gray-700">เปิดใช้งาน</label>
                    </div>

                    <div className="flex items-center space-x-4">
                        <label className="w-1/4 text-gray-700">สถานะ :<span className="text-red-500"> *</span></label>
                        <input
                            type="radio"
                            name="status"
                            className="ml-2"
                            checked={status === 'active'}
                            onChange={() => setStatus('active')}
                            required
                        />
                        <label className="text-gray-700">เปิดใช้งาน</label>
                        <input
                            type="radio"
                            name="status"
                            className="ml-4"
                            checked={status === 'inactive'}
                            onChange={() => setStatus('inactive')}
                        />
                        <label className="text-gray-700">ปิด</label>
                    </div>


                    <div className="flex justify-end space-x-2 pt-4 text-sm">

                        <button
                            type="submit"
                            className="px-4 py-2 primary-root text-white rounded-md hover:bg-blue-700 transition-colors">
                            {isEditMode ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push('/users')}
                            className="px-4 py-2 bg-gray-100 rounded-md bg-red-800 hover:bg-gray-200 transition-colors text-white">
                            ยกเลิก
                        </button>
                    </div>
                </form>
            </div>

        </div>
    );
}