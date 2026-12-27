import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nodum App",
  description:
    "Conoce Nodum, la plataforma y herramienta digital desarrollada por el equipo de IEEE RAS UADY.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
