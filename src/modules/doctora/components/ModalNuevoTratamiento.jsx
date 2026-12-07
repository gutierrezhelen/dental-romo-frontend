
import { useEffect, useState } from 'react';
import { X, Stethoscope } from 'lucide-react';

import '../styles/ModalNuevoTratamiento.css';
import BuscadorRelacion from './BuscadorRelacion';
import api from '../../../api/axios';

const ModalNuevoTratamiento = ({
    cerrarModal,
    alGuardar,
    tratamiento = null
}) => {
    const esEdicion = Boolean(tratamiento);

    // Datos del formulario
    const [nombreTratamiento, setNombreTratamiento] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [diagnostico, setDiagnostico] = useState('');
    const [costoTotal, setCostoTotal] = useState('');

    const [fechaInicio, setFechaInicio] = useState(
        new Date().toLocaleDateString('en-CA')
    );

    const [fechaFin, setFechaFin] = useState('');
    const [estado, setEstado] = useState('activo');
    const [observaciones, setObservaciones] = useState('');

    // Relaciones
    const [paciente, setPaciente] = useState(null);
    const [cita, setCita] = useState(null);

    const [pacientes, setPacientes] = useState([]);
    const [citas, setCitas] = useState([]);

    // Estados de control
    const [errores, setErrores] = useState({});
    const [errorServidor, setErrorServidor] = useState('');
    const [cargandoOpciones, setCargandoOpciones] = useState(true);
    const [guardando, setGuardando] = useState(false);

    // Nombre del paciente para mostrarlo en el encabezado
    const nombrePacienteSeleccionado = paciente
        ? [
            paciente.nombre,
            paciente.apellidos
        ].filter(Boolean).join(' ') ||
          paciente.label ||
          'Paciente no disponible'
        : [
            tratamiento?.paciente?.nombre || tratamiento?.paciente_nombre,
            tratamiento?.paciente?.apellidos || tratamiento?.paciente_apellidos
        ].filter(Boolean).join(' ') || 'Paciente no disponible';

    /*
     * CARGAR INMEDIATAMENTE LOS DATOS DEL TRATAMIENTO
     */
    useEffect(() => {
        if (!tratamiento) return;

        setNombreTratamiento(tratamiento.nombre_tratamiento || '');
        setDescripcion(tratamiento.descripcion || '');
        setDiagnostico(tratamiento.diagnostico || '');

        setCostoTotal(String(tratamiento.costo_total ?? ''));

        setFechaInicio(
            tratamiento.fecha_inicio
                ? String(tratamiento.fecha_inicio).slice(0, 10)
                : ''
        );

        setFechaFin(
            tratamiento.fecha_fin
                ? String(tratamiento.fecha_fin).slice(0, 10)
                : ''
        );

        const estadosPorId = {
            1: 'activo',
            4: 'cancelado',
            5: 'finalizado'
        };

        setEstado(
            estadosPorId[Number(tratamiento.id_estatus)] || 'activo'
        );

        setObservaciones(tratamiento.observaciones || '');

        // Mostrar inmediatamente el paciente relacionado
        if (tratamiento.paciente || tratamiento.paciente_nombre) {
            const nombre = tratamiento.paciente?.nombre ||
                tratamiento.paciente_nombre || '';

            const apellidos = tratamiento.paciente?.apellidos ||
                tratamiento.paciente_apellidos || '';

            const nombreCompleto = [nombre, apellidos]
                .filter(Boolean)
                .join(' ');

            setPaciente({
                ...(tratamiento.paciente || {}),
                id: tratamiento.id_paciente,
                id_paciente: tratamiento.id_paciente,
                nombre,
                apellidos,
                label: nombreCompleto || 'Paciente seleccionado'
            });
        } else {
            setPaciente({
                id: tratamiento.id_paciente,
                id_paciente: tratamiento.id_paciente,
                nombre: '',
                apellidos: '',
                label: 'Paciente seleccionado'
            });
        }

        // Mostrar inmediatamente la cita relacionada
        if (tratamiento.id_cita && tratamiento.cita) {
            const nombrePaciente = [
                tratamiento.paciente?.nombre,
                tratamiento.paciente?.apellidos
            ].filter(Boolean).join(' ');

            const fecha = tratamiento.cita.fecha
                ? String(tratamiento.cita.fecha).slice(0, 10)
                : '';

            const hora = tratamiento.cita.hora
                ? String(tratamiento.cita.hora).slice(0, 5)
                : '';

            setCita({
                ...tratamiento.cita,
                id: tratamiento.id_cita,
                id_cita: tratamiento.id_cita,
                id_paciente: tratamiento.id_paciente,
                label: [
                    nombrePaciente,
                    fecha,
                    hora
                ].filter(Boolean).join(' — ') || 'Cita relacionada'
            });
        } else {
            setCita(null);
        }
    }, [tratamiento]);

    /*
     * CONSULTAR PACIENTES Y CITAS
     */
    useEffect(() => {
        let activo = true;

        const cargarOpciones = async () => {
            setCargandoOpciones(true);
            setErrorServidor('');

            try {
                const [
                    respuestaPacientes,
                    respuestaCitas
                ] = await Promise.all([
                    api.get('/doctora/tratamientos/pacientes'),
                    api.get('/doctora/tratamientos/citas')
                ]);

                if (!activo) return;

                const listaPacientes = Array.isArray(respuestaPacientes.data)
                    ? respuestaPacientes.data
                    : [];

                const listaCitas = Array.isArray(respuestaCitas.data)
                    ? respuestaCitas.data
                    : [];

                const pacientesPreparados = listaPacientes.map((p) => ({
                    ...p,
                    id: p.id ?? p.id_paciente,
                    id_paciente: p.id_paciente ?? p.id,
                    label:
                        p.label ||
                        `${p.nombre || ''} ${p.apellidos || ''}`.trim()
                }));

                const citasPreparadas = listaCitas.map((c) => ({
                    ...c,
                    id: c.id ?? c.id_cita,
                    id_cita: c.id_cita ?? c.id,
                    label:
                        c.label ||
                        `Cita ${c.id_cita ?? c.id}`
                }));

                setPacientes(pacientesPreparados);
                setCitas(citasPreparadas);

                // Sincronizar paciente seleccionado
                if (tratamiento) {
                    const pacienteEncontrado = pacientesPreparados.find(
                        (p) =>
                            Number(p.id_paciente) ===
                            Number(tratamiento.id_paciente)
                    );

                    if (pacienteEncontrado) {
                        setPaciente(pacienteEncontrado);
                    }

                    // Sincronizar cita seleccionada
                    if (tratamiento.id_cita) {
                        const citaEncontrada = citasPreparadas.find(
                            (c) =>
                                Number(c.id_cita) ===
                                Number(tratamiento.id_cita)
                        );

                        if (citaEncontrada) {
                            setCita(citaEncontrada);
                        }
                    }
                }
            } catch (error) {
                if (!activo) return;

                setErrorServidor(
                    error.response?.data?.message ||
                    'No se pudieron cargar los pacientes y las citas. Verifica tu sesión y el backend.'
                );
            } finally {
                if (activo) {
                    setCargandoOpciones(false);
                }
            }
        };

        cargarOpciones();

        return () => {
            activo = false;
        };
    }, [tratamiento]);

    // Actualizar campos y limpiar errores
    const actualizarCampo = (setter, nombreCampo) => (e) => {
        setter(e.target.value);

        setErrores((anteriores) => ({
            ...anteriores,
            [nombreCampo]: ''
        }));
    };

    // Obtener únicamente las citas del paciente seleccionado
    const citasDelPaciente = citas.filter((item) => {
        if (!paciente) return false;

        return (
            Number(item.id_paciente) ===
            Number(paciente.id_paciente ?? paciente.id)
        );
    });

    /*
     * VALIDAR Y GUARDAR
     */
    const validarFormulario = async (e) => {
        e.preventDefault();

        const nuevosErrores = {};

        if (!paciente || !Number(paciente.id_paciente ?? paciente.id)) {
            nuevosErrores.paciente = 'Selecciona un paciente.';
        }

        /* Se impide registrar un tratamiento nuevo para pacientes inactivos. */
        if (!esEdicion && paciente && Number(paciente.id_estatus) === 2) {
            nuevosErrores.paciente = 'No se puede registrar un tratamiento para un paciente inactivo.';
        }

        if (!nombreTratamiento.trim()) {
            nuevosErrores.nombreTratamiento = 'Campo obligatorio.';
        }

        if (!diagnostico.trim()) {
            nuevosErrores.diagnostico = 'Campo obligatorio.';
        }

        if (
            costoTotal === '' ||
            !Number.isFinite(Number(costoTotal)) ||
            Number(costoTotal) < 0 ||
            Number(costoTotal) > 99999999.99
        ) {
            nuevosErrores.costoTotal =
                'Ingresa un costo válido entre $0.00 y $99,999,999.99.';
        }

        if (!fechaInicio) {
            nuevosErrores.fechaInicio = 'Campo obligatorio.';
        }

        if (fechaFin && fechaFin < fechaInicio) {
            nuevosErrores.fechaFin =
                'La fecha final no puede ser anterior a la fecha inicial.';
        }

        setErrores(nuevosErrores);
        setErrorServidor('');

        if (Object.keys(nuevosErrores).length > 0) return;

        const estados = {
            activo: 1,
            cancelado: 4,
            finalizado: 5
        };

        const datos = {
            id_paciente: paciente.id_paciente ?? paciente.id,
            id_cita: cita
                ? (cita.id_cita ?? cita.id)
                : null,
            nombre_tratamiento: nombreTratamiento.trim(),
            descripcion: descripcion.trim() || null,
            diagnostico: diagnostico.trim(),
            costo_total: Number(costoTotal),
            fecha_inicio: fechaInicio,
            fecha_fin: fechaFin || null,
            id_estatus: estados[estado],
            observaciones: observaciones.trim() || null
        };

        setGuardando(true);

        try {
            if (esEdicion) {
                await api.put(
                    `/doctora/tratamientos/${tratamiento.id_tratamiento}`,
                    datos
                );
            } else {
                await api.post(
                    '/doctora/tratamientos',
                    datos
                );
            }

            if (alGuardar) {
                await alGuardar();
            } else {
                cerrarModal();
            }
        } catch (error) {
            const respuesta = error.response?.data;

            if (respuesta?.errors) {
                setErrorServidor(
                    Object.values(respuesta.errors)
                        .flat()
                        .join(' ')
                );
            } else {
                setErrorServidor(
                    respuesta?.message ||
                    (
                        esEdicion
                            ? 'No se pudo actualizar el tratamiento. Intenta nuevamente.'
                            : 'No se pudo guardar el tratamiento. Intenta nuevamente.'
                    )
                );
            }
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="treatment-modal-overlay">
            <div className="treatment-modal">

                {/* ENCABEZADO */}
                <div className="treatment-modal-header">
                    <div className="treatment-modal-icon">
                        <Stethoscope size={22} />
                    </div>

                    <div className="treatment-modal-title">
                        <h2>
                            {esEdicion
                                ? 'Editar tratamiento'
                                : 'Nuevo tratamiento'}
                        </h2>

                        {esEdicion && (
                            <p className="treatment-patient-name">
                                Paciente: {nombrePacienteSeleccionado}
                            </p>
                        )}

                        <p>
                            {esEdicion
                                ? 'Actualiza la información correspondiente al tratamiento.'
                                : 'Registra la información correspondiente al tratamiento.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="treatment-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                        disabled={guardando}
                    >
                        <X size={21} />
                    </button>
                </div>

                {/* FORMULARIO */}
                <form
                    className="treatment-form"
                    onSubmit={validarFormulario}
                    noValidate
                >
                    {/* PACIENTE Y CITA */}
                    <div className="treatment-form-row">
                        <div className="treatment-form-group">
                            <label htmlFor="paciente">
                                Paciente<span>*</span>
                            </label>

                            <BuscadorRelacion
                                opciones={pacientes}
                                valor={paciente}
                                onChange={(valor) => {
                                    setPaciente(valor);
                                    setCita(null);

                                    setErrores((anteriores) => ({
                                        ...anteriores,
                                        paciente: '',
                                        cita: ''
                                    }));

                                    setErrorServidor('');
                                }}
                                placeholder="Buscar paciente..."
                                esInactivo={(paciente) => Number(paciente.id_estatus) === 2}
                            />

                            {errores.paciente && (
                                <small className="treatment-error">
                                    {errores.paciente}
                                </small>
                            )}
                        </div>

                        <div className="treatment-form-group">
                            <label htmlFor="cita">
                                Cita relacionada
                            </label>

                            <BuscadorRelacion
                                opciones={citasDelPaciente}
                                valor={cita}
                                onChange={setCita}
                                placeholder={
                                    paciente
                                        ? 'Buscar cita del paciente...'
                                        : 'Primero selecciona un paciente'
                                }
                            />
                        </div>
                    </div>

                    {/* NOMBRE */}
                    <div className="treatment-form-group treatment-full-field">
                        <label htmlFor="nombreTratamiento">
                            Nombre del tratamiento<span>*</span>
                        </label>

                        <input
                            id="nombreTratamiento"
                            type="text"
                            maxLength="150"
                            placeholder="Ej. Limpieza dental"
                            value={nombreTratamiento}
                            onChange={actualizarCampo(
                                setNombreTratamiento,
                                'nombreTratamiento'
                            )}
                        />

                        {errores.nombreTratamiento && (
                            <small className="treatment-error">
                                {errores.nombreTratamiento}
                            </small>
                        )}
                    </div>

                    {/* DESCRIPCIÓN */}
                    <div className="treatment-form-group treatment-full-field">
                        <label htmlFor="descripcion">Descripción</label>

                        <textarea
                            id="descripcion"
                            rows="3"
                            placeholder="Describe el tratamiento..."
                            value={descripcion}
                            onChange={actualizarCampo(
                                setDescripcion,
                                'descripcion'
                            )}
                        />
                    </div>

                    {/* DIAGNÓSTICO */}
                    <div className="treatment-form-group treatment-full-field">
                        <label htmlFor="diagnostico">
                            Diagnóstico<span>*</span>
                        </label>

                        <textarea
                            id="diagnostico"
                            rows="3"
                            placeholder="Ingrese el diagnóstico"
                            value={diagnostico}
                            onChange={actualizarCampo(
                                setDiagnostico,
                                'diagnostico'
                            )}
                        />

                        {errores.diagnostico && (
                            <small className="treatment-error">
                                {errores.diagnostico}
                            </small>
                        )}
                    </div>

                    {/* COSTO Y ESTADO */}
                    <div className="treatment-form-row">
                        <div className="treatment-form-group">
                            <label htmlFor="costoTotal">
                                Costo total<span>*</span>
                            </label>

                            <input
                                id="costoTotal"
                                type="number"
                                min="0"
                                max="99999999.99"
                                step="0.01"
                                placeholder="0.00"
                                value={costoTotal}
                                onChange={actualizarCampo(
                                    setCostoTotal,
                                    'costoTotal'
                                )}
                            />

                            {errores.costoTotal && (
                                <small className="treatment-error">
                                    {errores.costoTotal}
                                </small>
                            )}
                        </div>

                        <div className="treatment-form-group">
                            <label htmlFor="estado">
                                Estado<span>*</span>
                            </label>

                            <select
                                id="estado"
                                value={estado}
                                onChange={actualizarCampo(
                                    setEstado,
                                    'estado'
                                )}
                            >
                                <option value="activo">Activo</option>
                                <option value="finalizado">Finalizado</option>
                                <option value="cancelado">Cancelado</option>
                            </select>
                        </div>
                    </div>

                    {/* FECHAS */}
                    <div className="treatment-form-row">
                        <div className="treatment-form-group">
                            <label htmlFor="fechaInicio">
                                Fecha de inicio<span>*</span>
                            </label>

                            <input
                                id="fechaInicio"
                                type="date"
                                value={fechaInicio}
                                onChange={actualizarCampo(
                                    setFechaInicio,
                                    'fechaInicio'
                                )}
                            />

                            {errores.fechaInicio && (
                                <small className="treatment-error">
                                    {errores.fechaInicio}
                                </small>
                            )}
                        </div>

                        <div className="treatment-form-group">
                            <label htmlFor="fechaFin">
                                Fecha de finalización
                            </label>

                            <input
                                id="fechaFin"
                                type="date"
                                value={fechaFin}
                                onChange={actualizarCampo(
                                    setFechaFin,
                                    'fechaFin'
                                )}
                            />

                            {errores.fechaFin && (
                                <small className="treatment-error">
                                    {errores.fechaFin}
                                </small>
                            )}
                        </div>
                    </div>

                    {/* OBSERVACIONES */}
                    <div className="treatment-form-group treatment-full-field">
                        <label htmlFor="observaciones">
                            Observaciones
                        </label>

                        <textarea
                            id="observaciones"
                            rows="3"
                            placeholder="Agrega alguna observación si es necesario..."
                            value={observaciones}
                            onChange={actualizarCampo(
                                setObservaciones,
                                'observaciones'
                            )}
                        />
                    </div>

                    {/* CARGA */}
                    {cargandoOpciones && (
                        <p>Consultando pacientes y citas...</p>
                    )}

                    {/* ERROR DEL SERVIDOR */}
                    {errorServidor && (
                        <p
                            className="treatment-error"
                            role="alert"
                            style={{ margin: '8px 0' }}
                        >
                            {errorServidor}
                        </p>
                    )}

                    {/* BOTONES */}
                    <div className="treatment-form-actions">
                        <button
                            type="button"
                            className="treatment-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="treatment-save-button"
                            disabled={guardando || cargandoOpciones}
                        >
                            {guardando
                                ? 'Guardando...'
                                : esEdicion
                                    ? 'Guardar cambios'
                                    : 'Guardar tratamiento'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ModalNuevoTratamiento;
