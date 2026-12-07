import {
    House,
    CalendarDays,
    Users,
    Stethoscope,
    Package,
} from 'lucide-react';

/* Se reutilizan los estilos existentes del menú lateral para conservar el diseño. */
import '../../doctora/styles/SidebarDoctora.css';

import { NavLink } from 'react-router-dom';

const SidebarSecretaria = ({ menuAbierto, cerrarMenu }) => {
    const rutaBase = '/secretaria';

    const claseMenu = ({ isActive }) =>
        isActive ? 'menu-item active' : 'menu-item';

    return (
        <aside className={`sidebar-doctora ${menuAbierto ? 'abierto' : ''}`}>
            <NavLink
                to={rutaBase}
                end
                className="sidebar-logo"
                onClick={cerrarMenu}
                aria-label="Ir al inicio de Dental Romo"
            >
                <img
                    src="/images/dental-romo-logo.png"
                    alt="Centro Odontológico Dental Romo"
                    className="sidebar-logo-imagen"
                />
            </NavLink>

            <nav
                className="sidebar-menu"
                onClick={(e) => {
                    if (e.target.closest('a')) cerrarMenu?.();
                }}
            >
                <div className="menu-section">
                    <NavLink to={rutaBase} end className={claseMenu}>
                        <House size={20} />
                        <span>Inicio</span>
                    </NavLink>
                </div>

                <div className="menu-section">
                    <p className="menu-section-title">Gestión clínica</p>

                    <NavLink to={`${rutaBase}/pacientes`} className={claseMenu}>
                        <Users size={20} />
                        <span>Pacientes</span>
                    </NavLink>

                    <NavLink to={`${rutaBase}/citas`} className={claseMenu}>
                        <CalendarDays size={20} />
                        <span>Citas</span>
                    </NavLink>

                    <NavLink to={`${rutaBase}/tratamientos`} className={claseMenu}>
                        <Stethoscope size={20} />
                        <span>Tratamientos</span>
                    </NavLink>
                </div>

                <div className="menu-section">
                    <p className="menu-section-title">Gestión administrativa</p>

                    <NavLink to={`${rutaBase}/inventario`} className={claseMenu}>
                        <Package size={20} />
                        <span>Inventario</span>
                    </NavLink>
                </div>
            </nav>
        </aside>
    );
};

export default SidebarSecretaria;
