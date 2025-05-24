// pages/no-permission.tsx (or app/no-permission/page.tsx in App Router)
import Link from "next/link";
export default function NoPermissionPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 p-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700">
        <div className="text-center">
          {/* Hero Icon */}
          <svg
            className="mx-auto h-20 w-20 text-gray-400 dark:text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
            ></path>
          </svg>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
            การเข้าถึงถูกปฏิเสธ
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            คุณไม่มีสิทธิ์ในการเข้าถึงหน้านี้
          </p>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            หากคุณเชื่อว่านี่เป็นข้อผิดพลาด กรุณาติดต่อผู้ดูแลระบบของคุณ
          </p>
        </div>

        <div className="mt-8">
          <Link href="/" legacyBehavior>
            <a className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-gray-600 hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 dark:focus:ring-offset-gray-900 transition duration-150 ease-in-out">
              กลับสู่หน้าหลัก
            </a>
          </Link>
        </div>
      </div>
    </div>
  );
}
