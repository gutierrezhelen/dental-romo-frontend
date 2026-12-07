
/* ======================================================
   IMPORTACIONES
====================================================== */

import { useEffect, useState } from 'react';

import {
    FileText,
    Stethoscope,
    FileSignature,
    CalendarDays,
    NotebookPen,
    ArrowLeft
} from 'lucide-react';

import {
    useNavigate,
    useParams,
    useLocation
} from 'react-router-dom';

import api from '../../../api/axios';

import '../../doctora/styles/ExpedientePaciente.css';
import '../styles/ExpedientePacienteSecretaria.css';

import Consentimientos from '../../doctora/components/Consentimientos';


const ExpedientePacienteSecretaria = () => {

    /* ======================================================
       NAVEGACIÓN
    ====================================================== */

    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();


    /* ======================================================
       ESTADOS
    ====================================================== */

    const [seccionActiva, setSeccionActiva] = useState(
        location.state?.seccion || 'resumen'
    );

    const [expediente, setExpediente] = useState(null);

    const [historiales, setHistoriales] = useState([]);
    const [tratamientos, setTratamientos] = useState([]);
    const [citas, setCitas] = useState([]);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');


    /* ======================================================
       ACTUALIZAR PESTAÑA SEGÚN LA NAVEGACIÓN
    ====================================================== */

    useEffect(() => {

        setSeccionActiva(
            location.state?.seccion || 'resumen'
        );

    }, [location.key]);


    /* ======================================================
       CARGAR EXPEDIENTE DEL PACIENTE
    ====================================================== */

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
                Array.isArray(respuesta.data.historiales)
                    ? respuesta.data.historiales
                    : []
            );

            setTratamientos(
                Array.isArray(respuesta.data.tratamientos)
                    ? respuesta.data.tratamientos
                    : []
            );

            setCitas(
                Array.isArray(respuesta.data.citas)
                    ? respuesta.data.citas
                    : []
            );

        } catch (e) {

            console.error(
                'Error al obtener el expediente:',
                e.response?.data || e.message
            );

            setError(
                e.response?.data?.mensaje ||
                e.response?.data?.message ||
                'No fue posible obtener la información del expediente.'
            );

        } finally {

            setCargando(false);

        }

    };


    /* ======================================================
       CONSULTAR INFORMACIÓN AL CAMBIAR DE PACIENTE
    ====================================================== */

    useEffect(() => {

        if (id) {
            cargarExpediente();
        }

    }, [id]);


    /* ======================================================
       OBTENER NOMBRE COMPLETO DEL PACIENTE
    ====================================================== */

    const obtenerNombreCompleto = () => {

        const paciente = expediente?.paciente;

        if (!paciente) {
            return 'Paciente';
        }

        return [
            paciente.nombre,
            paciente.apellidos
        ]
            .filter(Boolean)
            .join(' ') || 'Paciente';

    };


    /* ======================================================
       OBTENER NOMBRE DE PACIENTE RELACIONADO
    ====================================================== */

    const obtenerNombrePaciente = (paciente) => {

        if (!paciente) {
            return 'Paciente no disponible';
        }

        return [
            paciente.nombre,
            paciente.apellidos
        ]
            .filter(Boolean)
            .join(' ') || 'Paciente no disponible';

    };


    /* ======================================================
       FORMATEAR FECHAS
    ====================================================== */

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

        const numeroMes = Number(mes);

        if (numeroMes < 1 || numeroMes > 12) {
            return fecha;
        }

        return `${Number(dia)} de ${meses[numeroMes - 1]} de ${anio}`;

    };


    /* ======================================================
       FORMATEAR HORA
    ====================================================== */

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


    /* ======================================================
       OBTENER ESTADO
    ====================================================== */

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


    /* ======================================================
       OBTENER NOMBRE DEL USUARIO QUE REGISTRÓ LA NOTA
    ====================================================== */

    const obtenerNombreUsuario = (usuario) => {

        if (!usuario) {
            return 'Usuario no disponible';
        }

        const nombre = [
            usuario.nombre,
            usuario.apellidos
        ]
            .filter(Boolean)
            .join(' ')
            .trim();

        return nombre || 'Usuario no disponible';

    };


    /* ======================================================
       FILTRAR NOTAS CLÍNICAS
    ====================================================== */

    const notasClinicas = historiales.filter(
        historial =>
            historial.notas_clinicas &&
            historial.notas_clinicas.trim() !== ''
    );


    /* ======================================================
       REGRESAR AL LISTADO DE PACIENTES
    ====================================================== */

    const regresarPacientes = () => {

        navigate('/secretaria/pacientes');

    };


    /* ======================================================
       ESTADO DE CARGA
    ====================================================== */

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


    /* ======================================================
       ESTADO DE ERROR
    ====================================================== */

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

                        <p>
                            {error}
                        </p>

                    </div>

                </main>

            </div>

        );

    }


    /* ======================================================
       RENDERIZADO PRINCIPAL
    ====================================================== */

    return (

        <div className="expediente-doctora">

            <main className="expediente-content">


                {/* ==========================================
                    ENCABEZADO
                ========================================== */}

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


                {/* ==========================================
                    PESTAÑAS DEL EXPEDIENTE
                ========================================== */}

                <section className="expediente-tabs">


                    {/* RESUMEN */}

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'resumen' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('resumen')}
                    >

                        <FileText size={18} />

                        <span>
                            Resumen
                        </span>

                    </button>


                    {/* TRATAMIENTOS */}

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'tratamientos' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('tratamientos')}
                    >

                        <Stethoscope size={18} />

                        <span>
                            Tratamientos
                        </span>

                    </button>


                    {/* CONSENTIMIENTOS */}

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'consentimientos' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('consentimientos')}
                    >

                        <FileSignature size={18} />

                        <span>
                            Consentimientos
                        </span>

                    </button>


                    {/* CITAS */}

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'citas' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('citas')}
                    >

                        <CalendarDays size={18} />

                        <span>
                            Citas
                        </span>

                    </button>


                    {/* NOTAS */}

                    <button
                        type="button"
                        className={`expediente-tab ${
                            seccionActiva === 'notas' ? 'active' : ''
                        }`}
                        onClick={() => setSeccionActiva('notas')}
                    >

                        <NotebookPen size={18} />

                        <span>
                            Notas
                        </span>

                    </button>

                </section>


                {/* ==========================================
                    CONTENIDO DEL EXPEDIENTE
                ========================================== */}

                <section className="expediente-panel">


                    {/* ======================================
                        RESUMEN
                    ====================================== */}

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


                    {/* ======================================
                        TRATAMIENTOS
                    ====================================== */}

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

                                                    <span>
                                                        Número de tratamiento
                                                    </span>

                                                    <strong>
                                                        {tratamiento.id_tratamiento}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Paciente
                                                    </span>

                                                    <strong>
                                                        {obtenerNombrePaciente(
                                                            tratamiento.paciente
                                                        )}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Descripción
                                                    </span>

                                                    <strong>
                                                        {tratamiento.descripcion ||
                                                            'Sin descripción'}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Diagnóstico
                                                    </span>

                                                    <strong>
                                                        {tratamiento.diagnostico ||
                                                            'Sin diagnóstico'}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Costo total
                                                    </span>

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

                                                    <span>
                                                        Fecha de inicio
                                                    </span>

                                                    <strong>
                                                        {obtenerFecha(
                                                            tratamiento.fecha_inicio
                                                        )}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Fecha de finalización
                                                    </span>

                                                    <strong>
                                                        {obtenerFecha(
                                                            tratamiento.fecha_fin
                                                        )}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Estado
                                                    </span>

                                                    <strong>
                                                        {obtenerEstatus(tratamiento)}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato expediente-tarjeta-dato-completo">

                                                    <span>
                                                        Observaciones
                                                    </span>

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


                    {/* ======================================
                        CONSENTIMIENTOS
                    ====================================== */}

                    {seccionActiva === 'consentimientos' && (

                        <Consentimientos
                            idPaciente={id}
                            nombrePaciente={obtenerNombreCompleto()}
                        />

                    )}


                    {/* ======================================
                        CITAS
                    ====================================== */}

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

                                                    <span>
                                                        Paciente
                                                    </span>

                                                    <strong>
                                                        {obtenerNombrePaciente(
                                                            cita.paciente
                                                        )}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Fecha de la cita
                                                    </span>

                                                    <strong>
                                                        {obtenerFecha(cita.fecha)}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Hora
                                                    </span>

                                                    <strong>
                                                        {obtenerHora(cita.hora)}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Motivo de consulta
                                                    </span>

                                                    <strong>
                                                        {cita.motivo ||
                                                            'Sin motivo registrado'}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Estado
                                                    </span>

                                                    <strong>
                                                        {obtenerEstatus(cita)}
                                                    </strong>

                                                </div>


                                                <div className="expediente-tarjeta-dato">

                                                    <span>
                                                        Observaciones
                                                    </span>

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


                    {/* ======================================
                        NOTAS CLÍNICAS
                    ====================================== */}

                    {seccionActiva === 'notas' && (

                        <div className="expediente-listado-contenido">

                            <h2>
                                Notas clínicas del paciente
                            </h2>

                            {notasClinicas.length > 0 ? (

                                <div className="expediente-tarjetas-grid">

                                    {notasClinicas.map((historial) => (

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

export default ExpedientePacienteSecretaria;
