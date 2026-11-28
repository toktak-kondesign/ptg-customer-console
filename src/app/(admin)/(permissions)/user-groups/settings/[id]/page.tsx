'use client';
import * as React from 'react';
import { useState, useEffect, ReactNode } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { Accordion, AccordionItem as Item } from '@szhsin/react-accordion';
import Swal from 'sweetalert2';
import Button from '@/components/ui/button/Button';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import { FaPlus } from 'react-icons/fa';
import callApi, { API_BASE_URL } from '@/services/api';
import { useAuth } from '@/context/auth/AuthContext';

export interface PermissionList {
  group: Group;
  system: System[];
}

export interface Group {
  running_no: number;
  group_id: string;
  group_name: string;
  groups_desc: any;
  is_status: number;
  is_delete: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  delete_date: any;
  delete_by: any;
  company_id: string;
  is_admin: any;
}

export interface System {
  system_id: number;
  system_name: string;
  module: Module[];
}

export interface Module {
  module_id: number;
  module_name: string;
  menu_remark: string;
  parent_id: number;
  is_dropdown: number;
  user_p_id: any;
  read_p: any;
  add_p: any;
  update_p: any;
  delete_p: any;
  parent?: Parent[];
  children?: Module[]; // <-- Fix: add this
  checkPtgCompany?: string;
}

export interface Parent {
  module_id: number;
  module_name: string;
  menu_remark: string;
  parent_id: number;
  is_dropdown: number;
  user_p_id: any;
  read_p: any;
  add_p: any;
  update_p: any;
  delete_p: any;
  parent?: any[];
  checkPtgCompany?: string;
}
interface AccordionItemProps {
  header: ReactNode;
  className?: string;
  children?: ReactNode;
  initialEntered?: boolean;
}

