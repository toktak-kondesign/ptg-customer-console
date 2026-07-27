import { Sarabun } from "next/font/google";
import "./globals.css";

import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/auth/AuthContext";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import { PermissionProvider } from "@/context/PermissionContext";
import { AppDataProvider } from "@/context/AppDataContext";
import "@ant-design/v5-patch-for-react-19";

const sarabun = Sarabun({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${sarabun.className} dark:bg-gray-900`}>
        <ThemeProvider>
          <AuthProvider>
            <TooltipProvider>
              <AppDataProvider>
                <SidebarProvider>
                  <PermissionProvider>
                    {children}
                  </PermissionProvider>
                </SidebarProvider>
              </AppDataProvider>
            </TooltipProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
