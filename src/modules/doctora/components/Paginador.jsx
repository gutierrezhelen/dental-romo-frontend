/* Se importan los iconos utilizados para cambiar de página. */
import {
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

/* Se crea un componente reutilizable para las tablas del módulo Doctora. */
const Paginador = ({
    paginaActual,
    totalPaginas,
    cambiarPagina,
    activo = false
}) => {

    /* Se determina si el paginador puede utilizarse. */
    const paginacionActiva = activo && totalPaginas > 1;

    return (
        <div className="paginador">

            {/* Botón para regresar a la página anterior. */}
            <button
                type="button"
                className="paginador-boton"
                disabled={!paginacionActiva || paginaActual === 1}
                onClick={() => cambiarPagina(paginaActual - 1)}
                aria-label="Página anterior"
            >
                <ChevronLeft size={18} />
            </button>

            {/* Se muestra la página actual y el total de páginas. */}
            <span className="paginador-info">
                Página {paginaActual} de {totalPaginas}
            </span>

            {/* Botón para avanzar a la siguiente página. */}
            <button
                type="button"
                className="paginador-boton"
                disabled={!paginacionActiva || paginaActual === totalPaginas}
                onClick={() => cambiarPagina(paginaActual + 1)}
                aria-label="Página siguiente"
            >
                <ChevronRight size={18} />
            </button>

        </div>
    );
};

/* Se exporta el componente para utilizarlo en las diferentes tablas. */
export default Paginador;