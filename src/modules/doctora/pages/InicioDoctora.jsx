
import { useEffect, useRef, useState } from 'react';

import {
    Users,
    CalendarDays,
    Stethoscope,
    CreditCard,
    Package,
    UserCog,
    Bell,
    RefreshCw,
    ArrowRight,
    Activity
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import api from '../../../api/axios';

import '../styles/InicioDoctora.css';

const InicioDoctora = () => {

    const navigate = useNavigate();

    const [resumen, setResumen] = useState({
        pacientes: 0,
        citas: 0,
        tratamientos: 0,
        pagos: 0,
        inventario: 0,
        usuarios: 0,
        notificaciones: 0
    });

    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [error, setError] = useState('');

    // Identifica la solicitud más reciente para evitar
    // que respuestas anteriores sobrescriban datos nuevos.
    const solicitudActualRef = useRef(0);

    // Obtener una lista aunque la API devuelva un arreglo
    // directamente o dentro de una propiedad data.
    const obtenerLista = (respuesta) => {

        const datos = respuesta?.data;

        if (Array.isArray(datos)) {
            return datos;
        }

        if (Array.isArray(datos?.data)) {
            return datos.data;
        }

        if (Array.isArray(datos?.datos)) {
            return datos.datos;
        }

        if (Array.isArray(datos?.usuarios)) {
            return datos.usuarios;
        }

        if (Array.isArray(datos?.notificaciones)) {
            return datos.notificaciones;
        }

        return [];

    };

    // ======================================================
    // CONSULTAR LOS DATOS DE TODOS LOS MÓDULOS
    // ======================================================

    const cargarResumen = async (
        esActualizacion = false,
        signal = null
    ) => {

        const solicitudId = ++solicitudActualRef.current;

        if (esActualizacion) {
            setActualizando(true);
        } else {
            setCargando(true);
        }

        setError('');

        const peticiones = [
            {
                nombre: 'pacientes',
                ruta: '/doctora/pacientes'
            },
            {
                nombre: 'citas',
                ruta: '/doctora/citas'
            },
            {
                nombre: 'tratamientos',
                ruta: '/doctora/tratamientos'
            },
            {
                nombre: 'pagos',
                ruta: '/doctora/pagos'
            },
            {
                nombre: 'inventario',
                ruta: '/doctora/inventario'
            },
            {
                nombre: 'usuarios',
                ruta: '/doctora/usuarios'
            },
            {
                nombre: 'notificaciones',
                ruta: '/doctora/notificaciones'
            }
        ];

        try {

            const resultados = await Promise.allSettled(

                peticiones.map((peticion) =>
                    api.get(peticion.ruta, {
                        signal
                    })
                )

            );

            // Evitar actualizar información si la petición
            // fue cancelada o existe una solicitud más reciente.
            if (
                signal?.aborted ||
                solicitudId !== solicitudActualRef.current
            ) {
                return;
            }

            const actualizaciones = {};

            const errores = [];

            resultados.forEach((resultado, indice) => {

                const nombre = peticiones[indice].nombre;

                if (resultado.status === 'fulfilled') {

                    const lista = obtenerLista(resultado.value);

                    actualizaciones[nombre] = lista.length;

                } else {

                    console.error(
                        `Error al consultar ${nombre}:`,
                        resultado.reason?.response?.data ||
                        resultado.reason?.message
                    );

                    errores.push(nombre);

                }

            });

            // Comprobar nuevamente antes de actualizar los estados.
            if (
                signal?.aborted ||
                solicitudId !== solicitudActualRef.current
            ) {
                return;
            }

            // Actualizar solamente los módulos que respondieron bien.
            // Los módulos que fallaron conservan su último valor.
            setResumen((anterior) => ({
                ...anterior,
                ...actualizaciones
            }));

            if (errores.length > 0) {

                setError(
                    `No fue posible consultar: ${errores.join(', ')}. Se conservaron los últimos datos disponibles.`
                );

            } else {

                setError('');

            }

        } catch (error) {

            if (
                signal?.aborted ||
                solicitudId !== solicitudActualRef.current
            ) {
                return;
            }

            console.error(
                'Error al cargar el resumen general:',
                error.response?.data || error.message
            );

            setError(
                'No fue posible cargar el resumen general. Inténtalo nuevamente.'
            );

        } finally {

            // Solamente la solicitud más reciente puede modificar
            // los estados de carga y actualización.
            if (
                !signal?.aborted &&
                solicitudId === solicitudActualRef.current
            ) {

                setCargando(false);
                setActualizando(false);

            }

        }

    };

    // ======================================================
    // CARGAR INFORMACIÓN AL ENTRAR
    // ======================================================

    useEffect(() => {

        const controlador = new AbortController();

        cargarResumen(false, controlador.signal);

        return () => {

            controlador.abort();

        };

    }, []);

    // ======================================================
    // ACCESOS RÁPIDOS
    // ======================================================

    const accesos = [
        {
            titulo: 'Pacientes',
            descripcion: 'Consultar y administrar pacientes.',
            ruta: '/doctora/pacientes',
            icono: Users
        },
        {
            titulo: 'Citas',
            descripcion: 'Organizar y consultar las citas.',
            ruta: '/doctora/citas',
            icono: CalendarDays
        },
        {
            titulo: 'Tratamientos',
            descripcion: 'Consultar tratamientos clínicos.',
            ruta: '/doctora/tratamientos',
            icono: Stethoscope
        },
        {
            titulo: 'Pagos',
            descripcion: 'Consultar pagos y abonos.',
            ruta: '/doctora/pagos',
            icono: CreditCard
        },
        {
            titulo: 'Inventario',
            descripcion: 'Administrar productos y existencias.',
            ruta: '/doctora/inventario',
            icono: Package
        },
        {
            titulo: 'Usuarios',
            descripcion: 'Administrar usuarios del sistema.',
            ruta: '/doctora/usuarios',
            icono: UserCog
        },
        {
            titulo: 'Notificaciones',
            descripcion: 'Consultar las notificaciones.',
            ruta: '/doctora/notificaciones',
            icono: Bell
        }
    ];

    // ======================================================
    // TARJETAS DEL RESUMEN
    // ======================================================

    const tarjetas = [
        {
            titulo: 'Pacientes',
            descripcion: 'Pacientes registrados',
            cantidad: resumen.pacientes,
            icono: Users,
            ruta: '/doctora/pacientes',
            color: 'pacientes'
        },
        {
            titulo: 'Citas',
            descripcion: 'Citas registradas',
            cantidad: resumen.citas,
            icono: CalendarDays,
            ruta: '/doctora/citas',
            color: 'citas'
        },
        {
            titulo: 'Tratamientos',
            descripcion: 'Tratamientos registrados',
            cantidad: resumen.tratamientos,
            icono: Stethoscope,
            ruta: '/doctora/tratamientos',
            color: 'tratamientos'
        },
        {
            titulo: 'Pagos',
            descripcion: 'Pagos y abonos registrados',
            cantidad: resumen.pagos,
            icono: CreditCard,
            ruta: '/doctora/pagos',
            color: 'pagos'
        },
        {
            titulo: 'Inventario',
            descripcion: 'Productos registrados',
            cantidad: resumen.inventario,
            icono: Package,
            ruta: '/doctora/inventario',
            color: 'inventario'
        },
        {
            titulo: 'Usuarios',
            descripcion: 'Usuarios registrados',
            cantidad: resumen.usuarios,
            icono: UserCog,
            ruta: '/doctora/usuarios',
            color: 'usuarios'
        },
        {
            titulo: 'Notificaciones',
            descripcion: 'Notificaciones registradas',
            cantidad: resumen.notificaciones,
            icono: Bell,
            ruta: '/doctora/notificaciones',
            color: 'notificaciones'
        }
    ];

    // ======================================================
    // VISTA PRINCIPAL
    // ======================================================

    return (

        <div className="inicio-doctora">

            <main className="inicio-doctora-content">

                {/* ENCABEZADO */}

                <header className="inicio-doctora-header">

                    <div>

                        <span className="inicio-doctora-etiqueta">
                            PANEL PRINCIPAL
                        </span>

                        <h1>
                            Bienvenida, Doctora
                        </h1>

                        <p>
                            Consulta el resumen general y administra las actividades de Dental Romo.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="inicio-doctora-actualizar"
                        onClick={() => cargarResumen(true)}
                        disabled={cargando || actualizando}
                    >

                        <RefreshCw
                            size={17}
                            className={
                                actualizando
                                    ? 'inicio-doctora-girando'
                                    : ''
                            }
                        />

                        {actualizando
                            ? 'Actualizando...'
                            : 'Actualizar'}

                    </button>

                </header>

                {/* RESUMEN GENERAL */}

                <section className="inicio-doctora-seccion">

                    <div className="inicio-doctora-titulo-seccion">

                        <div>

                            <h2>
                                Resumen general
                            </h2>

                            <p>
                                Estado actual de los módulos de la clínica.
                            </p>

                        </div>

                        <Activity size={23} />

                    </div>

                    <div className="inicio-doctora-tarjetas">

                        {tarjetas.map((tarjeta) => {

                            const Icono = tarjeta.icono;

                            return (

                                <button
                                    type="button"
                                    className={`inicio-doctora-card ${tarjeta.color}`}
                                    key={tarjeta.titulo}
                                    onClick={() => navigate(tarjeta.ruta)}
                                >

                                    <div className="inicio-doctora-card-superior">

                                        <div className="inicio-doctora-card-icono">
                                            <Icono size={23} />
                                        </div>

                                        <ArrowRight size={18} />

                                    </div>

                                    <div className="inicio-doctora-card-info">

                                        <span>
                                            {tarjeta.titulo}
                                        </span>

                                        <strong>
                                            {cargando
                                                ? '—'
                                                : tarjeta.cantidad.toLocaleString('es-MX')}
                                        </strong>

                                        <small>
                                            {tarjeta.descripcion}
                                        </small>

                                    </div>

                                </button>

                            );

                        })}

                    </div>

                    {error && (

                        <div
                            className="inicio-doctora-aviso"
                            role="alert"
                        >
                            {error}
                        </div>

                    )}

                </section>

                {/* ACCESOS RÁPIDOS */}

                <section className="inicio-doctora-seccion">

                    <div className="inicio-doctora-titulo-seccion">

                        <div>

                            <h2>
                                Accesos rápidos
                            </h2>

                            <p>
                                Ingresa directamente a los módulos de Dental Romo.
                            </p>

                        </div>

                    </div>

                    <div className="inicio-doctora-accesos">

                        {accesos.map((acceso) => {

                            const Icono = acceso.icono;

                            return (

                                <button
                                    type="button"
                                    className="inicio-doctora-acceso"
                                    key={acceso.titulo}
                                    onClick={() => navigate(acceso.ruta)}
                                >

                                    <div className="inicio-doctora-acceso-icono">
                                        <Icono size={21} />
                                    </div>

                                    <div className="inicio-doctora-acceso-texto">

                                        <strong>
                                            {acceso.titulo}
                                        </strong>

                                        <span>
                                            {acceso.descripcion}
                                        </span>

                                    </div>

                                    <ArrowRight
                                        size={18}
                                        className="inicio-doctora-acceso-flecha"
                                    />

                                </button>

                            );

                        })}

                    </div>

                </section>

                {/* PIE DEL PANEL */}

                <footer className="inicio-doctora-footer">

                    <div>

                        <Activity size={19} />

                        <span>
                            Dental Romo · Sistema de gestión clínica
                        </span>

                    </div>

                    <span>
                        Panel administrativo de la doctora
                    </span>

                </footer>

            </main>

        </div>

    );

};

export default InicioDoctora;
