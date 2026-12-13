
import { useEffect, useState } from 'react';

import {
    X,
    CreditCard,
    Pencil
} from 'lucide-react';

import api from '../../../api/axios';

import '../styles/ModalNuevoPago.css';

import BuscadorRelacion from './BuscadorRelacion';
import AlertaDentalRomo from './AlertaDentalRomo';

/* Formatear moneda mexicana. */
const formatearMonto = (monto) =>
    Number(monto || 0).toLocaleString('es-MX', {
        style: 'currency',
        currency: 'MXN'
    });

/* Fecha actual local. */
const fechaActual = () => {
    return new Date(
        Date.now() - new Date().getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
};

const ModalNuevoPago = ({
    cerrarModal,
    onGuardado,
    pago = null
}) => {
    const esEdicion = Boolean(pago);

    // Estados del formulario
    const [montoAbono, setMontoAbono] = useState('');
    const [concepto, setConcepto] = useState('');
    const [fechaPago, setFechaPago] = useState(fechaActual());
    const [referencia, setReferencia] = useState('');
    const [observaciones, setObservaciones] = useState('');

    // Relaciones
    const [pacienteS, setPacienteS] = useState(null);
    const [tratamiento, setTratamiento] = useState(null);
    const [citaSeleccionada, setCitaSeleccionada] = useState(null);

    const [tipoPago, setTipoPago] = useState('');
    const [estado, setEstado] = useState('');

    // Opciones del formulario
    const [opciones, setOpciones] = useState({
        pacientes: [],
        tratamientos: [],
        citas: [],
        tipos_pago: [],
        estatus: []
    });

    // Estados de control
    const [errores, setErrores] = useState({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [alerta, setAlerta] = useState(null);

    // Nombre del paciente para mostrarlo en el encabezado
    const nombrePacienteSeleccionado = pacienteS
        ? [
            pacienteS.nombre,
            pacienteS.apellidos
        ].filter(Boolean).join(' ') ||
          pacienteS.label ||
          'Paciente no disponible'
        : [
            pago?.paciente_nombre,
            pago?.paciente_apellidos
        ].filter(Boolean).join(' ') || 'Paciente no disponible';

    /*
     * MOSTRAR INMEDIATAMENTE LOS DATOS DEL PAGO
     */
    useEffect(() => {
        if (!pago) return;

        setMontoAbono(String(pago.monto_abono ?? ''));
        setConcepto(pago.concepto || '');

        setFechaPago(
            pago.fecha_pago
                ? String(pago.fecha_pago).slice(0, 10)
                : fechaActual()
        );

        setReferencia(pago.referencia || '');
        setObservaciones(pago.observaciones || '');

        setTipoPago(String(pago.id_tipo_pago ?? ''));
        setEstado(String(pago.id_estatus ?? ''));

        // Paciente relacionado
        const nombrePaciente = [
            pago.paciente_nombre,
            pago.paciente_apellidos
        ].filter(Boolean).join(' ');

        setPacienteS({
            id: pago.id_paciente,
            id_paciente: pago.id_paciente,
            nombre: pago.paciente_nombre || '',
            apellidos: pago.paciente_apellidos || '',
            label: nombrePaciente || 'Paciente seleccionado'
        });

        // Tratamiento relacionado
        if (pago.id_tratamiento) {
            setTratamiento({
                id: pago.id_tratamiento,
                id_tratamiento: pago.id_tratamiento,
                id_paciente: pago.id_paciente,
                nombre_tratamiento: pago.nombre_tratamiento || '',
                costo_total: pago.costo_total ?? null,
                label:
                    pago.nombre_tratamiento ||
                    'Tratamiento seleccionado'
            });
        } else {
            setTratamiento(null);
        }

        // Cita relacionada
        if (pago.id_cita) {
            const fechaCita = pago.fecha_cita
                ? String(pago.fecha_cita).slice(0, 10)
                : '';

            const horaCita = pago.hora_cita
                ? String(pago.hora_cita).slice(0, 5)
                : '';

            setCitaSeleccionada({
                id: pago.id_cita,
                id_cita: pago.id_cita,
                id_paciente: pago.id_paciente,
                label:
                    [fechaCita, horaCita]
                        .filter(Boolean)
                        .join(' ') ||
                    'Cita seleccionada'
            });
        } else {
            setCitaSeleccionada(null);
        }
    }, [pago]);

    /*
     * CARGAR OPCIONES DEL FORMULARIO
     */
    useEffect(() => {
        let activo = true;

        const cargarOpciones = async () => {
            setCargando(true);

            try {
                const { data } = await api.get(
                    '/doctora/pagos/opciones'
                );

                if (!activo) return;

                const nuevasOpciones = {
                    pacientes: (data.pacientes || []).map((item) => ({
                        ...item,
                        id: item.id ?? item.id_paciente,
                        id_paciente: item.id_paciente ?? item.id,
                        label:
                            item.label ||
                            `${item.nombre || ''} ${item.apellidos || ''}`.trim()
                    })),

                    tratamientos: (data.tratamientos || []).map((item) => ({
                        ...item,
                        id: item.id ?? item.id_tratamiento,
                        id_tratamiento:
                            item.id_tratamiento ?? item.id,
                        label:
                            item.label ||
                            item.nombre_tratamiento ||
                            'Tratamiento'
                    })),

                    citas: (data.citas || []).map((item) => ({
                        ...item,
                        id: item.id ?? item.id_cita,
                        id_cita: item.id_cita ?? item.id,
                        label:
                            item.label ||
                            `Cita ${item.id_cita ?? item.id}`
                    })),

                    tipos_pago: (data.tipos_pago || []).map((item) => ({
                        ...item,
                        id: item.id ?? item.id_tipo_pago,
                        label:
                            item.label ||
                            item.nombre ||
                            'Tipo de pago'
                    })),

                    estatus: (data.estatus || []).map((item) => ({
                        ...item,
                        id: item.id ?? item.id_estatus,
                        label:
                            item.label ||
                            item.descripcion ||
                            'Estado'
                    }))
                };

                setOpciones(nuevasOpciones);

                if (pago) {
                    const pacienteEncontrado =
                        nuevasOpciones.pacientes.find(
                            (item) =>
                                Number(item.id_paciente) ===
                                Number(pago.id_paciente)
                        );

                    if (pacienteEncontrado) {
                        setPacienteS(pacienteEncontrado);
                    }

                    const tratamientoEncontrado =
                        nuevasOpciones.tratamientos.find(
                            (item) =>
                                Number(item.id_tratamiento) ===
                                Number(pago.id_tratamiento)
                        );

                    if (tratamientoEncontrado) {
                        setTratamiento(tratamientoEncontrado);
                    }

                    const citaEncontrada =
                        nuevasOpciones.citas.find(
                            (item) =>
                                Number(item.id_cita) ===
                                Number(pago.id_cita)
                        );

                    if (citaEncontrada) {
                        setCitaSeleccionada(citaEncontrada);
                    }
                } else {
                    const estadoInicial =
                        nuevasOpciones.estatus.find(
                            (item) =>
                                /pendiente|activo|pagado|realizado/i.test(
                                    item.label || ''
                                )
                        );

                    if (estadoInicial) {
                        setEstado(String(estadoInicial.id));
                    }
                }
            } catch (error) {
                console.error(
                    'Error al cargar opciones:',
                    error.response?.data || error.message
                );

                if (activo) {
                    setAlerta({
                        titulo: 'No se pudieron cargar los datos',
                        mensaje:
                            error.response?.data?.message ||
                            'Verifica que Laravel esté activo y que existan pacientes, tratamientos, citas, tipos de pago y estados registrados.',
                        tipo: 'error'
                    });
                }
            } finally {
                if (activo) {
                    setCargando(false);
                }
            }
        };

        cargarOpciones();

        return () => {
            activo = false;
        };
    }, [pago]);

    // Filtrar tratamientos por paciente
    const tratamientosFiltrados = opciones.tratamientos.filter(
        (item) => {
            if (!pacienteS) return true;

            return (
                Number(item.id_paciente) ===
                Number(pacienteS.id_paciente ?? pacienteS.id)
            );
        }
    );

    // Filtrar citas por paciente
    const citasFiltradas = opciones.citas.filter(
        (item) => {
            if (!pacienteS) return true;

            return (
                Number(item.id_paciente) ===
                Number(pacienteS.id_paciente ?? pacienteS.id)
            );
        }
    );

    // Seleccionar tratamiento
    const seleccionarTratamiento = (valor) => {
        setTratamiento(valor);

        if (valor && !pacienteS) {
            const pacienteEncontrado =
                opciones.pacientes.find(
                    (item) =>
                        Number(item.id_paciente ?? item.id) ===
                        Number(valor.id_paciente)
                );

            if (pacienteEncontrado) {
                setPacienteS(pacienteEncontrado);
            }
        }

        setErrores((prev) => ({
            ...prev,
            id_tratamiento: ''
        }));
    };

    // Seleccionar paciente
    const seleccionarPaciente = (valor) => {

        /* Impedir seleccionar pacientes inactivos al registrar un pago nuevo. */
        if (
            !esEdicion &&
            valor &&
            Number(valor.id_estatus) === 2
        ) {
            setErrores((prev) => ({
                ...prev,
                paciente: 'No se puede registrar un pago para un paciente inactivo.'
            }));

            return;
        }

        setPacienteS(valor);

        if (
            tratamiento &&
            Number(tratamiento.id_paciente) !==
            Number(valor?.id_paciente ?? valor?.id)
        ) {
            setTratamiento(null);
        }

        if (
            citaSeleccionada &&
            Number(citaSeleccionada.id_paciente) !==
            Number(valor?.id_paciente ?? valor?.id)
        ) {
            setCitaSeleccionada(null);
        }

        setErrores((prev) => ({
            ...prev,
            paciente: ''
        }));
    };

    /*
     * VALIDAR Y GUARDAR FORMULARIO
     */
    const validarFormulario = async (e) => {
        e.preventDefault();

        const nuevosErrores = {};

        if (!pacienteS) {
            nuevosErrores.paciente = 'Selecciona un paciente.';
        }

        // El monto total se obtiene del tratamiento; por eso el tratamiento es obligatorio.
        if (!tratamiento) {
            nuevosErrores.tratamiento =
                'Selecciona un tratamiento para consultar el monto total.';
        } else if (
            tratamiento.costo_total === null ||
            tratamiento.costo_total === undefined ||
            tratamiento.costo_total === '' ||
            !Number.isFinite(Number(tratamiento.costo_total)) ||
            Number(tratamiento.costo_total) <= 0
        ) {
            nuevosErrores.tratamiento =
                'El tratamiento seleccionado no tiene un monto total válido.';
        }

        /* Impedir registrar pagos nuevos para pacientes inactivos. */
        if (
            !esEdicion &&
            pacienteS &&
            Number(pacienteS.id_estatus) === 2
        ) {
            nuevosErrores.paciente =
                'No se puede registrar un pago para un paciente inactivo.';
        }

        if (!tipoPago) {
            nuevosErrores.tipoPago = 'Selecciona el tipo de pago.';
        }

        if (
            !montoAbono ||
            !Number.isFinite(Number(montoAbono)) ||
            Number(montoAbono) <= 0 ||
            Number(montoAbono) > 99999999.99
        ) {
            nuevosErrores.montoAbono =
                'Ingresa un monto válido mayor que cero.';
        }

        if (!concepto.trim()) {
            nuevosErrores.concepto = 'Campo obligatorio.';
        }

        if (!fechaPago) {
            nuevosErrores.fechaPago = 'Campo obligatorio.';
        }

        if (!estado) {
            nuevosErrores.estado = 'Selecciona un estado.';
        }

        setErrores(nuevosErrores);

        if (Object.keys(nuevosErrores).length > 0) return;

        setGuardando(true);

        try {
            const payload = {
                id_paciente:
                    pacienteS.id_paciente ?? pacienteS.id,

                id_tratamiento:
                    tratamiento?.id_tratamiento ??
                    tratamiento?.id ??
                    null,

                id_cita:
                    citaSeleccionada?.id_cita ??
                    citaSeleccionada?.id ??
                    null,

                id_tipo_pago: Number(tipoPago),
                monto_abono: Number(montoAbono),
                concepto: concepto.trim(),
                fecha_pago: fechaPago,
                referencia: referencia.trim() || null,
                id_estatus: Number(estado),
                observaciones: observaciones.trim() || null
            };

            const respuesta = esEdicion
                ? await api.put(
                    `/doctora/pagos/${pago.id_pago}`,
                    payload
                )
                : await api.post(
                    '/doctora/pagos',
                    payload
                );

            if (!respuesta.data?.pago) {
                throw new Error(
                    'El servidor no devolvió la información del pago.'
                );
            }

            await onGuardado?.(respuesta.data.pago);
        } catch (error) {
            console.error(
                'Error al guardar pago:',
                error.response?.data || error.message
            );

            const mensaje =
                error.response?.data?.message ||
                Object.values(
                    error.response?.data?.errors || {}
                ).flat().join(' ') ||
                error.message ||
                'No fue posible guardar el pago. Verifica los datos e inténtalo nuevamente.';

            setAlerta({
                titulo: esEdicion
                    ? 'Error al actualizar el pago'
                    : 'Error al registrar el pago',
                mensaje,
                tipo: 'error'
            });
        } finally {
            setGuardando(false);
        }
    };

    // Cerrar alerta
    const cerrarAlerta = () => {
        setAlerta(null);
    };

    return (
        <div
            className="payment-modal-overlay"
            onMouseDown={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !guardando
                ) {
                    cerrarModal();
                }
            }}
        >
            <div
                className="payment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="payment-modal-heading"
            >
                {/* ENCABEZADO */}
                <div className="payment-modal-header">
                    <div className="payment-modal-icon">
                        {esEdicion
                            ? <Pencil size={22} />
                            : <CreditCard size={22} />
                        }
                    </div>

                    <div className="payment-modal-title">
                        <h2 id="payment-modal-heading">
                            {esEdicion
                                ? 'Editar pago'
                                : 'Registrar pago'
                            }
                        </h2>

                        {esEdicion && (
                            <p className="payment-patient-name">
                                Paciente: {nombrePacienteSeleccionado}
                            </p>
                        )}

                        <p>
                            {esEdicion
                                ? 'Actualiza la información correspondiente al pago.'
                                : 'Registra la información correspondiente al pago.'
                            }
                        </p>
                    </div>

                    <button
                        type="button"
                        className="payment-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                        disabled={guardando}
                    >
                        <X size={21} />
                    </button>
                </div>

                {/* FORMULARIO */}
                <form
                    className="payment-form"
                    onSubmit={validarFormulario}
                    noValidate
                >
                    {/* PACIENTE */}
                    <div className="payment-form-group payment-full-field">
                        <label htmlFor="paciente">
                            Paciente <span>*</span>
                        </label>

                        <BuscadorRelacion
                            opciones={opciones.pacientes}
                            valor={pacienteS}
                            onChange={seleccionarPaciente}
                            placeholder={
                                cargando
                                    ? 'Cargando pacientes...'
                                    : 'Buscar paciente...'
                            }
                            esInactivo={(paciente) => Number(paciente.id_estatus) === 2}
                        />

                        {errores.paciente && (
                            <small className="payment-error">
                                {errores.paciente}
                            </small>
                        )}
                    </div>

                    {/* TRATAMIENTO Y CITA */}
                    <div className="payment-form-row">
                        <div className="payment-form-group">
                            <label htmlFor="tratamiento">
                                Tratamiento
                            </label>

                            <BuscadorRelacion
                                opciones={tratamientosFiltrados}
                                valor={tratamiento}
                                onChange={seleccionarTratamiento}
                                placeholder="Buscar tratamiento..."
                            />

                            <label className="payment-total-label" style={{ marginTop: '10px' }}>
                                Monto total del tratamiento <span>*</span>
                            </label>
                            <input
                                type="text"
                                value={
                                    tratamiento
                                        ? formatearMonto(tratamiento.costo_total)
                                        : 'Selecciona un tratamiento'
                                }
                                readOnly
                                aria-label="Monto total del tratamiento"
                                aria-required="true"
                                aria-invalid={Boolean(errores.tratamiento)}
                                style={{
                                    backgroundColor: '#F7F5F2',
                                    color: '#323232',
                                    cursor: 'not-allowed',
                                    borderColor: errores.tratamiento ? '#dc3545' : undefined
                                }}
                            />
                            {errores.tratamiento && (
                                <small className="payment-error">
                                    {errores.tratamiento}
                                </small>
                            )}
                        </div>

                        <div className="payment-form-group">
                            <label htmlFor="cita">Cita</label>

                            <BuscadorRelacion
                                opciones={citasFiltradas}
                                valor={citaSeleccionada}
                                onChange={setCitaSeleccionada}
                                placeholder="Buscar cita..."
                            />
                        </div>
                    </div>

                    {/* TIPO DE PAGO Y MONTO */}
                    <div className="payment-form-row">
                        <div className="payment-form-group">
                            <label htmlFor="tipoPago">
                                Tipo de pago <span>*</span>
                            </label>

                            <select
                                id="tipoPago"
                                value={tipoPago}
                                onChange={(e) => {
                                    setTipoPago(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        tipoPago: ''
                                    }));
                                }}
                            >
                                <option value="">
                                    Seleccionar tipo de pago
                                </option>

                                {opciones.tipos_pago.map((tipo) => (
                                    <option
                                        key={tipo.id}
                                        value={tipo.id}
                                    >
                                        {tipo.nombre || tipo.label}
                                    </option>
                                ))}
                            </select>

                            {errores.tipoPago && (
                                <small className="payment-error">
                                    {errores.tipoPago}
                                </small>
                            )}
                        </div>

                        <div className="payment-form-group">
                            <label htmlFor="montoAbono">
                                Monto del abono <span>*</span>
                            </label>

                            <input
                                id="montoAbono"
                                type="number"
                                min="0.01"
                                max="99999999.99"
                                step="0.01"
                                placeholder="0.00"
                                value={montoAbono}
                                onChange={(e) => {
                                    setMontoAbono(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        montoAbono: ''
                                    }));
                                }}
                            />

                            {errores.montoAbono && (
                                <small className="payment-error">
                                    {errores.montoAbono}
                                </small>
                            )}
                        </div>
                    </div>

                    {/* CONCEPTO */}
                    <div className="payment-form-group payment-full-field">
                        <label htmlFor="concepto">
                            Concepto <span>*</span>
                        </label>

                        <input
                            id="concepto"
                            type="text"
                            placeholder="Ingrese el concepto del pago"
                            value={concepto}
                            onChange={(e) => {
                                setConcepto(e.target.value);

                                setErrores((prev) => ({
                                    ...prev,
                                    concepto: ''
                                }));
                            }}
                        />

                        {errores.concepto && (
                            <small className="payment-error">
                                {errores.concepto}
                            </small>
                        )}
                    </div>

                    {/* FECHA Y REFERENCIA */}
                    <div className="payment-form-row">
                        <div className="payment-form-group">
                            <label htmlFor="fechaPago">
                                Fecha de pago <span>*</span>
                            </label>

                            <input
                                id="fechaPago"
                                type="date"
                                value={fechaPago}
                                onChange={(e) => {
                                    setFechaPago(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        fechaPago: ''
                                    }));
                                }}
                            />

                            {errores.fechaPago && (
                                <small className="payment-error">
                                    {errores.fechaPago}
                                </small>
                            )}
                        </div>

                        <div className="payment-form-group">
                            <label htmlFor="referencia">
                                Referencia
                            </label>

                            <input
                                id="referencia"
                                type="text"
                                placeholder="Ingrese referencia"
                                value={referencia}
                                onChange={(e) =>
                                    setReferencia(e.target.value)
                                }
                            />
                        </div>
                    </div>

                    {/* ESTADO */}
                    <div className="payment-form-group payment-full-field">
                        <label htmlFor="estado">
                            Estado <span>*</span>
                        </label>

                        <select
                            id="estado"
                            value={estado}
                            onChange={(e) => {
                                setEstado(e.target.value);

                                setErrores((prev) => ({
                                    ...prev,
                                    estado: ''
                                }));
                            }}
                        >
                            <option value="">
                                Seleccionar estado
                            </option>

                            {opciones.estatus.map((item) => (
                                <option
                                    key={item.id}
                                    value={item.id}
                                >
                                    {item.label || item.descripcion}
                                </option>
                            ))}
                        </select>

                        {errores.estado && (
                            <small className="payment-error">
                                {errores.estado}
                            </small>
                        )}
                    </div>

                    {/* OBSERVACIONES */}
                    <div className="payment-form-group payment-full-field">
                        <label htmlFor="observaciones">
                            Observaciones
                        </label>

                        <textarea
                            id="observaciones"
                            rows="3"
                            placeholder="Agrega alguna observación si es necesario..."
                            value={observaciones}
                            onChange={(e) =>
                                setObservaciones(e.target.value)
                            }
                        />
                    </div>

                    {/* BOTONES */}
                    <div className="payment-form-actions">
                        <button
                            type="button"
                            className="payment-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="payment-save-button"
                            disabled={guardando || cargando}
                        >
                            {guardando
                                ? 'Guardando...'
                                : esEdicion
                                    ? 'Guardar cambios'
                                    : 'Guardar pago'
                            }
                        </button>
                    </div>
                </form>
            </div>

            {/* ALERTAS */}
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

export default ModalNuevoPago;
