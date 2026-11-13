
import { useEffect, useMemo, useState } from 'react';

import {
    Users,
    UserPlus,
    Search,
    Filter,
    Pencil,
    X,
    CheckCircle,
    UserRoundCog,
    FolderOpen,
    NotebookPen
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import api from '../../../api/axios';

import '../../doctora/styles/PacientesDoctora.css';
import '../../doctora/styles/ModalNuevoPaciente.css';
import '../../doctora/styles/PacientesModales.css';
import '../../doctora/styles/Paginador.css';

import ModalNuevoPaciente from '../../doctora/components/ModalNuevoPaciente';
import AlertaDentalRomo from '../../doctora/components/AlertaDentalRomo';
import Paginador from '../../doctora/components/Paginador';

const PacientesSecretaria = () => {
    const navigate = useNavigate();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [modalEditar, setModalEditar] = useState(false);
    const [modalNota, setModalNota] = useState(false);
    const [modalAcciones, setModalAcciones] = useState(false);

    const [pacientes, setPacientes] = useState([]);
    const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);

    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [paginaActual, setPaginaActual] = useState(1);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const [nota, setNota] = useState('');
    const [errorNota, setErrorNota] = useState('');
    const [guardandoNota, setGuardandoNota] = useState(false);

    const [procesandoAccion, setProcesandoAccion] = useState(false);
    const [alerta, setAlerta] = useState(null);

    const porPagina = 8;

    const obtenerId = (paciente) =>
        paciente?.id_paciente ?? paciente?.id;

    const estaActivo = (paciente) =>
        Number(paciente?.id_estatus) === 1;

    // Cargar pacientes.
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
            console.error('Error al cargar pacientes:', e);

            setError(
                e.response?.data?.message ||
                'No fue posible cargar los pacientes.'
            );
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarPacientes();
    }, []);

    // Sistema de alertas.
    const mostrarAlerta = (opciones) =>
        new Promise((resolve) => {
            setAlerta({ ...opciones, resolver: resolve });
        });

    const cerrarAlerta = (resultado = false) => {
        setAlerta((actual) => {
            actual?.resolver?.(resultado);
            return null;
        });
    };

    const confirmarAccion = ({
        titulo,
        mensaje,
        textoConfirmar = 'Sí, continuar'
    }) => mostrarAlerta({
        titulo,
        mensaje,
        tipo: 'confirm',
        confirmar: true,
        textoCancelar: 'Cancelar',
        textoConfirmar
    });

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
            const nombre =
                `${p.nombre || ''} ${p.apellidos || ''}`
                    .toLocaleLowerCase();

            const telefono = String(p.telefono || '').toLocaleLowerCase();
            const correo = String(p.correo || '').toLocaleLowerCase();

            const coincide =
                !texto ||
                nombre.includes(texto) ||
                telefono.includes(texto) ||
                correo.includes(texto);

            const estado = estaActivo(p) ? 'activo' : 'inactivo';

            return coincide &&
                (!filtroEstado || estado === filtroEstado);
        });
    }, [pacientes, busqueda, filtroEstado]);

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

        if (numero >= 1 && numero <= totalPaginas) {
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

    // Editar paciente.
    const abrirEdicion = (paciente) => {
        setPacienteSeleccionado(paciente);
        setModalEditar(true);
    };

    const cerrarEdicion = () => {
        setModalEditar(false);
        setPacienteSeleccionado(null);
    };

    const alActualizarPaciente = async () => {
        await actualizarListado();
        cerrarEdicion();

        await mostrarExito(
            '¡Cambios guardados!',
            'La información del paciente se actualizó correctamente.'
        );
    };

    // Abrir expediente clínico.
    const verExpediente = (paciente) => {
        const id = obtenerId(paciente);

        if (!id) {
            mostrarError(
                'No se pudo abrir el expediente',
                'No se encontró el identificador del paciente.'
            );
            return;
        }

        navigate(`/secretaria/pacientes/${id}/expediente`);
    };

    // Abrir modal de nota clínica.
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

    // Guardar nota en el historial clínico.
    const guardarNota = async (e) => {
        e.preventDefault();

        if (!pacienteSeleccionado || !nota.trim()) {
            setErrorNota('Escribe la nota antes de guardar.');
            return;
        }

        if (nota.trim().length > 5000) {
            setErrorNota('La nota no puede superar los 5000 caracteres.');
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
                e.response?.data?.mensaje ||
                e.response?.data?.errors?.nota?.[0] ||
                'No se pudo registrar la nota clínica.'
            );
        } finally {
            setGuardandoNota(false);
        }
    };

    // Administración del paciente.
    const abrirAcciones = (paciente) => {
        setPacienteSeleccionado(paciente);
        setModalAcciones(true);
    };

    const cerrarAcciones = () => {
        if (procesandoAccion) return;

        setModalAcciones(false);
        setPacienteSeleccionado(null);
    };

    // Inactivar paciente.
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
            await api.patch(
                `/doctora/pacientes/${obtenerId(pacienteSeleccionado)}/desactivar`
            );

            setModalAcciones(false);
            setPacienteSeleccionado(null);

            await actualizarListado();

            await mostrarExito(
                'Paciente inactivado',
                'El paciente se inactivó correctamente.'
            );
        } catch (e) {
            await mostrarError(
                'No se pudo inactivar',
                e.response?.data?.message ||
                'Verifica la ruta de inactivación en Laravel.'
            );
        } finally {
            setProcesandoAccion(false);
        }
    };

    // Activar paciente.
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
            await api.patch(
                `/doctora/pacientes/${obtenerId(pacienteSeleccionado)}/activar`
            );

            setModalAcciones(false);
            setPacienteSeleccionado(null);

            await actualizarListado();

            await mostrarExito(
                'Paciente activado',
                'El paciente se activó correctamente.'
            );
        } catch (e) {
            await mostrarError(
                'No se pudo activar',
                e.response?.data?.message ||
                'Verifica la ruta de activación en Laravel.'
            );
        } finally {
            setProcesandoAccion(false);
        }
    };

    return (
        <div className="pacientes-doctora">
            <main className="pacientes-content">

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
                                    <th className="acciones-header">Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {cargando ? (
                                    <tr>
                                        <td colSpan="5" className="empty-patients-table">
                                            Cargando pacientes...
                                        </td>
                                    </tr>
                                ) : pacientesPagina.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="empty-patients-table">
                                            <div className="empty-patients-content">
                                                <Users size={36} />
                                                <p>
                                                    {error
                                                        ? 'No se pudo cargar el listado'
                                                        : 'No hay pacientes para mostrar'}
                                                </p>
                                                <span>
                                                    Los pacientes registrados aparecerán en este espacio.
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
                                                {estaActivo(paciente) ? 'Activo' : 'Inactivo'}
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

                                                    {/* Expediente */}
                                                    <button
                                                        type="button"
                                                        title="Expediente clínico"
                                                        aria-label="Abrir expediente clínico"
                                                        onClick={() => verExpediente(paciente)}
                                                        className="patient-action-icon-button"
                                                    >
                                                        <FolderOpen size={17} />
                                                    </button>

                                                    {/* Agregar nota */}
                                                    <button
                                                        type="button"
                                                        title="Agregar nota clínica"
                                                        aria-label="Agregar nota clínica"
                                                        onClick={() => abrirNota(paciente)}
                                                        className="patient-action-icon-button patient-note-button"
                                                    >
                                                        <NotebookPen size={17} />
                                                    </button>

                                                    {/* Administrar */}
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

            {/* Registrar paciente */}
            {modalAbierto && (
                <ModalNuevoPaciente
                    cerrarModal={() => setModalAbierto(false)}
                    alGuardar={alGuardarPaciente}
                />
            )}

            {/* Editar paciente */}
            {modalEditar && pacienteSeleccionado && (
                <ModalNuevoPaciente
                    paciente={pacienteSeleccionado}
                    cerrarModal={cerrarEdicion}
                    alGuardar={alActualizarPaciente}
                />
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
                        aria-labelledby="clinical-note-title-secretaria"
                    >
                        <header className="patient-modal-header">
                            <div className="patient-modal-icon">
                                <NotebookPen size={22} />
                            </div>

                            <div className="patient-modal-title">
                                <h2 id="clinical-note-title-secretaria">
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

                        <form className="patient-form" onSubmit={guardarNota}>
                            <div className="patient-form-group patient-full-field">
                                <label htmlFor="paciente-nota-nombre-secretaria">
                                    Paciente
                                </label>

                                <input
                                    id="paciente-nota-nombre-secretaria"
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
                                <label htmlFor="nota-clinica-secretaria">
                                    Nota clínica <span>*</span>
                                </label>

                                <textarea
                                    id="nota-clinica-secretaria"
                                    rows="5"
                                    value={nota}
                                    onChange={(e) => {
                                        setNota(e.target.value);
                                        setErrorNota('');
                                    }}
                                    placeholder="Escribe la nota..."
                                    maxLength={5000}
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
                                    disabled={guardandoNota || !nota.trim()}
                                >
                                    {guardandoNota ? 'Guardando...' : 'Guardar nota'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            {/* Modal para administrar paciente */}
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

            {/* Alertas */}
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

export default PacientesSecretaria;
