import {
  Activity,
  BadgePercent,
  Eye,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Layers,
  type LucideIcon,
  Mail,
  MessageSquareQuote,
  Package,
  Palette,
  Shirt,
  ShoppingBag,
  Sliders,
  Sparkles,
  Users,
  Heart,
  Camera,
  Video,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  { title: "Overview", items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Catalog",
    items: [
      { href: "/products", label: "Products", icon: Package },
      { href: "/collections", label: "Collections", icon: Layers },
      { href: "/promotions", label: "Promotions", icon: BadgePercent },
      { href: "/customization-3d", label: "3D T-Shirt Models", icon: Shirt },
      { href: "/tshirt-colors", label: "T-Shirt Colours", icon: Shirt },
      { href: "/logo-colors", label: "Logo Colours", icon: Palette },
      { href: "/tipping", label: "Tipping Management", icon: Sliders },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/home-content", label: "Home Page", icon: LayoutDashboard },
      { href: "/website-visibility", label: "Website Visibility", icon: Eye },
      { href: "/portfolio", label: "Client Portfolio", icon: Camera },
      { href: "/production-videos", label: "Production Videos", icon: Video },
      { href: "/fabrics", label: "Fabrics", icon: Shirt },
      { href: "/reviews", label: "Reviews", icon: MessageSquareQuote },
    ],
  },
  {
    title: "People & Monitoring",
    items: [
      { href: "/activities", label: "Customer Activities", icon: Activity },
      { href: "/orders", label: "Customer Orders", icon: ShoppingBag },
      { href: "/mockups", label: "Mockup Management", icon: ImageIcon },
      { href: "/customization-requests", label: "Customization Requests", icon: Sparkles },
      { href: "/likes", label: "Product Likes", icon: Heart },
      { href: "/enquiries", label: "Enquiries", icon: Inbox },
      { href: "/customers", label: "Customers", icon: Users },
      { href: "/newsletter", label: "Newsletter", icon: Mail },
    ],
  },
  {
    title: "Settings",
    items: [
      { href: "/menus", label: "Sidebar Menus", icon: Sliders },
    ],
  },
];

export const ICON_BY_NAME: Record<string, LucideIcon> = {
  Activity,
  BadgePercent,
  Eye,
  Image: ImageIcon,
  Inbox,
  LayoutDashboard,
  Layers,
  Mail,
  MessageSquareQuote,
  Package,
  Palette,
  Shirt,
  ShoppingBag,
  Sliders,
  Sparkles,
  Users,
  Heart,
  Camera,
  Video,
};

export const pageTitle = (pathname: string) => {
  const all = NAV.flatMap((g) => g.items);
  const exact = all.find((i) => i.href === pathname);
  if (exact) return exact.label;
  const prefix = all.find((i) => i.href !== "/" && pathname.startsWith(i.href));
  return prefix?.label ?? "TeesZone Admin";
};
