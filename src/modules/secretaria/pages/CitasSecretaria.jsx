
import { useState, useEffect, useMemo } from 'react';

import {
    CalendarDays,
    CalendarClock,
    Plus,
    Search,
    Filter,
    Check,
    X,
    Flag,
    CheckCircle,
    Brush,
    LoaderCircle,
    AlertCircle,
} from 'lucide-react';

import '../../doctora/styles/CitasDoctora.css';
import '../../doctora/styles/Paginador.css';

import api from '../../../api/axios';
import ModalNuevaCita from '../../doctora/components/ModalNuevaCita';
import Paginador from '../../doctora/components/Paginador';

const CITAS_POR_PAGINA = 5;

const normalizarTexto = (texto) =>
    String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

const formatearHora = (hora) => {
    if (!hora) return '';

    const partes = String(hora).split(':');
    const horas = Number(partes[0]);
    const minutos = partes[1] ?? '00';

    if (
        !Number.isInteger(horas) ||
        horas < 0 ||
        horas > 23 ||
        !/^\d{1,2}$/.test(minutos) ||
        Number(minutos) < 0 ||
        Number(minutos) > 59
    ) {
        return hora;
    }

    return `${horas % 12 || 12}:${minutos.padStart(2, '0')} ${
        horas >= 12 ? 'PM' : 'AM'
    }`;
};

const obtenerFecha = (fecha) =>
    fecha ? String(fecha).slice(0, 10) : '';

const obtenerEstado = (cita) => {
    if (cita.estatus?.descripcion) {
        return cita.estatus.descripcion;
    }

    const estadosPorId = {
        1: 'Activo',
        2: 'Inactivo',
        3: 'Pendiente',
        4: 'Cancelado',
        5: 'Finalizado',
    };

    return estadosPorId[Number(cita.id_estatus)] || 'Pendiente';
};

