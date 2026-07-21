// utils/menuPermissions.ts
import { API_BASE_URL } from '@/services/api';
import { ApiResponse, Permissions, PermissionItem } from '@/types/permissions'; // Adjust path as needed

export function getFlattenedPermissions(menuData: ApiResponse): {
  [key: string]: Permissions;
} {
  const permissionsMap: { [key: string]: Permissions } = {};

  menuData.categories.forEach((category) => {
    const processItem = (item: PermissionItem) => {
      if (item.link) {
        const normalizedLink =
          item.link.endsWith('/') && item.link !== '/' ? item.link.slice(0, -1) : item.link;
        permissionsMap[normalizedLink] = {
          read_p: item.read_p,
          add_p: item.add_p,
          update_p: item.update_p,
          delete_p: item.delete_p,
        };
      }
      if (item.is_dropdown && item.items) {
        item.items.forEach((subItem) => processItem(subItem));
      }
    };

    category.items.forEach((item) => processItem(item));
  });
  return permissionsMap;
}

export function checkPermissions(
  pathname: string,
  permissionsMap: { [key: string]: Permissions },
): Permissions {
  const normalizedPathname =
    pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;

  console.log('is permission', normalizedPathname);
  if (normalizedPathname.startsWith('/dashboard')) {
    console.log('is dashboard');
    console.log('Dashboard Current ENV:', process.env.NEXT_PUBLIC_ENV);
    console.log('Dashboard API URL:', API_BASE_URL);
    return {
      read_p: 1,
      add_p: 1,
      update_p: 1,
      delete_p: 1,
    };
  }

  if (normalizedPathname.startsWith('/profile')) {
    return {
      read_p: 1,
      add_p: 1,
      update_p: 1,
      delete_p: 1,
    };
  }

    // PM Plan Machine, Vehicle and Setting
  if (normalizedPathname.startsWith('/pm-plan/machine') || normalizedPathname.startsWith('/pm-plan/vehicle') || normalizedPathname.startsWith('/pm-plan/setting')) {
    return {
      read_p: 1,
      add_p: 1,
      update_p: 1,
      delete_p: 1,
    };
  }

  // Equipment Dashboard
  if (normalizedPathname.startsWith('/statistic/equipment-dashboard')) {
    return {
      read_p: 1,
      add_p: 1,
      update_p: 1,
      delete_p: 1,
    };
  }

  // Weight Monitoring
  if (normalizedPathname.startsWith('/weight-monitoring')) {
    return {
      read_p: 1,
      add_p: 1,
      update_p: 1,
      delete_p: 1,
    };
  }
  // Exact match first
  if (permissionsMap[normalizedPathname]) {
    return permissionsMap[normalizedPathname];
  }

  // If no exact match, try to find a base path match for dynamic routes
  // For example, if '/pm-plan/list-check' is the link and the path is '/pm-plan/list-check/some-id'
  for (const link in permissionsMap) {
    if (normalizedPathname.startsWith(link) && link !== '/') {
      return permissionsMap[link];
    }
  }

  return {
    read_p: 0,
    add_p: 0,
    update_p: 0,
    delete_p: 0,
  }; // Default to no permissions if no match
}
