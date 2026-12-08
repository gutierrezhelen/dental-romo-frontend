
import { useEffect, useRef, useState } from 'react';
import {
    ArrowLeft,
    Eraser,
    Save,
    ClipboardList,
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
    edad: '',
    sexo: '',
    estado_civil: '',
    ocupacion: '',
    telefono: '',
    domicilio: '',
    motivo_consulta: '',
    antecedentes_personales: '',
    antecedentes_familiares: '',
    alergias: '',
    medicamentos: '',
    embarazo: '',
    meses_gestacion: '',
    alcohol: '',
    frecuencia_alcohol: '',
    tabaco: '',
    frecuencia_tabaco: '',
    drogas: '',
    frecuencia_drogas: '',
    observaciones: ''
});

const ConsentimientoInterrogatorio = ({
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
            [name]: value,
            ...(name === 'embarazo' && value !== 'Sí'
                ? { meses_gestacion: '' }
                : {}),
            ...(name === 'alcohol' && value !== 'Sí'
                ? { frecuencia_alcohol: '' }
                : {}),
            ...(name === 'tabaco' && value !== 'Sí'
                ? { frecuencia_tabaco: '' }
                : {}),
            ...(name === 'drogas' && value !== 'Sí'
                ? { frecuencia_drogas: '' }
                : {})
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

        if (formulario.embarazo === 'Sí' && !formulario.meses_gestacion) {
            mostrarAlerta(
                'error',
                'Meses de gestación',
                'Indica cuántos meses de gestación tiene la paciente.'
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
                    tipo_consentimiento: 'interrogatorio',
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
                '¡Historia clínica guardada!',
                'La historia clínica se guardó correctamente. Presiona Aceptar para regresar al expediente.'
            );
        } catch (err) {
            console.error('Error al guardar historia clínica:', err);

            mostrarAlerta(
                'error',
                'Error al guardar la historia clínica',
                err.response?.data?.mensaje ||
                err.response?.data?.message ||
                'No fue posible guardar la historia clínica.'
            );
        } finally {
            setGuardando(false);
        }
    };

    const campoFrecuencia = (nombre, etiqueta, valor, frecuencia) => (
        <div className="consentimiento-grid">
            <div className="consentimiento-campo">
                <label htmlFor={nombre}>{etiqueta}</label>

                <select
                    id={nombre}
                    name={nombre}
                    value={valor}
                    onChange={actualizarCampo}
                >
                    <option value="">Seleccionar</option>
                    <option value="No">No</option>
                    <option value="Sí">Sí</option>
                </select>
            </div>

            {valor === 'Sí' && (
                <div className="consentimiento-campo">
                    <label htmlFor={frecuencia}>Frecuencia</label>

                    <input
                        id={frecuencia}
                        name={frecuencia}
                        value={formulario[frecuencia]}
                        onChange={actualizarCampo}
                        placeholder="Ej. diariamente, ocasionalmente..."
                        required
                    />
                </div>
            )}
        </div>
    );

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
                    <ClipboardList size={28} />

                    <div>
                        <h2>Historia clínica</h2>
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
                            onChange={(e) => {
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
                            <label htmlFor="tratamiento-interrogatorio">
                                Seleccionar tratamiento
                            </label>

                            <select
                                id="tratamiento-interrogatorio"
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

                {/* FECHA DE LA HISTORIA CLÍNICA */}
                <div className="consentimiento-seccion">
                    <h3>Fecha de la historia clínica</h3>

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
                            <label htmlFor="fecha-historia-clinica">
                                Fecha del documento
                            </label>

                            <input
                                id="fecha-historia-clinica"
                                type="date"
                                value={fechaDocumento}
                                max={obtenerFechaLocal()}
                                onChange={(e) => setFechaDocumento(e.target.value)}
                                required
                            />

                            <p className="consentimiento-ayuda">
                                Selecciona la fecha real en que se elaboró y firmó
                                esta historia clínica.
                            </p>
                        </div>
                    )}
                </div>

                <div className="consentimiento-seccion">
                    <h3>Datos generales del paciente</h3>

                    <div className="consentimiento-grid">
                        {[
                            ['nombre', 'Nombre completo', 'text'],
                            ['edad', 'Edad', 'number'],
                            ['estado_civil', 'Estado civil', 'text'],
                            ['ocupacion', 'Ocupación', 'text'],
                            ['telefono', 'Teléfono', 'tel']
                        ].map(([campo, etiqueta, tipo]) => (
                            <div className="consentimiento-campo" key={campo}>
                                <label htmlFor={`hc-${campo}`}>
                                    {etiqueta}
                                </label>

                                <input
                                    id={`hc-${campo}`}
                                    name={campo}
                                    type={tipo}
                                    value={formulario[campo]}
                                    onChange={actualizarCampo}
                                    required={campo === 'nombre'}
                                    min={tipo === 'number' ? 0 : undefined}
                                    max={tipo === 'number' ? 120 : undefined}
                                />
                            </div>
                        ))}

                        <div className="consentimiento-campo">
                            <label htmlFor="hc-sexo">Sexo</label>

                            <select
                                id="hc-sexo"
                                name="sexo"
                                value={formulario.sexo}
                                onChange={actualizarCampo}
                            >
                                <option value="">Seleccionar</option>
                                <option value="Femenino">Femenino</option>
                                <option value="Masculino">Masculino</option>
                                <option value="Otro">Otro</option>
                            </select>
                        </div>

                        <div className="consentimiento-campo consentimiento-campo-completo">
                            <label htmlFor="hc-domicilio">Domicilio</label>

                            <input
                                id="hc-domicilio"
                                name="domicilio"
                                value={formulario.domicilio}
                                onChange={actualizarCampo}
                            />
                        </div>
                    </div>
                </div>

                <div className="consentimiento-seccion">
                    <h3>Información clínica</h3>

                    <div className="consentimiento-campo">
                        <label htmlFor="motivo-consulta">
                            Motivo de consulta
                        </label>

                        <textarea
                            id="motivo-consulta"
                            name="motivo_consulta"
                            value={formulario.motivo_consulta}
                            onChange={actualizarCampo}
                            rows={3}
                        />
                    </div>

                    <div className="consentimiento-campo">
                        <label htmlFor="antecedentes-personales">
                            Antecedentes personales (patológicos)
                        </label>

                        <textarea
                            id="antecedentes-personales"
                            name="antecedentes_personales"
                            value={formulario.antecedentes_personales}
                            onChange={actualizarCampo}
                            rows={3}
                            placeholder="Enfermedades, cirugías, hospitalizaciones, padecimientos crónicos..."
                        />
                    </div>

                    <div className="consentimiento-campo">
                        <label htmlFor="antecedentes-familiares">
                            Antecedentes familiares
                        </label>

                        <textarea
                            id="antecedentes-familiares"
                            name="antecedentes_familiares"
                            value={formulario.antecedentes_familiares}
                            onChange={actualizarCampo}
                            rows={3}
                        />
                    </div>

                    <div className="consentimiento-grid">
                        <div className="consentimiento-campo">
                            <label htmlFor="alergias-interrogatorio">
                                Alergias
                            </label>

                            <textarea
                                id="alergias-interrogatorio"
                                name="alergias"
                                value={formulario.alergias}
                                onChange={actualizarCampo}
                                rows={3}
                            />
                        </div>

                        <div className="consentimiento-campo">
                            <label htmlFor="medicamentos-interrogatorio">
                                Medicamentos actuales
                            </label>

                            <textarea
                                id="medicamentos-interrogatorio"
                                name="medicamentos"
                                value={formulario.medicamentos}
                                onChange={actualizarCampo}
                                rows={3}
                            />
                        </div>
                    </div>
                </div>

                <div className="consentimiento-seccion">
                    <h3>Antecedentes gineco-obstétricos</h3>

                    <div className="consentimiento-campo">
                        <label htmlFor="embarazo">
                            ¿Está embarazada?
                        </label>

                        <select
                            id="embarazo"
                            name="embarazo"
                            value={formulario.embarazo}
                            onChange={actualizarCampo}
                        >
                            <option value="">Seleccionar</option>
                            <option value="Sí">Sí</option>
                            <option value="No">No</option>
                            <option value="No aplica">No aplica</option>
                        </select>
                    </div>

                    {formulario.embarazo === 'Sí' && (
                        <div className="consentimiento-campo">
                            <label htmlFor="meses_gestacion">
                                Meses de gestación
                            </label>

                            <input
                                id="meses_gestacion"
                                name="meses_gestacion"
                                type="number"
                                min="1"
                                max="9"
                                value={formulario.meses_gestacion}
                                onChange={actualizarCampo}
                                required
                            />
                        </div>
                    )}
                </div>

                <div className="consentimiento-seccion">
                    <h3>Antecedentes toxicológicos</h3>

                    {campoFrecuencia(
                        'alcohol',
                        '¿Consume alcohol?',
                        formulario.alcohol,
                        'frecuencia_alcohol'
                    )}

                    {campoFrecuencia(
                        'tabaco',
                        '¿Consume tabaco?',
                        formulario.tabaco,
                        'frecuencia_tabaco'
                    )}

                    {campoFrecuencia(
                        'drogas',
                        '¿Consume drogas?',
                        formulario.drogas,
                        'frecuencia_drogas'
                    )}
                </div>

                <div className="consentimiento-seccion">
                    <h3>Observaciones</h3>

                    <div className="consentimiento-campo">
                        <textarea
                            id="observaciones-interrogatorio"
                            name="observaciones"
                            value={formulario.observaciones}
                            onChange={actualizarCampo}
                            rows={3}
                        />
                    </div>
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
                            : 'Guardar historia clínica'}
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

export default ConsentimientoInterrogatorio;
