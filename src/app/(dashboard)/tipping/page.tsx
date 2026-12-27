import { Metadata } from "next";
import { TippingManagementView } from "@/components/customization/TippingManagementView";

export const metadata: Metadata = {
  title: "Tipping Management | TeesZone Admin",
  description: "Manage collar and sleeve tipping options, colours, geometry, and masks",
};

export default function TippingManagementPage() {
  return <TippingManagementView />;
}
