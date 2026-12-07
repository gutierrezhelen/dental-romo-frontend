import { useEffect, useMemo, useState } from 'react';

import {
    Package,
    ArrowLeftRight,
    Plus,
    Search,
    Filter,
    Pencil
} from 'lucide-react';

import '../styles/InventarioDoctora.css';
import '../styles/Paginador.css';

import ModalNuevoProducto from '../components/ModalNuevoProducto';
import ModalNuevoMovimiento from '../components/ModalNuevoMovimiento';
import Paginador from '../components/Paginador';
import AlertaDentalRomo from '../components/AlertaDentalRomo';

import api from '../../../api/axios';

const POR_PAGINA = 7;

const normalizar = (valor) =>
    String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

const InventarioDoctora = () => {
    const [seccionActiva, setSeccionActiva] = useState('productos');

    const [modalProductoAbierto, setModalProductoAbierto] = useState(false);
    const [modalEditarProducto, setModalEditarProducto] = useState(false);
    const [productoEditar, setProductoEditar] = useState(null);
    const [modalMovimientoAbierto, setModalMovimientoAbierto] = useState(false);

    const [productos, setProductos] = useState([]);
    const [movimientos, setMovimientos] = useState([]);
    const [cargando, setCargando] = useState(true);

    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [filtroTipo, setFiltroTipo] = useState('');
    const [paginaActual, setPaginaActual] = useState(1);

    // ==========================================
    // ALERTAS
    // ==========================================
    const [alerta, setAlerta] = useState(null);

    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ tipo, titulo, mensaje });
    };

    const cerrarAlerta = () => {
        setAlerta(null);
    };

    // ==========================================
    // CARGAR PRODUCTOS Y MOVIMIENTOS
    // ==========================================
    const cargarInventario = async (mostrarError = true) => {
        setCargando(true);

        try {
            const [
                respuestaProductos,
                respuestaMovimientos
            ] = await Promise.all([
                api.get('/doctora/inventario'),
                api.get('/doctora/movimientos-inventario')
            ]);

            setProductos(
                Array.isArray(respuestaProductos.data)
                    ? respuestaProductos.data
                    : []
            );

            setMovimientos(
                Array.isArray(respuestaMovimientos.data)
                    ? respuestaMovimientos.data
                    : []
            );

            return true;

        } catch (error) {
            console.error(
                'Error al cargar inventario:',
                error.response?.data || error.message
            );

            if (mostrarError) {
                mostrarAlerta(
                    'error',
                    'No se pudo cargar el inventario',
                    error.response?.data?.message ||
                    'No fue posible cargar los productos y movimientos. Verifica la conexión con el servidor e inténtalo nuevamente.'
                );
            }

            return false;

        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarInventario();
    }, []);

    // ==========================================
    // ABRIR EDICIÓN DE PRODUCTO
    // ==========================================
    const abrirEdicionProducto = (producto) => {
        setProductoEditar(producto);
        setModalEditarProducto(true);
    };

    const cerrarEdicionProducto = () => {
        setModalEditarProducto(false);
        setProductoEditar(null);
    };

    const guardarEdicionProducto = async () => {
        cerrarEdicionProducto();
        await cargarInventario(false);
    };

    // ==========================================
    // FILTRAR INFORMACIÓN
    // ==========================================
    const datosActuales = useMemo(() => {
        const texto = normalizar(busqueda);

        if (seccionActiva === 'productos') {
            return productos.filter((p) => {
                const coincideTexto =
                    !texto ||
                    normalizar([
                        p.nombre,
                        p.descripcion,
                        p.unidad_medida,
                        p.estado
                    ].join(' ')).includes(texto);

                const coincideEstado =
                    !filtroEstado ||
                    String(p.id_estatus) === filtroEstado;

                return coincideTexto && coincideEstado;
            });
        }

        return movimientos.filter((m) => {
            const coincideTexto =
                !texto ||
                normalizar([
                    m.producto,
                    m.tipo_movimiento,
                    m.motivo,
                    m.responsable
                ].join(' ')).includes(texto);

            const coincideTipo =
                !filtroTipo ||
                normalizar(m.tipo_movimiento) === filtroTipo;

            return coincideTexto && coincideTipo;
        });

    }, [
        productos,
        movimientos,
        busqueda,
        filtroEstado,
        filtroTipo,
        seccionActiva
    ]);

    // ==========================================
    // PAGINACIÓN
    // ==========================================
    const totalPaginas = Math.max(
        1,
        Math.ceil(datosActuales.length / POR_PAGINA)
    );

    useEffect(() => {
        if (paginaActual > totalPaginas) {
            setPaginaActual(totalPaginas);
        }
    }, [paginaActual, totalPaginas]);

    const datosPaginados = datosActuales.slice(
        (paginaActual - 1) * POR_PAGINA,
        paginaActual * POR_PAGINA
    );

    const cambiarPagina = (nuevaPagina) => {
        setPaginaActual(nuevaPagina);
    };

    // ==========================================
    // CAMBIAR PESTAÑA
    // ==========================================
    const cambiarSeccion = (seccion) => {
        setSeccionActiva(seccion);
        setBusqueda('');
        setFiltroEstado('');
        setFiltroTipo('');
        setPaginaActual(1);
    };

    // ==========================================
    // FORMATEAR FECHA Y HORA
    // ==========================================
    const fechaLegible = (fecha) => {
        if (!fecha) return '—';

        const texto = String(fecha).trim();

        const coincidencia = texto.match(
            /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/
        );

        if (!coincidencia) {
            return texto;
        }

        const [
            ,
            anio,
            mes,
            dia,
            hora,
            minutos
        ] = coincidencia;

        const horaNumero = Number(hora);
        const hora12 = horaNumero % 12 || 12;

        const periodo = horaNumero >= 12
            ? 'p. m.'
            : 'a. m.';

        return `${dia}/${mes}/${anio}, ${String(hora12).padStart(2, '0')}:${minutos} ${periodo}`;
    };

    return (
        <div className="inventario-doctora">

            <main className="inventario-content">

                <header className="inventario-header">
                    <div className="inventario-header-texto">
                        <h1>Inventario</h1>

                        <p className="inventario-description">
                            Control de productos y movimientos del inventario de la clínica.
                        </p>
                    </div>
                </header>

                {/* PESTAÑAS */}
                <section className="inventario-tabs">

                    <button
                        type="button"
                        className={`inventario-tab ${
                            seccionActiva === 'productos' ? 'active' : ''
                        }`}
                        onClick={() => cambiarSeccion('productos')}
                    >
                        <Package size={19} />
                        <span>Productos</span>
                    </button>

                    <button
                        type="button"
                        className={`inventario-tab ${
                            seccionActiva === 'movimientos' ? 'active' : ''
                        }`}
                        onClick={() => cambiarSeccion('movimientos')}
                    >
                        <ArrowLeftRight size={19} />
                        <span>Movimientos</span>
                    </button>

                </section>

                {/* PRODUCTOS */}
                {seccionActiva === 'productos' && (
                    <section className="inventario-panel">

                        <div className="inventario-panel-header">
                            <div>
                                <h2>Productos</h2>
                                <p>
                                    Consulta y administra los productos disponibles en el inventario.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="new-product-button"
                                onClick={() => setModalProductoAbierto(true)}
                            >
                                <Plus size={18} />
                                <span>Nuevo producto</span>
                            </button>
                        </div>

                        <div className="inventario-toolbar">

                            <div className="inventory-search-box">
                                <Search size={19} />

                                <input
                                    type="text"
                                    placeholder="Buscar producto..."
                                    value={busqueda}
                                    onChange={(e) => {
                                        setBusqueda(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                />
                            </div>

                            <div className="inventory-filter-box">
                                <Filter size={18} />

                                <select
                                    value={filtroEstado}
                                    onChange={(e) => {
                                        setFiltroEstado(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                >
                                    <option value="">Todos los estados</option>

                                    {[
                                        ...new Map(
                                            productos.map((p) => [
                                                String(p.id_estatus),
                                                {
                                                    id: p.id_estatus,
                                                    nombre: p.estado
                                                }
                                            ])
                                        ).values()
                                    ].map((e) => (
                                        <option key={e.id} value={e.id}>
                                            {e.nombre || `Estado ${e.id}`}
                                        </option>
                                    ))}
                                </select>
                            </div>

                        </div>

                        {/* TABLA DE PRODUCTOS */}
                        <div className="inventory-table-container">

                            <table className="inventory-table">

                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Cantidad</th>
                                        <th>Stock mínimo</th>
                                        <th>Unidad de medida</th>
                                        <th>Estado</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {cargando ? (
                                        <tr>
                                            <td colSpan="6" className="empty-inventory-table">
                                                Cargando productos...
                                            </td>
                                        </tr>

                                    ) : datosPaginados.length > 0 ? (

                                        datosPaginados.map((p) => (
                                            <tr key={p.id_producto}>
                                                <td>{p.nombre}</td>
                                                <td>{p.cantidad}</td>
                                                <td>{p.stock_minimo}</td>
                                                <td>{p.unidad_medida}</td>
                                                <td>{p.estado || '—'}</td>

                                                <td>
                                                    <div className="product-actions">

                                                        {/* ESPACIO FIJO DEL LÁPIZ */}
                                                        <button
                                                            type="button"
                                                            className="patient-action-icon-button patient-edit-button"
                                                            title="Editar producto"
                                                            aria-label={`Editar ${p.nombre}`}
                                                            onClick={() => abrirEdicionProducto(p)}
                                                        >
                                                            <Pencil size={18} />
                                                        </button>

                                                        {/* ESPACIO FIJO DE LA ETIQUETA */}
                                                        {Number(p.cantidad) <= Number(p.stock_minimo) && (
                                                            <span className="stock-bajo-badge">
                                                                <span className="stock-bajo-punto"></span>
                                                                Stock bajo
                                                            </span>
                                                        )}

                                                    </div>
                                                </td>
                                            </tr>
                                        ))

                                    ) : (
                                        <tr>
                                            <td colSpan="6" className="empty-inventory-table">
                                                <div className="empty-inventory-content">
                                                    <Package size={36} />
                                                    <p>No hay productos para mostrar</p>
                                                    <span>
                                                        Los productos registrados aparecerán en este espacio.
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                </tbody>

                            </table>

                        </div>

                        <Paginador
                            paginaActual={paginaActual}
                            totalPaginas={totalPaginas}
                            cambiarPagina={cambiarPagina}
                            activo={datosActuales.length > POR_PAGINA}
                        />

                    </section>
                )}

                {/* MOVIMIENTOS */}
                {seccionActiva === 'movimientos' && (
                    <section className="inventario-panel">

                        <div className="inventario-panel-header">
                            <div>
                                <h2>Movimientos de inventario</h2>
                                <p>
                                    Consulta las entradas y salidas realizadas en el inventario.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="new-movement-button"
                                onClick={() => setModalMovimientoAbierto(true)}
                            >
                                <Plus size={18} />
                                <span>Registrar movimiento</span>
                            </button>
                        </div>

                        <div className="inventario-toolbar">

                            <div className="inventory-search-box">
                                <Search size={19} />

                                <input
                                    type="text"
                                    placeholder="Buscar movimiento..."
                                    value={busqueda}
                                    onChange={(e) => {
                                        setBusqueda(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                />
                            </div>

                            <div className="inventory-filter-box">
                                <Filter size={18} />

                                <select
                                    value={filtroTipo}
                                    onChange={(e) => {
                                        setFiltroTipo(e.target.value);
                                        setPaginaActual(1);
                                    }}
                                >
                                    <option value="">Todos los movimientos</option>
                                    <option value="entrada">Entrada</option>
                                    <option value="salida">Salida</option>
                                </select>
                            </div>

                        </div>

                        {/* TABLA DE MOVIMIENTOS */}
                        <div className="inventory-table-container">

                            <table className="inventory-table">

                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Tipo</th>
                                        <th>Cantidad</th>
                                        <th>Fecha</th>
                                        <th>Motivo</th>
                                        <th>Responsable</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {cargando ? (
                                        <tr>
                                            <td colSpan="6" className="empty-inventory-table">
                                                Cargando movimientos...
                                            </td>
                                        </tr>

                                    ) : datosPaginados.length > 0 ? (

                                        datosPaginados.map((m) => (
                                            <tr key={m.id_movimiento}>
                                                <td>{m.producto}</td>
                                                <td>{m.tipo_movimiento}</td>
                                                <td>{m.cantidad}</td>
                                                <td>{fechaLegible(m.fecha)}</td>
                                                <td>{m.motivo}</td>
                                                <td>{m.responsable || '—'}</td>
                                            </tr>
                                        ))

                                    ) : (
                                        <tr>
                                            <td colSpan="6" className="empty-inventory-table">
                                                <div className="empty-inventory-content">
                                                    <ArrowLeftRight size={36} />
                                                    <p>No hay movimientos para mostrar</p>
                                                    <span>
                                                        Las entradas y salidas registradas aparecerán en este espacio.
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                </tbody>

                            </table>

                        </div>

                        <Paginador
                            paginaActual={paginaActual}
                            totalPaginas={totalPaginas}
                            cambiarPagina={cambiarPagina}
                            activo={datosActuales.length > POR_PAGINA}
                        />

                    </section>
                )}

            </main>

            {/* MODAL NUEVO PRODUCTO */}
            {modalProductoAbierto && (
                <ModalNuevoProducto
                    cerrarModal={() => setModalProductoAbierto(false)}
                    mostrarAlerta={mostrarAlerta}
                    alGuardar={async () => {
                        setModalProductoAbierto(false);
                        await cargarInventario(false);
                    }}
                />
            )}

            {/* MODAL EDITAR PRODUCTO */}
            {modalEditarProducto && productoEditar && (
                <ModalNuevoProducto
                    producto={productoEditar}
                    cerrarModal={cerrarEdicionProducto}
                    mostrarAlerta={mostrarAlerta}
                    alGuardar={guardarEdicionProducto}
                />
            )}

            {/* MODAL NUEVO MOVIMIENTO */}
            {modalMovimientoAbierto && (
                <ModalNuevoMovimiento
                    cerrarModal={() => setModalMovimientoAbierto(false)}
                    mostrarAlerta={mostrarAlerta}
                    alGuardar={async () => {
                        setModalMovimientoAbierto(false);
                        await cargarInventario(false);
                    }}
                />
            )}

            {/* ALERTAS DENTAL ROMO */}
            {alerta && (
                <AlertaDentalRomo
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    tipo={alerta.tipo}
                    confirmar={false}
                    textoConfirmar="Aceptar"
                    alConfirmar={cerrarAlerta}
                />
            )}

        </div>
    );
};

export default InventarioDoctora;