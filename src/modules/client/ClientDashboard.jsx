
import { useEffect, useState } from 'react';
import api from '../../api/axios';

import {
    Calendar,
    Clock,
    PlusCircle,
    CheckCircle,
    XCircle,
    Clock3,
    CalendarCheck,
    RefreshCw,
} from 'lucide-react';

import { Link } from 'react-router-dom';

import AlertaDentalRomo from '../doctora/components/AlertaDentalRomo';

const obtenerEstado = (cita) => {
    const descripcion = cita.estatus?.descripcion;

    if (descripcion) {
        return descripcion.toLowerCase().trim();
    }

    const estados = {
        1: 'activo',
        2: 'inactivo',
        3: 'pendiente',
        4: 'cancelado',
        5: 'finalizado',
    };

    return estados[Number(cita.id_estatus)] || 'pendiente';
};

const informacionEstado = (cita) => {
    const estado = obtenerEstado(cita);

    const estados = {
        pendiente: {
            texto: 'Pendiente',
            descripcion: 'Esperando confirmación de la doctora.',
            clase: 'bg-amber-50 text-amber-700 border-amber-200',
            icono: Clock3,
        },
        activo: {
            texto: 'Aceptada',
            descripcion: 'La doctora aceptó tu cita.',
            clase: 'bg-blue-50 text-blue-700 border-blue-200',
            icono: CalendarCheck,
        },
        finalizado: {
            texto: 'Finalizada',
            descripcion: 'Tu consulta ya fue atendida.',
            clase: 'bg-green-50 text-green-700 border-green-200',
            icono: CheckCircle,
        },
        cancelado: {
            texto: 'Cancelada',
            descripcion: 'La solicitud de cita fue rechazada.',
            clase: 'bg-red-50 text-red-700 border-red-200',
            icono: XCircle,
        },
        inactivo: {
            texto: 'Inactiva',
            descripcion: 'Consulta con la clínica si tienes dudas.',
            clase: 'bg-slate-50 text-slate-600 border-slate-200',
            icono: Clock,
        },
    };

    return estados[estado] || estados.pendiente;
};

const obtenerFecha = (fecha) =>
    fecha ? String(fecha).slice(0, 10) : '';

const formatearHora = (hora) => {
    if (!hora) return '';

    const [h, m] = String(hora).split(':');
    const horas = Number(h);
    const minutos = Number(m);

    if (
        !Number.isInteger(horas) ||
        horas < 0 ||
        horas > 23 ||
        !Number.isInteger(minutos) ||
        minutos < 0 ||
        minutos > 59
    ) {
        return hora;
    }

    return `${horas % 12 || 12}:${String(minutos).padStart(2, '0')} ${
        horas >= 12 ? 'PM' : 'AM'
    }`;
};

const esFechaFuturaOActual = (fecha) => {
    if (!fecha) return false;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaCita = new Date(`${obtenerFecha(fecha)}T00:00:00`);

    return !Number.isNaN(fechaCita.getTime()) && fechaCita >= hoy;
};

