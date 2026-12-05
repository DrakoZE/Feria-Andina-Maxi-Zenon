import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { api } from './api';
import { cerrar, iniciar, type AppDispatch, type RootState, type Usuario } from './store';

interface Cooperativa {
  id: number;
  nombre: string;
  localidad: string;
  provincia: string;
}

interface Producto {
  id: number;
  sku?: string;
  nombre: string;
  descripcion?: string | null;
  precio: number;
  stock: number;
  unidad_medida?: string;
}

interface Pedido {
  id: number;
  codigo: string;
  estado: 'recibido' | 'preparado' | 'entregado';
  total: number;
  creado_en: string;
  observaciones: string | null;
}

interface Venta {
  producto_id: number;
  producto: string;
  unidades_vendidas: number;
  total_vendido: number;
}

interface RespuestaSesion {
  token: string;
  usuario: Usuario;
}

function mostrarError(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado';
}

function FormularioAcceso(): React.JSX.Element {
  const dispatch = useDispatch<AppDispatch>();
  const [registro, setRegistro] = useState(false);
  const [rol, setRol] = useState<'comprador' | 'cooperativa'>('comprador');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [localidad, setLocalidad] = useState('');
  const [provincia, setProvincia] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setError('');
    setCargando(true);
    try {
      const resultado = await api<RespuestaSesion>(registro ? '/auth/registro' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(registro
          ? { email, password, rol, nombre, localidad: rol === 'cooperativa' ? localidad : undefined, provincia: rol === 'cooperativa' ? provincia : undefined }
          : { email, password }),
      });
      dispatch(iniciar(resultado));
    } catch (errorDesconocido: unknown) {
      setError(mostrarError(errorDesconocido));
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="access-page">
      <section className="access-card">
        <div className="brand-mark" aria-hidden="true">FA</div>
        <p className="eyebrow">Feria Andina</p>
        <h1>{registro ? 'Creá tu cuenta' : 'Bienvenida/o'}</h1>
        <p className="muted">{registro ? 'Sumate para publicar o comprar productos de cooperativas.' : 'Entrá para explorar productos y gestionar pedidos.'}</p>
        <form onSubmit={enviar} className="stack-form">
          {registro && <>
            <label>Quiero entrar como
              <select value={rol} onChange={(evento) => setRol(evento.target.value as 'comprador' | 'cooperativa')}>
                <option value="comprador">Comprador/a</option>
                <option value="cooperativa">Cooperativa</option>
              </select>
            </label>
            <label>{rol === 'cooperativa' ? 'Nombre de la cooperativa' : 'Tu nombre'}
              <input required minLength={2} maxLength={150} value={nombre} onChange={(evento) => setNombre(evento.target.value)} />
            </label>
            {rol === 'cooperativa' && <div className="two-fields">
              <label>Localidad<input required value={localidad} onChange={(evento) => setLocalidad(evento.target.value)} /></label>
              <label>Provincia<input required value={provincia} onChange={(evento) => setProvincia(evento.target.value)} /></label>
            </div>}
          </>}
          <label>Correo electrónico<input required type="email" autoComplete="email" value={email} onChange={(evento) => setEmail(evento.target.value)} /></label>
          <label>Contraseña<input required type="password" minLength={8} maxLength={128} autoComplete={registro ? 'new-password' : 'current-password'} value={password} onChange={(evento) => setPassword(evento.target.value)} /></label>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="button primary full-width" disabled={cargando}>{cargando ? 'Un momento…' : registro ? 'Crear cuenta' : 'Ingresar'}</button>
        </form>
        <button className="text-button" onClick={() => { setRegistro(!registro); setError(''); }}>
          {registro ? 'Ya tengo cuenta · Ingresar' : 'Primera vez · Crear cuenta'}
        </button>
      </section>
    </main>
  );
}

function Cabecera({ usuario, salir }: { usuario: Usuario; salir: () => void }): React.JSX.Element {
  return <header className="topbar">
    <a className="brand" href="#inicio" aria-label="Feria Andina, inicio"><span className="brand-mark small">FA</span><span>Feria Andina</span></a>
    <div className="account-actions"><span className="role-pill">{usuario.rol === 'cooperativa' ? 'Cooperativa' : 'Comprador/a'}</span><span className="account-name">{usuario.nombre}</span><button className="button quiet" onClick={salir}>Salir</button></div>
  </header>;
}

