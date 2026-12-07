/* Se importa Outlet para mostrar las diferentes pantallas dentro del mismo diseño. */
import { Outlet } from 'react-router-dom';

/* Se importa useState para controlar la apertura del menú lateral. */
import { useState } from 'react';

/* Se importan los iconos para abrir y cerrar el menú. */
import { Menu, X } from 'lucide-react';

/* Se importa el menú lateral de Secretaría. */
import SidebarSecretaria from './SidebarSecretaria';

/* Se importa la barra superior de Secretaría. */
import BarraSuperiorSecretaria from './BarraSuperiorSecretaria';

/* Se crea el diseño compartido del módulo Secretaría. */
function LayoutSecretaria() {
    const [menuAbierto, setMenuAbierto] = useState(false);

    return (
        <>
            {/* Botón para abrir o cerrar el menú en teléfonos. */}
            <button
                type="button"
                className="boton-menu-movil"
                onClick={() => setMenuAbierto(!menuAbierto)}
                aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={menuAbierto}
            >
                {menuAbierto ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Fondo detrás del menú cuando está abierto. */}
            {menuAbierto && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setMenuAbierto(false)}
                />
            )}

            <SidebarSecretaria
                menuAbierto={menuAbierto}
                cerrarMenu={() => setMenuAbierto(false)}
            />

            <main className="contenido-doctora">
                <BarraSuperiorSecretaria />
                <Outlet />
            </main>
        </>
    );
}

export default LayoutSecretaria;
