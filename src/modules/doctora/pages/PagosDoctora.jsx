
import { useEffect, useMemo, useState } from 'react';

import {
    CreditCard,
    Plus,
    Search,
    CalendarDays,
    Filter,
    Brush,
    Pencil,
    LoaderCircle,
} from 'lucide-react';

import api from '../../../api/axios';

import '../styles/PagosDoctora.css';
import '../styles/Paginador.css';

import ModalNuevoPago from '../components/ModalNuevoPago';
import Paginador from '../components/Paginador';
import AlertaDentalRomo from '../components/AlertaDentalRomo';

const PAGOS_POR_PAGINA = 7;

/* Normalizar textos para búsqueda. */
const normalizarTexto = (texto) =>
    String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

/* Obtener fecha. */
const obtenerFecha = (fecha) =>
    fecha ? String(fecha).slice(0, 10) : '';

/* Formatear moneda mexicana. */
const formatearMonto = (monto) => {
    const valor = Number(monto);

    return Number.isFinite(valor)
        ? valor.toLocaleString('es-MX', {
            style: 'currency',
            currency: 'MXN',
        })
        : '$0.00';
};

const PagosDoctora = () => {

    // Modales.
    const [modalAbierto, setModalAbierto] = useState(false);
    const [modalEditar, setModalEditar] = useState(false);

    // Datos.
    const [pagos, setPagos] = useState([]);
    const [estatus, setEstatus] = useState([]);
    const [pagoSeleccionado, setPagoSeleccionado] = useState(null);

    // Carga.
    const [cargando, setCargando] = useState(true);

    // Filtros.
    const [busqueda, setBusqueda] = useState('');
    const [fechaFiltro, setFechaFiltro] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState('');

    // Paginación.
    const [paginaActual, setPaginaActual] = useState(1);

    // Alertas.
    const [alerta, setAlerta] = useState(null);

    /*
    |--------------------------------------------------------------------------
    | Alertas
    |--------------------------------------------------------------------------
    */

    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({
            tipo,
            titulo,
            mensaje,
        });
    };

    const cerrarAlerta = () => {
        setAlerta(null);
    };

    /*
    |--------------------------------------------------------------------------
    | Consultar pagos y opciones
    |--------------------------------------------------------------------------
    */

    const cargarPagos = async (mostrarError = true) => {

        setCargando(true);

        try {

            const [
                respuestaPagos,
                respuestaOpciones
            ] = await Promise.all([

                api.get('/doctora/pagos'),

                api.get('/doctora/pagos/opciones')

            ]);

            const datosPagos = Array.isArray(respuestaPagos.data)
                ? respuestaPagos.data
                : Array.isArray(respuestaPagos.data?.data)
                    ? respuestaPagos.data.data
                    : [];

            const datosOpciones = respuestaOpciones.data || {};

            // Obtener tratamientos disponibles.
            const tratamientos = Array.isArray(datosOpciones.tratamientos)
                ? datosOpciones.tratamientos
                : [];

            // Obtener estados disponibles.
            const datosEstatus = Array.isArray(datosOpciones.estatus)
                ? datosOpciones.estatus
                : [];

            /*
             * Relacionar cada pago con su tratamiento.
             *
             * Si la respuesta de pagos no contiene costo_total,
             * se recupera desde las opciones de tratamientos
             * utilizando id_tratamiento.
             */
            const pagosNormalizados = datosPagos.map((pago) => {

                const tratamientoRelacionado = tratamientos.find(
                    (tratamiento) =>
                        Number(tratamiento.id_tratamiento) ===
                        Number(pago.id_tratamiento)
                );

                const costoTotal =
                    pago.costo_total ??
                    pago.tratamiento_costo_total ??
                    pago.costo_tratamiento ??
                    tratamientoRelacionado?.costo_total ??
                    null;

                return {
                    ...pago,
                    costo_total: costoTotal,
                };

            });

            setPagos(pagosNormalizados);
            setEstatus(datosEstatus);

            return true;

        } catch (error) {

            console.error(
                'Error al cargar pagos:',
                error.response?.data || error.message
            );

            if (mostrarError) {

                mostrarAlerta(
                    'error',
                    'No se pudieron cargar los pagos',
                    error.response?.data?.message ||
                    'Verifica la conexión con el servidor e inténtalo nuevamente.'
                );

            }

            return false;

        } finally {

            setCargando(false);

        }
    };

    useEffect(() => {
        cargarPagos();
    }, []);

    /*
    |--------------------------------------------------------------------------
    | Buscador y filtros
    |--------------------------------------------------------------------------
    */

    const pagosFiltrados = useMemo(() => {

        const textoBusqueda = normalizarTexto(busqueda);

        return pagos.filter((pago) => {

            const nombrePaciente = [
                pago.paciente_nombre,
                pago.paciente_apellidos,
            ]
                .filter(Boolean)
                .join(' ');

            const textoPago = normalizarTexto([

                pago.id_pago,
                nombrePaciente,
                pago.concepto,
                pago.nombre_tratamiento,
                pago.tipo_pago,
                pago.referencia,
                pago.estado,
                pago.monto_abono,
                pago.costo_total,

            ].join(' '));

            const coincideBusqueda =
                !textoBusqueda ||
                textoPago.includes(textoBusqueda);

            const fechaPago = obtenerFecha(
                pago.fecha_pago
            );

            const coincideFecha =
                !fechaFiltro ||
                fechaPago === fechaFiltro;

            const coincideEstado =
                !estadoFiltro ||
                String(pago.id_estatus) === String(estadoFiltro);

            return (
                coincideBusqueda &&
                coincideFecha &&
                coincideEstado
            );

        });

    }, [
        pagos,
        busqueda,
        fechaFiltro,
        estadoFiltro
    ]);

    /*
    |--------------------------------------------------------------------------
    | Paginación
    |--------------------------------------------------------------------------
    */

    const totalPaginas = Math.max(
        1,
        Math.ceil(
            pagosFiltrados.length / PAGOS_POR_PAGINA
        )
    );

    useEffect(() => {

        if (paginaActual > totalPaginas) {
            setPaginaActual(totalPaginas);
        }

    }, [paginaActual, totalPaginas]);

    const indiceInicial =
        (paginaActual - 1) * PAGOS_POR_PAGINA;

    const pagosPaginados = pagosFiltrados.slice(
        indiceInicial,
        indiceInicial + PAGOS_POR_PAGINA
    );

    const cambiarPagina = (nuevaPagina) => {

        if (
            nuevaPagina >= 1 &&
            nuevaPagina <= totalPaginas
        ) {
            setPaginaActual(nuevaPagina);
        }

    };

    /*
    |--------------------------------------------------------------------------
    | Limpiar filtros
    |--------------------------------------------------------------------------
    */

    const limpiarFiltros = () => {

        setBusqueda('');
        setFechaFiltro('');
        setEstadoFiltro('');
        setPaginaActual(1);

    };

    /*
    |--------------------------------------------------------------------------
    | Registrar pago
    |--------------------------------------------------------------------------
    */

    const abrirRegistro = () => {
        setModalAbierto(true);
    };

    const cerrarRegistro = () => {
        setModalAbierto(false);
    };

    const pagoGuardado = async () => {

        setModalAbierto(false);

        limpiarFiltros();

        const actualizado = await cargarPagos(false);

        if (actualizado) {

            mostrarAlerta(
                'success',
                '¡Pago registrado!',
                'El pago se guardó correctamente.'
            );

        } else {

            mostrarAlerta(
                'success',
                'Pago registrado',
                'El pago se registró correctamente, pero no fue posible actualizar el listado.'
            );

        }
    };

    /*
    |--------------------------------------------------------------------------
    | Editar pago
    |--------------------------------------------------------------------------
    */

    const abrirEdicion = (pago) => {

        setPagoSeleccionado(pago);

        setModalEditar(true);

    };

    const cerrarEdicion = () => {

        setModalEditar(false);

        setPagoSeleccionado(null);

    };

    /*
    |--------------------------------------------------------------------------
    | Pago actualizado
    |--------------------------------------------------------------------------
    */

    const pagoActualizado = async () => {

        setModalEditar(false);

        setPagoSeleccionado(null);

        limpiarFiltros();

        const actualizado = await cargarPagos(false);

        if (actualizado) {

            mostrarAlerta(
                'success',
                '¡Cambios guardados!',
                'La información del pago se actualizó correctamente.'
            );

        } else {

            mostrarAlerta(
                'success',
                'Pago actualizado',
                'El pago se actualizó correctamente, pero no fue posible recargar el listado.'
            );

        }
    };

    /*
    |--------------------------------------------------------------------------
    | Vista
    |--------------------------------------------------------------------------
    */

    return (

        <div className="pagos-doctora">

            <main className="pagos-content">

                {/* Encabezado */}

                <header className="pagos-header">

                    <div className="pagos-header-texto">

                        <h1>Pagos</h1>

                        <p className="pagos-description">
                            Control y seguimiento de los pagos realizados en la clínica.
                        </p>

                    </div>

                    <button
                        className="new-payment-button"
                        type="button"
                        onClick={abrirRegistro}
                    >

                        <Plus size={19} />

                        <span>Registrar pago</span>

                    </button>

                </header>

                {/* Buscador y filtros */}

                <section className="pagos-toolbar">

                    <div className="payment-search-box">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Buscar pago..."
                            aria-label="Buscar pago"
                            value={busqueda}
                            onChange={(e) => {

                                setBusqueda(e.target.value);

                                setPaginaActual(1);

                            }}
                        />

                    </div>

                    {/* Calendario */}

                    <div className="payment-filter-box">

                        <CalendarDays size={18} />

                        <input
                            type="date"
                            aria-label="Filtrar pagos por fecha"
                            value={fechaFiltro}
                            onChange={(e) => {

                                setFechaFiltro(e.target.value);

                                setPaginaActual(1);

                            }}
                        />

                    </div>

                    {/* Estado del pago */}

                    <div className="payment-filter-box">

                        <Filter size={18} />

                        <select
                            value={estadoFiltro}
                            onChange={(e) => {

                                setEstadoFiltro(e.target.value);

                                setPaginaActual(1);

                            }}
                            aria-label="Filtrar por estado del pago"
                        >

                            <option value="">
                                Todos los estados
                            </option>

                            {estatus.map((item) => (

                                <option
                                    key={item.id ?? item.id_estatus}
                                    value={item.id ?? item.id_estatus}
                                >
                                    {item.descripcion || item.label}
                                </option>

                            ))}

                        </select>

                    </div>

                    {/* Limpiar filtros */}

                    {(busqueda || fechaFiltro || estadoFiltro) && (

                        <button
                            type="button"
                            className="btn-limpiar-filtros"
                            onClick={limpiarFiltros}
                            title="Limpiar filtros"
                            aria-label="Limpiar filtros"
                        >

                            <Brush size={19} />

                        </button>

                    )}

                </section>

                {/* Tabla */}

                <section className="payments-table-section">

                    <div className="payments-table-title">

                        <div>

                            <h2>Listado de pagos</h2>

                            <p>
                                Consulta los pagos registrados en la clínica.
                            </p>

                            {!cargando && (

                                <p>

                                    {pagosFiltrados.length}{' '}

                                    {pagosFiltrados.length === 1
                                        ? 'pago encontrado'
                                        : 'pagos encontrados'}

                                </p>

                            )}

                        </div>

                    </div>

                    <div className="payments-table-container">

                        <table className="payments-table">

                            <thead>

                                <tr>

                                    <th>Paciente</th>
                                    <th>Concepto</th>
                                    <th>Monto total</th>
                                    <th>Abono</th>
                                    <th>Fecha</th>
                                    <th>Tipo de pago</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>

                                </tr>

                            </thead>

                            <tbody>

                                {cargando ? (

                                    <tr>

                                        <td
                                            colSpan="8"
                                            className="empty-payments-table"
                                        >

                                            <div className="empty-payments-content">

                                                <LoaderCircle
                                                    size={28}
                                                    className="icono-cargando"
                                                />

                                                <p>Cargando pagos...</p>

                                            </div>

                                        </td>

                                    </tr>

                                ) : pagosPaginados.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan="8"
                                            className="empty-payments-table"
                                        >

                                            <div className="empty-payments-content">

                                                <CreditCard size={34} />

                                                <p>
                                                    {pagos.length > 0
                                                        ? 'No se encontraron pagos'
                                                        : 'No hay pagos registrados'}
                                                </p>

                                                <span>
                                                    {pagos.length > 0
                                                        ? 'Prueba con otra búsqueda, fecha o estado.'
                                                        : 'Los pagos registrados aparecerán aquí.'}
                                                </span>

                                            </div>

                                        </td>

                                    </tr>

                                ) : (

                                    pagosPaginados.map((pago) => (

                                        <tr key={pago.id_pago}>

                                            <td>

                                                {[
                                                    pago.paciente_nombre,
                                                    pago.paciente_apellidos,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' ') ||
                                                    'Paciente no disponible'}

                                            </td>

                                            <td>

                                                {pago.concepto ||
                                                    pago.nombre_tratamiento ||
                                                    '—'}

                                            </td>

                                            {/* Primero: monto total */}

                                            <td>

                                                {formatearMonto(
                                                    pago.costo_total
                                                )}

                                            </td>

                                            {/* Segundo: abono */}

                                            <td>

                                                {formatearMonto(
                                                    pago.monto_abono
                                                )}

                                            </td>

                                            <td>

                                                {obtenerFecha(
                                                    pago.fecha_pago
                                                ) || '—'}

                                            </td>

                                            <td>

                                                {pago.tipo_pago || '—'}

                                            </td>

                                            <td>

                                                {pago.estado || '—'}

                                            </td>

                                            {/* Acciones */}

                                            <td>

                                                <div className="pagos-acciones">

                                                    <button
                                                        type="button"
                                                        title="Editar pago"
                                                        aria-label="Editar pago"
                                                        onClick={() => abrirEdicion(pago)}
                                                        className="patient-action-icon-button patient-edit-button"
                                                    >

                                                        <Pencil size={17} />

                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    ))

                                )}

                            </tbody>

                        </table>

                    </div>

                    {/* Paginador */}

                    <Paginador
                        paginaActual={paginaActual}
                        totalPaginas={totalPaginas}
                        cambiarPagina={cambiarPagina}
                        activo={
                            !cargando &&
                            pagosFiltrados.length > 0
                        }
                    />

                </section>

            </main>

            {/* Modal para registrar */}

            {modalAbierto && (

                <ModalNuevoPago
                    cerrarModal={cerrarRegistro}
                    onGuardado={pagoGuardado}
                />

            )}

            {/* Modal para editar */}

            {modalEditar && pagoSeleccionado && (

                <ModalNuevoPago
                    pago={pagoSeleccionado}
                    cerrarModal={cerrarEdicion}
                    onGuardado={pagoActualizado}
                />

            )}

            {/* Alertas */}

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

export default PagosDoctora;
