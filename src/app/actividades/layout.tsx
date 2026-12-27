import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Actividades",
  description:
    "Consulta los próximos talleres, visitas técnicas, eventos de divulgación y competencias de robótica organizados por IEEE RAS UADY.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
