import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Avisos Legales",
  description:
    "Información legal, términos de uso y avisos de marcas registradas del sitio web del Capítulo Estudiantil IEEE RAS UADY.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
