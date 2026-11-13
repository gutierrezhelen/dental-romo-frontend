
import {
    Bell,
    UserRound,
    LogOut,
} from 'lucide-react';

import {
    NavLink,
    useNavigate,
    useLocation,
} from 'react-router-dom';

import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';

import '../styles/BarraSuperiorDoctora.css';

const BarraSuperiorDoctora = () => {

    const navigate = useNavigate();
    const location = useLocation();

    // Se obtiene el usuario que inició sesión y la función de logout.
    const { user, logout } = useAuth();

    const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
    const [cerrandoSesion, setCerrandoSesion] = useState(false);

    // ======================================================
    // IDENTIFICAR EL ROL DEL USUARIO
    // ======================================================

    const rolUsuario = Number(user?.id_rol);

    // Se establece la dirección del perfil según el rol.
    const rutaPerfil = rolUsuario === 2
        ? '/secretaria/perfil'
        : '/doctora/perfil';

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

                {/* ================================== */}
                {/* NOTIFICACIONES */}
                {/* ================================== */}

                <div className="notificaciones-superiores">

                    <button
                        type="button"
                        className="boton-notificaciones"
                        onClick={() =>
                            setMostrarNotificaciones(!mostrarNotificaciones)
                        }
                        aria-label="Notificaciones"
                    >
                        <Bell size={24} />
                    </button>

                    {mostrarNotificaciones && (

                        <div className="panel-notificaciones">

                            <div className="panel-notificaciones-encabezado">
                                <h3>Notificaciones</h3>
                            </div>

                            <div className="panel-notificaciones-contenido">

                                <Bell
                                    size={30}
                                    className="icono-notificaciones-vacio"
                                />

                                <p>
                                    No tienes notificaciones pendientes.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="boton-ver-notificaciones"
                                onClick={() => {

                                    setMostrarNotificaciones(false);

                                    navigate('/doctora/notificaciones');

                                }}
                            >
                                Ver todas las notificaciones
                            </button>

                        </div>

                    )}

                </div>

                {/* ================================== */}
                {/* MI PERFIL */}
                {/* ================================== */}

                <NavLink
                    to={rutaPerfil}
                    className="boton-accion"
                    title="Mi perfil"
                    aria-label="Mi perfil"
                >
                    <UserRound size={20} />
                </NavLink>

                {/* ================================== */}
                {/* CERRAR SESIÓN */}
                {/* ================================== */}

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

            {/* ================================== */}
            {/* CONFIRMACIÓN DE CIERRE DE SESIÓN */}
            {/* ================================== */}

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
