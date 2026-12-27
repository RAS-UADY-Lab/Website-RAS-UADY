import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Ponte en contacto con el Capítulo Estudiantil IEEE RAS de la Facultad de Ingeniería UADY en Mérida, Yucatán.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
