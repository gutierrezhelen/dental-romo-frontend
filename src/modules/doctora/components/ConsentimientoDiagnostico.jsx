
import { useEffect, useRef, useState } from 'react';
import {
    ArrowLeft,
    Eraser,
    Save,
    Stethoscope,
    CalendarDays
} from 'lucide-react';

import api from '../../../api/axios';
import AlertaDentalRomo from './AlertaDentalRomo';

// Obtener la fecha local sin problemas de zona horaria.
const obtenerFechaLocal = () => {
    const fecha = new Date();
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
};

const formularioInicial = (nombre = '') => ({
    nombre,
    diagnostico: '',
    procedimiento: '',
    beneficios: '',
    riesgos: '',
    alternativas: '',
    observaciones: ''
});

const ConsentimientoDiagnostico = ({
    idPaciente,
    nombrePaciente,
    regresar
}) => {
    const canvasRef = useRef(null);
    const dibujandoRef = useRef(false);
    const firmaRealizadaRef = useRef(false);

    const [tratamientos, setTratamientos] = useState([]);
    const [tieneTratamiento, setTieneTratamiento] = useState(false);
    const [idTratamiento, setIdTratamiento] = useState('');

    const [formulario, setFormulario] = useState(
        formularioInicial(nombrePaciente)
    );

    const [cargando, setCargando] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [alerta, setAlerta] = useState(null);
    const [firma, setFirma] = useState('');

    // Fecha del documento
    const [usarFechaPersonalizada, setUsarFechaPersonalizada] = useState(false);
    const [fechaDocumento, setFechaDocumento] = useState(obtenerFechaLocal());

    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ tipo, titulo, mensaje });
    };

    const cerrarAlerta = () => {
        const volver = alerta?.tipo === 'success';
        setAlerta(null);

        if (volver) regresar();
    };

    useEffect(() => {
        const cargarTratamientos = async () => {
            try {
                setCargando(true);

                const respuesta = await api.get(
                    `/doctora/pacientes/${idPaciente}/consentimientos/tratamientos`
                );

                setTratamientos(respuesta.data.tratamientos || []);
            } catch (err) {
                console.error('Error al cargar tratamientos:', err);

                mostrarAlerta(
                    'error',
                    'Error al cargar tratamientos',
                    err.response?.data?.message ||
                    'No fue posible cargar los tratamientos del paciente.'
                );
            } finally {
                setCargando(false);
            }
        };

        if (idPaciente) cargarTratamientos();
    }, [idPaciente]);

    const actualizarCampo = (e) => {
        const { name, value } = e.target;

        setFormulario(anterior => ({
            ...anterior,
            [name]: value
        }));
    };

    const obtenerPosicion = (evento) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();

        return {
            x: (evento.clientX - rect.left) * (canvas.width / rect.width),
            y: (evento.clientY - rect.top) * (canvas.height / rect.height)
        };
    };

    const iniciarFirma = (evento) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const contexto = canvas.getContext('2d');
        const posicion = obtenerPosicion(evento);

        dibujandoRef.current = true;
        firmaRealizadaRef.current = false;

        canvas.setPointerCapture(evento.pointerId);

        contexto.beginPath();
        contexto.moveTo(posicion.x, posicion.y);
        contexto.lineWidth = 2.5;
        contexto.lineCap = 'round';
        contexto.lineJoin = 'round';
        contexto.strokeStyle = '#202020';

        evento.preventDefault();
    };

    const dibujarFirma = (evento) => {
        if (!dibujandoRef.current) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const contexto = canvas.getContext('2d');
        const posicion = obtenerPosicion(evento);

        contexto.lineTo(posicion.x, posicion.y);
        contexto.stroke();

        firmaRealizadaRef.current = true;
        evento.preventDefault();
    };

    const terminarFirma = () => {
        if (!dibujandoRef.current) return;

        dibujandoRef.current = false;

        const canvas = canvasRef.current;

        if (firmaRealizadaRef.current && canvas) {
            setFirma(canvas.toDataURL('image/png'));
        }
    };

    const limpiarFirma = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.getContext('2d').clearRect(
            0, 0, canvas.width, canvas.height
        );

        dibujandoRef.current = false;
        firmaRealizadaRef.current = false;
        setFirma('');
    };

    const guardarConsentimiento = async (e) => {
        e.preventDefault();
        setAlerta(null);

        if (tieneTratamiento && !idTratamiento) {
            mostrarAlerta(
                'error',
                'Tratamiento requerido',
                'Selecciona el tratamiento relacionado o desactiva la casilla.'
            );
            return;
        }

        if (!formulario.diagnostico.trim()) {
            mostrarAlerta(
                'error',
                'Diagnóstico requerido',
                'Escribe el diagnóstico del paciente.'
            );
            return;
        }

        if (usarFechaPersonalizada && !fechaDocumento) {
            mostrarAlerta(
                'error',
                'Fecha requerida',
                'Selecciona la fecha del documento.'
            );
            return;
        }

        if (usarFechaPersonalizada && fechaDocumento > obtenerFechaLocal()) {
            mostrarAlerta(
                'error',
                'Fecha no válida',
                'No puedes seleccionar una fecha futura.'
            );
            return;
        }

        if (!firma) {
            mostrarAlerta(
                'error',
                'Firma requerida',
                'Es necesario registrar la firma del paciente.'
            );
            return;
        }

        try {
            setGuardando(true);

            await api.post(
                `/doctora/pacientes/${idPaciente}/consentimientos`,
                {
                    id_tratamiento: tieneTratamiento
                        ? Number(idTratamiento)
                        : null,
                    tipo_consentimiento: 'diagnostico',
                    contenido: formulario,
                    firma,
                    observaciones: formulario.observaciones || null,

                    // Si no se selecciona una fecha personalizada,
                    // el backend utilizará la fecha actual.
                    fecha_consentimiento: usarFechaPersonalizada
                        ? fechaDocumento
                        : null
                }
            );

            setFormulario(formularioInicial(nombrePaciente));
            setTieneTratamiento(false);
            setIdTratamiento('');
            setUsarFechaPersonalizada(false);
            setFechaDocumento(obtenerFechaLocal());
            limpiarFirma();

            mostrarAlerta(
                'success',
                '¡Consentimiento guardado!',
                'El consentimiento de diagnóstico se guardó correctamente. Presiona Aceptar para regresar al expediente.'
            );
        } catch (err) {
            console.error('Error al guardar consentimiento:', err);

            mostrarAlerta(
                'error',
                'Error al guardar el consentimiento',
                err.response?.data?.mensaje ||
                err.response?.data?.message ||
                'No fue posible guardar el consentimiento.'
            );
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="consentimiento-formulario">
            <div className="consentimiento-formulario-header">
                <button
                    type="button"
                    className="consentimiento-btn-regresar"
                    onClick={regresar}
                >
                    <ArrowLeft size={18} />
                    Regresar
                </button>

                <div className="consentimiento-titulo">
                    <Stethoscope size={28} />

                    <div>
                        <h2>Consentimiento de diagnóstico</h2>
                        <p>{nombrePaciente}</p>
                    </div>
                </div>
            </div>

            <form onSubmit={guardarConsentimiento}>
                <div className="consentimiento-seccion">
                    <h3>Tratamiento relacionado</h3>

                    <label className="consentimiento-checkbox">
                        <input
                            type="checkbox"
                            checked={tieneTratamiento}
                            onChange={e => {
                                setTieneTratamiento(e.target.checked);

                                if (!e.target.checked) {
                                    setIdTratamiento('');
                                }
                            }}
                        />

                        Este documento tiene un tratamiento relacionado
                    </label>

                    {tieneTratamiento && (
                        <>
                            <label htmlFor="tratamiento-diagnostico">
                                Seleccionar tratamiento
                            </label>

                            <select
                                id="tratamiento-diagnostico"
                                value={idTratamiento}
                                onChange={e => setIdTratamiento(e.target.value)}
                                required
                                disabled={cargando || tratamientos.length === 0}
                            >
                                <option value="">Selecciona un tratamiento</option>

                                {tratamientos.map(t => (
                                    <option
                                        key={t.id_tratamiento}
                                        value={t.id_tratamiento}
                                    >
                                        {t.nombre_tratamiento ||
                                            `Tratamiento #${t.id_tratamiento}`}
                                    </option>
                                ))}
                            </select>

                            {cargando && <p>Cargando tratamientos...</p>}

                            {!cargando && tratamientos.length === 0 && (
                                <p>
                                    Este paciente todavía no tiene tratamientos registrados.
                                </p>
                            )}
                        </>
                    )}
                </div>

                {/* FECHA DEL CONSENTIMIENTO */}
                <div className="consentimiento-seccion">
                    <h3>Fecha del consentimiento</h3>

                    <label className="consentimiento-checkbox">
                        <input
                            type="checkbox"
                            checked={usarFechaPersonalizada}
                            onChange={(e) => {
                                setUsarFechaPersonalizada(e.target.checked);

                                if (!e.target.checked) {
                                    setFechaDocumento(obtenerFechaLocal());
                                }
                            }}
                        />

                        <CalendarDays size={18} />

                        Registrar una fecha diferente a la actual
                    </label>

                    {usarFechaPersonalizada && (
                        <div className="consentimiento-campo">
                            <label htmlFor="fecha-consentimiento-diagnostico">
                                Fecha del documento
                            </label>

                            <input
                                id="fecha-consentimiento-diagnostico"
                                type="date"
                                value={fechaDocumento}
                                max={obtenerFechaLocal()}
                                onChange={(e) => setFechaDocumento(e.target.value)}
                                required
                            />

                            <p className="consentimiento-ayuda">
                                Selecciona la fecha real en que se elaboró y firmó
                                este consentimiento.
                            </p>
                        </div>
                    )}
                </div>

                <div className="consentimiento-seccion">
                    <h3>Datos del paciente</h3>

                    <div className="consentimiento-campo">
                        <label htmlFor="nombre-diagnostico">
                            Nombre completo
                        </label>

                        <input
                            id="nombre-diagnostico"
                            name="nombre"
                            value={formulario.nombre}
                            onChange={actualizarCampo}
                            required
                        />
                    </div>
                </div>

                <div className="consentimiento-seccion">
                    <h3>Información del diagnóstico</h3>

                    {[
                        ['diagnostico', 'Diagnóstico', 4, true],
                        ['procedimiento', 'Procedimiento propuesto', 4],
                        ['beneficios', 'Beneficios esperados', 3],
                        ['riesgos', 'Riesgos y posibles complicaciones', 3],
                        ['alternativas', 'Alternativas de tratamiento', 3],
                        ['observaciones', 'Observaciones', 3]
                    ].map(([campo, etiqueta, filas, requerido]) => (
                        <div className="consentimiento-campo" key={campo}>
                            <label htmlFor={`diagnostico-${campo}`}>
                                {etiqueta}
                            </label>

                            <textarea
                                id={`diagnostico-${campo}`}
                                name={campo}
                                value={formulario[campo]}
                                onChange={actualizarCampo}
                                rows={filas}
                                required={Boolean(requerido)}
                            />
                        </div>
                    ))}
                </div>

                <div className="consentimiento-seccion">
                    <h3>Firma del paciente</h3>

                    <p className="consentimiento-ayuda">
                        Firma dentro del recuadro utilizando el mouse o el dedo en una pantalla táctil.
                    </p>

                    <canvas
                        ref={canvasRef}
                        className="consentimiento-firma-canvas"
                        width={700}
                        height={220}
                        onPointerDown={iniciarFirma}
                        onPointerMove={dibujarFirma}
                        onPointerUp={terminarFirma}
                        onPointerCancel={terminarFirma}
                        onPointerLeave={terminarFirma}
                    />

                    <button
                        type="button"
                        className="consentimiento-btn-secundario"
                        onClick={limpiarFirma}
                    >
                        <Eraser size={17} />
                        Borrar firma
                    </button>
                </div>

                <div className="consentimiento-acciones">
                    <button
                        type="submit"
                        className="consentimiento-btn-guardar"
                        disabled={guardando}
                    >
                        <Save size={18} />

                        {guardando
                            ? 'Guardando...'
                            : 'Guardar consentimiento'}
                    </button>
                </div>
            </form>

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

export default ConsentimientoDiagnostico;
