// Catalogo.tsx
function Catalogo({ cooperativaId }: any) {
  const [productos, setProductos] = useState([]);
  useEffect(() => {
    fetch(`/api/productos?coop=${cooperativaId}`)
      .then(r => r.json()).then(setProductos);
  }, []);
  return productos.map((p, i) =>
    <div key={i} onClick={() => agregar(p)}>{p.nombre}</div>);
}

// api/productos.ts
db.query(`SELECT * FROM productos WHERE cooperativa_id = ${id}`);

