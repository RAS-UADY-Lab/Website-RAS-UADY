//src/app/CABR/page.tsx
import CABRClient from "./CABRClient";
import { FASE_OVERRIDE, resolverFase } from "./fase";

/** Regenera la salida cada 15 min para reflejar la fase real en HTML, metadata y JSON-LD. */
export const revalidate = 900;

export default function CABRPage() {
  const fase = FASE_OVERRIDE ?? resolverFase(Date.now());
  return <CABRClient faseInicial={fase} />;
}