export default function ClientDashboard() {
    const [paciente, setPaciente] = useState(null);
    const [citas, setCitas] = useState([]);
    const [consultasPasadas, setConsultasPasadas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [alerta, setAlerta] = useState(null);

    const cargarDatos = async (mostrarCarga = true) => {
        try {
            if (mostrarCarga) {
                setLoading(true);
                setActualizando(true);
            }

            const [resCitas, resHistorial] = await Promise.all([
                api.get('/cliente/mis-citas'),
                api.get('/cliente/historial-consultas'),
            ]);

            setPaciente(resCitas.data.paciente || null);

            setCitas(
                Array.isArray(resCitas.data.citas)
                    ? resCitas.data.citas
                    : resCitas.data.citas_pendientes || []
            );

            setConsultasPasadas(
                Array.isArray(resHistorial.data.consultas_pasadas)
                    ? resHistorial.data.consultas_pasadas
                    : []
            );

        } catch (err) {
            console.error(
                'Error al cargar datos del paciente:',
                err.response?.data || err.message
            );

            // No mostrar alertas repetidas durante la actualización automática.
            if (mostrarCarga) {
                setAlerta({
                    tipo: 'error',
                    titulo: 'Error al cargar información',
                    mensaje: 'No se pudieron cargar tus citas y consultas. Intenta nuevamente.'
                });
            }

        } finally {
            setLoading(false);
            setActualizando(false);
        }
    };

    useEffect(() => {
        cargarDatos();

        const intervalo = setInterval(() => {
            cargarDatos(false);
        }, 30000);

        return () => clearInterval(intervalo);
    }, []);

    const cerrarAlerta = () => {
        setAlerta(null);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-beige flex items-center justify-center p-6 text-azul-marino font-bold">
                Cargando portal de paciente...
            </div>
        );
    }

    const proximasCitas = citas
        .filter((cita) => {
            const estado = obtenerEstado(cita);

            return (
                esFechaFuturaOActual(cita.fecha) &&
                ['pendiente', 'activo'].includes(estado)
            );
        })
        .sort((a, b) => {
            const fechaA = `${obtenerFecha(a.fecha)} ${a.hora || ''}`;
            const fechaB = `${obtenerFecha(b.fecha)} ${b.hora || ''}`;

            return fechaA.localeCompare(fechaB);
        });

    const historialCitas = citas
        .filter((cita) =>
            ['finalizado', 'cancelado'].includes(obtenerEstado(cita))
        )
        .sort((a, b) => {
            const fechaA = `${obtenerFecha(a.fecha)} ${a.hora || ''}`;
            const fechaB = `${obtenerFecha(b.fecha)} ${b.hora || ''}`;

            return fechaB.localeCompare(fechaA);
        });

    const mostrarCita = (cita) => {
        const estado = informacionEstado(cita);
        const IconoEstado = estado.icono;

        return (
            <article
                key={cita.id_cita ?? cita.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm"
            >
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Dental Romo
                        </span>

                        <h3 className="text-lg font-bold text-gris-oscuro mt-2">
                            {obtenerFecha(cita.fecha)}
                        </h3>

                        <p className="text-sm text-slate-600 mt-1">
                            <strong>Hora:</strong> {formatearHora(cita.hora)}
                        </p>

                        <p className="text-sm text-slate-600 mt-1">
                            <strong>Motivo:</strong>{' '}
                            {cita.motivo || 'Consulta general'}
                        </p>

                        <p className="text-sm text-slate-500 mt-2">
                            {estado.descripcion}
                        </p>
                    </div>

                    <div>
                        <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-full border ${estado.clase}`}
                        >
                            <IconoEstado className="w-4 h-4" />
                            {estado.texto}
                        </span>
                    </div>
                </div>
            </article>
        );
    };

    return (
        <div className="max-w-6xl mx-auto p-6 space-y-8 font-sans">

            {/* Bienvenida */}

            <div className="bg-white p-6 rounded-2xl shadow-sm border-l-8 border-azul-marino flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-azul-marino">
                        ¡Bienvenido(a),{' '}
                        {paciente
                            ? `${paciente.nombre} ${paciente.apellidos || ''}`
                            : 'Paciente'}
                        !
                    </h1>

                    <p className="text-slate-500 text-sm mt-1">
                        Consulta tus citas e historial de asistencias en Dental Romo.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={() => cargarDatos()}
                        disabled={actualizando}
                        className="border border-slate-300 hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-medium px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"
                    >
                        <RefreshCw
                            className={`w-4 h-4 ${actualizando ? 'animate-spin' : ''}`}
                        />
                        {actualizando ? 'Actualizando...' : 'Actualizar'}
                    </button>

                    <Link
                        to="/cliente/agendar"
                        className="bg-rosa-caverna hover:bg-rosa-claro text-gris-oscuro font-bold px-5 py-2.5 rounded-xl text-sm transition flex items-center gap-2 shadow-sm"
                    >
                        <PlusCircle className="w-4 h-4" />
                        Agendar Nueva Cita
                    </Link>
                </div>
            </div>

            {/* Próximas citas */}

            <section className="space-y-4">
                <div className="flex items-center gap-2 text-azul-marino">
                    <Calendar className="w-5 h-5" />
                    <h2 className="text-lg font-bold">Próximas citas</h2>
                </div>

                {proximasCitas.length === 0 ? (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
                        No tienes citas pendientes ni aceptadas con fecha próxima.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {proximasCitas.map(mostrarCita)}
                    </div>
                )}
            </section>

            {/* Historial de citas */}

            <section className="space-y-4">
                <div className="flex items-center gap-2 text-azul-marino">
                    <Clock className="w-5 h-5" />
                    <h2 className="text-lg font-bold">Historial de citas</h2>
                </div>

                {historialCitas.length === 0 ? (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
                        Todavía no tienes citas finalizadas ni canceladas.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {historialCitas.map(mostrarCita)}
                    </div>
                )}
            </section>

            {/* Consultas atendidas */}

            {consultasPasadas.length > 0 && (
                <section className="space-y-4">
                    <div className="flex items-center gap-2 text-azul-marino">
                        <CheckCircle className="w-5 h-5" />
                        <h2 className="text-lg font-bold">Consultas atendidas</h2>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50 text-slate-600 text-xs font-bold border-b">
                                <tr>
                                    <th className="p-4">Fecha</th>
                                    <th className="p-4">Hora</th>
                                    <th className="p-4">Estado</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100 text-sm">
                                {consultasPasadas.map((consulta) => (
                                    <tr key={consulta.id_cita}>
                                        <td className="p-4 font-bold text-azul-marino">
                                            {obtenerFecha(consulta.fecha)}
                                        </td>

                                        <td className="p-4 text-slate-600">
                                            {formatearHora(consulta.hora)}
                                        </td>

                                        <td className="p-4">
                                            <span className="bg-green-50 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full border border-green-200">
                                                Finalizada
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Alerta Dental Romo */}

            {alerta && (
                <AlertaDentalRomo
                    tipo={alerta.tipo}
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    textoConfirmar="Aceptar"
                    confirmar={false}
                    alConfirmar={cerrarAlerta}
                />
            )}

        </div>
    );
}
