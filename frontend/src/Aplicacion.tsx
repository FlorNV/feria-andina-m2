import { Catalogo } from "./modulos/catalogo/Catalogo";

const COOPERATIVA_ID = "11111111-1111-4111-8111-111111111111";

export function Aplicacion() {
  return (
    <main>
      <h1>Feria Andina</h1>
      <Catalogo cooperativaId={COOPERATIVA_ID} />
    </main>
  );
}
