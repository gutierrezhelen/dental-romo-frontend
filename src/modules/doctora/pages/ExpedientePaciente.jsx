
/* Se importan los hooks necesarios de React. */
import { useEffect, useState } from 'react';

/* Se importan los iconos utilizados en esta pantalla. */
import {
    FileText,
    Stethoscope,
    FileSignature,
    CalendarDays,
    NotebookPen,
    ArrowLeft
} from 'lucide-react';

/* Se importan las herramientas de navegación. */
import { useNavigate, useParams } from 'react-router-dom';

/* Se importa Axios configurado para el backend. */
import api from '../../../api/axios';

/* Se importa el diseño de esta pantalla. */
import '../styles/ExpedientePaciente.css';

import Consentimientos from '../components/Consentimientos';

const ExpedientePaciente = () => {

    /* Se obtiene el identificador del paciente desde la URL. */
    const { id } = useParams();

    /* Permite regresar al apartado de pacientes. */
    const navigate = useNavigate();

    /* Indica qué pestaña se encuentra seleccionada. */
    const [seccionActiva, setSeccionActiva] = useState('resumen');

    /* Guarda la información del expediente. */
    const [expediente, setExpediente] = useState(null);

    /* Guarda el historial clínico del paciente. */
    const [historiales, setHistoriales] = useState([]);

    /* Guarda los tratamientos del paciente. */
    const [tratamientos, setTratamientos] = useState([]);

    /* Guarda las citas del paciente. */
    const [citas, setCitas] = useState([]);

    /* Controla la carga de información. */
    const [cargando, setCargando] = useState(true);

    /* Guarda posibles errores. */
    const [error, setError] = useState('');

    /*
    |--------------------------------------------------------------------------
    | Cargar expediente
    |--------------------------------------------------------------------------
    */
    const cargarExpediente = async () => {
        try {
            setCargando(true);
            setError('');

            const respuesta = await api.get(
                `/doctora/pacientes/${id}/expediente`
            );

            setExpediente(
                respuesta.data.expediente || null
            );

            setHistoriales(
                respuesta.data.historiales || []
            );

            setTratamientos(
                respuesta.data.tratamientos || []
            );

            setCitas(
                respuesta.data.citas || []
            );

        } catch (error) {
            console.error(
                'Error al obtener el expediente:',
                error
            );

            setError(
                error.response?.data?.mensaje ||
                'No fue posible obtener la información del expediente.'
            );

        } finally {
            setCargando(false);
        }
    };

    /*
    |--------------------------------------------------------------------------
    | Cargar información cuando cambia el paciente
    |--------------------------------------------------------------------------
    */
    useEffect(() => {
        if (id) {
            cargarExpediente();
        }
    }, [id]);

    /*
    |--------------------------------------------------------------------------
    | Obtener nombre completo del paciente
    |--------------------------------------------------------------------------
    */
    const obtenerNombreCompleto = () => {
        const paciente = expediente?.paciente;

        if (!paciente) {
            return 'Paciente';
        }

        const nombreCompleto = [
            paciente.nombre,
            paciente.apellidos
        ]
            .filter(valor => valor && valor.trim() !== '')
            .join(' ')
            .trim();

        return nombreCompleto || 'Paciente';
    };

    /*
    |--------------------------------------------------------------------------
    | Obtener nombre de paciente relacionado
    |--------------------------------------------------------------------------
    */
    const obtenerNombrePaciente = (paciente) => {
        if (!paciente) {
            return 'Paciente no disponible';
        }

        return [
            paciente.nombre,
            paciente.apellidos
        ]
            .filter(valor => valor && valor.trim() !== '')
            .join(' ')
            .trim() || 'Paciente no disponible';
    };

    /*
    |--------------------------------------------------------------------------
    | Formatear fechas
    |--------------------------------------------------------------------------
    */
    const obtenerFecha = (fecha) => {
        if (!fecha) {
            return 'Sin fecha registrada';
        }

        const fechaNormalizada = String(fecha).substring(0, 10);
        const partes = fechaNormalizada.split('-');

        if (partes.length !== 3) {
            return fecha;
        }

        const [anio, mes, dia] = partes;

        const meses = [
            'enero',
            'febrero',
            'marzo',
            'abril',
            'mayo',
            'junio',
            'julio',
            'agosto',
            'septiembre',
            'octubre',
            'noviembre',
            'diciembre'
        ];

        return `${Number(dia)} de ${meses[Number(mes) - 1]} de ${anio}`;
    };

    /*
    |--------------------------------------------------------------------------
    | Formatear hora AM y PM
    |--------------------------------------------------------------------------
    */
    const obtenerHora = (hora) => {
        if (!hora) {
            return 'Sin hora registrada';
        }

        const horaNormalizada = String(hora).substring(0, 5);
        const partes = horaNormalizada.split(':');

        if (partes.length < 2) {
            return hora;
        }

        let horas = Number(partes[0]);
        const minutos = partes[1];

        const periodo = horas >= 12 ? 'PM' : 'AM';

        horas = horas % 12;

        if (horas === 0) {
            horas = 12;
        }

        return `${String(horas).padStart(2, '0')}:${minutos} ${periodo}`;
    };

    /*
    |--------------------------------------------------------------------------
    | Obtener estado relacionado
    |--------------------------------------------------------------------------
    */
    const obtenerEstatus = (registro) => {
        if (!registro) {
            return 'Sin estado';
        }

        if (typeof registro.estatus === 'string') {
            return registro.estatus;
        }

        return (
            registro.estatus?.nombre ||
            registro.estatus?.nombre_estatus ||
            registro.estatus?.descripcion ||
            registro.id_estatus ||
            'Sin estado'
        );
    };

    /*
    |--------------------------------------------------------------------------
    | Obtener nombre del usuario que registró una nota
    |--------------------------------------------------------------------------
    */
    const obtenerNombreUsuario = (usuario) => {
        if (!usuario) {
            return 'Usuario no disponible';
        }

        const nombre = [
            usuario.nombre,
            usuario.apellidos
        ]
            .filter(valor => valor && valor.trim() !== '')
            .join(' ')
            .trim();

        return nombre || 'Usuario no disponible';
    };

    /*
    |--------------------------------------------------------------------------
    | Regresar al apartado de pacientes
    |--------------------------------------------------------------------------
    */
    const regresarPacientes = () => {
        navigate('/doctora/pacientes');
    };

    /*
    |--------------------------------------------------------------------------
    | Mostrar mensaje de carga
    |--------------------------------------------------------------------------
    */
    if (cargando) {
        return (
            <div className="expediente-doctora">
                <main className="expediente-content">
                    <p>
                        Cargando expediente del paciente...
                    </p>
                </main>
            </div>
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Mostrar errores
    |--------------------------------------------------------------------------
    */
    if (error) {
        return (
            <div className="expediente-doctora">
                <main className="expediente-content">

                    <header className="expediente-header">

                        <div className="inventario-header-texto">
                            <h1>
                                Expediente del paciente
                            </h1>

                            <p className="expediente-description">
                                Consulta y administra la información clínica del paciente.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="expediente-btn-regresar"
                            onClick={regresarPacientes}
                        >
                            <ArrowLeft size={18} />
                            Regresar
                        </button>

                    </header>

                    <div className="expediente-panel">
                        <p>{error}</p>
                    </div>

                </main>
            </div>
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Renderizar expediente
    |--------------------------------------------------------------------------
    */
    return (
        <div className="expediente-doctora">

            <main className="expediente-content">

                {/* ENCABEZADO */}
                <header className="expediente-header">

                    <div className="inventario-header-texto">
                        <h1>
                            Expediente del paciente
                        </h1>

                        <p className="expediente-description">
                            Consulta y administra la información clínica del paciente.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="expediente-btn-regresar"
                        onClick={regresarPacientes}
                    >
                        <ArrowLeft size={18} />
                        Regresar
                    </button>

                </header>

                {/* PESTAÑAS */}
                <section className="expediente-tabs">

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'resumen' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('resumen')}
                    >
                        <FileText size={18} />
                        <span>Resumen</span>
                    </button>

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'tratamientos' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('tratamientos')}
                    >
                        <Stethoscope size={18} />
                        <span>Tratamientos</span>
                    </button>

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'consentimientos' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('consentimientos')}
                    >
                        <FileSignature size={18} />
                        <span>Consentimientos</span>
                    </button>

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'citas' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('citas')}
                    >
                        <CalendarDays size={18} />
                        <span>Citas</span>
                    </button>

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'notas' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('notas')}
                    >
                        <NotebookPen size={18} />
                        <span>Notas</span>
                    </button>

                </section>

                {/* CONTENIDO DE LAS PESTAÑAS */}
                <section className="expediente-panel">

                    {/* RESUMEN */}
                    {seccionActiva === 'resumen' && (

                        <div className="expediente-resumen-contenido">

                            <h2>
                                Resumen del expediente
                            </h2>

                            <div className="expediente-resumen-info">

                                <div className="expediente-resumen-dato">
                                    <span>
                                        Nombre completo del paciente
                                    </span>

                                    <strong>
                                        {obtenerNombreCompleto()}
                                    </strong>
                                </div>

                                <div className="expediente-resumen-dato">
                                    <span>
                                        Número de expediente
                                    </span>

                                    <strong>
                                        {expediente?.id_expediente || 'Sin registro'}
                                    </strong>
                                </div>

                                <div className="expediente-resumen-dato">
                                    <span>
                                        Fecha de apertura
                                    </span>

                                    <strong>
                                        {obtenerFecha(expediente?.fecha_apertura)}
                                    </strong>
                                </div>

                                <div className="expediente-resumen-dato">
                                    <span>
                                        Observaciones generales
                                    </span>

                                    <strong>
                                        {expediente?.observaciones_generales ||
                                            'Sin observaciones generales.'}
                                    </strong>
                                </div>

                            </div>

                        </div>
                    )}

                    {/* TRATAMIENTOS */}
                    {seccionActiva === 'tratamientos' && (

                        <div className="expediente-listado-contenido">

                            <h2>
                                Tratamientos del paciente
                            </h2>

                            {tratamientos.length > 0 ? (

                                <div className="expediente-tarjetas-grid">

                                    {tratamientos.map((tratamiento) => (

                                        <article
                                            className="expediente-tarjeta"
                                            key={tratamiento.id_tratamiento}
                                        >

                                            <h3>
                                                {tratamiento.nombre_tratamiento ||
                                                    'Tratamiento'}
                                            </h3>

                                            <div className="expediente-tarjeta-datos-grid">

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Número de tratamiento</span>

                                                    <strong>
                                                        {tratamiento.id_tratamiento}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Paciente</span>

                                                    <strong>
                                                        {obtenerNombrePaciente(
                                                            tratamiento.paciente
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Descripción</span>

                                                    <strong>
                                                        {tratamiento.descripcion ||
                                                            'Sin descripción'}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Diagnóstico</span>

                                                    <strong>
                                                        {tratamiento.diagnostico ||
                                                            'Sin diagnóstico'}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Costo total</span>

                                                    <strong>
                                                        {tratamiento.costo_total !== null &&
                                                        tratamiento.costo_total !== undefined
                                                            ? `$${Number(
                                                                tratamiento.costo_total
                                                            ).toLocaleString('es-MX', {
                                                                minimumFractionDigits: 2,
                                                                maximumFractionDigits: 2
                                                            })}`
                                                            : 'Sin costo registrado'}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Fecha de inicio</span>

                                                    <strong>
                                                        {obtenerFecha(
                                                            tratamiento.fecha_inicio
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Fecha de finalización</span>

                                                    <strong>
                                                        {obtenerFecha(
                                                            tratamiento.fecha_fin
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Estado</span>

                                                    <strong>
                                                        {obtenerEstatus(tratamiento)}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato expediente-tarjeta-dato-completo">
                                                    <span>Observaciones</span>

                                                    <strong>
                                                        {tratamiento.observaciones ||
                                                            'Sin observaciones'}
                                                    </strong>
                                                </div>

                                            </div>

                                        </article>

                                    ))}

                                </div>

                            ) : (

                                <div className="expediente-sin-registros">
                                    <Stethoscope size={38} />

                                    <p>
                                        Este paciente todavía no tiene tratamientos registrados.
                                    </p>
                                </div>

                            )}

                        </div>
                    )}

                    {/* CONSENTIMIENTOS */}
                    {seccionActiva === 'consentimientos' && (
                        <Consentimientos
                            idPaciente={id}
                            nombrePaciente={obtenerNombreCompleto()}
                        />
                    )}

                    {/* CITAS */}
                    {seccionActiva === 'citas' && (

                        <div className="expediente-listado-contenido">

                            <h2>
                                Citas del paciente
                            </h2>

                            {citas.length > 0 ? (

                                <div className="expediente-tarjetas-grid">

                                    {citas.map((cita) => (

                                        <article
                                            className="expediente-tarjeta"
                                            key={cita.id_cita}
                                        >

                                            <h3>
                                                Cita #{cita.id_cita}
                                            </h3>

                                            <div className="expediente-tarjeta-datos-grid">

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Paciente</span>

                                                    <strong>
                                                        {obtenerNombrePaciente(
                                                            cita.paciente
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Fecha de la cita</span>

                                                    <strong>
                                                        {obtenerFecha(cita.fecha)}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Hora</span>

                                                    <strong>
                                                        {obtenerHora(cita.hora)}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Motivo de consulta</span>

                                                    <strong>
                                                        {cita.motivo ||
                                                            'Sin motivo registrado'}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Estado</span>

                                                    <strong>
                                                        {obtenerEstatus(cita)}
                                                    </strong>
                                                </div>

                                                <div className="expediente-tarjeta-dato">
                                                    <span>Observaciones</span>

                                                    <strong>
                                                        {cita.observaciones ||
                                                            'Sin observaciones'}
                                                    </strong>
                                                </div>

                                            </div>

                                        </article>

                                    ))}

                                </div>

                            ) : (

                                <div className="expediente-sin-registros">
                                    <CalendarDays size={38} />

                                    <p>
                                        Este paciente todavía no tiene citas registradas.
                                    </p>
                                </div>

                            )}

                        </div>
                    )}

                    {/* NOTAS CLÍNICAS */}
                    {seccionActiva === 'notas' && (

                        <div className="expediente-listado-contenido">

                            <h2>
                                Notas clínicas del paciente
                            </h2>

                            {/*
                                Se muestran solamente los historiales
                                que tienen contenido en notas_clinicas.
                            */}
                            {historiales.filter(
                                historial =>
                                    historial.notas_clinicas &&
                                    historial.notas_clinicas.trim() !== ''
                            ).length > 0 ? (

                                <div className="expediente-tarjetas-grid">

                                    {historiales
                                        .filter(
                                            historial =>
                                                historial.notas_clinicas &&
                                                historial.notas_clinicas.trim() !== ''
                                        )
                                        .map((historial) => (

                                            <article
                                                className="expediente-tarjeta"
                                                key={historial.id_historial}
                                            >

                                                <h3>
                                                    Nota clínica
                                                </h3>

                                                <div className="expediente-tarjeta-datos-grid">

                                                    <div className="expediente-tarjeta-dato">
                                                        <span>
                                                            Fecha de registro
                                                        </span>

                                                        <strong>
                                                            {obtenerFecha(
                                                                historial.fecha_registro
                                                            )}
                                                        </strong>
                                                    </div>

                                                    <div className="expediente-tarjeta-dato">
                                                        <span>
                                                            Registrada por
                                                        </span>

                                                        <strong>
                                                            {obtenerNombreUsuario(
                                                                historial.usuario
                                                            )}
                                                        </strong>
                                                    </div>

                                                    <div className="expediente-tarjeta-dato expediente-tarjeta-dato-completo">
                                                        <span>
                                                            Nota
                                                        </span>

                                                        <strong>
                                                            {historial.notas_clinicas}
                                                        </strong>
                                                    </div>

                                                </div>

                                            </article>

                                        ))}

                                </div>

                            ) : (

                                <div className="expediente-sin-registros">

                                    <NotebookPen size={38} />

                                    <p>
                                        Este paciente todavía no tiene notas clínicas registradas.
                                    </p>

                                </div>

                            )}

                        </div>
                    )}

                </section>

            </main>

        </div>
    );
};

export default ExpedientePaciente;
