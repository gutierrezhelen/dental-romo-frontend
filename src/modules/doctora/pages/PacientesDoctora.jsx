
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Users,
    UserPlus,
    Search,
    Filter,
    Pencil,
    FolderOpen,
    NotebookPen,
    X,
    CheckCircle,
    UserRoundCog
} from 'lucide-react';

import api from '../../../api/axios';

import '../styles/PacientesDoctora.css';
import '../styles/ModalNuevoPaciente.css';
import '../styles/PacientesModales.css';
import '../styles/Paginador.css';

import ModalNuevoPaciente from '../components/ModalNuevoPaciente';
import AlertaDentalRomo from '../components/AlertaDentalRomo';
import Paginador from '../components/Paginador';

const PacientesDoctora = () => {
    const navigate = useNavigate();

    // Estados de los modales
    const [modalAbierto, setModalAbierto] = useState(false);
    const [modalEditar, setModalEditar] = useState(false);
    const [modalNota, setModalNota] = useState(false);
    const [modalAcciones, setModalAcciones] = useState(false);

    // Datos de pacientes
    const [pacientes, setPacientes] = useState([]);
    const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);

    // Búsqueda, filtros y paginación
    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [paginaActual, setPaginaActual] = useState(1);

    // Carga y errores
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    // Notas clínicas
    const [nota, setNota] = useState('');
    const [errorNota, setErrorNota] = useState('');
    const [guardandoNota, setGuardandoNota] = useState(false);

    // Acciones de activar e inactivar
    const [procesandoAccion, setProcesandoAccion] = useState(false);

    // Alertas existentes
    const [alerta, setAlerta] = useState(null);

    const porPagina = 8;

    const obtenerId = (paciente) =>
        paciente?.id_paciente ?? paciente?.id;

    const estaActivo = (paciente) =>
        Number(paciente?.id_estatus) === 1;

    // Cargar pacientes desde Laravel.
    const cargarPacientes = async () => {
        setCargando(true);
        setError('');

        try {
            const respuesta = await api.get('/doctora/pacientes');

            const datos = Array.isArray(respuesta.data)
                ? respuesta.data
                : Array.isArray(respuesta.data?.data)
                    ? respuesta.data.data
                    : [];

            setPacientes(datos);
        } catch (e) {
            console.error(
                'Error al cargar pacientes:',
                e.response?.data || e.message
            );

            setError(
                e.response?.data?.message ||
                'No fue posible cargar los pacientes. Verifica el backend y tu sesión.'
            );
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarPacientes();
    }, []);

    // Mostrar una alerta y esperar la respuesta del usuario.
    const mostrarAlerta = (opciones) =>
        new Promise((resolve) => {
            setAlerta({
                ...opciones,
                resolver: resolve
            });
        });

    const cerrarAlerta = (resultado = false) => {
        setAlerta((actual) => {
            if (actual?.resolver) {
                actual.resolver(resultado);
            }

            return null;
        });
    };

    const confirmarAccion = async ({
        titulo,
        mensaje,
        textoConfirmar = 'Sí, continuar'
    }) => {
        return mostrarAlerta({
            titulo,
            mensaje,
            tipo: 'confirm',
            confirmar: true,
            textoCancelar: 'Cancelar',
            textoConfirmar
        });
    };

    const mostrarExito = (titulo, mensaje) =>
        mostrarAlerta({
            titulo,
            mensaje,
            tipo: 'success',
            confirmar: false,
            textoConfirmar: 'Aceptar'
        });

    const mostrarError = (titulo, mensaje) =>
        mostrarAlerta({
            titulo,
            mensaje,
            tipo: 'error',
            confirmar: false,
            textoConfirmar: 'Aceptar'
        });

    // Búsqueda y filtros.
    const pacientesFiltrados = useMemo(() => {
        const texto = busqueda.trim().toLocaleLowerCase();

        return pacientes.filter((p) => {
            const nombreCompleto =
                `${p.nombre || ''} ${p.apellidos || ''}`
                    .toLocaleLowerCase();

            const telefono = String(p.telefono || '').toLocaleLowerCase();
            const correo = String(p.correo || '').toLocaleLowerCase();

            const coincideTexto =
                !texto ||
                nombreCompleto.includes(texto) ||
                telefono.includes(texto) ||
                correo.includes(texto);

            const estado = estaActivo(p) ? 'activo' : 'inactivo';

            return coincideTexto &&
                (!filtroEstado || estado === filtroEstado);
        });
    }, [pacientes, busqueda, filtroEstado]);

    // Paginación.
    const totalPaginas = Math.ceil(
        pacientesFiltrados.length / porPagina
    );

    const paginaSegura = Math.min(
        Math.max(1, paginaActual),
        Math.max(1, totalPaginas)
    );

    const pacientesPagina = useMemo(() => {
        const inicio = (paginaSegura - 1) * porPagina;

        return pacientesFiltrados.slice(
            inicio,
            inicio + porPagina
        );
    }, [pacientesFiltrados, paginaSegura]);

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

    const actualizarListado = async () => {
        await cargarPacientes();
        setPaginaActual(1);
    };

    // Registrar paciente.
    const alGuardarPaciente = async () => {
        await actualizarListado();
        setModalAbierto(false);

        await mostrarExito(
            '¡Paciente registrado!',
            'El paciente se registró correctamente.'
        );
    };

    // Actualizar paciente.
    const alActualizarPaciente = async () => {
        await actualizarListado();
        setModalEditar(false);
        setPacienteSeleccionado(null);

        await mostrarExito(
            '¡Cambios guardados!',
            'La información del paciente se actualizó correctamente.'
        );
    };

    // Abrir modal de administración.
    const abrirAcciones = (paciente) => {
        setPacienteSeleccionado(paciente);
        setModalAcciones(true);
    };

    const cerrarAcciones = () => {
        if (procesandoAccion) return;

        setModalAcciones(false);
        setPacienteSeleccionado(null);
    };

    // Editar paciente.
    const abrirEdicion = (paciente) => {
        setPacienteSeleccionado(paciente);
        setModalEditar(true);
    };

    const cerrarEdicion = () => {
        setModalEditar(false);
        setPacienteSeleccionado(null);
    };

    // Inactivar paciente sin eliminar su información clínica.
    const inactivarPaciente = async () => {
        if (!pacienteSeleccionado || procesandoAccion) return;

        const nombre =
            `${pacienteSeleccionado.nombre || ''} ${
                pacienteSeleccionado.apellidos || ''
            }`.trim();

        const confirmado = await confirmarAccion({
            titulo: '¿Inactivar paciente?',
            mensaje: `¿Deseas inactivar a ${nombre}? Su información clínica se conservará.`,
            textoConfirmar: 'Sí, inactivar'
        });

        if (!confirmado) return;

        setProcesandoAccion(true);

        try {
            const id = obtenerId(pacienteSeleccionado);

            await api.patch(`/doctora/pacientes/${id}/desactivar`);

            setModalAcciones(false);
            setPacienteSeleccionado(null);

            await actualizarListado();

            await mostrarExito(
                'Paciente inactivado',
                'El paciente se inactivó correctamente.'
            );
        } catch (e) {
            console.error(
                'Error al inactivar:',
                e.response?.data || e.message
            );

            await mostrarError(
                'No se pudo inactivar',
                e.response?.data?.message ||
                'Verifica que la ruta PATCH de inactivación esté configurada.'
            );
        } finally {
            setProcesandoAccion(false);
        }
    };

    // Activar nuevamente un paciente.
    const activarPaciente = async () => {
        if (!pacienteSeleccionado || procesandoAccion) return;

        const nombre =
            `${pacienteSeleccionado.nombre || ''} ${
                pacienteSeleccionado.apellidos || ''
            }`.trim();

        const confirmado = await confirmarAccion({
            titulo: '¿Activar paciente?',
            mensaje: `¿Deseas activar nuevamente a ${nombre}?`,
            textoConfirmar: 'Sí, activar'
        });

        if (!confirmado) return;

        setProcesandoAccion(true);

        try {
            const id = obtenerId(pacienteSeleccionado);

            await api.patch(`/doctora/pacientes/${id}/activar`);

            setModalAcciones(false);
            setPacienteSeleccionado(null);

            await actualizarListado();

            await mostrarExito(
                'Paciente activado',
                'El paciente se activó correctamente.'
            );
        } catch (e) {
            console.error(
                'Error al activar:',
                e.response?.data || e.message
            );

            await mostrarError(
                'No se pudo activar',
                e.response?.data?.message ||
                'Verifica que la ruta PATCH de activación esté configurada en Laravel.'
            );
        } finally {
            setProcesandoAccion(false);
        }
    };

    // Ver expediente.
    const verExpediente = (paciente) => {
        const id = obtenerId(paciente);

        navigate(`/doctora/pacientes/${id}/expediente`);
    };

    // Abrir formulario de nota clínica.
    const abrirNota = (paciente) => {
        setPacienteSeleccionado(paciente);
        setNota('');
        setErrorNota('');
        setModalNota(true);
    };

    const cerrarNota = () => {
        if (guardandoNota) return;

        setModalNota(false);
        setNota('');
        setErrorNota('');
        setPacienteSeleccionado(null);
    };

    // Guardar nota clínica.
    const guardarNota = async (e) => {
        e.preventDefault();

        if (!pacienteSeleccionado || !nota.trim()) {
            setErrorNota('Escribe la nota antes de guardar.');
            return;
        }

        setGuardandoNota(true);
        setErrorNota('');

        try {
            const id = obtenerId(pacienteSeleccionado);

            await api.post(`/doctora/pacientes/${id}/notas`, {
                nota: nota.trim()
            });

            setModalNota(false);
            setNota('');
            setPacienteSeleccionado(null);

            await mostrarExito(
                '¡Nota registrada!',
                'La nota clínica se guardó correctamente.'
            );
        } catch (e) {
            console.error(
                'Error al guardar nota:',
                e.response?.data || e.message
            );

            setErrorNota(
                e.response?.data?.message ||
                'No se pudo registrar la nota. Comprueba los campos requeridos por el backend.'
            );
        } finally {
            setGuardandoNota(false);
        }
    };

    return (
        <div className="pacientes-doctora">
            <main className="pacientes-content">

                {/* Encabezado */}
                <header className="pacientes-header">
                    <div className="pacientes-header-texto">
                        <h1>Pacientes</h1>

                        <p className="pacientes-description">
                            Administración y consulta de los pacientes de la clínica.
                        </p>
                    </div>

                    <button
                        className="new-patient-button"
                        type="button"
                        onClick={() => setModalAbierto(true)}
                    >
                        <UserPlus size={19} />
                        <span>Nuevo paciente</span>
                    </button>
                </header>

                {/* Búsqueda y filtros */}
                <section className="pacientes-toolbar">
                    <div className="patient-search-box">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Buscar paciente..."
                            value={busqueda}
                            onChange={(e) => {
                                setBusqueda(e.target.value);
                                setPaginaActual(1);
                            }}
                        />
                    </div>

                    <div className="patient-filter-box">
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
                            <option value="inactivo">Inactivo</option>
                        </select>
                    </div>
                </section>

                {/* Listado de pacientes */}
                <section className="patients-table-section">
                    <div className="patients-table-title">
                        <div>
                            <h2>Listado de pacientes</h2>

                            <p>
                                Consulta la información general de los pacientes registrados.
                            </p>
                        </div>
                    </div>

                    {error && (
                        <p role="alert" className="patient-error">
                            {error}
                        </p>
                    )}

                    <div className="patients-table-container">
                        <table className="patients-table">
                            <thead>
                                <tr>
                                    <th>Paciente</th>
                                    <th>Teléfono</th>
                                    <th>Correo electrónico</th>
                                    <th>Estado</th>
                                    <th className="acciones-header">
                                        Acciones
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {cargando ? (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="empty-patients-table"
                                        >
                                            Cargando pacientes...
                                        </td>
                                    </tr>
                                ) : pacientesPagina.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="empty-patients-table"
                                        >
                                            <div className="empty-patients-content">
                                                <Users size={36} />

                                                <p>
                                                    {error
                                                        ? 'No se pudo cargar el listado'
                                                        : 'No hay pacientes para mostrar'}
                                                </p>

                                                <span>
                                                    {error
                                                        ? 'Corrige el problema y vuelve a intentarlo.'
                                                        : 'Los pacientes registrados aparecerán en este espacio.'}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    pacientesPagina.map((paciente) => (
                                        <tr key={obtenerId(paciente)}>
                                            <td>
                                                {`${paciente.nombre || ''} ${
                                                    paciente.apellidos || ''
                                                }`.trim()}
                                            </td>

                                            <td>{paciente.telefono || '—'}</td>

                                            <td>{paciente.correo || '—'}</td>

                                            <td>
                                                {estaActivo(paciente)
                                                    ? 'Activo'
                                                    : 'Inactivo'}
                                            </td>

                                            <td>
                                                <div className="pacientes-acciones">

                                                    {/* Editar */}
                                                    <button
                                                        type="button"
                                                        title="Editar paciente"
                                                        aria-label="Editar paciente"
                                                        onClick={() => abrirEdicion(paciente)}
                                                        className="patient-action-icon-button patient-edit-button"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    {/* Ver expediente */}
                                                    <button
                                                        type="button"
                                                        title="Ver expediente"
                                                        aria-label="Ver expediente"
                                                        onClick={() => verExpediente(paciente)}
                                                        className="patient-action-icon-button patient-record-button"
                                                    >
                                                        <FolderOpen size={17} />
                                                    </button>

                                                    {/* Agregar nota */}
                                                    <button
                                                        type="button"
                                                        title="Agregar nota"
                                                        aria-label="Agregar nota"
                                                        onClick={() => abrirNota(paciente)}
                                                        className="patient-action-icon-button patient-note-button"
                                                    >
                                                        <NotebookPen size={17} />
                                                    </button>

                                                    {/* Administrar: activar o inactivar */}
                                                    <button
                                                        type="button"
                                                        title="Administrar paciente"
                                                        aria-label="Administrar paciente"
                                                        onClick={() => abrirAcciones(paciente)}
                                                        className="patient-action-icon-button patient-action-manage-button"
                                                    >
                                                        <X size={18} />
                                                    </button>

                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {!cargando && !error && (
                        <Paginador
                            paginaActual={paginaSegura}
                            totalPaginas={totalPaginas}
                            cambiarPagina={cambiarPagina}
                            activo={totalPaginas > 1}
                        />
                    )}
                </section>
            </main>

            {/* Modal para registrar paciente */}
            {modalAbierto && (
                <ModalNuevoPaciente
                    cerrarModal={() => setModalAbierto(false)}
                    alGuardar={alGuardarPaciente}
                />
            )}

            {/* Modal para editar paciente */}
            {modalEditar && pacienteSeleccionado && (
                <ModalNuevoPaciente
                    paciente={pacienteSeleccionado}
                    cerrarModal={cerrarEdicion}
                    alGuardar={alActualizarPaciente}
                />
            )}

            {/* Modal para activar o inactivar paciente */}
            {modalAcciones && pacienteSeleccionado && (
                <div
                    className="patient-modal-overlay"
                    onMouseDown={(e) => {
                        if (
                            e.target === e.currentTarget &&
                            !procesandoAccion
                        ) {
                            cerrarAcciones();
                        }
                    }}
                >
                    <section
                        className="patient-modal patient-manage-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="manage-patient-title"
                    >
                        <header className="patient-modal-header">
                            <div className="patient-modal-icon">
                                <UserRoundCog size={22} />
                            </div>

                            <div className="patient-modal-title">
                                <h2 id="manage-patient-title">
                                    Administrar paciente
                                </h2>

                                <p>
                                    Gestiona el estado del registro del paciente.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="patient-modal-close"
                                onClick={cerrarAcciones}
                                disabled={procesandoAccion}
                                aria-label="Cerrar"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <div className="patient-form">
                            <p className="patient-manage-question">
                                ¿Qué deseas hacer con{' '}
                                <strong>
                                    {pacienteSeleccionado.nombre}{' '}
                                    {pacienteSeleccionado.apellidos}
                                </strong>?
                            </p>

                            <p className="patient-manage-status">
                                Estado actual:{' '}
                                <strong>
                                    {estaActivo(pacienteSeleccionado)
                                        ? 'Activo'
                                        : 'Inactivo'}
                                </strong>
                            </p>

                            <div className="patient-form-actions">
                                <button
                                    type="button"
                                    className="patient-cancel-button"
                                    onClick={cerrarAcciones}
                                    disabled={procesandoAccion}
                                >
                                    Cancelar
                                </button>

                                {estaActivo(pacienteSeleccionado) ? (
                                    <button
                                        type="button"
                                        className="patient-status-button patient-deactivate-button"
                                        onClick={inactivarPaciente}
                                        disabled={procesandoAccion}
                                    >
                                        Inactivar
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="patient-status-button patient-activate-button"
                                        onClick={activarPaciente}
                                        disabled={procesandoAccion}
                                    >
                                        <CheckCircle size={16} />
                                        Activar
                                    </button>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {/* Modal para agregar nota clínica */}
            {modalNota && pacienteSeleccionado && (
                <div
                    className="patient-modal-overlay"
                    onMouseDown={(e) => {
                        if (
                            e.target === e.currentTarget &&
                            !guardandoNota
                        ) {
                            cerrarNota();
                        }
                    }}
                >
                    <section
                        className="patient-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="clinical-note-title"
                    >
                        <header className="patient-modal-header">
                            <div className="patient-modal-icon">
                                <NotebookPen size={22} />
                            </div>

                            <div className="patient-modal-title">
                                <h2 id="clinical-note-title">
                                    Agregar nota clínica
                                </h2>

                                <p>
                                    Registra una nota para el expediente del paciente.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="patient-modal-close"
                                onClick={cerrarNota}
                                disabled={guardandoNota}
                                aria-label="Cerrar formulario"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <form
                            className="patient-form"
                            onSubmit={guardarNota}
                        >
                            <div className="patient-form-group patient-full-field">
                                <label htmlFor="paciente-nota-nombre">
                                    Paciente
                                </label>

                                <input
                                    id="paciente-nota-nombre"
                                    value={`${pacienteSeleccionado.nombre || ''} ${
                                        pacienteSeleccionado.apellidos || ''
                                    }`.trim()}
                                    readOnly
                                />
                            </div>

                            {errorNota && (
                                <p role="alert" className="patient-error">
                                    {errorNota}
                                </p>
                            )}

                            <div className="patient-form-group patient-full-field">
                                <label htmlFor="nota-clinica">
                                    Nota clínica <span>*</span>
                                </label>

                                <textarea
                                    id="nota-clinica"
                                    rows="5"
                                    value={nota}
                                    onChange={(e) => setNota(e.target.value)}
                                    placeholder="Escribe la nota..."
                                    required
                                    disabled={guardandoNota}
                                />
                            </div>

                            <div className="patient-form-actions">
                                <button
                                    type="button"
                                    className="patient-cancel-button"
                                    onClick={cerrarNota}
                                    disabled={guardandoNota}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="patient-save-button"
                                    disabled={guardandoNota}
                                >
                                    {guardandoNota
                                        ? 'Guardando...'
                                        : 'Guardar nota'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            {/* Alertas: se conserva el componente actual */}
            {alerta && (
                <AlertaDentalRomo
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    tipo={alerta.tipo}
                    confirmar={alerta.confirmar}
                    textoCancelar={alerta.textoCancelar}
                    textoConfirmar={alerta.textoConfirmar || 'Aceptar'}
                    procesando={Boolean(alerta.procesando)}
                    alCancelar={() => cerrarAlerta(false)}
                    alConfirmar={() => cerrarAlerta(true)}
                />
            )}
        </div>
    );
};

export default PacientesDoctora;
