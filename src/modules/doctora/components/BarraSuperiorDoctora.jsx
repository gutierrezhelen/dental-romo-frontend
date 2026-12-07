
import {
    Bell,
    UserRound,
    LogOut,
    CalendarPlus,
} from 'lucide-react';

import {
    NavLink,
    useNavigate,
    useLocation,
} from 'react-router-dom';

import { useState, useEffect, useRef } from 'react';

import { useAuth } from '../../../context/AuthContext';

import api from '../../../api/axios';

import '../styles/BarraSuperiorDoctora.css';

const BarraSuperiorDoctora = () => {

    const navigate = useNavigate();
    const location = useLocation();

    const { user, logout } = useAuth();

    const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
    const [cerrandoSesion, setCerrandoSesion] = useState(false);

    const [notificaciones, setNotificaciones] = useState([]);

    // Tipos de notificaciones que aparecerán en la campanita.
    const TIPOS_NOTIFICACIONES_CITAS = [7, 2, 3, 4];

    // Referencias para controlar el sonido y las notificaciones recibidas.
    const audioContextRef = useRef(null);
    const idsNotificacionesRef = useRef(null);

    // Referencia para detectar clics fuera del panel.
    const notificacionesRef = useRef(null);

    // ======================================================
    // IDENTIFICAR EL ROL DEL USUARIO
    // ======================================================

    const rolUsuario = Number(user?.id_rol);

    const rutaPerfil = rolUsuario === 2
        ? '/secretaria/perfil'
        : '/doctora/perfil';

    // ======================================================
    // ACTIVAR SONIDO CON LA INTERACCIÓN DEL USUARIO
    // ======================================================

    const activarSonido = async () => {

        try {

            const AudioContextDisponible =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextDisponible) {
                return;
            }

            if (!audioContextRef.current) {

                audioContextRef.current =
                    new AudioContextDisponible();

            }

            if (audioContextRef.current.state === 'suspended') {

                await audioContextRef.current.resume();

            }

        } catch (error) {

            console.error(
                'No fue posible activar el sonido de notificaciones:',
                error
            );

        }

    };

    // ======================================================
    // REPRODUCIR SONIDO DE NUEVA NOTIFICACIÓN
    // ======================================================

    const reproducirSonido = () => {

        const contexto = audioContextRef.current;

        if (!contexto || contexto.state !== 'running') {
            return;
        }

        try {

            const ahora = contexto.currentTime;

            const tonos = [
                { frecuencia: 880, inicio: 0 },
                { frecuencia: 1174.66, inicio: 0.16 },
            ];

            tonos.forEach(({ frecuencia, inicio }) => {

                const oscilador = contexto.createOscillator();
                const volumen = contexto.createGain();

                oscilador.type = 'sine';

                oscilador.frequency.setValueAtTime(
                    frecuencia,
                    ahora + inicio
                );

                volumen.gain.setValueAtTime(
                    0,
                    ahora + inicio
                );

                volumen.gain.linearRampToValueAtTime(
                    0.12,
                    ahora + inicio + 0.025
                );

                volumen.gain.exponentialRampToValueAtTime(
                    0.001,
                    ahora + inicio + 0.35
                );

                oscilador.connect(volumen);
                volumen.connect(contexto.destination);

                oscilador.start(ahora + inicio);
                oscilador.stop(ahora + inicio + 0.36);

            });

        } catch (error) {

            console.error(
                'Error al reproducir el sonido:',
                error
            );

        }

    };

    // ======================================================
    // CONSULTAR NOTIFICACIONES
    // ======================================================

    useEffect(() => {

        if (!user || rolUsuario === 2) {

            setNotificaciones([]);
            idsNotificacionesRef.current = null;

            return;

        }

        let componenteActivo = true;

        const cargarNotificaciones = async () => {

            try {

                const respuesta = await api.get(
                    '/doctora/notificaciones'
                );

                if (!componenteActivo) return;

                if (respuesta.data.success) {

                    const registros = respuesta.data.data || [];

                    // Mostrar nuevas, confirmadas, canceladas y reprogramadas.
                    const notificacionesCitas = registros
                        .filter(notificacion =>
                            TIPOS_NOTIFICACIONES_CITAS.includes(
                                Number(notificacion.id_tipo_notificacion)
                            )
                        )
                        .sort((a, b) =>
                            Number(b.id_notificacion) -
                            Number(a.id_notificacion)
                        );

                    // Obtener los identificadores recibidos.
                    const nuevosIds = new Set(
                        notificacionesCitas.map(notificacion =>
                            Number(notificacion.id_notificacion)
                        )
                    );

                    // La primera consulta establece la referencia.
                    // Así no suenan las notificaciones antiguas.
                    if (idsNotificacionesRef.current === null) {

                        idsNotificacionesRef.current = nuevosIds;

                    } else {

                        // Detectar si llegaron notificaciones nuevas.
                        const llegoNotificacionNueva =
                            [...nuevosIds].some(id =>
                                !idsNotificacionesRef.current.has(id)
                            );

                        if (llegoNotificacionNueva) {

                            reproducirSonido();

                        }

                        // Actualizar los identificadores conocidos.
                        idsNotificacionesRef.current = nuevosIds;

                    }

                    setNotificaciones(notificacionesCitas);

                }

            } catch (error) {

                console.error(
                    'Error al consultar las notificaciones:',
                    error
                );

            }

        };

        // Primera consulta.
        cargarNotificaciones();

        // Actualización automática cada 15 segundos.
        const intervalo = setInterval(
            cargarNotificaciones,
            15000
        );

        return () => {

            componenteActivo = false;

            clearInterval(intervalo);

        };

    }, [user, rolUsuario]);

    // ======================================================
    // CERRAR NOTIFICACIONES AL HACER CLIC FUERA DEL PANEL
    // ======================================================

    useEffect(() => {

        const manejarClicFuera = (evento) => {

            if (
                notificacionesRef.current &&
                !notificacionesRef.current.contains(evento.target)
            ) {

                setMostrarNotificaciones(false);

            }

        };

        document.addEventListener(
            'mousedown',
            manejarClicFuera
        );

        document.addEventListener(
            'touchstart',
            manejarClicFuera
        );

        return () => {

            document.removeEventListener(
                'mousedown',
                manejarClicFuera
            );

            document.removeEventListener(
                'touchstart',
                manejarClicFuera
            );

        };

    }, []);

    // ======================================================
    // CONTADOR DE NOTIFICACIONES SIN LEER
    // ======================================================

    const notificacionesNoLeidas = notificaciones.filter(
        notificacion => !notificacion.leida
    ).length;

    // ======================================================
    // FORMATEAR FECHA
    // ======================================================

    const formatearFecha = (fecha) => {

        if (!fecha) return 'No disponible';

        const fechaTexto = String(fecha).split('T')[0];

        const partes = fechaTexto.split('-');

        if (partes.length !== 3) {
            return fechaTexto;
        }

        return `${partes[2]}/${partes[1]}/${partes[0]}`;

    };

    // ======================================================
    // FORMATEAR HORA
    // ======================================================

    const formatearHora = (hora) => {

        if (!hora) return 'No disponible';

        return String(hora).slice(0, 5);

    };

    // ======================================================
    // MARCAR NOTIFICACIÓN COMO LEÍDA
    // ======================================================

    const marcarComoLeida = async (notificacion) => {

        if (notificacion.leida) {
            return true;
        }

        try {

            await api.patch(
                `/doctora/notificaciones/${notificacion.id_notificacion}/leida`
            );

            setNotificaciones(anterior =>
                anterior.map(item =>
                    Number(item.id_notificacion) ===
                    Number(notificacion.id_notificacion)
                        ? { ...item, leida: true }
                        : item
                )
            );

            return true;

        } catch (error) {

            console.error(
                'Error al marcar la notificación como leída:',
                error
            );

            window.alert(
                'No fue posible marcar la notificación como leída.'
            );

            return false;

        }

    };

    // ======================================================
    // ABRIR NOTIFICACIÓN
    // ======================================================

    const abrirNotificacion = async (notificacion) => {

        const marcada = await marcarComoLeida(notificacion);

        if (!marcada) return;

        setMostrarNotificaciones(false);

        navigate('/doctora/citas');

    };

    // ======================================================
    // OBTENER CATEGORÍA DE LA PANTALLA
    // ======================================================

    const obtenerCategoria = () => {

        if (
            location.pathname.includes('/citas') ||
            location.pathname.includes('/pacientes') ||
            location.pathname.includes('/tratamientos')
        ) {
            return 'Gestión clínica';
        }

        if (
            location.pathname.includes('/pagos') ||
            location.pathname.includes('/inventario')
        ) {
            return 'Gestión administrativa';
        }

        if (
            location.pathname.includes('/usuarios') ||
            location.pathname.includes('/notificaciones')
        ) {
            return 'Administración';
        }

        return 'Cuenta';

    };

    // ======================================================
    // CERRAR SESIÓN
    // ======================================================

    const confirmarCierreSesion = async () => {

        if (cerrandoSesion) return;

        setCerrandoSesion(true);

        try {

            await logout();

            setMostrarConfirmacion(false);

            navigate('/', { replace: true });

        } catch (error) {

            console.error('Error al cerrar sesión:', error);

            window.alert(
                'No se pudo completar el cierre de sesión. Inténtalo nuevamente.'
            );

        } finally {

            setCerrandoSesion(false);

        }

    };

    // ======================================================
    // VISTA PRINCIPAL
    // ======================================================

    return (

        <header className="barra-superior-doctora">

            <button
                type="button"
                className="barra-superior-seccion"
                onClick={() => window.location.reload()}
            >
                {obtenerCategoria()}
            </button>

            <div className="acciones-usuario">

                {/* NOTIFICACIONES */}

                <div
                    className="notificaciones-superiores"
                    ref={notificacionesRef}
                >

                    <button
                        type="button"
                        className="boton-notificaciones"
                        onClick={() => {

                            activarSonido();

                            setMostrarNotificaciones(
                                anterior => !anterior
                            );

                        }}
                        aria-label={
                            `Notificaciones: ${notificacionesNoLeidas} sin leer`
                        }
                        aria-expanded={mostrarNotificaciones}
                    >

                        <Bell size={24} />

                        {notificacionesNoLeidas > 0 && (

                            <span className="notificacion-contador">

                                {notificacionesNoLeidas > 99
                                    ? '99+'
                                    : notificacionesNoLeidas}

                            </span>

                        )}

                    </button>

                    {/* PANEL DE NOTIFICACIONES */}

                    {mostrarNotificaciones && (

                        <div className="panel-notificaciones">

                            <div className="panel-notificaciones-encabezado">

                                <h3>Notificaciones</h3>

                                <span className="notificaciones-subtitulo">
                                    Actividad y cambios en las citas
                                </span>

                            </div>

                            <div className="panel-notificaciones-lista">

                                {notificaciones.length === 0 ? (

                                    <div className="panel-notificaciones-contenido">

                                        <Bell
                                            size={30}
                                            className="icono-notificaciones-vacio"
                                        />

                                        <p>
                                            No tienes notificaciones de citas.
                                        </p>

                                    </div>

                                ) : (

                                    notificaciones.slice(0, 5).map(
                                        notificacion => (

                                            <button
                                                type="button"
                                                key={notificacion.id_notificacion}
                                                className={`notificacion-item ${
                                                    notificacion.leida
                                                        ? 'notificacion-leida'
                                                        : 'notificacion-nueva'
                                                }`}
                                                onClick={() =>
                                                    abrirNotificacion(notificacion)
                                                }
                                            >

                                                <div className="notificacion-icono">

                                                    <CalendarPlus size={21} />

                                                </div>

                                                <div className="notificacion-detalle">

                                                    <div className="notificacion-titulo">

                                                        <strong>
                                                            {notificacion.titulo}
                                                        </strong>

                                                        {!notificacion.leida && (

                                                            <span
                                                                className="notificacion-punto"
                                                                aria-label="Sin leer"
                                                            />

                                                        )}

                                                    </div>

                                                    <p>
                                                        {[
                                                            notificacion.nombre_paciente,
                                                            notificacion.apellidos_paciente
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' ') ||
                                                            'Paciente no disponible'}
                                                    </p>

                                                    <span>
                                                        Fecha:{' '}
                                                        {formatearFecha(
                                                            notificacion.fecha_cita
                                                        )}
                                                    </span>

                                                    <span>
                                                        Hora:{' '}
                                                        {formatearHora(
                                                            notificacion.hora_cita
                                                        )}
                                                    </span>

                                                </div>

                                            </button>

                                        )
                                    )

                                )}

                            </div>

                        </div>

                    )}

                </div>

                {/* MI PERFIL */}

                <NavLink
                    to={rutaPerfil}
                    className="boton-accion"
                    title="Mi perfil"
                    aria-label="Mi perfil"
                >

                    <UserRound size={20} />

                </NavLink>

                {/* CERRAR SESIÓN */}

                <button
                    type="button"
                    className="boton-accion"
                    title="Cerrar sesión"
                    aria-label="Cerrar sesión"
                    onClick={() => setMostrarConfirmacion(true)}
                >

                    <LogOut size={20} />

                </button>

            </div>

            {/* CONFIRMACIÓN DE CIERRE DE SESIÓN */}

            {mostrarConfirmacion && (

                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px',
                        zIndex: 9999,
                    }}
                >

                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="titulo-cerrar-sesion"
                        aria-describedby="mensaje-cerrar-sesion"
                        style={{
                            background: '#fff',
                            borderRadius: '16px',
                            padding: '28px',
                            width: '100%',
                            maxWidth: '400px',
                            textAlign: 'center',
                            boxShadow: '0 15px 40px rgba(0,0,0,0.2)',
                        }}
                    >

                        <LogOut
                            size={38}
                            color="#24449a"
                            style={{ margin: '0 auto 14px' }}
                        />

                        <h2
                            id="titulo-cerrar-sesion"
                            style={{
                                fontSize: '22px',
                                fontWeight: 700,
                                marginBottom: '10px',
                                color: '#263238',
                            }}
                        >
                            ¿Estás segura?
                        </h2>

                        <p
                            id="mensaje-cerrar-sesion"
                            style={{
                                color: '#64748b',
                                marginBottom: '24px',
                            }}
                        >
                            ¿Quieres cerrar tu sesión de Dental Romo?
                        </p>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'center',
                                gap: '12px',
                                flexWrap: 'wrap',
                            }}
                        >

                            <button
                                type="button"
                                disabled={cerrandoSesion}
                                onClick={() =>
                                    setMostrarConfirmacion(false)
                                }
                                style={{
                                    padding: '11px 20px',
                                    borderRadius: '9px',
                                    border: '1px solid #cbd5e1',
                                    background: '#fff',
                                    color: '#334155',
                                    cursor: 'pointer',
                                }}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                disabled={cerrandoSesion}
                                onClick={confirmarCierreSesion}
                                style={{
                                    padding: '11px 20px',
                                    borderRadius: '9px',
                                    border: 'none',
                                    background: '#24449a',
                                    color: '#fff',
                                    cursor: 'pointer',
                                    opacity: cerrandoSesion ? 0.7 : 1,
                                }}
                            >
                                {cerrandoSesion
                                    ? 'Cerrando sesión...'
                                    : 'Sí, cerrar sesión'
                                }
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </header>

    );

};

export default BarraSuperiorDoctora;