const CitasSecretaria = () => {

    const [modalAbierto, setModalAbierto] = useState(false);
    const [citaReprogramar, setCitaReprogramar] = useState(null);

    const [citas, setCitas] = useState([]);
    const [pacientes, setPacientes] = useState([]);
    const [cargando, setCargando] = useState(true);

    const [busqueda, setBusqueda] = useState('');
    const [fechaSeleccionada, setFechaSeleccionada] = useState('');
    const [estadoSeleccionado, setEstadoSeleccionado] = useState('');

    const [paginaActual, setPaginaActual] = useState(1);
    const [actualizandoId, setActualizandoId] = useState(null);
    const [alerta, setAlerta] = useState(null);

    // Mostrar alerta.
    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ tipo, titulo, mensaje });
    };

    const cerrarAlerta = () => setAlerta(null);

    // Consultar citas.
    const obtenerCitas = async () => {
        try {
            setCargando(true);

            const response = await api.get('/doctora/citas');

            const datos = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data)
                    ? response.data.data
                    : [];

            setCitas(datos);

        } catch (error) {
            console.error(
                'Error al obtener las citas:',
                error.response?.data || error.message
            );

            mostrarAlerta(
                'error',
                'No se pudieron cargar las citas',
                error.response?.data?.message ||
                'Verifica la conexión con el servidor e inténtalo nuevamente.'
            );

        } finally {
            setCargando(false);
        }
    };

    // Consultar pacientes para el formulario.
    const obtenerPacientes = async () => {
        try {
            const response = await api.get('/doctora/pacientes');

            const datos = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data)
                    ? response.data.data
                    : [];

            setPacientes(datos);

        } catch (error) {
            console.error(
                'Error al obtener los pacientes:',
                error.response?.data || error.message
            );
        }
    };

    useEffect(() => {
        obtenerCitas();
        obtenerPacientes();
    }, []);

    // Cambiar el estado de una cita.
    const cambiarEstado = async (cita, nuevoEstado, nombreEstado) => {

        const idCita = cita.id_cita ?? cita.id;

        if (!idCita) {
            mostrarAlerta(
                'error',
                'No se pudo actualizar la cita',
                'No se encontró el identificador de esta cita.'
            );
            return;
        }

        if (actualizandoId !== null) return;

        try {
            setActualizandoId(idCita);

            await api.put(`/doctora/citas/${idCita}`, {
                id_estatus: nuevoEstado,
            });

            await obtenerCitas();

            mostrarAlerta(
                'success',
                '¡Cita actualizada!',
                `La cita se actualizó a "${nombreEstado}".`
            );

        } catch (error) {
            console.error(
                'Error al actualizar el estado:',
                error.response?.data || error.message
            );

            mostrarAlerta(
                'error',
                'No se pudo actualizar la cita',
                error.response?.data?.message ||
                'No se pudo actualizar el estado de la cita.'
            );

        } finally {
            setActualizandoId(null);
        }
    };

    // Filtrar citas.
    const citasFiltradas = citas.filter((cita) => {

        const paciente = cita.paciente
            ? `${cita.paciente.nombre || ''} ${
                cita.paciente.apellidos || ''
            }`.trim()
            : 'Paciente N/A';

        const dentista = cita.dentista?.usuario
            ? `${cita.dentista.usuario.nombre || ''} ${
                cita.dentista.usuario.apellidos || ''
            }`.trim()
            : 'Dentista N/A';

        const fecha = obtenerFecha(cita.fecha);
        const hora = formatearHora(cita.hora);
        const estado = obtenerEstado(cita);

        const texto = normalizarTexto([
            paciente,
            dentista,
            fecha,
            hora,
            cita.hora,
            cita.motivo || 'Consulta general',
            estado,
        ].join(' '));

        const coincideBusqueda =
            !busqueda.trim() ||
            texto.includes(normalizarTexto(busqueda));

        const coincideFecha =
            !fechaSeleccionada || fecha === fechaSeleccionada;

        const coincideEstado =
            !estadoSeleccionado ||
            normalizarTexto(estado) === normalizarTexto(estadoSeleccionado);

        return coincideBusqueda && coincideFecha && coincideEstado;
    });

    // Paginación.
    const totalPaginas = Math.ceil(
        citasFiltradas.length / CITAS_POR_PAGINA
    );

    // Mantener la página actual dentro del rango válido.
    const paginaSegura = Math.min(
        Math.max(1, paginaActual),
        Math.max(1, totalPaginas)
    );

    // Obtener únicamente las citas de la página actual.
    const citasPaginadas = useMemo(() => {
        const indiceInicial =
            (paginaSegura - 1) * CITAS_POR_PAGINA;

        return citasFiltradas.slice(
            indiceInicial,
            indiceInicial + CITAS_POR_PAGINA
        );
    }, [citasFiltradas, paginaSegura]);

    const cambiarPagina = (pagina) => {
        const numero = Number(pagina);

        if (
            Number.isInteger(numero) &&
            numero >= 1 &&
            numero <= totalPaginas
        ) {
            setPaginaActual(numero);
        }
    };

    // Limpiar filtros.
    const limpiarFiltros = () => {
        setBusqueda('');
        setFechaSeleccionada('');
        setEstadoSeleccionado('');
        setPaginaActual(1);
    };

    // Abrir ventana para reprogramar una cita.
    const abrirReprogramacion = (cita) => {
        if (actualizandoId !== null) return;
        setCitaReprogramar(cita);
    };

    // Cerrar ventana de reprogramación.
    const cerrarReprogramacion = () => {
        setCitaReprogramar(null);
    };

    // Actualizar el listado después de reprogramar.
    const guardarReprogramacion = async () => {
        setCitaReprogramar(null);
        setPaginaActual(1);
        await obtenerCitas();
    };

    return (
        <div className="citas-doctora">

            <main className="citas-content">

                {/* Encabezado */}
                <header className="citas-header">

                    <div className="citas-header-texto">
                        <h1>Citas</h1>

                        <p className="citas-description">
                            Gestión y seguimiento de las citas de la clínica.
                        </p>
                    </div>

                    <button
                        className="new-appointment-button"
                        type="button"
                        onClick={() => setModalAbierto(true)}
                    >
                        <Plus size={19} />
                        <span>Nueva cita</span>
                    </button>

                </header>

                {/* Buscador y filtros */}
                <section className="citas-toolbar">

                    <div className="search-box">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Buscar cita..."
                            aria-label="Buscar cita"
                            value={busqueda}
                            onChange={(e) => {
                                setBusqueda(e.target.value);
                                setPaginaActual(1);
                            }}
                        />
                    </div>

                    <div className="filter-box">
                        <CalendarDays size={18} />

                        <input
                            type="date"
                            aria-label="Filtrar por fecha"
                            value={fechaSeleccionada}
                            onChange={(e) => {
                                setFechaSeleccionada(e.target.value);
                                setPaginaActual(1);
                            }}
                        />
                    </div>

                    <div className="filter-box">
                        <Filter size={18} />

                        <select
                            value={estadoSeleccionado}
                            onChange={(e) => {
                                setEstadoSeleccionado(e.target.value);
                                setPaginaActual(1);
                            }}
                            aria-label="Filtrar por estado"
                        >
                            <option value="">Todos los estados</option>
                            <option value="pendiente">Pendiente</option>
                            <option value="activo">Activo</option>
                            <option value="finalizado">Finalizado</option>
                            <option value="cancelado">Cancelado</option>
                        </select>
                    </div>

                    {(busqueda || fechaSeleccionada || estadoSeleccionado) && (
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

                {/* Tabla de citas */}
                <section className="citas-table-section">

                    <div className="table-title">
                        <div>
                            <h2>Listado de citas</h2>

                            <p>
                                Consulta las citas registradas en la clínica.
                            </p>

                            {!cargando && (
                                <p>
                                    {citasFiltradas.length}{' '}
                                    {citasFiltradas.length === 1
                                        ? 'cita encontrada'
                                        : 'citas encontradas'}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="citas-table-container">

                        <table className="citas-table">

                            <thead>
                                <tr>
                                    <th>Paciente</th>
                                    <th>Dentista</th>
                                    <th>Fecha</th>
                                    <th>Hora</th>
                                    <th>Motivo</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>

                                {cargando ? (

                                    <tr>
                                        <td colSpan="7" className="empty-table">
                                            Cargando citas...
                                        </td>
                                    </tr>

                                ) : citasPaginadas.length === 0 ? (

                                    <tr>
                                        <td colSpan="7" className="empty-table">

                                            <div className="empty-table-content">
                                                <CalendarDays size={34} />

                                                <p>No se encontraron citas</p>

                                                <span>
                                                    Prueba con otro nombre, fecha o estado.
                                                </span>
                                            </div>

                                        </td>
                                    </tr>

                                ) : (

                                    citasPaginadas.map((cita) => {

                                        const estado = obtenerEstado(cita);
                                        const estadoNormalizado = normalizarTexto(estado);
                                        const idCita = cita.id_cita ?? cita.id;
                                        const estaActualizando = actualizandoId === idCita;

                                        const paciente = cita.paciente
                                            ? `${cita.paciente.nombre || ''} ${
                                                cita.paciente.apellidos || ''
                                            }`.trim()
                                            : 'Paciente N/A';

                                        const dentista = cita.dentista?.usuario
                                            ? `${cita.dentista.usuario.nombre || ''} ${
                                                cita.dentista.usuario.apellidos || ''
                                            }`.trim()
                                            : 'Dentista N/A';

                                        const claseEstatus = estadoNormalizado.replace(
                                            /\s+/g,
                                            '-'
                                        );

                                        return (
                                            <tr key={idCita}>

                                                <td>{paciente}</td>
                                                <td>{dentista}</td>
                                                <td>{obtenerFecha(cita.fecha)}</td>
                                                <td>{formatearHora(cita.hora)}</td>
                                                <td>{cita.motivo || 'Consulta general'}</td>

                                                <td>
                                                    <span className={`badge-estado ${claseEstatus}`}>
                                                        {estado}
                                                    </span>
                                                </td>

                                                <td>

                                                    <div className="citas-acciones">

                                                        {/* Reprogramar citas pendientes o confirmadas */}
                                                        {['pendiente', 'activo'].includes(
                                                            estadoNormalizado
                                                        ) && (
                                                            <button
                                                                type="button"
                                                                className="btn-icono-accion aceptar"
                                                                disabled={estaActualizando}
                                                                title="Reprogramar cita"
                                                                aria-label="Reprogramar cita"
                                                                onClick={() => abrirReprogramacion(cita)}
                                                            >
                                                                <CalendarClock size={19} />
                                                            </button>
                                                        )}

                                                        {estadoNormalizado === 'pendiente' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="btn-icono-accion aceptar"
                                                                    disabled={estaActualizando}
                                                                    title="Aceptar cita"
                                                                    aria-label="Aceptar cita"
                                                                    onClick={() =>
                                                                        cambiarEstado(cita, 1, 'Activo')
                                                                    }
                                                                >
                                                                    {estaActualizando ? (
                                                                        <LoaderCircle
                                                                            size={18}
                                                                            className="icono-cargando"
                                                                        />
                                                                    ) : (
                                                                        <Check size={19} />
                                                                    )}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="btn-icono-accion rechazar"
                                                                    disabled={estaActualizando}
                                                                    title="Rechazar cita"
                                                                    aria-label="Rechazar cita"
                                                                    onClick={() =>
                                                                        cambiarEstado(cita, 4, 'Cancelado')
                                                                    }
                                                                >
                                                                    <X size={19} />
                                                                </button>
                                                            </>
                                                        )}

                                                        {estadoNormalizado === 'activo' && (
                                                            <button
                                                                type="button"
                                                                className="btn-icono-accion finalizar"
                                                                disabled={estaActualizando}
                                                                title="Finalizar cita"
                                                                aria-label="Finalizar cita"
                                                                onClick={() =>
                                                                    cambiarEstado(cita, 5, 'Finalizado')
                                                                }
                                                            >
                                                                {estaActualizando ? (
                                                                    <LoaderCircle
                                                                        size={18}
                                                                        className="icono-cargando"
                                                                    />
                                                                ) : (
                                                                    <Flag size={18} />
                                                                )}
                                                            </button>
                                                        )}

                                                        {estadoNormalizado === 'finalizado' && (
                                                            <span
                                                                className="estado-icono atendida"
                                                                title="Atendida"
                                                                aria-label="Atendida"
                                                            >
                                                                <CheckCircle size={19} />
                                                            </span>
                                                        )}

                                                        {estadoNormalizado === 'cancelado' && (
                                                            <span
                                                                className="estado-icono cancelada"
                                                                title="Rechazada"
                                                                aria-label="Rechazada"
                                                            >
                                                                <X size={19} />
                                                            </span>
                                                        )}

                                                        {estadoNormalizado === 'inactivo' && (
                                                            <span
                                                                className="estado-icono"
                                                                title="Inactivo"
                                                                aria-label="Inactivo"
                                                            >
                                                                <X size={19} />
                                                            </span>
                                                        )}

                                                    </div>

                                                </td>

                                            </tr>
                                        );
                                    })

                                )}

                            </tbody>

                        </table>

                    </div>

                    <Paginador
                        paginaActual={paginaSegura}
                        totalPaginas={Math.max(1, totalPaginas)}
                        cambiarPagina={cambiarPagina}
                        activo={!cargando && citasFiltradas.length > 0}
                    />

                </section>

            </main>

            {/* Modal para registrar cita */}
            {modalAbierto && (
                <ModalNuevaCita
                    pacientes={pacientes}
                    cerrarModal={() => setModalAbierto(false)}
                    alGuardar={() => {
                        setModalAbierto(false);
                        setPaginaActual(1);
                        obtenerCitas();
                    }}
                />
            )}

            {/* Modal para reprogramar una cita */}
            {citaReprogramar && (
                <ModalNuevaCita
                    citaReprogramar={citaReprogramar}
                    cerrarModal={cerrarReprogramacion}
                    alGuardar={guardarReprogramacion}
                />
            )}

            {/* Alertas */}
            {alerta && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4"
                    role="presentation"
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="alerta-citas-titulo"
                    >

                        <div className="flex flex-col items-center text-center">

                            <div
                                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                                    alerta.tipo === 'success'
                                        ? 'bg-green-100'
                                        : 'bg-rosa-caverna/20'
                                }`}
                            >
                                {alerta.tipo === 'success' ? (
                                    <CheckCircle className="h-9 w-9 text-green-600" />
                                ) : (
                                    <AlertCircle className="h-9 w-9 text-azul-marino" />
                                )}
                            </div>

                            <h2
                                id="alerta-citas-titulo"
                                className="text-xl font-bold text-azul-marino"
                            >
                                {alerta.titulo}
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-slate-600">
                                {alerta.mensaje}
                            </p>

                        </div>

                        <div className="mt-7 flex justify-center">
                            <button
                                type="button"
                                onClick={cerrarAlerta}
                                className="rounded-xl bg-rosa-caverna px-6 py-2.5 font-bold text-gris-oscuro transition hover:bg-rosa-claro"
                            >
                                Aceptar
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

export default CitasSecretaria;
