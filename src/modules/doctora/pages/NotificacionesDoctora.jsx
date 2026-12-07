
/* Iconos */
import {
    Bell,
    Search,
    Filter,
    MailOpen,
    Archive,
    ArchiveRestore,
    Trash2
} from 'lucide-react';

/* Estilos */
import '../styles/NotificacionesDoctora.css';
import '../styles/Paginador.css';

/* React */
import { useEffect, useMemo, useState } from 'react';

/* API */
import api from '../../../api/axios';

/* Componentes reutilizables */
import AlertaDentalRomo from '../components/AlertaDentalRomo';
import Paginador from '../components/Paginador';


const NotificacionesDoctora = () => {

    /* NOTIFICACIONES */
    const [notificaciones, setNotificaciones] = useState([]);

    /* OPCIONES DE FILTROS */
    const [opciones, setOpciones] = useState({
        tipos: [],
        estatus: []
    });

    /* BUSCADOR Y FILTROS */
    const [busqueda, setBusqueda] = useState('');
    const [filtroTipo, setFiltroTipo] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');

    /* PAGINACIÓN */
    const [paginaActual, setPaginaActual] = useState(1);
    const POR_PAGINA = 7;

    /* ESTADOS DE LA PANTALLA */
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [procesando, setProcesando] = useState(false);

    /* VISTA DE NOTIFICACIONES */
    const [verArchivadas, setVerArchivadas] = useState(false);

    /* ALERTAS */
    const [alerta, setAlerta] = useState(null);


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
                '/doctora/notificaciones',
                {
                    params: {
                        archivadas: verArchivadas ? 1 : 0
                    }
                }
            );

            setNotificaciones(respuesta.data?.data || []);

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
    | CONSULTAR OPCIONES DE LOS FILTROS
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
                'Error al consultar opciones:',
                err
            );

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CARGA INICIAL Y CAMBIO DE VISTA
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        cargarOpciones();

    }, []);

    useEffect(() => {

        cargarNotificaciones();

    }, [verArchivadas]);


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

            const coincideBusqueda =
                titulo.includes(textoBusqueda) ||
                nombrePaciente.includes(textoBusqueda) ||
                mensaje.includes(textoBusqueda) ||
                tipo.includes(textoBusqueda);

            const coincideTipo =
                filtroTipo === '' ||
                String(notificacion.id_tipo_notificacion) ===
                String(filtroTipo);

            const coincideEstado =
                filtroEstado === '' ||
                String(notificacion.id_estatus) ===
                String(filtroEstado);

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
    | REINICIAR PÁGINA AL CAMBIAR FILTROS
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        setPaginaActual(1);

    }, [
        busqueda,
        filtroTipo,
        filtroEstado,
        verArchivadas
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
    | MOSTRAR ALERTAS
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
    | CERRAR ALERTA Y EJECUTAR ACCIÓN
    |--------------------------------------------------------------------------
    */

    const cerrarAlerta = async () => {

        const accion = alerta?.accion;

        setAlerta(null);

        if (typeof accion === 'function') {
            await accion();
        }

    };


    /*
    |--------------------------------------------------------------------------
    | MARCAR COMO LEÍDA
    |--------------------------------------------------------------------------
    */

    const marcarComoLeida = async (notificacion) => {

        if (notificacion.leida || procesando) {
            return;
        }

        try {

            setProcesando(true);

            const respuesta = await api.patch(
                `/doctora/notificaciones/${notificacion.id_notificacion}/leida`
            );

            if (respuesta.data?.success === false) {
                throw new Error(
                    respuesta.data?.mensaje ||
                    'No fue posible marcar la notificación como leída.'
                );
            }

            setNotificaciones((actuales) =>
                actuales.map((item) =>
                    Number(item.id_notificacion) ===
                    Number(notificacion.id_notificacion)
                        ? { ...item, leida: true }
                        : item
                )
            );

            mostrarAlerta(
                'success',
                'Notificación leída',
                'La notificación se marcó como leída correctamente.'
            );

        } catch (err) {

            console.error(
                'Error al marcar como leída:',
                err
            );

            mostrarAlerta(
                'error',
                'No se pudo actualizar',
                err.response?.data?.mensaje ||
                err.message ||
                'Ocurrió un error al marcar la notificación como leída.'
            );

        } finally {

            setProcesando(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | ARCHIVAR NOTIFICACIÓN
    |--------------------------------------------------------------------------
    */

    const archivarNotificacion = async (notificacion) => {

        if (procesando) {
            return;
        }

        try {

            setProcesando(true);

            const respuesta = await api.patch(
                `/doctora/notificaciones/${notificacion.id_notificacion}/archivar`
            );

            if (respuesta.data?.success === false) {
                throw new Error(
                    respuesta.data?.mensaje ||
                    'No fue posible archivar la notificación.'
                );
            }

            setNotificaciones((actuales) =>
                actuales.filter(
                    (item) =>
                        Number(item.id_notificacion) !==
                        Number(notificacion.id_notificacion)
                )
            );

            mostrarAlerta(
                'success',
                'Notificación archivada',
                'La notificación se guardó en el apartado de archivadas.'
            );

        } catch (err) {

            console.error(
                'Error al archivar:',
                err
            );

            mostrarAlerta(
                'error',
                'No se pudo archivar',
                err.response?.data?.mensaje ||
                err.message ||
                'Ocurrió un error al archivar la notificación.'
            );

        } finally {

            setProcesando(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | RECUPERAR NOTIFICACIÓN ARCHIVADA
    |--------------------------------------------------------------------------
    */

    const recuperarNotificacion = async (notificacion) => {

        if (procesando) {
            return;
        }

        try {

            setProcesando(true);

            const respuesta = await api.patch(
                `/doctora/notificaciones/${notificacion.id_notificacion}/desarchivar`
            );

            if (respuesta.data?.success === false) {
                throw new Error(
                    respuesta.data?.mensaje ||
                    'No fue posible recuperar la notificación.'
                );
            }

            setNotificaciones((actuales) =>
                actuales.filter(
                    (item) =>
                        Number(item.id_notificacion) !==
                        Number(notificacion.id_notificacion)
                )
            );

            mostrarAlerta(
                'success',
                'Notificación recuperada',
                'La notificación volvió a la lista principal.'
            );

        } catch (err) {

            console.error(
                'Error al recuperar notificación:',
                err
            );

            mostrarAlerta(
                'error',
                'No se pudo recuperar',
                err.response?.data?.mensaje ||
                err.message ||
                'Ocurrió un error al recuperar la notificación.'
            );

        } finally {

            setProcesando(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CONFIRMAR ELIMINACIÓN
    |--------------------------------------------------------------------------
    */

    const confirmarEliminacion = (notificacion) => {

        mostrarAlerta(
            'warning',
            '¿Eliminar notificación?',
            `¿Estás segura de que deseas eliminar "${notificacion.titulo}"? Esta acción no se puede deshacer.`,
            'Eliminar',
            () => eliminarNotificacion(notificacion.id_notificacion),
            true
        );

    };


    /*
    |--------------------------------------------------------------------------
    | ELIMINAR DEFINITIVAMENTE
    |--------------------------------------------------------------------------
    */

    const eliminarNotificacion = async (idNotificacion) => {

        if (!idNotificacion || procesando) {
            return;
        }

        try {

            setProcesando(true);

            const respuesta = await api.delete(
                `/doctora/notificaciones/${idNotificacion}`
            );

            if (respuesta.data?.success === false) {
                throw new Error(
                    respuesta.data?.mensaje ||
                    'No fue posible eliminar la notificación.'
                );
            }

            setNotificaciones((actuales) =>
                actuales.filter(
                    (item) =>
                        Number(item.id_notificacion) !==
                        Number(idNotificacion)
                )
            );

            mostrarAlerta(
                'success',
                '¡Notificación eliminada!',
                respuesta.data?.mensaje ||
                'La notificación se eliminó definitivamente.'
            );

        } catch (err) {

            console.error(
                'Error al eliminar notificación:',
                err
            );

            mostrarAlerta(
                'error',
                'No se pudo eliminar',
                err.response?.data?.mensaje ||
                err.response?.data?.message ||
                err.message ||
                'Ocurrió un error al eliminar la notificación.'
            );

        } finally {

            setProcesando(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CAMBIAR ENTRE NOTIFICACIONES ACTIVAS Y ARCHIVADAS
    |--------------------------------------------------------------------------
    */

    const cambiarVista = () => {

        setBusqueda('');
        setFiltroTipo('');
        setFiltroEstado('');
        setPaginaActual(1);

        setVerArchivadas((actual) => !actual);

    };


    /*
    |--------------------------------------------------------------------------
    | VISTA PRINCIPAL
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
                            Consulta los avisos relacionados con la actividad de la clínica.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="new-notification-button"
                        onClick={cambiarVista}
                    >

                        {verArchivadas ? (
                            <ArchiveRestore size={18} />
                        ) : (
                            <Archive size={18} />
                        )}

                        <span>
                            {verArchivadas
                                ? 'Ver notificaciones activas'
                                : 'Ver archivadas'}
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


                {/* TABLA */}

                <section className="notificaciones-panel">

                    <div className="notificaciones-panel-header">

                        <div>

                            <h2>
                                {verArchivadas
                                    ? 'Notificaciones archivadas'
                                    : 'Notificaciones recibidas'}
                            </h2>

                            <p>
                                {verArchivadas
                                    ? 'Consulta y recupera las notificaciones que has archivado.'
                                    : 'Consulta los avisos automáticos relacionados con la clínica.'}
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
                                        Fecha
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
                                                    {verArchivadas
                                                        ? 'No hay notificaciones archivadas'
                                                        : 'No hay notificaciones para mostrar'}
                                                </p>

                                                <span>
                                                    {verArchivadas
                                                        ? 'Las notificaciones que archives aparecerán aquí.'
                                                        : 'Las notificaciones automáticas aparecerán en este espacio.'}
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
                                            key={notificacion.id_notificacion}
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
                                                    notificacion.fecha_programada ||
                                                    notificacion.fecha_envio
                                                )}
                                            </td>

                                            <td>
                                                <div>
                                                    {notificacion.estado}
                                                </div>

                                                <small>
                                                    {notificacion.leida
                                                        ? 'Leída'
                                                        : 'Sin leer'}
                                                </small>
                                            </td>

                                            <td>

                                                <div className="notification-actions">

                                                    {/* MARCAR COMO LEÍDA */}

                                                    {!verArchivadas && !notificacion.leida && (

                                                        <button
                                                            type="button"
                                                            className="notification-action-edit"
                                                            title="Marcar como leída"
                                                            aria-label="Marcar como leída"
                                                            disabled={procesando}
                                                            onClick={() => {
                                                                marcarComoLeida(notificacion);
                                                            }}
                                                        >

                                                            <MailOpen size={17} />

                                                        </button>

                                                    )}


                                                    {/* ARCHIVAR */}

                                                    {!verArchivadas && (

                                                        <button
                                                            type="button"
                                                            className="notification-action-edit"
                                                            title="Archivar notificación"
                                                            aria-label="Archivar notificación"
                                                            disabled={procesando}
                                                            onClick={() => {
                                                                archivarNotificacion(notificacion);
                                                            }}
                                                        >

                                                            <Archive size={17} />

                                                        </button>

                                                    )}


                                                    {/* RECUPERAR */}

                                                    {verArchivadas && (

                                                        <button
                                                            type="button"
                                                            className="notification-action-edit"
                                                            title="Recuperar notificación"
                                                            aria-label="Recuperar notificación"
                                                            disabled={procesando}
                                                            onClick={() => {
                                                                recuperarNotificacion(notificacion);
                                                            }}
                                                        >

                                                            <ArchiveRestore size={17} />

                                                        </button>

                                                    )}


                                                    {/* ELIMINAR DEFINITIVAMENTE */}

                                                    <button
                                                        type="button"
                                                        className="notification-action-delete"
                                                        title="Eliminar definitivamente"
                                                        aria-label="Eliminar definitivamente"
                                                        disabled={procesando}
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
                        cambiarPagina={setPaginaActual}
                        activo={
                            !cargando &&
                            !error &&
                            notificacionesFiltradas.length > POR_PAGINA
                        }
                    />

                </section>

            </main>


            {/* ALERTAS */}

            {alerta && (

                <AlertaDentalRomo
                    tipo={alerta.tipo}
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    textoConfirmar={alerta.textoConfirmar || 'Aceptar'}
                    confirmar={alerta.confirmar}
                    alConfirmar={cerrarAlerta}
                    procesando={procesando}
                />

            )}

        </div>

    );

};


/* EXPORTAR COMPONENTE */

export default NotificacionesDoctora;
