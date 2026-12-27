import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Membresía",
  description:
    "Descubre los beneficios de la membresía oficial de la Sociedad de Robótica y Automatización (RAS) del Instituto de Ingenieros Eléctricos y Electrónicos (IEEE) a nivel internacional",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
