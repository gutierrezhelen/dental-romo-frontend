
import { useMemo, useState } from 'react';
import {
    X,
    CalendarPlus,
    CheckCircle,
    AlertCircle
} from 'lucide-react';

import BuscadorRelacion from './BuscadorRelacion';
import '../styles/ModalNuevaCita.css';
import api from '../../../api/axios';

const ModalNuevaCita = ({
    cerrarModal,
    alGuardar,
    pacientes = []
}) => {
    const [fecha, setFecha] = useState('');
    const [hora, setHora] = useState('');
    const [motivo, setMotivo] = useState('');
    const [observaciones, setObservaciones] = useState('');

    const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
    const [cargando, setCargando] = useState(false);
    const [errores, setErrores] = useState({});
    const [resultado, setResultado] = useState(null);

    /*
     * Adaptar los pacientes al formato que necesita BuscadorRelacion.
     * No modifica los datos originales ni el módulo de pacientes.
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

    const validarFormulario = async (e) => {
        e.preventDefault();

        if (cargando) return;

        const nuevosErrores = {};

        if (!pacienteSeleccionado) {
            nuevosErrores.paciente =
                'Debes seleccionar un paciente';
        }

        if (!fecha) {
            nuevosErrores.fecha = 'Campo obligatorio';
        }

        if (!hora) {
            nuevosErrores.hora = 'Campo obligatorio';
        }

        if (!motivo.trim()) {
            nuevosErrores.motivo = 'Campo obligatorio';
        }

        if (Object.keys(nuevosErrores).length > 0) {
            setErrores(nuevosErrores);
            return;
        }

        const idPaciente =
            pacienteSeleccionado.id_paciente ??
            pacienteSeleccionado.id;

        if (!idPaciente) {
            setErrores({
                paciente: 'No se pudo identificar al paciente seleccionado.'
            });
            return;
        }

        setCargando(true);

        try {
            const payload = {
                id_paciente: idPaciente,
                fecha,
                hora,
                motivo: motivo.trim(),
                observaciones: observaciones.trim() || null
            };

            await api.post('/doctora/citas', payload);

            setResultado({
                tipo: 'exito',
                titulo: '¡Cita registrada!',
                mensaje:
                    'La cita se guardó correctamente en Dental Romo.'
            });
        } catch (error) {
            console.error(
                'Error al guardar la cita:',
                error.response?.data || error.message
            );

            const erroresBackend = error.response?.data?.errors;
            const mensajeError =
                erroresBackend
                    ? Object.values(erroresBackend).flat().join(' ')
                    : error.response?.data?.message ||
                      'No se pudo registrar la cita. Verifica los datos e inténtalo nuevamente.';

            setResultado({
                tipo: 'error',
                titulo: 'No se pudo registrar',
                mensaje: mensajeError
            });
        } finally {
            setCargando(false);
        }
    };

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
                        <CalendarPlus size={22} />
                    </div>

                    <div className="appointment-modal-title">
                        <h2 id="nueva-cita-titulo">
                            Nueva cita
                        </h2>

                        <p>
                            Registra la información correspondiente a la cita.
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
                        />

                        {errores.paciente && (
                            <small className="appointment-error">
                                {errores.paciente}
                            </small>
                        )}
                    </div>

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

                    {/* Motivo */}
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

                    {/* Observaciones */}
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
