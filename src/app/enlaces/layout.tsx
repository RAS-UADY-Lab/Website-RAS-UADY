import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Enlaces Oficiales",
  description:
    "Accede a todos los enlaces oficiales de IEEE RAS UADY desde un solo lugar.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
