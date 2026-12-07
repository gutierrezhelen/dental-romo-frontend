
import {
    useEffect,
    useMemo,
    useState,
    useCallback
} from 'react';

import {
    Package,
    Plus,
    Search
} from 'lucide-react';

// ESTILOS COMPARTIDOS
import '../../doctora/styles/InventarioDoctora.css';
import '../../doctora/styles/Paginador.css';

// COMPONENTES COMPARTIDOS
import ModalNuevoProducto from '../../doctora/components/ModalNuevoProducto';
import Paginador from '../../doctora/components/Paginador';
import AlertaDentalRomo from '../../doctora/components/AlertaDentalRomo';

import api from '../../../api/axios';

const POR_PAGINA = 7;

// ======================================================
// NORMALIZAR TEXTO
// ======================================================

const normalizar = (valor) =>
    String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

// ======================================================
// COMPONENTE PRINCIPAL
// ======================================================

const InventarioSecretaria = () => {

    // MODAL
    const [modalProductoAbierto, setModalProductoAbierto] = useState(false);

    // PRODUCTOS
    const [productos, setProductos] = useState([]);

    // CARGA
    const [cargando, setCargando] = useState(true);

    // BÚSQUEDA
    const [busqueda, setBusqueda] = useState('');

    // PAGINACIÓN
    const [paginaActual, setPaginaActual] = useState(1);

    // ALERTAS
    const [alerta, setAlerta] = useState(null);

    // ==================================================
    // MOSTRAR ALERTAS
    // ==================================================

    const mostrarAlerta = (tipo, titulo, mensaje) => {

        setAlerta({
            tipo,
            titulo,
            mensaje
        });

    };

    const cerrarAlerta = () => {
        setAlerta(null);
    };

    // ==================================================
    // CARGAR PRODUCTOS
    // ==================================================

    const cargarProductos = useCallback(async (mostrarError = true) => {

        setCargando(true);

        try {

            const respuesta = await api.get('/doctora/inventario');

            setProductos(
                Array.isArray(respuesta.data)
                    ? respuesta.data
                    : []
            );

            return true;

        } catch (error) {

            console.error(
                'Error al cargar productos:',
                error.response?.data || error.message
            );

            if (mostrarError) {

                mostrarAlerta(
                    'error',
                    'No se pudieron cargar los productos',
                    error.response?.data?.message ||
                    'No fue posible consultar los productos. Verifica la conexión con el servidor e inténtalo nuevamente.'
                );

            }

            return false;

        } finally {

            setCargando(false);

        }

    }, []);

    // ==================================================
    // CARGAR INFORMACIÓN AL ENTRAR
    // ==================================================

    useEffect(() => {

        cargarProductos();

    }, [cargarProductos]);

    // ==================================================
    // BUSCAR PRODUCTOS
    // ==================================================

    const productosFiltrados = useMemo(() => {

        const texto = normalizar(busqueda);

        return productos.filter((producto) => {

            return normalizar([
                producto.nombre,
                producto.descripcion,
                producto.unidad_medida
            ].join(' ')).includes(texto);

        });

    }, [productos, busqueda]);

    // ==================================================
    // PAGINACIÓN
    // ==================================================

    const totalPaginas = Math.max(
        1,
        Math.ceil(productosFiltrados.length / POR_PAGINA)
    );

    const paginaSegura = Math.min(
        paginaActual,
        totalPaginas
    );

    const productosPaginados = productosFiltrados.slice(
        (paginaSegura - 1) * POR_PAGINA,
        paginaSegura * POR_PAGINA
    );

    const cambiarPagina = (nuevaPagina) => {

        setPaginaActual(nuevaPagina);

    };

    // ==================================================
    // REGISTRAR NUEVO PRODUCTO
    // ==================================================

    const guardarNuevoProducto = async () => {

        setModalProductoAbierto(false);

        await cargarProductos(false);

        setPaginaActual(1);

        mostrarAlerta(
            'success',
            '¡Producto registrado!',
            'El producto se agregó correctamente al inventario de Dental Romo.'
        );

    };

    // ==================================================
    // RENDERIZADO
    // ==================================================

    return (

        <div className="inventario-doctora">

            <main className="inventario-content">

                {/* ENCABEZADO */}

                <header className="inventario-header">

                    <div className="inventario-header-texto">

                        <h1>Inventario</h1>

                        <p className="inventario-description">
                            Registro y consulta de productos del inventario de la clínica.
                        </p>

                    </div>

                </header>

                {/* SECCIÓN DE PRODUCTOS */}

                <section className="inventario-panel">

                    {/* ENCABEZADO DE PRODUCTOS */}

                    <div className="inventario-panel-header">

                        <div>

                            <h2>Productos</h2>

                            <p>
                                Registra nuevos productos para el inventario de la clínica.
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

                    {/* BÚSQUEDA */}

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

                    </div>

                    {/* TABLA DE PRODUCTOS */}

                    <div className="inventory-table-container">

                        <table className="inventory-table">

                            <thead>

                                <tr>
                                    <th>Producto</th>
                                    <th>Descripción</th>
                                    <th>Unidad de medida</th>
                                </tr>

                            </thead>

                            <tbody>

                                {cargando ? (

                                    <tr>

                                        <td
                                            colSpan="3"
                                            className="empty-inventory-table"
                                        >
                                            Cargando productos...
                                        </td>

                                    </tr>

                                ) : productosPaginados.length > 0 ? (

                                    productosPaginados.map((producto) => (

                                        <tr key={producto.id_producto}>

                                            <td>
                                                {producto.nombre || '—'}
                                            </td>

                                            <td>
                                                {producto.descripcion || '—'}
                                            </td>

                                            <td>
                                                {producto.unidad_medida || '—'}
                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>

                                        <td
                                            colSpan="3"
                                            className="empty-inventory-table"
                                        >

                                            <div className="empty-inventory-content">

                                                <Package size={36} />

                                                <p>
                                                    {busqueda
                                                        ? 'No se encontraron productos'
                                                        : 'No hay productos registrados'}
                                                </p>

                                                <span>
                                                    Los productos que registres aparecerán en este espacio.
                                                </span>

                                            </div>

                                        </td>

                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                    {/* PAGINADOR */}

                    <Paginador
                        paginaActual={paginaSegura}
                        totalPaginas={totalPaginas}
                        cambiarPagina={cambiarPagina}
                        activo={productosFiltrados.length > POR_PAGINA}
                    />

                </section>

            </main>

            {/* ========================================== */}
            {/* MODAL NUEVO PRODUCTO */}
            {/* ========================================== */}

            {modalProductoAbierto && (

                <ModalNuevoProducto
                    cerrarModal={() => setModalProductoAbierto(false)}
                    mostrarAlerta={mostrarAlerta}
                    alGuardar={guardarNuevoProducto}
                />

            )}

            {/* ========================================== */}
            {/* ALERTAS DENTAL ROMO */}
            {/* ========================================== */}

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

export default InventarioSecretaria;
