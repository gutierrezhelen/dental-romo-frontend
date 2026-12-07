
/* Se importa useState para controlar el texto de búsqueda y la visibilidad de los resultados. */
import { useState } from 'react';

/* Se importa el icono de búsqueda. */
import { Search } from 'lucide-react';

/* Se importa el diseño del buscador reutilizable. */
import '../styles/BuscadorRelacion.css';

/* Se crea el componente reutilizable para buscar registros relacionados. */
const BuscadorRelacion = ({
    opciones = [],
    valor,
    onChange,
    placeholder = 'Buscar...',
    esInactivo = () => false,
}) => {

    /* Guarda temporalmente lo que el usuario escribe en el buscador. */
    const [busqueda, setBusqueda] = useState('');

    /* Controla si la lista de resultados está visible. */
    const [mostrarResultados, setMostrarResultados] = useState(false);

    /* Filtra los registros conforme el usuario escribe. */
    const resultadosFiltrados = opciones.filter((opcion) =>
        opcion.label.toLowerCase().includes(busqueda.toLowerCase())
    );

    /* Se ejecuta cuando el usuario escribe en el buscador. */
    const manejarBusqueda = (e) => {
        const texto = e.target.value;

        setBusqueda(texto);
        setMostrarResultados(true);
    };

    /* Se ejecuta cuando el usuario selecciona un resultado. */
    const seleccionarOpcion = (opcion) => {
        onChange(opcion);
        setBusqueda(opcion.label);
        setMostrarResultados(false);
    };

    return (
        <div className="buscador-relacion">

            {/* Campo donde el usuario escribe el texto que desea buscar. */}
            <div className="buscador-relacion-campo">

                <Search size={18}
                    className="buscador-relacion-icono" />

                <input
                    type="text"
                    className="buscador-relacion-input"
                    placeholder={placeholder}
                    value={busqueda}
                    onChange={manejarBusqueda}
                />

            </div>

            {/* Lista de resultados que coincide con la búsqueda. */}
            {mostrarResultados && busqueda.trim() && (
                <div className="buscador-relacion-resultados">

                    {resultadosFiltrados.length > 0 ? (
                        resultadosFiltrados.map((opcion) => (
                            <button
                                key={opcion.id}
                                type="button"
                                className={`buscador-relacion-opcion ${
                                    valor?.id === opcion.id ? 'seleccionada' : ''
                                } ${
                                    esInactivo(opcion) ? 'paciente-inactivo' : ''
                                }`}
                                disabled={esInactivo(opcion)}
                                onClick={() => seleccionarOpcion(opcion)}
                            >
                                {opcion.label}
                            </button>
                        ))
                    ) : (
                        <p className="buscador-relacion-vacio">
                            No se encontraron resultados.
                        </p>
                    )}

                </div>
            )}

        </div>
    );
};

/* Se exporta el componente para utilizarlo en los diferentes modales. */
export default BuscadorRelacion;
