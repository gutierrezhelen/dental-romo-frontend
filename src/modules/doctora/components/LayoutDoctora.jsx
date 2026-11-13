/* Se importa Outlet para mostrar las diferentes pantallas dentro del mismo diseño */
import { Outlet } from 'react-router-dom';

/* Se importa el menú lateral de la doctora */
import SidebarDoctora from './SidebarDoctora';

/* Se importa la barra superior. */
import BarraSuperiorDoctora from './BarraSuperiorDoctora';

/* Se crea el diseño compartido del módulo Doctora */
function LayoutDoctora() {
    return (
        <>
            {/* Se muestra el Sidebar una sola vez */}
            <SidebarDoctora />

            <main className="contenido-doctora">
                <BarraSuperiorDoctora />

                {/* Se muestra la pantalla correspondiente a la ruta seleccionada */}
                <Outlet />
            </main>
        </>
    );
}

/* Se exporta el componente para utilizarlo en App.jsx */
export default LayoutDoctora;