export default function UserGroupSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const id = params?.id as string;
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  // is_CompanyByPTG
  // State for user group details
  const [permissionsData, setPermissionsData] = useState<PermissionList>();

  const fetchData = async () => {
    try {
      const responseEditData = await callApi<PermissionList>(
        `${API_BASE_URL}/v1/user_group/permission_list/${id}`,
        'GET',
      );
      console.log('EDIT :: ', responseEditData);
      setPermissionsData(responseEditData);
    } catch (error) {
      console.error('Error loading user data:', error);
      // router.push('/users');
    }
  };
  // Load data if in edit mode
  useEffect(() => {
    fetchData();
  }, [id, user]);
  const headersDisabled = (checkPtgCompany: string) => {
    if (checkPtgCompany === 'NotAdd' && user?.is_CompanyByPTG !== 'PTG') {
      return true;
    } else {
      return false;
    }
  };

  const handlePermissionChange = async (
    user_p_id: number | string,
    groupId: number, // This will be the group ID from the parent state (id)
    systemId: number | string,
    moduleId: number | string,
    permissionType: 'read_p' | 'add_p' | 'update_p' | 'delete_p',
    value: boolean, // The new state of the checkbox (true/false)
  ) => {
    // Prepare the payload exactly as specified
    const payload = {
      user_p_id: user_p_id,
      group_id: groupId,
      module_id: moduleId,
      system_id: systemId,
      action: permissionType, // e.g., "read_p", "add_p", "update_p", "delete_p"
      value: value ? 1 : 0, // Convert boolean true to 1, false to 0
    };

    console.log('Sending API Payload:', payload);

    // --- Optimistic UI Update ---
    // Update the local state immediately for better responsiveness.
    // We store the current state to potentially revert if the API call fails.
    // const previousEditableState = permissionsData;
    // setPermissionsData((prevData) => {
    //   if (!prevData) return undefined; // ✅ Fix here

    //   const newData = JSON.parse(JSON.stringify(prevData)) as PermissionList;

    //   const system = newData.system.find((sys) => sys.system_id === systemId);

    //   if (system) {
    //     let moduleFound = false;

    //     for (const module of system.module) {
    //       if (module.module_id === moduleId) {
    //         (module[permissionType] as number) = value ? 1 : 0;
    //         moduleFound = true;
    //         break;
    //       }
    //       if (module.parent) {
    //         for (const child of module.parent) {
    //           if (child.module_id === moduleId) {
    //             (child[permissionType] as number) = value ? 1 : 0;
    //             moduleFound = true;
    //             break;
    //           }
    //         }
    //       }
    //       if (moduleFound) break;
    //     }

    //     if (!moduleFound) {
    //       console.warn(
    //         `Module with ID ${moduleId} not found in system ${systemId} for local state update.`
    //       );
    //     }
    //   } else {
    //     console.warn(
    //       `System with ID ${systemId} not found for local state update.`
    //     );
    //   }
    //   return newData;
    // });

    // --- End Optimistic UI Update ---

    try {
      // Send the API request to update the specific permission on the backend
      // Make sure the URL and HTTP method match your API endpoint for updating a single permission.
      const response = await callApi<any>( // Adjust the expected response type if needed
        `${API_BASE_URL}/v1/user_group/update_permission`, // Example endpoint URL
        'PUT', // Use PUT or PATCH depending on your API
        payload, // Send the constructed payload
      );

      if (response) {
        fetchData();
      }
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: `Failed to update permission for module ${moduleId}. Please try again.`,
        icon: 'error',
        confirmButtonText: 'OK',
      });
    }
  };

  return (
    <div className="p-6">
      <PageBreadCrumb
        pageTitle="กำหนดสิทธิ์การใช้งาน"
        pageName={['จัดการผู้ใช้งาน', 'กลุ่มผู้เข้าใช้งาน', 'กำหนดสิทธิ์การใช้งาน']}
        paths={['', '/user-groups']}
      />

      <form>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-base font-medium">กลุ่ม : {permissionsData?.group.group_name}</p>
              <span className="text-gray-500 text-sm italic">
                {permissionsData?.group.groups_desc}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-medium mb-4">กำหนดสิทธิ์การใช้งาน</h2>

          <Accordion transition transitionTimeout={200}>
            {/* Dashboard Permission Section */}
            {permissionsData?.system.map((system, index) => (
              <AccordionItem key={index} header={system.system_name} initialEntered>
                <div>
                  <table className="w-full border-collapse text-sm border border-gray-200">
                    <thead className="bg-gray-200">
                      <tr>
                        <th className="text-center p-1 border w-16">ลำดับ</th>
                        <th className="text-center p-1 border ">Module Name</th>
                        <th className="text-center p-1 border w-16">Read</th>
                        <th className="text-center p-1 border w-16">Add</th>
                        <th className="text-center p-1 border w-16">Update</th>
                        <th className="text-center p-1 border w-16">Delete</th>
                      </tr>
                    </thead>
                    <tbody>
                      {system.module.map((module, index) => (
                        <React.Fragment key={module.module_id}>
                          <tr key={module.module_id} className="border">
                            <td className="text-center p-2 border">{index + 1}</td>
                            <td className="text-left p-2 border">
                              {module.module_name}
                            </td>
                            {/* Render permission checkboxes */}
                            {['read_p', 'add_p', 'update_p', 'delete_p'].map((permissionKey) => {
                              // Cast the string key to the specific permission type for type safety
                              const typedPermissionKey = permissionKey as
                                | 'read_p'
                                | 'add_p'
                                | 'update_p'
                                | 'delete_p';

                              // Access the current permission value (0 or 1) from the module/child object
                              const isChecked = module[typedPermissionKey] === 1;

                              return (
                                <td key={permissionKey} className="text-center p-2 border">
                                  <input
                                    disabled={headersDisabled(module.checkPtgCompany)}
                                    type="checkbox"
                                    className={`w-4 h-4 ${
                                      headersDisabled(module.checkPtgCompany)
                                        ? 'peer appearance-none rounded border border-gray-400 checked:bg-blue-600 checked:border-blue-600 disabled:bg-gray-300 disabled:border-gray-400 disabled:cursor-not-allowed'
                                        : ''
                                    }`}
                                    checked={isChecked} // Bind the checkbox's state to the data
                                    // Attach the asynchronous onChange handler
                                    onChange={async (e) => {
                                      // Call the onPermissionChange prop with all necessary data for the API payload
                                      await handlePermissionChange(
                                        module.user_p_id, // user_p_id from the current module/child
                                        permissionsData?.group.running_no, // group_id passed as a prop from the parent
                                        system.system_id, // system_id from the system prop
                                        module.module_id, // module_id from the current module/child
                                        typedPermissionKey, // action (e.g., "read_p", "add_p")
                                        e.target.checked, // value (boolean: true if checked, false if unchecked)
                                      );
                                    }}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                          {module.parent &&
                            module.parent.map((child) => (
                              <tr key={child.module_id} className="border bg-gray-50">
                                <td className="text-center p-2 border"></td>
                                <td className="text-left p-2 border pl-6">
                                  <div className="flex items-center">
                                    <span className="text-gray-500 mr-2">└</span>
                                    {child.module_name}{' '}
                                    <span className="text-xs text-red-500 ml-2">
                                      {child.menu_remark ? `(${child.menu_remark})` : ''}
                                    </span>
                                  </div>
                                </td>
                                {/* Render permission checkboxes */}
                                {['read_p', 'add_p', 'update_p', 'delete_p'].map(
                                  (permissionKey) => {
                                    // Cast the string key to the specific permission type for type safety
                                    const typedPermissionKey = permissionKey as
                                      | 'read_p'
                                      | 'add_p'
                                      | 'update_p'
                                      | 'delete_p';

                                    // Access the current permission value (0 or 1) from the module/child object
                                    const isChecked = child[typedPermissionKey] === 1;

                                    return (
                                      <td key={permissionKey} className="text-center p-2 border">
                                        <input
                                          disabled={headersDisabled(child.checkPtgCompany)}
                                          type="checkbox"
                                          className={`w-4 h-4 ${
                                            headersDisabled(child.checkPtgCompany)
                                              ? 'peer appearance-none rounded border border-gray-400 checked:bg-blue-600 checked:border-blue-600 disabled:bg-gray-300 disabled:border-gray-400 disabled:cursor-not-allowed'
                                              : ''
                                          }`}
                                          checked={isChecked} // Bind the checkbox's state to the data
                                          // Attach the asynchronous onChange handler
                                          onChange={async (e) => {
                                            // Call the onPermissionChange prop with all necessary data for the API payload
                                            await handlePermissionChange(
                                              child.user_p_id, // user_p_id from the current module/child
                                              permissionsData?.group.running_no, // group_id passed as a prop from the parent
                                              system.system_id, // system_id from the system prop
                                              child.module_id, // module_id from the current module/child
                                              typedPermissionKey, // action (e.g., "read_p", "add_p")
                                              e.target.checked, // value (boolean: true if checked, false if unchecked)
                                            );
                                          }}
                                        />
                                      </td>
                                    );
                                  },
                                )}
                              </tr>
                            ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </form>
    </div>
  );
}

// Custom AccordionItem component with proper styling
const AccordionItem: React.FC<AccordionItemProps> = ({ header, children, ...rest }) => (
  <Item
    {...rest}
    header={({ state: { isEnter } }) => (
      <>
        <div className="flex flex-1">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="size-4 me-2 mt-1"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 0 1 1.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.559.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 0 1-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 0 1-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 0 1 .12-1.45l.773-.773a1.125 1.125 0 0 1 1.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894Z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
            />
          </svg>

          {header}
        </div>
        {isEnter ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="size-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="size-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        )}
      </>
    )}
    className="border-b"
    buttonProps={{
      className: ({ isEnter }) =>
        `flex w-full p-4 text-left hover:bg-slate-100 ${isEnter && 'bg-slate-200'}`,
    }}
    contentProps={{
      className: 'transition-height duration-200 ease-out',
    }}
    panelProps={{ className: 'p-4' }}
  >
    {children}
  </Item>
);
