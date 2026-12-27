import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Proyectos de Robótica",
  description:
    "Explora los desarrollos tecnológicos, robots de competencia y proyectos de automatización creados por miembros de IEEE RAS UADY.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
