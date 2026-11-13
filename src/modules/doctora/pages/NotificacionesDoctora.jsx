
/* Se importan los iconos utilizados en los diferentes elementos de la pantalla. */
import {
    Bell,
    Plus,
    Search,
    Filter,
    Pencil,
    Trash2
} from 'lucide-react';

/* Se importan los estilos correspondientes a la pantalla de notificaciones. */
import '../styles/NotificacionesDoctora.css';

/* Se importan los estilos del paginador reutilizable. */
import '../styles/Paginador.css';

/* Se importan los hooks necesarios para manejar el estado y las consultas. */
import { useEffect, useMemo, useState } from 'react';

/* Se importa Axios configurado para comunicarse con Laravel. */
import api from '../../../api/axios';

/* Se importa el modal para registrar o editar una notificación. */
import ModalNuevaNotificacion from '../components/ModalNuevaNotificacion';

/* Se importa la alerta reutilizable de Dental Romo. */
import AlertaDentalRomo from '../components/AlertaDentalRomo';

/* Se importa el paginador reutilizable. */
import Paginador from '../components/Paginador';

/* Se crea el componente principal para administrar las notificaciones. */
const NotificacionesDoctora = () => {

    /* Se controla la apertura y cierre del modal. */
    const [
        modalNotificacionAbierto,
        setModalNotificacionAbierto
    ] = useState(false);

    /* Se guarda la notificación que se está editando. */
    const [
        notificacionEditar,
        setNotificacionEditar
    ] = useState(null);

    /* Se guarda la notificación seleccionada para eliminar. */
    const [
        notificacionEliminar,
        setNotificacionEliminar
    ] = useState(null);

    /* Se controla la alerta de confirmación o resultado. */
    const [alerta, setAlerta] = useState(null);

    /* Se guardan las notificaciones obtenidas desde Laravel. */
    const [notificaciones, setNotificaciones] = useState([]);

    /* Se guardan las opciones disponibles para los filtros. */
    const [opciones, setOpciones] = useState({
        tipos: [],
        estatus: []
    });

    /* Se guarda el texto ingresado en el buscador. */
    const [busqueda, setBusqueda] = useState('');

    /* Se guarda el tipo seleccionado en el filtro. */
    const [filtroTipo, setFiltroTipo] = useState('');

    /* Se guarda el estado seleccionado en el filtro. */
    const [filtroEstado, setFiltroEstado] = useState('');

    /* Se controla la página actual del paginador. */
    const [paginaActual, setPaginaActual] = useState(1);

    /* Se controla el estado de carga de la tabla. */
    const [cargando, setCargando] = useState(true);

    /* Se controla el proceso de eliminación. */
    const [eliminando, setEliminando] = useState(false);

    /* Se guardan los errores de conexión o consulta. */
    const [error, setError] = useState('');

    /* Se establece la cantidad de registros por página. */
    const POR_PAGINA = 7;


    /*
    |--------------------------------------------------------------------------
    | CONSULTAR NOTIFICACIONES
    |--------------------------------------------------------------------------
    */

    const cargarNotificaciones = async () => {

        try {

            setCargando(true);
            setError('');

            const respuesta = await api.get(
                '/doctora/notificaciones'
            );

            const registros = respuesta.data?.data || [];

            setNotificaciones(registros);

        } catch (err) {

            console.error(
                'Error al consultar notificaciones:',
                err
            );

            setError(
                err.response?.data?.mensaje ||
                err.response?.data?.message ||
                'No fue posible consultar las notificaciones.'
            );

            setNotificaciones([]);

        } finally {

            setCargando(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CONSULTAR OPCIONES PARA LOS FILTROS
    |--------------------------------------------------------------------------
    */

    const cargarOpciones = async () => {

        try {

            const respuesta = await api.get(
                '/doctora/notificaciones/opciones'
            );

            const datos = respuesta.data?.data || {};

            setOpciones({

                tipos: datos.tipos || [],

                estatus: datos.estatus || []

            });

        } catch (err) {

            console.error(
                'Error al consultar opciones de notificaciones:',
                err
            );

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CARGA INICIAL
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        cargarNotificaciones();

        cargarOpciones();

    }, []);


    /*
    |--------------------------------------------------------------------------
    | FILTRAR NOTIFICACIONES
    |--------------------------------------------------------------------------
    */

    const notificacionesFiltradas = useMemo(() => {

        return notificaciones.filter((notificacion) => {

            const textoBusqueda = busqueda
                .toLowerCase()
                .trim();

            const nombrePaciente = [
                notificacion.nombre_paciente || '',
                notificacion.apellidos_paciente || ''
            ].join(' ').toLowerCase();

            const titulo = (
                notificacion.titulo || ''
            ).toLowerCase();

            const mensaje = (
                notificacion.mensaje || ''
            ).toLowerCase();

            const tipo = (
                notificacion.tipo_notificacion || ''
            ).toLowerCase();

            /* Se verifica si coincide con el texto buscado. */
            const coincideBusqueda =
                titulo.includes(textoBusqueda) ||
                nombrePaciente.includes(textoBusqueda) ||
                mensaje.includes(textoBusqueda) ||
                tipo.includes(textoBusqueda);

            /* Se verifica si coincide con el tipo seleccionado. */
            const coincideTipo =
                filtroTipo === '' ||
                String(
                    notificacion.id_tipo_notificacion
                ) === String(filtroTipo);

            /* Se verifica si coincide con el estado seleccionado. */
            const coincideEstado =
                filtroEstado === '' ||
                String(
                    notificacion.id_estatus
                ) === String(filtroEstado);

            return (
                coincideBusqueda &&
                coincideTipo &&
                coincideEstado
            );

        });

    }, [
        notificaciones,
        busqueda,
        filtroTipo,
        filtroEstado
    ]);


    /*
    |--------------------------------------------------------------------------
    | PAGINACIÓN
    |--------------------------------------------------------------------------
    */

    const totalPaginas = Math.max(
        1,
        Math.ceil(
            notificacionesFiltradas.length / POR_PAGINA
        )
    );

    /* Se obtienen únicamente los registros de la página actual. */
    const notificacionesPaginadas = useMemo(() => {

        const inicio = (
            paginaActual - 1
        ) * POR_PAGINA;

        return notificacionesFiltradas.slice(
            inicio,
            inicio + POR_PAGINA
        );

    }, [
        notificacionesFiltradas,
        paginaActual
    ]);


    /*
    |--------------------------------------------------------------------------
    | CAMBIAR DE PÁGINA
    |--------------------------------------------------------------------------
    */

    const cambiarPagina = (nuevaPagina) => {

        setPaginaActual(nuevaPagina);

    };


    /*
    |--------------------------------------------------------------------------
    | REINICIAR PÁGINA AL CAMBIAR LOS FILTROS
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        setPaginaActual(1);

    }, [
        busqueda,
        filtroTipo,
        filtroEstado
    ]);


    /*
    |--------------------------------------------------------------------------
    | FORMATEAR FECHAS
    |--------------------------------------------------------------------------
    */

    const formatearFecha = (fecha) => {

        if (!fecha) {
            return 'Sin programar';
        }

        const fechaConvertida = new Date(
            fecha.replace(' ', 'T')
        );

        if (Number.isNaN(fechaConvertida.getTime())) {
            return fecha;
        }

        return fechaConvertida.toLocaleString(
            'es-MX',
            {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            }
        );

    };


    /*
    |--------------------------------------------------------------------------
    | ABRIR MODAL PARA NUEVA NOTIFICACIÓN
    |--------------------------------------------------------------------------
    */

    const abrirNuevaNotificacion = () => {

        setNotificacionEditar(null);

        setModalNotificacionAbierto(true);

    };


    /*
    |--------------------------------------------------------------------------
    | ABRIR MODAL PARA EDITAR NOTIFICACIÓN
    |--------------------------------------------------------------------------
    */

    const abrirEdicion = (notificacion) => {

        setNotificacionEditar(notificacion);

        setModalNotificacionAbierto(true);

    };


    /*
    |--------------------------------------------------------------------------
    | CERRAR MODAL
    |--------------------------------------------------------------------------
    */

    const cerrarModalNotificacion = () => {

        setModalNotificacionAbierto(false);

        setNotificacionEditar(null);

    };


    /*
    |--------------------------------------------------------------------------
    | MOSTRAR ALERTA
    |--------------------------------------------------------------------------
    */

    const mostrarAlerta = (
        tipo,
        titulo,
        mensaje,
        textoConfirmar = 'Aceptar',
        accion = null,
        confirmar = false
    ) => {

        setAlerta({

            tipo,

            titulo,

            mensaje,

            textoConfirmar,

            accion,

            confirmar

        });

    };


    /*
    |--------------------------------------------------------------------------
    | CERRAR ALERTA
    |--------------------------------------------------------------------------
    */

    const cerrarAlerta = async () => {

        const accion = alerta?.accion;

        // Cerrar la alerta antes de ejecutar la acción.
        setAlerta(null);

        // Esperar la acción para que la eliminación se complete.
        if (typeof accion === 'function') {

            await accion();

        }

    };


    /*
    |--------------------------------------------------------------------------
    | SOLICITAR CONFIRMACIÓN DE ELIMINACIÓN
    |--------------------------------------------------------------------------
    */

    const confirmarEliminacion = (notificacion) => {

        setNotificacionEliminar(notificacion);

        mostrarAlerta(
            'warning',
            '¿Eliminar notificación?',
            `¿Estás segura de que deseas eliminar la notificación "${notificacion.titulo}"? Esta acción no se puede deshacer.`,
            'Eliminar',
            () => eliminarNotificacion(notificacion.id_notificacion),
            true
        );

    };


    /*
    |--------------------------------------------------------------------------
    | ELIMINAR NOTIFICACIÓN
    |--------------------------------------------------------------------------
    */

    const eliminarNotificacion = async (idNotificacion) => {

        if (!idNotificacion || eliminando) {
            return;
        }

        try {

            setEliminando(true);

            const respuesta = await api.delete(
                `/doctora/notificaciones/${idNotificacion}`
            );

            if (respuesta.data?.success === false) {
                throw new Error(
                    respuesta.data?.mensaje ||
                    'No fue posible eliminar la notificación.'
                );
            }

            // Actualizar la tabla localmente sin volver a consultar el servidor.
            setNotificaciones((actuales) =>
                actuales.filter(
                    (notificacion) =>
                        Number(notificacion.id_notificacion) !==
                        Number(idNotificacion)
                )
            );

            setNotificacionEliminar(null);

            // Mostrar el resultado en cuanto Laravel confirme la eliminación.
            mostrarAlerta(
                'success',
                '¡Notificación eliminada!',
                respuesta.data?.mensaje ||
                'La notificación se eliminó correctamente.'
            );

        } catch (err) {

            console.error(
                'Error al eliminar la notificación:',
                err
            );

            setNotificacionEliminar(null);

            mostrarAlerta(
                'error',
                'No se pudo eliminar',
                err.response?.data?.mensaje ||
                err.response?.data?.message ||
                err.message ||
                'Ocurrió un error al eliminar la notificación.'
            );

        } finally {

            setEliminando(false);

        }

    };


        /*
    |--------------------------------------------------------------------------
    | GUARDAR CAMBIOS DEL MODAL
    |--------------------------------------------------------------------------
    */

    const guardarNotificacion = () => {

        cargarNotificaciones();

        cerrarModalNotificacion();

    };


    /*
    |--------------------------------------------------------------------------
    | RETORNAR ESTRUCTURA VISUAL
    |--------------------------------------------------------------------------
    */

    return (

        <div className="notificaciones-doctora">

            <main className="notificaciones-content">

                {/* ENCABEZADO */}

                <header className="notificaciones-header">

                    <div className="notificaciones-header-texto">

                        <h1>
                            Notificaciones
                        </h1>

                        <p className="notificaciones-description">
                            Consulta y administra las notificaciones del sistema.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="new-notification-button"
                        onClick={abrirNuevaNotificacion}
                    >

                        <Plus size={18} />

                        <span>
                            Nueva notificación
                        </span>

                    </button>

                </header>


                {/* BUSCADOR Y FILTROS */}

                <div className="notificaciones-toolbar">

                    {/* BUSCADOR */}

                    <div className="notification-search-box">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Buscar notificación..."
                            value={busqueda}
                            onChange={(e) => {
                                setBusqueda(e.target.value);
                            }}
                        />

                    </div>


                    {/* FILTRO POR TIPO */}

                    <div className="notification-filter-box">

                        <Filter size={18} />

                        <select
                            value={filtroTipo}
                            onChange={(e) => {
                                setFiltroTipo(e.target.value);
                            }}
                        >

                            <option value="">
                                Todos los tipos
                            </option>

                            {opciones.tipos.map((tipo) => (

                                <option
                                    key={tipo.id}
                                    value={tipo.id}
                                >
                                    {tipo.nombre}
                                </option>

                            ))}

                        </select>

                    </div>


                    {/* FILTRO POR ESTADO */}

                    <div className="notification-filter-box">

                        <Filter size={18} />

                        <select
                            value={filtroEstado}
                            onChange={(e) => {
                                setFiltroEstado(e.target.value);
                            }}
                        >

                            <option value="">
                                Todos los estados
                            </option>

                            {opciones.estatus.map((estatus) => (

                                <option
                                    key={estatus.id}
                                    value={estatus.id}
                                >
                                    {estatus.nombre}
                                </option>

                            ))}

                        </select>

                    </div>

                </div>


                {/* TABLA DE NOTIFICACIONES */}

                <section className="notificaciones-panel">

                    <div className="notificaciones-panel-header">

                        <div>

                            <h2>
                                Notificaciones
                            </h2>

                            <p>
                                Consulta los avisos relacionados con la actividad de la clínica.
                            </p>

                        </div>

                    </div>


                    <div className="notifications-table-container">

                        <table className="notifications-table">

                            <thead>

                                <tr>

                                    <th>
                                        Título
                                    </th>

                                    <th>
                                        Paciente
                                    </th>

                                    <th>
                                        Tipo
                                    </th>

                                    <th>
                                        Fecha programada
                                    </th>

                                    <th>
                                        Estado
                                    </th>

                                    <th>
                                        Acciones
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {/* CARGANDO */}

                                {cargando && (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="empty-notifications-table"
                                        >

                                            <div className="empty-notifications-content">

                                                <Bell size={36} />

                                                <p>
                                                    Cargando notificaciones...
                                                </p>

                                            </div>

                                        </td>

                                    </tr>

                                )}


                                {/* ERROR */}

                                {!cargando && error && (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="empty-notifications-table"
                                        >

                                            <div className="empty-notifications-content">

                                                <Bell size={36} />

                                                <p>
                                                    {error}
                                                </p>

                                                <button
                                                    type="button"
                                                    onClick={cargarNotificaciones}
                                                >
                                                    Intentar nuevamente
                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                )}


                                {/* SIN REGISTROS */}

                                {!cargando &&
                                    !error &&
                                    notificacionesFiltradas.length === 0 && (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="empty-notifications-table"
                                        >

                                            <div className="empty-notifications-content">

                                                <Bell size={36} />

                                                <p>
                                                    No hay notificaciones para mostrar
                                                </p>

                                                <span>
                                                    Las notificaciones registradas aparecerán en este espacio.
                                                </span>

                                            </div>

                                        </td>

                                    </tr>

                                )}


                                {/* REGISTROS */}

                                {!cargando &&
                                    !error &&
                                    notificacionesPaginadas.map(
                                        (notificacion) => (

                                        <tr
                                            key={
                                                notificacion.id_notificacion
                                            }
                                        >

                                            <td>
                                                {notificacion.titulo}
                                            </td>

                                            <td>

                                                {notificacion.nombre_paciente}{' '}

                                                {notificacion.apellidos_paciente}

                                            </td>

                                            <td>
                                                {notificacion.tipo_notificacion}
                                            </td>

                                            <td>

                                                {formatearFecha(
                                                    notificacion.fecha_programada
                                                )}

                                            </td>

                                            <td>
                                                {notificacion.estado}
                                            </td>

                                            <td>

                                                <div className="notification-actions">

                                                    {/* EDITAR */}

                                                    <button
                                                        type="button"
                                                        className="notification-action-edit"
                                                        title="Editar notificación"
                                                        aria-label="Editar notificación"
                                                        onClick={() => {
                                                            abrirEdicion(notificacion);
                                                        }}
                                                    >

                                                        <Pencil size={17} />

                                                    </button>


                                                    {/* ELIMINAR */}

                                                    <button
                                                        type="button"
                                                        className="notification-action-delete"
                                                        title="Eliminar notificación"
                                                        aria-label="Eliminar notificación"
                                                        disabled={eliminando}
                                                        onClick={() => {
                                                            confirmarEliminacion(notificacion);
                                                        }}
                                                    >

                                                        <Trash2 size={17} />

                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    ))}

                            </tbody>

                        </table>

                    </div>


                    {/* PAGINADOR */}

                    <Paginador
                        paginaActual={paginaActual}
                        totalPaginas={totalPaginas}
                        cambiarPagina={cambiarPagina}
                        activo={
                            !cargando &&
                            !error &&
                            notificacionesFiltradas.length > POR_PAGINA
                        }
                    />

                </section>

            </main>


            {/* MODAL PARA REGISTRAR O EDITAR */}

            {modalNotificacionAbierto && (

                <ModalNuevaNotificacion

                    notificacionEditar={notificacionEditar}

                    cerrarModal={cerrarModalNotificacion}

                    alGuardar={guardarNotificacion}

                />

            )}


            {/* ALERTA GENERAL */}

            {alerta && (

                <AlertaDentalRomo

                    tipo={alerta.tipo}

                    titulo={alerta.titulo}

                    mensaje={alerta.mensaje}

                    textoConfirmar={
                        alerta.textoConfirmar || 'Aceptar'
                    }

                    confirmar={alerta.confirmar}

                    alConfirmar={cerrarAlerta}

                    procesando={eliminando}

                />

            )}

        </div>

    );

};

/* Se exporta el componente para utilizarlo desde otras partes del proyecto. */
export default NotificacionesDoctora;
