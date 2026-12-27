import { Metadata } from "next";
import { TshirtColorsManagementView } from "@/components/customization/TshirtColorsManagementView";

export const metadata: Metadata = {
  title: "T-Shirt Colours | TeesZone Admin",
  description: "Manage 4-view T-shirt garment colours and view images stored in S3 and MySQL",
};

export default function TshirtColorsPage() {
  return <TshirtColorsManagementView />;
}
