import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Conoce al Capítulo Estudiantil IEEE RAS en la Facultad de Ingeniería de la UADY, nuestra mesa directiva, misión y visión.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
