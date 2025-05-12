// utils/menuTransformer.ts
import { getIconComponent } from "./iconMapper";
export type MenuItem = {
  title: string;
  icon?: string;
  link?: string;
  items?: SubMenuItem[];
  disabled?: boolean;
};

export type SubMenuItem = {
  title: string;
  link?: string;
  badge?: string;
  disabled?: boolean;
  items?: SubMenuItem[];
};

export type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  disabled?: boolean;
  subItems?: NavSubItem[];
};

export type NavSubItem = {
  name: string;
  path: string;
  pro?: boolean;
  new?: boolean;
  disabled?: boolean;
  subItems?: NavSubItem[];
};

export const transformMenuItems = (menuItems: MenuItem[]): NavItem[] => {
  return menuItems.map((item) => {
    const navItem: NavItem = {
      name: item.title,
      icon: getIconComponent(item.icon),
      disabled: item.disabled,
      path: item.link,
    };

    if (item.items && item.items.length > 0) {
      navItem.subItems = item.items.map((subItem) => {
        const sub: NavSubItem = {
          name: subItem.title,
          path: subItem.link || "",
          disabled: subItem.disabled,
          pro: subItem.badge === "pro",
          new: subItem.badge === "new",
        };

        if (subItem.items && subItem.items.length > 0) {
          sub.subItems = subItem.items.map((nested) => ({
            name: nested.title,
            path: nested.link || "",
            pro: nested.badge === "pro",
            new: nested.badge === "new",
            disabled: nested.disabled,
          }));
        }

        return sub;
      });
    }

    return navItem;
  });
};
