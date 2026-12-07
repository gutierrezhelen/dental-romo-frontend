/* Se importa Outlet para mostrar las diferentes pantallas dentro del mismo diseño. */
import { Outlet } from 'react-router-dom';

/* Se importa useState para controlar la apertura del menú lateral. */
import { useState } from 'react';

/* Se importan los iconos para abrir y cerrar el menú. */
import { Menu, X } from 'lucide-react';

/* Se importa el menú lateral de la doctora. */
import SidebarDoctora from './SidebarDoctora';

/* Se importa la barra superior. */
import BarraSuperiorDoctora from './BarraSuperiorDoctora';

/* Se crea el diseño compartido del módulo Doctora. */
function LayoutDoctora() {

    /* Se controla si el menú lateral está abierto o cerrado. */
    const [menuAbierto, setMenuAbierto] = useState(false);

    return (
        <>
            {/* Se muestra el botón para abrir o cerrar el menú en teléfonos. */}
            <button
                type="button"
                className="boton-menu-movil"
                onClick={() => setMenuAbierto(!menuAbierto)}
                aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={menuAbierto}
            >
                {menuAbierto ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Se muestra un fondo detrás del menú cuando está abierto. */}
            {menuAbierto && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setMenuAbierto(false)}
                />
            )}

            {/* Se muestra el menú lateral y se controla su apertura. */}
            <SidebarDoctora
                menuAbierto={menuAbierto}
                cerrarMenu={() => setMenuAbierto(false)}
            />

            <main className="contenido-doctora">
                <BarraSuperiorDoctora />

                {/* Se muestra la pantalla correspondiente a la ruta seleccionada. */}
                <Outlet />
            </main>
        </>
    );
}

/* Se exporta el componente para utilizarlo en App.jsx. */
export default LayoutDoctora;