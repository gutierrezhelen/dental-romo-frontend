import { useCallback, useEffect, useState } from 'react';

import {
    Users,
    CalendarDays,
    Stethoscope,
    Package,
    ArrowRight,
    RefreshCw,
    ClipboardList
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import api from '../../../api/axios';

import '../styles/InicioSecretaria.css';

const InicioSecretaria = () => {

    const navigate = useNavigate();

    const [resumen, setResumen] = useState({
        pacientes: 0,
        citas: 0,
        tratamientos: 0,
        productos: 0
    });

    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [error, setError] = useState('');

    /*
    |--------------------------------------------------------------------------
    | OBTENER LISTAS DE LAS RESPUESTAS DEL BACKEND
    |--------------------------------------------------------------------------
    */

    const obtenerLista = (respuesta, posiblesClaves = []) => {

        const datos = respuesta?.data;

        if (Array.isArray(datos)) {
            return datos;
        }

        if (Array.isArray(datos?.data)) {
            return datos.data;
        }

        for (const clave of posiblesClaves) {

            if (Array.isArray(datos?.[clave])) {
                return datos[clave];
            }

            if (Array.isArray(datos?.data?.[clave])) {
                return datos.data[clave];
            }
        }

        return [];
    };

    /*
    |--------------------------------------------------------------------------
    | CARGAR RESUMEN DE SECRETARÍA
    |--------------------------------------------------------------------------
    */

    const cargarResumen = useCallback(async (esActualizacion = false) => {

        if (esActualizacion) {
            setActualizando(true);
        } else {
            setCargando(true);
        }

        setError('');

        try {

            const [
                respuestaPacientes,
                respuestaCitas,
                respuestaTratamientos,
                respuestaInventario
            ] = await Promise.all([

                api.get('/doctora/pacientes'),

                api.get('/doctora/citas'),

                api.get('/doctora/tratamientos'),

                api.get('/doctora/inventario')

            ]);

            const pacientes = obtenerLista(
                respuestaPacientes,
                ['pacientes']
            );

            const citas = obtenerLista(
                respuestaCitas,
                ['citas']
            );

            const tratamientos = obtenerLista(
                respuestaTratamientos,
                ['tratamientos']
            );

            const productos = obtenerLista(
                respuestaInventario,
                ['productos', 'inventario']
            );

            setResumen({
                pacientes: pacientes.length,
                citas: citas.length,
                tratamientos: tratamientos.length,
                productos: productos.length
            });

        } catch (err) {

            console.error(
                'Error al cargar el resumen de Secretaría:',
                err
            );

            setError(
                err.response?.data?.message ||
                'No fue posible cargar el resumen. Verifica tu conexión e inténtalo nuevamente.'
            );

        } finally {

            setCargando(false);
            setActualizando(false);

        }

    }, []);

    useEffect(() => {
        cargarResumen();
    }, [cargarResumen]);

    /*
    |--------------------------------------------------------------------------
    | TARJETAS DEL RESUMEN
    |--------------------------------------------------------------------------
    */

    const tarjetas = [

        {
            titulo: 'Pacientes registrados',
            cantidad: resumen.pacientes,
            descripcion: 'Pacientes disponibles en el sistema',
            icono: Users,
            ruta: '/secretaria/pacientes',
            clase: 'inicio-secretaria-pacientes'
        },

        {
            titulo: 'Citas registradas',
            cantidad: resumen.citas,
            descripcion: 'Citas disponibles para su gestión',
            icono: CalendarDays,
            ruta: '/secretaria/citas',
            clase: 'inicio-secretaria-citas'
        },

        {
            titulo: 'Tratamientos',
            cantidad: resumen.tratamientos,
            descripcion: 'Tratamientos registrados',
            icono: Stethoscope,
            ruta: '/secretaria/tratamientos',
            clase: 'inicio-secretaria-tratamientos'
        },

        {
            titulo: 'Productos registrados',
            cantidad: resumen.productos,
            descripcion: 'Productos disponibles en el catálogo',
            icono: Package,
            ruta: '/secretaria/inventario',
            clase: 'inicio-secretaria-inventario'
        }

    ];

    /*
    |--------------------------------------------------------------------------
    | ACCESOS RÁPIDOS
    |--------------------------------------------------------------------------
    */

    const accesos = [

        {
            titulo: 'Administrar pacientes',
            descripcion: 'Registrar, consultar y actualizar pacientes.',
            icono: Users,
            ruta: '/secretaria/pacientes'
        },

        {
            titulo: 'Gestionar citas',
            descripcion: 'Consultar y administrar las citas.',
            icono: CalendarDays,
            ruta: '/secretaria/citas'
        },

        {
            titulo: 'Consultar tratamientos',
            descripcion: 'Revisar y gestionar tratamientos.',
            icono: Stethoscope,
            ruta: '/secretaria/tratamientos'
        },

        {
            titulo: 'Registrar productos',
            descripcion: 'Agregar productos al inventario.',
            icono: Package,
            ruta: '/secretaria/inventario'
        }

    ];

    /*
    |--------------------------------------------------------------------------
    | VISTA PRINCIPAL
    |--------------------------------------------------------------------------
    */

    return (

        <div className="inicio-secretaria">

            <main className="inicio-secretaria-contenido">

                {/* ENCABEZADO */}

                <header className="inicio-secretaria-header">

                    <div>

                        <span className="inicio-secretaria-etiqueta">
                            PANEL DE SECRETARÍA
                        </span>

                        <h1>Inicio</h1>

                        <p>
                            Bienvenida a Dental Romo. Desde aquí puedes
                            consultar un resumen de tus módulos de trabajo.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="inicio-secretaria-actualizar"
                        onClick={() => cargarResumen(true)}
                        disabled={cargando || actualizando}
                    >

                        <RefreshCw
                            size={17}
                            className={
                                actualizando
                                    ? 'inicio-secretaria-girando'
                                    : ''
                            }
                        />

                        <span>
                            {actualizando ? 'Actualizando...' : 'Actualizar'}
                        </span>

                    </button>

                </header>

                {/* MENSAJE DE ERROR */}

                {error && (

                    <div className="inicio-secretaria-error">

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => cargarResumen(true)}
                        >
                            Intentar nuevamente
                        </button>

                    </div>

                )}

                {/* RESUMEN GENERAL */}

                <section className="inicio-secretaria-seccion">

                    <div className="inicio-secretaria-titulo-seccion">

                        <div>
                            <h2>Resumen general</h2>

                            <p>
                                Información de los módulos disponibles para Secretaría.
                            </p>
                        </div>

                    </div>

                    <div className="inicio-secretaria-grid">

                        {tarjetas.map((tarjeta) => {

                            const Icono = tarjeta.icono;

                            return (

                                <article
                                    className={`inicio-secretaria-card ${tarjeta.clase}`}
                                    key={tarjeta.titulo}
                                >

                                    <div className="inicio-secretaria-card-superior">

                                        <div className="inicio-secretaria-icono">
                                            <Icono size={25} />
                                        </div>

                                        <span className="inicio-secretaria-card-indicador">
                                            {cargando ? '...' : 'Total'}
                                        </span>

                                    </div>

                                    <h3>{tarjeta.titulo}</h3>

                                    <strong className="inicio-secretaria-cantidad">
                                        {cargando ? '—' : tarjeta.cantidad}
                                    </strong>

                                    <p>{tarjeta.descripcion}</p>

                                    <button
                                        type="button"
                                        className="inicio-secretaria-ver"
                                        onClick={() => navigate(tarjeta.ruta)}
                                    >
                                        Ir al módulo
                                        <ArrowRight size={16} />
                                    </button>

                                </article>

                            );

                        })}

                    </div>

                </section>

                {/* ACCESOS RÁPIDOS */}

                <section className="inicio-secretaria-seccion">

                    <div className="inicio-secretaria-titulo-seccion">

                        <div>

                            <h2>Accesos rápidos</h2>

                            <p>
                                Ingresa directamente a las funciones de Secretaría.
                            </p>

                        </div>

                    </div>

                    <div className="inicio-secretaria-accesos">

                        {accesos.map((acceso) => {

                            const Icono = acceso.icono;

                            return (

                                <button
                                    type="button"
                                    className="inicio-secretaria-acceso"
                                    key={acceso.titulo}
                                    onClick={() => navigate(acceso.ruta)}
                                >

                                    <div className="inicio-secretaria-acceso-icono">
                                        <Icono size={23} />
                                    </div>

                                    <div className="inicio-secretaria-acceso-texto">

                                        <h3>{acceso.titulo}</h3>

                                        <p>{acceso.descripcion}</p>

                                    </div>

                                    <ArrowRight
                                        size={19}
                                        className="inicio-secretaria-acceso-flecha"
                                    />

                                </button>

                            );

                        })}

                    </div>

                </section>

                {/* INFORMACIÓN DEL PANEL */}

                <section className="inicio-secretaria-informacion">

                    <div className="inicio-secretaria-informacion-icono">
                        <ClipboardList size={25} />
                    </div>

                    <div>

                        <h3>Panel de trabajo de Secretaría</h3>

                        <p>
                            Desde este espacio puedes gestionar pacientes,
                            citas, tratamientos y el registro de productos.
                            Las funciones clínicas restringidas y el control
                            de existencias permanecen fuera de este panel.
                        </p>

                    </div>

                </section>

            </main>

        </div>

    );

};

export default InicioSecretaria;
