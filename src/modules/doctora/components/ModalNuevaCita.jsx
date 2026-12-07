
import { useMemo, useState, useEffect } from 'react';

import {
    X,
    CalendarPlus,
    CalendarClock,
    CheckCircle,
    AlertCircle
} from 'lucide-react';

import BuscadorRelacion from './BuscadorRelacion';
import '../styles/ModalNuevaCita.css';
import api from '../../../api/axios';

const ModalNuevaCita = ({
    cerrarModal,
    alGuardar,
    pacientes = [],
    citaReprogramar = null
}) => {
    const esReprogramacion = Boolean(citaReprogramar);

    const [fecha, setFecha] = useState(
        citaReprogramar?.fecha
            ? String(citaReprogramar.fecha).slice(0, 10)
            : ''
    );

    const [hora, setHora] = useState(
        citaReprogramar?.hora
            ? String(citaReprogramar.hora).slice(0, 5)
            : ''
    );

    const [duracionMinutos, setDuracionMinutos] = useState(
        String(citaReprogramar?.duracion_minutos ?? 60)
    );

    const [motivo, setMotivo] = useState(
        citaReprogramar?.motivo || ''
    );

    const [observaciones, setObservaciones] = useState(
        citaReprogramar?.observaciones || ''
    );

    const [pacienteSeleccionado, setPacienteSeleccionado] =
        useState(null);

    // NUEVO: estados para consultar y seleccionar dentistas.
    const [dentistas, setDentistas] = useState([]);
    const [dentistaSeleccionado, setDentistaSeleccionado] = useState(null);

    const [cargandoDentistas, setCargandoDentistas] = useState(true);
    const [errorCargaDentistas, setErrorCargaDentistas] = useState('');

    const [cargando, setCargando] = useState(false);
    const [errores, setErrores] = useState({});
    const [resultado, setResultado] = useState(null);

    /*
     * Opciones de duración de las citas.
     */
    const opcionesDuracion = [
        { valor: 15, etiqueta: '15 minutos' },
        { valor: 30, etiqueta: '30 minutos' },
        { valor: 45, etiqueta: '45 minutos' },
        { valor: 60, etiqueta: '60 minutos' },
        { valor: 90, etiqueta: '90 minutos' },
        { valor: 120, etiqueta: '120 minutos' }
    ];

    /*
     * Adaptar pacientes al formato de BuscadorRelacion.
     */
    const opcionesPacientes = useMemo(() => {
        if (!Array.isArray(pacientes)) {
            return [];
        }

        return pacientes.map((paciente) => {
            const id =
                paciente.id ??
                paciente.id_paciente;

            const nombreCompleto = [
                paciente.nombre,
                paciente.apellidos
            ]
                .filter(Boolean)
                .join(' ')
                .trim();

            return {
                ...paciente,
                id,
                id_paciente: paciente.id_paciente ?? id,
                label:
                    paciente.label ||
                    paciente.nombre_completo ||
                    nombreCompleto ||
                    `Paciente ${id ?? ''}`.trim()
            };
        }).filter((paciente) => paciente.id != null);
    }, [pacientes]);

    /*
     * Seleccionar automáticamente el paciente al reprogramar.
     */
    useEffect(() => {
        if (!citaReprogramar?.paciente) return;

        const idPaciente =
            citaReprogramar.id_paciente ??
            citaReprogramar.paciente.id_paciente;

        const paciente = opcionesPacientes.find(
            (item) =>
                Number(item.id_paciente) === Number(idPaciente)
        );

        if (paciente) {
            setPacienteSeleccionado(paciente);
        } else {
            const datosPaciente = citaReprogramar.paciente;

            setPacienteSeleccionado({
                ...datosPaciente,
                id: idPaciente,
                id_paciente: idPaciente,
                label: [
                    datosPaciente.nombre,
                    datosPaciente.apellidos
                ].filter(Boolean).join(' ')
            });
        }
    }, [citaReprogramar, opcionesPacientes]);

    /*
     * NUEVO:
     * Consultar los dentistas activos registrados en el sistema.
     */
    useEffect(() => {
        let componenteActivo = true;

        const cargarDentistas = async () => {
            try {
                const respuesta = await api.get('/doctora/citas/dentistas');

                if (componenteActivo) {
                    const listaDentistas = Array.isArray(respuesta.data)
                        ? respuesta.data
                        : [];

                    setDentistas(listaDentistas);

                    if (listaDentistas.length === 0) {
                        setErrorCargaDentistas(
                            'No hay dentistas activos registrados.'
                        );
                    }
                }
            } catch (error) {
                console.error(
                    'Error al cargar los dentistas:',
                    error.response?.data || error.message
                );

                if (componenteActivo) {
                    setErrorCargaDentistas(
                        'No se pudieron cargar los dentistas activos.'
                    );
                }
            } finally {
                if (componenteActivo) {
                    setCargandoDentistas(false);
                }
            }
        };

        cargarDentistas();

        return () => {
            componenteActivo = false;
        };
    }, []);

    /*
     * NUEVO:
     * Adaptar los dentistas al formato de BuscadorRelacion.
     */
    const opcionesDentistas = useMemo(() => {
        return dentistas.map((dentista) => {
            const nombreCompleto = [
                dentista.nombre,
                dentista.apellidos
            ]
                .filter(Boolean)
                .join(' ')
                .trim();

            return {
                ...dentista,
                id: dentista.id_dentista,
                id_dentista: dentista.id_dentista,
                label:
                    nombreCompleto +
                    (dentista.especialidad
                        ? ` - ${dentista.especialidad}`
                        : '')
            };
        }).filter((dentista) => dentista.id != null);
    }, [dentistas]);

    /*
     * Registrar cita o reprogramar una existente.
     */
    const validarFormulario = async (e) => {
        e.preventDefault();

        if (cargando) return;

        const nuevosErrores = {};

        if (!esReprogramacion && !pacienteSeleccionado) {
            nuevosErrores.paciente =
                'Debes seleccionar un paciente';
        }

        // NUEVO: validar que se seleccione un dentista al registrar.
        if (!esReprogramacion && !dentistaSeleccionado) {
            nuevosErrores.dentista =
                'Debes seleccionar un dentista';
        }

        if (!fecha) {
            nuevosErrores.fecha = 'Campo obligatorio';
        }

        if (!hora) {
            nuevosErrores.hora = 'Campo obligatorio';
        }

        if (
            !esReprogramacion &&
            !opcionesDuracion.some(
                (opcion) =>
                    String(opcion.valor) === duracionMinutos
            )
        ) {
            nuevosErrores.duracion =
                'Selecciona una duración válida';
        }

        if (!esReprogramacion && !motivo.trim()) {
            nuevosErrores.motivo = 'Campo obligatorio';
        }

        if (Object.keys(nuevosErrores).length > 0) {
            setErrores(nuevosErrores);
            return;
        }

        setCargando(true);

        try {
            if (esReprogramacion) {
                const idCita =
                    citaReprogramar.id_cita ??
                    citaReprogramar.id;

                if (!idCita) {
                    throw new Error(
                        'No se encontró el identificador de la cita.'
                    );
                }

                /*
                 * Solo se envían fecha y hora.
                 * El backend conserva la duración existente.
                 */
                await api.put(`/doctora/citas/${idCita}`, {
                    fecha,
                    hora
                });

                setResultado({
                    tipo: 'exito',
                    titulo: '¡Cita reprogramada!',
                    mensaje:
                        `La nueva fecha y hora se guardaron correctamente. Se conservaron los ${duracionMinutos} minutos de duración de la cita.`
                });
            } else {
                const idPaciente =
                    pacienteSeleccionado.id_paciente ??
                    pacienteSeleccionado.id;

                if (!idPaciente) {
                    setErrores({
                        paciente:
                            'No se pudo identificar al paciente seleccionado.'
                    });

                    return;
                }

                // NUEVO: obtener y validar el identificador del dentista.
                const idDentista =
                    dentistaSeleccionado.id_dentista ??
                    dentistaSeleccionado.id;

                if (idDentista == null) {
                    setErrores({
                        dentista:
                            'No se pudo identificar al dentista seleccionado.'
                    });

                    return;
                }

                const payload = {
                    id_paciente: idPaciente,

                    // NUEVO: enviar el dentista seleccionado.
                    id_dentista: idDentista,

                    fecha,
                    hora,
                    duracion_minutos: Number(duracionMinutos),
                    motivo: motivo.trim(),
                    observaciones: observaciones.trim() || null
                };

                await api.post('/doctora/citas', payload);

                setResultado({
                    tipo: 'exito',
                    titulo: '¡Cita registrada!',
                    mensaje:
                        `La cita se guardó correctamente en Dental Romo con una duración de ${duracionMinutos} minutos.`
                });
            }
        } catch (error) {
            console.error(
                'Error al guardar la cita:',
                error.response?.data || error.message
            );

            const erroresBackend = error.response?.data?.errors;

            const mensajeError = erroresBackend
                ? Object.values(erroresBackend).flat().join(' ')
                : error.response?.data?.message ||
                  error.message ||
                  'No se pudo guardar la cita. Verifica los datos e inténtalo nuevamente.';

            setResultado({
                tipo: 'error',
                titulo: esReprogramacion
                    ? 'No se pudo reprogramar'
                    : 'No se pudo registrar',
                mensaje: mensajeError
            });
        } finally {
            setCargando(false);
        }
    };

    /*
     * Cerrar alerta y actualizar listado.
     */
    const cerrarResultado = () => {
        if (resultado?.tipo === 'exito') {
            if (alGuardar) {
                alGuardar();
            } else {
                cerrarModal();
            }
        } else {
            setResultado(null);
        }
    };

    return (
        <div
            className="appointment-modal-overlay"
            onMouseDown={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !cargando &&
                    !resultado
                ) {
                    cerrarModal();
                }
            }}
        >
            <div
                className="appointment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="nueva-cita-titulo"
            >
                {/* Encabezado */}
                <div className="appointment-modal-header">
                    <div className="appointment-modal-icon">
                        {esReprogramacion ? (
                            <CalendarClock size={22} />
                        ) : (
                            <CalendarPlus size={22} />
                        )}
                    </div>

                    <div className="appointment-modal-title">
                        <h2 id="nueva-cita-titulo">
                            {esReprogramacion
                                ? 'Reprogramar cita'
                                : 'Nueva cita'}
                        </h2>

                        <p>
                            {esReprogramacion
                                ? 'Selecciona la nueva fecha y hora de la cita.'
                                : 'Registra la información correspondiente a la cita.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="appointment-modal-close"
                        onClick={cerrarModal}
                        disabled={cargando}
                        aria-label="Cerrar formulario"
                    >
                        <X size={21} />
                    </button>
                </div>

                {/* Formulario */}
                <form
                    className="appointment-form"
                    onSubmit={validarFormulario}
                    noValidate
                >
                    {/* Paciente */}
                    {!esReprogramacion && (
                        <div className="appointment-form-group appointment-full-field">
                            <label htmlFor="paciente">
                                Paciente <span>*</span>
                            </label>

                            <BuscadorRelacion
                                opciones={opcionesPacientes}
                                valor={pacienteSeleccionado}
                                onChange={(valor) => {
                                    setPacienteSeleccionado(valor);

                                    setErrores((prev) => ({
                                        ...prev,
                                        paciente: ''
                                    }));
                                }}
                                placeholder="Buscar paciente..."

                                // NUEVO: identificar pacientes inactivos.
                                esInactivo={(paciente) =>
                                    Number(paciente.id_estatus) === 2
                                }
                            />

                            {errores.paciente && (
                                <small className="appointment-error">
                                    {errores.paciente}
                                </small>
                            )}
                        </div>
                    )}

                    {/* Paciente actual */}
                    {esReprogramacion && (
                        <div className="appointment-form-group appointment-full-field">
                            <label htmlFor="paciente-reprogramar">
                                Paciente
                            </label>

                            <input
                                id="paciente-reprogramar"
                                type="text"
                                value={[
                                    citaReprogramar.paciente?.nombre,
                                    citaReprogramar.paciente?.apellidos
                                ].filter(Boolean).join(' ')}
                                disabled
                            />
                        </div>
                    )}

                    {/* NUEVO: Dentista */}
                    {!esReprogramacion && (
                        <div className="appointment-form-group appointment-full-field">
                            <label htmlFor="dentista">
                                Dentista <span>*</span>
                            </label>

                            <BuscadorRelacion
                                opciones={opcionesDentistas}
                                valor={dentistaSeleccionado}
                                onChange={(valor) => {
                                    setDentistaSeleccionado(valor);

                                    setErrores((prev) => ({
                                        ...prev,
                                        dentista: ''
                                    }));
                                }}
                                placeholder={
                                    cargandoDentistas
                                        ? 'Cargando dentistas...'
                                        : 'Buscar dentista...'
                                }
                            />

                            {errorCargaDentistas && (
                                <small className="appointment-error">
                                    {errorCargaDentistas}
                                </small>
                            )}

                            {errores.dentista && (
                                <small className="appointment-error">
                                    {errores.dentista}
                                </small>
                            )}
                        </div>
                    )}

                    {/* Fecha y hora */}
                    <div className="appointment-form-row">
                        <div className="appointment-form-group">
                            <label htmlFor="fecha">
                                Fecha <span>*</span>
                            </label>

                            <input
                                id="fecha"
                                type="date"
                                value={fecha}
                                disabled={cargando}
                                onChange={(e) => {
                                    setFecha(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        fecha: ''
                                    }));
                                }}
                            />

                            {errores.fecha && (
                                <small className="appointment-error">
                                    {errores.fecha}
                                </small>
                            )}
                        </div>

                        <div className="appointment-form-group">
                            <label htmlFor="hora">
                                Hora <span>*</span>
                            </label>

                            <input
                                id="hora"
                                type="time"
                                value={hora}
                                disabled={cargando}
                                onChange={(e) => {
                                    setHora(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        hora: ''
                                    }));
                                }}
                            />

                            {errores.hora && (
                                <small className="appointment-error">
                                    {errores.hora}
                                </small>
                            )}
                        </div>
                    </div>

                    {/* Duración de la cita */}
                    <div className="appointment-form-group appointment-full-field">
                        <label htmlFor="duracion-minutos">
                            Duración estimada <span>*</span>
                        </label>

                        <select
                            id="duracion-minutos"
                            value={duracionMinutos}
                            disabled={cargando || esReprogramacion}
                            onChange={(e) => {
                                setDuracionMinutos(e.target.value);

                                setErrores((prev) => ({
                                    ...prev,
                                    duracion: ''
                                }));
                            }}
                        >
                            {opcionesDuracion.map((opcion) => (
                                <option
                                    key={opcion.valor}
                                    value={opcion.valor}
                                >
                                    {opcion.etiqueta}
                                </option>
                            ))}
                        </select>

                        {errores.duracion && (
                            <small className="appointment-error">
                                {errores.duracion}
                            </small>
                        )}

                        {esReprogramacion && (
                            <small>
                                La duración original de la cita se conserva al reprogramar.
                            </small>
                        )}
                    </div>

                    {/* Motivo */}
                    {!esReprogramacion && (
                        <div className="appointment-form-group appointment-full-field">
                            <label htmlFor="motivo">
                                Motivo de consulta <span>*</span>
                            </label>

                            <input
                                id="motivo"
                                type="text"
                                placeholder="Ej. Consulta general"
                                value={motivo}
                                disabled={cargando}
                                onChange={(e) => {
                                    setMotivo(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        motivo: ''
                                    }));
                                }}
                            />

                            {errores.motivo && (
                                <small className="appointment-error">
                                    {errores.motivo}
                                </small>
                            )}
                        </div>
                    )}

                    {/* Observaciones */}
                    {!esReprogramacion && (
                        <div className="appointment-form-group appointment-full-field">
                            <label htmlFor="observaciones">
                                Observaciones
                            </label>

                            <textarea
                                id="observaciones"
                                rows="4"
                                placeholder="Agrega alguna observación si es necesario..."
                                value={observaciones}
                                disabled={cargando}
                                onChange={(e) =>
                                    setObservaciones(e.target.value)
                                }
                            />
                        </div>
                    )}

                    {/* Acciones */}
                    <div className="appointment-form-actions">
                        <button
                            type="button"
                            className="appointment-cancel-button"
                            onClick={cerrarModal}
                            disabled={cargando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="appointment-save-button"
                            disabled={cargando}
                        >
                            {cargando
                                ? 'Guardando...'
                                : esReprogramacion
                                    ? 'Guardar cambios'
                                    : 'Guardar cita'}
                        </button>
                    </div>
                </form>
            </div>

            {/* Ventana personalizada del resultado */}
            {resultado && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4"
                    role="presentation"
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="resultado-cita-titulo"
                    >
                        <div className="flex flex-col items-center text-center">
                            <div
                                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                                    resultado.tipo === 'exito'
                                        ? 'bg-green-100'
                                        : 'bg-rosa-caverna/20'
                                }`}
                            >
                                {resultado.tipo === 'exito' ? (
                                    <CheckCircle className="h-9 w-9 text-green-600" />
                                ) : (
                                    <AlertCircle className="h-9 w-9 text-azul-marino" />
                                )}
                            </div>

                            <h2
                                id="resultado-cita-titulo"
                                className="text-xl font-bold text-azul-marino"
                            >
                                {resultado.titulo}
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-slate-600">
                                {resultado.mensaje}
                            </p>
                        </div>

                        <div className="mt-7 flex justify-center">
                            <button
                                type="button"
                                onClick={cerrarResultado}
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

export default ModalNuevaCita;