function PanelComprador(): React.JSX.Element {
  const [cooperativas, setCooperativas] = useState<Cooperativa[]>([]);
  const [cooperativaId, setCooperativaId] = useState('');
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => { void api<Cooperativa[]>('/productos/cooperativas').then((lista) => {
    setCooperativas(lista);
    if (lista[0]) setCooperativaId(String(lista[0].id));
  }).catch((err: unknown) => setError(mostrarError(err))); }, []);

  useEffect(() => {
    if (!cooperativaId) { setProductos([]); return; }
    void api<Producto[]>(`/productos?cooperativaId=${encodeURIComponent(cooperativaId)}`)
      .then(setProductos).catch((err: unknown) => setError(mostrarError(err)));
  }, [cooperativaId]);

  async function cargarPedidos(): Promise<void> {
    try { setPedidos(await api<Pedido[]>('/pedidos')); } catch (err: unknown) { setError(mostrarError(err)); }
  }
  useEffect(() => { void cargarPedidos(); }, []);

  const items = useMemo(() => productos.filter((producto) => (cantidades[producto.id] ?? 0) > 0), [productos, cantidades]);
  const total = items.reduce((suma, producto) => suma + producto.precio * cantidades[producto.id], 0);

  async function confirmarPedido(): Promise<void> {
    setError(''); setMensaje(''); setCargando(true);
    try {
      await api<Pedido>('/pedidos', { method: 'POST', body: JSON.stringify({
        observaciones: observaciones.trim() || null,
        detalles: items.map((producto) => ({ producto_id: producto.id, cantidad: cantidades[producto.id] })),
      }) });
      setCantidades({}); setObservaciones(''); setMensaje('¡Pedido confirmado! La cooperativa ya lo recibió.');
      await cargarPedidos();
    } catch (err: unknown) { setError(mostrarError(err)); }
    finally { setCargando(false); }
  }

  return <main className="page-shell">
    <section className="welcome-row"><div><p className="eyebrow">Catálogo</p><h1>Productos de la región</h1><p className="muted">Elegí una cooperativa, armá tu pedido y confirmalo.</p></div>
      <label className="coop-picker">Cooperativa<select value={cooperativaId} onChange={(evento) => { setCooperativaId(evento.target.value); setCantidades({}); }}>
        {cooperativas.length === 0 && <option value="">Todavía no hay cooperativas</option>}
        {cooperativas.map((cooperativa) => <option key={cooperativa.id} value={cooperativa.id}>{cooperativa.nombre} · {cooperativa.localidad}</option>)}
      </select></label>
    </section>
    {error && <p className="notice error-message" role="alert">{error}</p>}{mensaje && <p className="notice success-message" role="status">{mensaje}</p>}
    <div className="buyer-layout">
      <section><div className="section-heading"><h2>Disponibles</h2><span className="muted">{productos.length} productos</span></div>
        {productos.length === 0 ? <div className="empty-card">No encontramos productos en esta cooperativa.</div> : <div className="product-grid">{productos.map((producto) => {
          const cantidad = cantidades[producto.id] ?? 0;
          return <article className="product-card" key={producto.id}>
            <div className="product-art" aria-hidden="true">{producto.nombre.slice(0, 1).toLocaleUpperCase('es')}</div>
            <div className="product-copy"><h3>{producto.nombre}</h3><p className="muted">{producto.descripcion || producto.unidad_medida || 'Producto regional'}</p><div className="product-bottom"><strong>${producto.precio.toLocaleString('es-AR')}</strong><span className={producto.stock > 0 ? 'stock' : 'stock unavailable'}>{producto.stock > 0 ? `${producto.stock} disponibles` : 'Sin stock'}</span></div></div>
            <div className="quantity-controls"><button aria-label={`Quitar ${producto.nombre}`} disabled={cantidad === 0} onClick={() => setCantidades({ ...cantidades, [producto.id]: cantidad - 1 })}>−</button><span>{cantidad}</span><button aria-label={`Agregar ${producto.nombre}`} disabled={cantidad >= producto.stock} onClick={() => setCantidades({ ...cantidades, [producto.id]: cantidad + 1 })}>+</button></div>
          </article>;
        })}</div>}
      </section>
      <aside className="cart-card"><div className="section-heading"><h2>Tu pedido</h2><span className="count-badge">{items.reduce((suma, producto) => suma + cantidades[producto.id], 0)}</span></div>
        {items.length === 0 ? <p className="muted">Agregá productos para empezar.</p> : <ul className="cart-lines">{items.map((producto) => <li key={producto.id}><span>{cantidades[producto.id]} × {producto.nombre}</span><strong>${(producto.precio * cantidades[producto.id]).toLocaleString('es-AR')}</strong></li>)}</ul>}
        <label className="cart-note">Nota para la cooperativa<textarea rows={3} maxLength={500} value={observaciones} onChange={(evento) => setObservaciones(evento.target.value)} placeholder="Por ejemplo: retirar el sábado" /></label>
        <div className="cart-total"><span>Total estimado</span><strong>${total.toLocaleString('es-AR')}</strong></div>
        <button className="button primary full-width" disabled={items.length === 0 || cargando} onClick={() => void confirmarPedido()}>{cargando ? 'Confirmando…' : 'Confirmar pedido'}</button>
        <p className="small-note">El stock se valida al confirmar. No se cobra en línea.</p>
      </aside>
    </div>
    <section className="orders-section"><div className="section-heading"><div><p className="eyebrow">Seguimiento</p><h2>Mis pedidos</h2></div></div>
      {pedidos.length === 0 ? <p className="muted">Todavía no hiciste pedidos.</p> : <div className="orders-list">{pedidos.map((pedido) => <article className="order-row" key={pedido.id}><div><strong>{pedido.codigo}</strong><span className="muted">{new Date(pedido.creado_en).toLocaleDateString('es-AR')}</span></div><span className={`state-pill state-${pedido.estado}`}>{pedido.estado}</span><strong>${pedido.total.toLocaleString('es-AR')}</strong></article>)}</div>}
    </section>
  </main>;
}

