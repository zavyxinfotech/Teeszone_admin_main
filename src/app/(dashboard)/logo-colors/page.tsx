import { Metadata } from "next";
import { LogoColorsManagementView } from "@/components/customization/LogoColorsManagementView";

export const metadata: Metadata = {
  title: "Logo Colours | TeesZone Admin",
  description: "Manage dynamic customer logo recolouring palette and display order",
};

export default function LogoColorsPage() {
  return <LogoColorsManagementView />;
}
