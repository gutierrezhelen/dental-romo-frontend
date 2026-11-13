
import {
    House,
    CalendarDays,
    Users,
    Stethoscope,
    CreditCard,
    Package,
    UserCog,
    Bell
} from 'lucide-react';

import '../styles/SidebarDoctora.css';

import { NavLink } from 'react-router-dom';

import { useAuth } from '../../../context/AuthContext';

const SidebarDoctora = () => {

    const { user } = useAuth();

    const rol = Number(user?.id_rol);

    // Identificar si el usuario es Secretaría.
    const esSecretaria = rol === 2;

    // Mantener las rutas correspondientes a cada rol.
    const rutaBase = esSecretaria
        ? '/secretaria'
        : '/doctora';

    return (

        <aside className="sidebar-doctora">

            {/* ======================================
                LOGO DE LA CLÍNICA
            ====================================== */}

            <NavLink
                to={rutaBase}
                className="sidebar-logo"
            >

                <p>Clínica Dental</p>

                <h2>ROMO</h2>

            </NavLink>


            {/* ======================================
                MENÚ PRINCIPAL
            ====================================== */}

            <nav className="sidebar-menu">


                {/* ==================================
                    INICIO
                ================================== */}

                <div className="menu-section">

                    <NavLink
                        to={rutaBase}
                        end
                        className={({ isActive }) =>
                            isActive
                                ? 'menu-item active'
                                : 'menu-item'
                        }
                    >

                        <House size={20} />

                        <span>Inicio</span>

                    </NavLink>

                </div>


                {/* ==================================
                    GESTIÓN CLÍNICA
                ================================== */}

                <div className="menu-section">

                    <p className="menu-section-title">
                        Gestión clínica
                    </p>


                    {/* PACIENTES */}

                    <NavLink
                        to={`${rutaBase}/pacientes`}
                        className={({ isActive }) =>
                            isActive
                                ? 'menu-item active'
                                : 'menu-item'
                        }
                    >

                        <Users size={20} />

                        <span>Pacientes</span>

                    </NavLink>


                    {/* CITAS */}

                    <NavLink
                        to={`${rutaBase}/citas`}
                        className={({ isActive }) =>
                            isActive
                                ? 'menu-item active'
                                : 'menu-item'
                        }
                    >

                        <CalendarDays size={20} />

                        <span>Citas</span>

                    </NavLink>


                    {/* TRATAMIENTOS */}

                    <NavLink
                        to={`${rutaBase}/tratamientos`}
                        className={({ isActive }) =>
                            isActive
                                ? 'menu-item active'
                                : 'menu-item'
                        }
                    >

                        <Stethoscope size={20} />

                        <span>Tratamientos</span>

                    </NavLink>

                </div>


                {/* ==================================
                    GESTIÓN ADMINISTRATIVA
                ================================== */}

                <div className="menu-section">

                    <p className="menu-section-title">
                        Gestión administrativa
                    </p>


                    {/* PAGOS: SOLAMENTE DOCTORA */}

                    {!esSecretaria && (

                        <NavLink
                            to="/doctora/pagos"
                            className={({ isActive }) =>
                                isActive
                                    ? 'menu-item active'
                                    : 'menu-item'
                            }
                        >

                            <CreditCard size={20} />

                            <span>Pagos</span>

                        </NavLink>

                    )}


                    {/* INVENTARIO */}

                    <NavLink
                        to={`${rutaBase}/inventario`}
                        className={({ isActive }) =>
                            isActive
                                ? 'menu-item active'
                                : 'menu-item'
                        }
                    >

                        <Package size={20} />

                        <span>Inventario</span>

                    </NavLink>

                </div>


                {/* ==================================
                    ADMINISTRACIÓN
                    SOLAMENTE PARA DOCTORA
                ================================== */}

                {!esSecretaria && (

                    <div className="menu-section">

                        <p className="menu-section-title">
                            Administración
                        </p>


                        {/* USUARIOS */}

                        <NavLink
                            to="/doctora/usuarios"
                            className={({ isActive }) =>
                                isActive
                                    ? 'menu-item active'
                                    : 'menu-item'
                            }
                        >

                            <UserCog size={20} />

                            <span>Usuarios</span>

                        </NavLink>


                        {/* NOTIFICACIONES */}

                        <NavLink
                            to="/doctora/notificaciones"
                            className={({ isActive }) =>
                                isActive
                                    ? 'menu-item active'
                                    : 'menu-item'
                            }
                        >

                            <Bell size={20} />

                            <span>Notificaciones</span>

                        </NavLink>

                    </div>

                )}

            </nav>

        </aside>

    );

};

export default SidebarDoctora;
