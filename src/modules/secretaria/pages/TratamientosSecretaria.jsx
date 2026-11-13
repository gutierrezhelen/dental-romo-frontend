
import {
    Stethoscope,
    Plus,
    Search,
    Filter,
    Pencil
} from 'lucide-react';

import {
    useState,
    useEffect,
    useCallback,
    useMemo
} from 'react';

// ESTILOS COMPARTIDOS
import '../../doctora/styles/TratamientosDoctora.css';
import '../../doctora/styles/Paginador.css';

// COMPONENTES COMPARTIDOS
import ModalNuevoTratamiento from '../../doctora/components/ModalNuevoTratamiento';
import AlertaDentalRomo from '../../doctora/components/AlertaDentalRomo';
import Paginador from '../../doctora/components/Paginador';

import api from '../../../api/axios';

const POR_PAGINA = 7;

// Obtener nombre del paciente.
const obtenerNombrePaciente = (tratamiento) => {
    const paciente = tratamiento?.paciente;

    if (!paciente) {
        return 'Sin paciente';
    }

    return `${paciente.nombre || ''} ${paciente.apellidos || ''}`.trim();
};

// Obtener estado del tratamiento.
const obtenerEstado = (tratamiento) => {
    if (tratamiento?.estatus?.descripcion) {
        return tratamiento.estatus.descripcion;
    }

    const estados = {
        1: 'Activo',
        4: 'Cancelado',
        5: 'Finalizado'
    };

    return estados[Number(tratamiento?.id_estatus)] || 'Sin estado';
};

