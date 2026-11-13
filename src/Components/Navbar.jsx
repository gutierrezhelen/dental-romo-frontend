
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, LogOut, Menu, X } from 'lucide-react';

export default function Navbar() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [cerrandoSesion, setCerrandoSesion] = useState(false);

    const handleLogout = async () => {
        if (cerrandoSesion) return;

        // Mostrar confirmación ANTES de cerrar la sesión.
        const confirmar = window.confirm(
            '¿Estás seguro(a) de que quieres cerrar tu sesión de Dental Romo?'
        );

        if (!confirmar) return;

        setOpen(false);
        setCerrandoSesion(true);

        try {
            await logout();
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
        } finally {
            // Garantizar la limpieza de la sesión local.
            localStorage.removeItem('token');
            localStorage.removeItem('user');

            navigate('/', { replace: true });
            setCerrandoSesion(false);
        }
    };

    return (
        <nav className="bg-azul-marino text-white shadow-md border-b-2 border-rosa-caverna">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <span className="font-bold text-xl tracking-wide text-beige">
                        Dental Romo
                    </span>

                    {/* Menú de escritorio */}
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
                            <span>{cerrandoSesion ? 'Cerrando...' : 'Salir'}</span>
                        </button>
                    </div>

                    {/* Botón móvil */}
                    <div className="md:hidden">
                        <button
                            type="button"
                            onClick={() => setOpen(!open)}
                            className="p-2 text-beige"
                            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
                        >
                            {open
                                ? <X className="w-6 h-6" />
                                : <Menu className="w-6 h-6" />
                            }
                        </button>
                    </div>
                </div>
            </div>

            {/* Menú desplegable móvil */}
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
                        {cerrandoSesion ? 'Cerrando sesión...' : 'Cerrar Sesión'}
                    </button>
                </div>
            )}
        </nav>
    );
}