function PanelCooperativa(): React.JSX.Element {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [mes, setMes] = useState(() => {
    const ahora = new Date();
    return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
  });
  const [nuevo, setNuevo] = useState({ sku: '', nombre: '', descripcion: '', precio: '', stock: '', unidad_medida: 'unidad' });
  const [ediciones, setEdiciones] = useState<Record<number, { precio: string; stock: string }>>({});
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function refrescar(): Promise<void> {
    try {
      const [listaProductos, listaPedidos] = await Promise.all([api<Producto[]>('/productos/gestion'), api<Pedido[]>('/pedidos')]);
      setProductos(listaProductos); setPedidos(listaPedidos);
      setEdiciones(Object.fromEntries(listaProductos.map((producto) => [producto.id, { precio: String(producto.precio), stock: String(producto.stock) }])));
    } catch (err: unknown) { setError(mostrarError(err)); }
  }
  useEffect(() => { void refrescar(); }, []);
  useEffect(() => { void api<Venta[]>(`/pedidos/ventas?mes=${encodeURIComponent(mes)}`).then(setVentas).catch((err: unknown) => setError(mostrarError(err))); }, [mes]);

  async function alta(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault(); setError(''); setMensaje('');
    try {
      await api<Producto>('/productos', { method: 'POST', body: JSON.stringify({
        ...nuevo, precio: Number(nuevo.precio), stock: Number(nuevo.stock), descripcion: nuevo.descripcion.trim() || null,
      }) });
      setNuevo({ sku: '', nombre: '', descripcion: '', precio: '', stock: '', unidad_medida: 'unidad' });
      setMensaje('Producto publicado.'); await refrescar();
    } catch (err: unknown) { setError(mostrarError(err)); }
  }

  async function guardarProducto(producto: Producto): Promise<void> {
    const cambio = ediciones[producto.id];
    if (!cambio) return;
    setError('');
    try {
      await api<Producto>(`/productos/${producto.id}`, { method: 'PUT', body: JSON.stringify({ precio: Number(cambio.precio), stock: Number(cambio.stock) }) });
      setMensaje(`Se actualizó ${producto.nombre}.`); await refrescar();
    } catch (err: unknown) { setError(mostrarError(err)); }
  }

  async function quitarProducto(producto: Producto): Promise<void> {
    setError('');
    try { await api<void>(`/productos/${producto.id}`, { method: 'DELETE' }); setMensaje(`${producto.nombre} dejó de aparecer en el catálogo.`); await refrescar(); }
    catch (err: unknown) { setError(mostrarError(err)); }
  }

  async function cambiarEstado(pedido: Pedido): Promise<void> {
    const estado = pedido.estado === 'recibido' ? 'preparado' : 'entregado';
    setError('');
    try { await api<Pedido>(`/pedidos/${pedido.id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) }); setMensaje(`Pedido ${pedido.codigo}: ${estado}.`); await refrescar(); }
    catch (err: unknown) { setError(mostrarError(err)); }
  }

  const totalMes = ventas.reduce((suma, venta) => suma + venta.total_vendido, 0);
  return <main className="page-shell">
    <section className="welcome-row"><div><p className="eyebrow">Tu espacio</p><h1>Panel de cooperativa</h1><p className="muted">Administrá el catálogo y seguí los pedidos.</p></div><div className="month-total"><span>Ventas del mes</span><strong>${totalMes.toLocaleString('es-AR')}</strong></div></section>
    {error && <p className="notice error-message" role="alert">{error}</p>}{mensaje && <p className="notice success-message" role="status">{mensaje}</p>}
    <section className="dashboard-section"><div className="section-heading"><div><p className="eyebrow">Catálogo</p><h2>Mis productos</h2></div></div>
      <form className="product-form" onSubmit={(evento) => void alta(evento)}>
        <label>SKU<input required maxLength={64} value={nuevo.sku} onChange={(evento) => setNuevo({ ...nuevo, sku: evento.target.value })} /></label>
        <label>Nombre<input required maxLength={150} value={nuevo.nombre} onChange={(evento) => setNuevo({ ...nuevo, nombre: evento.target.value })} /></label>
        <label>Precio<input required type="number" min="0.01" step="0.01" value={nuevo.precio} onChange={(evento) => setNuevo({ ...nuevo, precio: evento.target.value })} /></label>
        <label>Stock<input required type="number" min="0" step="1" value={nuevo.stock} onChange={(evento) => setNuevo({ ...nuevo, stock: evento.target.value })} /></label>
        <label>Unidad<input required maxLength={30} value={nuevo.unidad_medida} onChange={(evento) => setNuevo({ ...nuevo, unidad_medida: evento.target.value })} /></label>
        <label className="form-wide">Descripción<input maxLength={500} value={nuevo.descripcion} onChange={(evento) => setNuevo({ ...nuevo, descripcion: evento.target.value })} /></label>
        <button className="button primary">Publicar producto</button>
      </form>
      <div className="manage-products">{productos.map((producto) => <article className="manage-product" key={producto.id}>
        <div className="manage-product-name"><strong>{producto.nombre}</strong><span className="muted">SKU {producto.sku}</span></div>
        <label>Precio<input aria-label={`Precio ${producto.nombre}`} type="number" min="0.01" step="0.01" value={ediciones[producto.id]?.precio ?? ''} onChange={(evento) => setEdiciones({ ...ediciones, [producto.id]: { ...ediciones[producto.id], precio: evento.target.value } })} /></label>
        <label>Stock<input aria-label={`Stock ${producto.nombre}`} type="number" min="0" step="1" value={ediciones[producto.id]?.stock ?? ''} onChange={(evento) => setEdiciones({ ...ediciones, [producto.id]: { ...ediciones[producto.id], stock: evento.target.value } })} /></label>
        <button className="button secondary" onClick={() => void guardarProducto(producto)}>Guardar</button>
        <button className="button danger" onClick={() => void quitarProducto(producto)}>Quitar</button>
      </article>)}{productos.length === 0 && <p className="muted">Todavía no publicaste productos.</p>}</div>
    </section>
    <section className="dashboard-section"><div className="section-heading"><div><p className="eyebrow">Actividad</p><h2>Pedidos recibidos</h2></div></div>
      {pedidos.length === 0 ? <p className="muted">Cuando te hagan pedidos van a aparecer acá.</p> : <div className="orders-list">{pedidos.map((pedido) => <article className="order-row coop-order" key={pedido.id}><div><strong>{pedido.codigo}</strong><span className="muted">{new Date(pedido.creado_en).toLocaleDateString('es-AR')}</span></div><span className={`state-pill state-${pedido.estado}`}>{pedido.estado}</span><strong>${pedido.total.toLocaleString('es-AR')}</strong>{pedido.estado !== 'entregado' && <button className="button secondary" onClick={() => void cambiarEstado(pedido)}>{pedido.estado === 'recibido' ? 'Marcar preparado' : 'Marcar entregado'}</button>}</article>)}</div>}
    </section>
    <section className="dashboard-section"><div className="section-heading"><div><p className="eyebrow">Reporte</p><h2>Ventas por producto</h2></div><label className="month-picker">Mes<input type="month" value={mes} onChange={(evento) => setMes(evento.target.value)} /></label></div>
      {ventas.length === 0 ? <p className="muted">No hay ventas entregadas en este mes.</p> : <div className="sales-table-wrap"><table><thead><tr><th>Producto</th><th>Unidades</th><th>Total vendido</th></tr></thead><tbody>{ventas.map((venta) => <tr key={venta.producto_id}><td>{venta.producto}</td><td>{venta.unidades_vendidas}</td><td>${venta.total_vendido.toLocaleString('es-AR')}</td></tr>)}</tbody></table></div>}
    </section>
  </main>;
}

export default function App(): React.JSX.Element {
  const dispatch = useDispatch<AppDispatch>();
  const usuario = useSelector((estado: RootState) => estado.sesion.usuario);
  if (!usuario) return <FormularioAcceso />;
  return <><Cabecera usuario={usuario} salir={() => dispatch(cerrar())} />{usuario.rol === 'cooperativa' ? <PanelCooperativa /> : <PanelComprador />}</>;
}