const TratamientosSecretaria = () => {

    // MODALES
    const [modalAbierto, setModalAbierto] = useState(false);
    const [modalEditar, setModalEditar] = useState(false);

    // TRATAMIENTOS
    const [tratamientos, setTratamientos] = useState([]);
    const [tratamientoSeleccionado, setTratamientoSeleccionado] = useState(null);

    // BÚSQUEDA, FILTROS Y PAGINACIÓN
    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [paginaActual, setPaginaActual] = useState(1);

    // CARGA Y ERRORES
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    // ALERTAS
    const [alerta, setAlerta] = useState(null);

    // CARGAR TRATAMIENTOS
    const cargarTratamientos = useCallback(async () => {

        setCargando(true);
        setError('');

        try {

            const respuesta = await api.get('/doctora/tratamientos');

            const datos = Array.isArray(respuesta.data)
                ? respuesta.data
                : respuesta.data?.tratamientos || [];

            setTratamientos(datos);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'No se pudieron cargar los tratamientos.'
            );

        } finally {

            setCargando(false);

        }

    }, []);

    useEffect(() => {
        cargarTratamientos();
    }, [cargarTratamientos]);

    // MOSTRAR ALERTAS
    const mostrarAlerta = (opciones) => {
        setAlerta(opciones);
    };

    const cerrarAlerta = () => {
        setAlerta(null);
    };

    // ABRIR EDICIÓN
    const abrirEdicion = (tratamiento) => {

        setTratamientoSeleccionado(tratamiento);
        setModalEditar(true);

    };

    // CERRAR EDICIÓN
    const cerrarEdicion = () => {

        setModalEditar(false);
        setTratamientoSeleccionado(null);

    };

    // DESPUÉS DE REGISTRAR
    const guardarNuevoTratamiento = async () => {

        await cargarTratamientos();

        setPaginaActual(1);
        setModalAbierto(false);

        mostrarAlerta({
            titulo: '¡Tratamiento registrado!',
            mensaje: 'El tratamiento se guardó correctamente en Dental Romo.',
            tipo: 'success',
            confirmar: false,
            textoConfirmar: 'Aceptar'
        });

    };

    // DESPUÉS DE ACTUALIZAR
    const actualizarTratamiento = async () => {

        await cargarTratamientos();

        cerrarEdicion();

        mostrarAlerta({
            titulo: '¡Cambios guardados!',
            mensaje: 'La información del tratamiento se actualizó correctamente.',
            tipo: 'success',
            confirmar: false,
            textoConfirmar: 'Aceptar'
        });

    };

    // FILTRAR TRATAMIENTOS
    const tratamientosFiltrados = useMemo(() => {

        const textoBusqueda = busqueda.trim().toLowerCase();

        return tratamientos.filter((tratamiento) => {

            const texto = [
                obtenerNombrePaciente(tratamiento),
                tratamiento.nombre_tratamiento,
                tratamiento.diagnostico,
                tratamiento.descripcion
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            const coincideTexto = texto.includes(textoBusqueda);

            const estado = obtenerEstado(tratamiento).toLowerCase();

            const coincideEstado =
                !filtroEstado || estado.includes(filtroEstado);

            return coincideTexto && coincideEstado;

        });

    }, [tratamientos, busqueda, filtroEstado]);

    // PAGINACIÓN
    const totalPaginas = Math.max(
        1,
        Math.ceil(tratamientosFiltrados.length / POR_PAGINA)
    );

    const paginaSegura = Math.min(paginaActual, totalPaginas);

    const tratamientosPagina = tratamientosFiltrados.slice(
        (paginaSegura - 1) * POR_PAGINA,
        paginaSegura * POR_PAGINA
    );

    return (

        <div className="tratamientos-doctora">

            <main className="tratamientos-content">

                {/* ENCABEZADO */}

                <header className="tratamientos-header">

                    <div className="tratamientos-header-texto">

                        <h1>Tratamientos</h1>

                        <p className="tratamientos-description">
                            Consulta y administración de los tratamientos registrados.
                        </p>

                    </div>

                    <button
                        className="new-treatment-button"
                        type="button"
                        onClick={() => setModalAbierto(true)}
                    >
                        <Plus size={19} />
                        <span>Nuevo tratamiento</span>
                    </button>

                </header>

                {/* BÚSQUEDA Y FILTROS */}

                <section className="tratamientos-toolbar">

                    <div className="treatment-search-box">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Buscar tratamiento..."
                            value={busqueda}
                            onChange={(e) => {
                                setBusqueda(e.target.value);
                                setPaginaActual(1);
                            }}
                        />

                    </div>

                    <div className="treatment-filter-box">

                        <Filter size={18} />

                        <select
                            value={filtroEstado}
                            onChange={(e) => {
                                setFiltroEstado(e.target.value);
                                setPaginaActual(1);
                            }}
                        >
                            <option value="">Estado</option>
                            <option value="activo">Activo</option>
                            <option value="finalizado">Finalizado</option>
                            <option value="cancelado">Cancelado</option>
                        </select>

                    </div>

                </section>

                {/* TABLA DE TRATAMIENTOS */}

                <section className="treatments-table-section">

                    <div className="treatments-table-title">

                        <div>

                            <h2>Listado de tratamientos</h2>

                            <p>
                                Consulta los tratamientos asociados a los pacientes.
                            </p>

                        </div>

                    </div>

                    {error && (
                        <p
                            className="treatment-error"
                            role="alert"
                            style={{ margin: '12px 0' }}
                        >
                            {error}
                        </p>
                    )}

                    <div className="treatments-table-container">

                        <table className="treatments-table">

                            <thead>

                                <tr>
                                    <th>Paciente</th>
                                    <th>Tratamiento</th>
                                    <th>Fecha de inicio</th>
                                    <th>Costo total</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>

                            </thead>

                            <tbody>

                                {cargando ? (

                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="empty-treatments-table"
                                        >
                                            Cargando tratamientos...
                                        </td>
                                    </tr>

                                ) : tratamientosPagina.length > 0 ? (

                                    tratamientosPagina.map((tratamiento) => (

                                        <tr key={tratamiento.id_tratamiento}>

                                            <td>
                                                {obtenerNombrePaciente(tratamiento)}
                                            </td>

                                            <td>
                                                {tratamiento.nombre_tratamiento || '—'}
                                            </td>

                                            <td>
                                                {tratamiento.fecha_inicio
                                                    ? String(tratamiento.fecha_inicio).slice(0, 10)
                                                    : '—'}
                                            </td>

                                            <td>
                                                {Number(
                                                    tratamiento.costo_total || 0
                                                ).toLocaleString('es-MX', {
                                                    style: 'currency',
                                                    currency: 'MXN'
                                                })}
                                            </td>

                                            <td>
                                                {obtenerEstado(tratamiento)}
                                            </td>

                                            <td>

                                                <div className="tratamientos-acciones">

                                                    <button
                                                        type="button"
                                                        title="Editar tratamiento"
                                                        aria-label="Editar tratamiento"
                                                        onClick={() => abrirEdicion(tratamiento)}
                                                        className="patient-action-icon-button patient-edit-button"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="empty-treatments-table"
                                        >

                                            <div className="empty-treatments-content">

                                                <Stethoscope size={36} />

                                                <p>
                                                    {busqueda || filtroEstado
                                                        ? 'No hay tratamientos que coincidan con la búsqueda'
                                                        : 'No hay tratamientos para mostrar'}
                                                </p>

                                                <span>
                                                    Los tratamientos registrados aparecerán en este espacio.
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
                        cambiarPagina={setPaginaActual}
                        activo={tratamientosFiltrados.length > POR_PAGINA}
                    />

                </section>

            </main>

            {/* MODAL PARA REGISTRAR */}

            {modalAbierto && (

                <ModalNuevoTratamiento
                    cerrarModal={() => setModalAbierto(false)}
                    alGuardar={guardarNuevoTratamiento}
                />

            )}

            {/* MODAL PARA EDITAR */}

            {modalEditar && tratamientoSeleccionado && (

                <ModalNuevoTratamiento
                    tratamiento={tratamientoSeleccionado}
                    cerrarModal={cerrarEdicion}
                    alGuardar={actualizarTratamiento}
                />

            )}

            {/* ALERTAS */}

            {alerta && (

                <AlertaDentalRomo
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    tipo={alerta.tipo}
                    confirmar={alerta.confirmar}
                    textoCancelar={alerta.textoCancelar}
                    textoConfirmar={alerta.textoConfirmar || 'Aceptar'}
                    alCancelar={cerrarAlerta}
                    alConfirmar={cerrarAlerta}
                />

            )}

        </div>

    );

};

export default TratamientosSecretaria;
