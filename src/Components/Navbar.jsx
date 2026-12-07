
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import {
    Calendar,
    Clock,
    LogOut,
    Menu,
    X
} from 'lucide-react';

// Reutilizar la alerta de Dental Romo.
import AlertaDentalRomo from '../modules/doctora/components/AlertaDentalRomo';

export default function Navbar() {

    const { logout } = useAuth();
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const [cerrandoSesion, setCerrandoSesion] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
    const [mostrarError, setMostrarError] = useState(false);

    // ======================================================
    // ABRIR CONFIRMACIÓN DE CIERRE DE SESIÓN
    // ======================================================

    const handleLogout = () => {

        if (cerrandoSesion) return;

        setOpen(false);
        setMostrarError(false);
        setMostrarConfirmacion(true);

    };

    // ======================================================
    // CONFIRMAR CIERRE DE SESIÓN
    // ======================================================

    const confirmarCierreSesion = async () => {

        if (cerrandoSesion) return;

        setCerrandoSesion(true);

        try {

            await logout();

            setMostrarConfirmacion(false);

            navigate('/', { replace: true });

        } catch (error) {

            console.error(
                'Error al cerrar sesión:',
                error
            );

            setMostrarConfirmacion(false);
            setMostrarError(true);

        } finally {

            setCerrandoSesion(false);

        }

    };

    // ======================================================
    // CANCELAR CIERRE DE SESIÓN
    // ======================================================

    const cancelarCierreSesion = () => {

        if (cerrandoSesion) return;

        setMostrarConfirmacion(false);

    };

    // ======================================================
    // VISTA PRINCIPAL
    // ======================================================

    return (

        <>

            <nav className="bg-azul-marino text-white shadow-md border-b-2 border-rosa-caverna">

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    <div className="flex items-center justify-between h-16">

                        <span className="font-bold text-xl tracking-wide text-beige">
                            Dental Romo
                        </span>

                        {/* MENÚ DE ESCRITORIO */}

                        <div className="hidden md:flex items-center space-x-6 text-sm font-medium">

                            <Link
                                to="/cliente"
                                className="flex items-center space-x-1 hover:text-rosa-claro transition"
                            >
                                <Calendar className="w-4 h-4" />
                                <span>Panel</span>
                            </Link>

                            <Link
                                to="/cliente/agendar"
                                className="flex items-center space-x-1 hover:text-rosa-claro transition"
                            >
                                <Calendar className="w-4 h-4" />
                                <span>Agendar Cita</span>
                            </Link>

                            <Link
                                to="/cliente/historial"
                                className="flex items-center space-x-1 hover:text-rosa-claro transition"
                            >
                                <Clock className="w-4 h-4" />
                                <span>Consultas Pasadas</span>
                            </Link>

                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={cerrandoSesion}
                                className="flex items-center space-x-1 bg-rosa-caverna hover:bg-rosa-claro text-gris-oscuro font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                            >

                                <LogOut className="w-4 h-4" />

                                <span>
                                    Cerrar sesión
                                </span>

                            </button>

                        </div>

                        {/* BOTÓN MENÚ MÓVIL */}

                        <div className="md:hidden">

                            <button
                                type="button"
                                onClick={() => setOpen(!open)}
                                className="p-2 text-beige"
                                aria-label={
                                    open
                                        ? 'Cerrar menú'
                                        : 'Abrir menú'
                                }
                            >

                                {open
                                    ? <X className="w-6 h-6" />
                                    : <Menu className="w-6 h-6" />
                                }

                            </button>

                        </div>

                    </div>

                </div>

                {/* MENÚ DESPLEGABLE MÓVIL */}

                {open && (

                    <div className="md:hidden bg-azul-marino px-4 pt-2 pb-4 space-y-2 border-t border-rosa-caverna">

                        <Link
                            to="/cliente"
                            className="block py-2 text-beige hover:text-rosa-claro"
                            onClick={() => setOpen(false)}
                        >
                            Panel Principal
                        </Link>

                        <Link
                            to="/cliente/agendar"
                            className="block py-2 text-beige hover:text-rosa-claro"
                            onClick={() => setOpen(false)}
                        >
                            Agendar Cita
                        </Link>

                        <Link
                            to="/cliente/historial"
                            className="block py-2 text-beige hover:text-rosa-claro"
                            onClick={() => setOpen(false)}
                        >
                            Consultas Pasadas
                        </Link>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={cerrandoSesion}
                            className="w-full text-left py-2 text-rosa-claro font-semibold flex items-center gap-2 disabled:opacity-50"
                        >

                            <LogOut className="w-4 h-4" />

                            Cerrar sesión

                        </button>

                    </div>

                )}

            </nav>

            {/* ==================================================
                ALERTA DE CONFIRMACIÓN
            ================================================== */}

            {mostrarConfirmacion && (

                <AlertaDentalRomo
                    tipo="logout"
                    titulo="¿Estás segura?"
                    mensaje="¿Quieres cerrar tu sesión de Dental Romo?"
                    confirmar={true}
                    textoCancelar="Cancelar"
                    textoConfirmar="Sí, cerrar sesión"
                    alCancelar={cancelarCierreSesion}
                    alConfirmar={confirmarCierreSesion}
                    procesando={cerrandoSesion}
                />

            )}

            {/* ==================================================
                ALERTA DE ERROR
            ================================================== */}

            {mostrarError && (

                <AlertaDentalRomo
                    tipo="error"
                    titulo="Error al cerrar sesión"
                    mensaje="Ocurrió un problema al intentar cerrar tu sesión. Inténtalo nuevamente."
                    confirmar={false}
                    textoConfirmar="Aceptar"
                    alConfirmar={() => setMostrarError(false)}
                />

            )}

        </>

    );

}
