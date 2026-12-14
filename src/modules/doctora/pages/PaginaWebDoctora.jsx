import React, { useState, useEffect, useRef } from 'react';
import api from '../../../api/axios';
import '../styles/PaginaWebDoctora.css';
import AlertaDentalRomo from "../components/AlertaDentalRomo";
import '../styles/AlertaDentalRomo.css';
// Convierte la ruta guardada por Laravel en una URL accesible desde React.
const obtenerUrlImagenCMS = (ruta) => {
    if (!ruta) return '';
    if (/^https?:\/\//i.test(ruta)) return ruta;

    const origenAPI = (api.defaults.baseURL || '').replace(/\/api\/?$/, '');
    const origen = origenAPI || window.location.origin;
    const rutaLimpia = ruta.replace(/^\/+/, '');
    const rutaStorage = rutaLimpia.startsWith('storage/')
        ? rutaLimpia
        : `storage/${rutaLimpia}`;

    return `${origen}/${rutaStorage}`;
};


// ============================================================
// 2. SECCIONES ADMINISTRABLES DE LA PÁGINA WEB
// ============================================================

const seccionesWeb = [
    {
        clave: 'hero',
        titulo: 'Página de inicio',
        descripcion: 'Administra el título principal, subtítulo e imagen de portada.',
        icono: '🏠',
    },
    {
        clave: 'nosotros',
        titulo: 'Nosotros',
        descripcion: 'Edita la información y descripción de Dental Romo.',
        icono: '🦷',
    },
    {
        clave: 'servicios',
        titulo: 'Servicios',
        descripcion: 'Administra los servicios odontológicos que ofrece la clínica.',
        icono: '✨',
    },
    {
        clave: 'consejos',
        titulo: 'Instalaciones',
        descripcion: 'Administra hasta cuatro fotografías de las instalaciones de la clínica.',
        icono: '🪥',
    },
    {
        clave: 'contacto',
        titulo: 'Contacto',
        descripcion: 'Administra los medios de contacto y la información de ubicación.',
        icono: '📞',
    },
];

// Textos actuales que se muestran en Inicio cuando la base de datos
// todavía tiene los campos del Hero en null.
const valoresPredeterminadosHero = {
    titulo: 'Tu salud dental, nuestra prioridad.',
    subtitulo: 'Atención odontológica profesional, humana y personalizada. Trabajamos por preservar la salud y función de tus dientes, brindándote confianza y bienestar en cada consulta.',
};

// Valores actuales de contacto; se guardan dentro del campo contenido existente.
const valoresContactoPredeterminados = {
    direccion: '1a. Avenida Pte. Nte. 106, Centro, 30140 Frontera Comalapa, Chiapas.',
    telefono: '963 146 8536',
    horarioSemana: '9:00 a. m. – 5:00 p. m.',
    horarioSabado: 'Horario por confirmar',
    enlaceMaps: 'https://maps.app.goo.gl/QVMcb8GWxynHuVVj9',
    mapaEmbedUrl: 'https://maps.google.com/maps?q=1a.%20Avenida%20Pte.%20Nte.%20106%2C%20Frontera%20Comalapa%2C%20Chiapas&t=&z=16&ie=UTF8&iwloc=&output=embed',
};

const interpretarDatosContacto = (contenido) => {
    try {
        const datos = JSON.parse(contenido || '{}');
        if (datos && typeof datos === 'object' && !Array.isArray(datos)) {
            return { ...valoresContactoPredeterminados, ...datos };
        }
    } catch (error) {
        // El contenido anterior podía ser texto libre; se usan valores predeterminados.
    }
    return { ...valoresContactoPredeterminados };
};

// ============================================================
// 3. COMPONENTE PRINCIPAL
// ============================================================

const PaginaWebDoctora = () => {
    // Guarda la sección que la doctora está editando.
    const [seccionSeleccionada, setSeccionSeleccionada] = useState(null);

    // Guarda temporalmente los valores del formulario.
    const [formularioEdicion, setFormularioEdicion] = useState({
        titulo: '',
        subtitulo: '',
        contenido: '',
        imagen: '',
        visible: true,
    });

    const [contenidoWeb, setContenidoWeb] = useState([]);

    // Formulario único de contacto: alimenta la sección superior y el footer.
    const [formularioContacto, setFormularioContacto] = useState({ ...valoresContactoPredeterminados });

    // Estado de carga de información.
    const [cargandoContenido, setCargandoContenido] = useState(true);

    // Guarda el archivo elegido, antes de subirlo al servidor.
    const [imagenSeleccionada, setImagenSeleccionada] = useState(null);

    // Indica que se está guardando la información.
    const [guardando, setGuardando] = useState(false);

    // URL temporal de la imagen seleccionada.
    const [urlVistaPrevia, setUrlVistaPrevia] = useState(null);
    // Alerta compartida para confirmación, éxito y error.
    const [alerta, setAlerta] = useState(null);

    // Administración del carrusel Hero (máximo cuatro imágenes).
    const [imagenesNuevasHero, setImagenesNuevasHero] = useState([]);
    const [imagenesNuevasInstalaciones, setImagenesNuevasInstalaciones] = useState([]);
    // Borrador local de las fotografías existentes; nada se envía hasta Guardar cambios.
    const [imagenesInstalacionesEdicion, setImagenesInstalacionesEdicion] = useState([]);
    const inputAgregarTrasEliminarRef = useRef(null);
    const [procesandoImagenes, setProcesandoImagenes] = useState(false);
    const [accionImagenPendiente, setAccionImagenPendiente] = useState(null);
    const inputAgregarImagenesRef = useRef(null);
    const inputAgregarInstalacionesRef = useRef(null);

    // Administración independiente de tratamientos publicados en Servicios.
    const [modalServicios, setModalServicios] = useState(false);
    const [serviciosSeccionVisible, setServiciosSeccionVisible] = useState(true);
    const [guardandoVisibilidadServicios, setGuardandoVisibilidadServicios] = useState(false);
    const [serviciosWeb, setServiciosWeb] = useState([]);
    const [cargandoServicios, setCargandoServicios] = useState(false);
    const [guardandoServicio, setGuardandoServicio] = useState(false);
    const [servicioEditando, setServicioEditando] = useState(null);
    const [categoriaEditando, setCategoriaEditando] = useState(null);
    const [nombreCategoriaEditado, setNombreCategoriaEditado] = useState('');
    const [formularioServicio, setFormularioServicio] = useState({
        categoria: '',
        nombre: '',
        descripcion: '',
        visible: true,
    });
    const [accionServicioPendiente, setAccionServicioPendiente] = useState(null);

    const cargarContenidoWeb = async () => {
        try {

            // Consultamos el contenido almacenado en Laravel.
            const respuesta = await api.get('/web/contenido/admin');

            // Guardamos los datos recuperados.
            setContenidoWeb(respuesta.data);

        } catch (error) {

            console.error(
                'Error al cargar contenido de la página web:',
                error
            );

            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo cargar el contenido',
                mensaje: error.response?.data?.message ||
                    'No fue posible recuperar la información de la página web.',
            });

        } finally {

            // Finalizamos el indicador de carga.
            setCargandoContenido(false);
        }
    };


    useEffect(() => {
        cargarContenidoWeb();
    }, []);

    const obtenerContenido = (clave) => {
        return contenidoWeb.find(
            (item) => item.clave === clave
        );
    };

    const cargarServiciosWeb = async () => {
        try {
            setCargandoServicios(true);
            const respuesta = await api.get('/web/servicios/admin');
            setServiciosWeb(Array.isArray(respuesta.data) ? respuesta.data : []);
        } catch (error) {
            console.error('Error al cargar servicios odontológicos:', error);
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudieron cargar los servicios',
                mensaje: error.response?.data?.message || 'Ocurrió un error al consultar los servicios.',
            });
        } finally {
            setCargandoServicios(false);
        }
    };

    const abrirAdministracionServicios = async () => {
        const contenidoServicios = contenidoWeb.find((item) => item.clave === 'servicios');
        setServiciosSeccionVisible(contenidoServicios?.visible ?? true);
        setModalServicios(true);
        setServicioEditando(null);
        setFormularioServicio({
            categoria: '',
            nombre: '',
            descripcion: '',
            visible: true,
        });
        await cargarServiciosWeb();
    };

    const guardarVisibilidadServicios = async () => {
        try {
            setGuardandoVisibilidadServicios(true);
            await api.put('/web/contenido/servicios', {
                visible: serviciosSeccionVisible,
            });
            await cargarContenidoWeb();
            setAlerta({
                tipo: 'success',
                titulo: 'Visibilidad actualizada',
                mensaje: serviciosSeccionVisible
                    ? 'La sección Servicios volverá a mostrarse en la página pública.'
                    : 'La sección Servicios se ocultó de la página pública.',
            });
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo actualizar la visibilidad',
                mensaje: error.response?.data?.message || 'Ocurrió un error al guardar la visibilidad de Servicios.',
            });
        } finally {
            setGuardandoVisibilidadServicios(false);
        }
    };

    const nuevoServicio = (categoria = '') => {
        setServicioEditando(null);
        setFormularioServicio({
            categoria,
            nombre: '',
            descripcion: '',
            visible: true,
        });
    };

    // Agrupa los registros existentes por área sin modificar cómo se guardan en Laravel.
    const serviciosAgrupados = Object.values(
        serviciosWeb.reduce((grupos, servicio) => {
            const nombreCategoria = (servicio.categoria || 'Otros servicios').trim();
            if (!grupos[nombreCategoria]) {
                grupos[nombreCategoria] = { nombre: nombreCategoria, tratamientos: [] };
            }
            grupos[nombreCategoria].tratamientos.push(servicio);
            return grupos;
        }, {})
    );

    const iniciarEdicionCategoria = (categoria) => {
        setCategoriaEditando(categoria);
        setNombreCategoriaEditado(categoria);
    };

    const cancelarEdicionCategoria = () => {
        setCategoriaEditando(null);
        setNombreCategoriaEditado('');
    };

    // El nombre del área está repetido en los tratamientos; se actualizan sus registros
    // usando el mismo endpoint PUT que ya se utiliza para editar un tratamiento.
    const guardarCategoria = async (evento, grupo) => {
        evento.preventDefault();
        const nuevoNombre = nombreCategoriaEditado.trim();
        if (!nuevoNombre) {
            setAlerta({ tipo: 'error', titulo: 'Falta el nombre del área', mensaje: 'Escribe el nombre del área.' });
            return;
        }

        try {
            setGuardandoServicio(true);
            await Promise.all(grupo.tratamientos.map((servicio) =>
                api.put(`/web/servicios/${servicio.id_servicio_web}`, {
                    categoria: nuevoNombre,
                    nombre: servicio.nombre,
                    descripcion: servicio.descripcion || '',
                    visible: Boolean(servicio.visible),
                })
            ));
            await cargarServiciosWeb();
            cancelarEdicionCategoria();
            setAlerta({ tipo: 'success', titulo: 'Área actualizada', mensaje: 'El nombre del área y sus tratamientos se actualizaron correctamente.' });
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo actualizar el área',
                mensaje: error.response?.data?.message || 'Ocurrió un error al actualizar el nombre del área. Verifica los cambios e inténtalo nuevamente.',
            });
            // Recargamos para reflejar cualquier registro que el servidor sí haya actualizado.
            await cargarServiciosWeb();
        } finally {
            setGuardandoServicio(false);
        }
    };

    const agregarTratamientoEnCategoria = (categoria) => {
        nuevoServicio(categoria);
        cancelarEdicionCategoria();
    };

    const editarServicio = (servicio) => {
        setServicioEditando(servicio);
        setFormularioServicio({
            categoria: servicio.categoria || '',
            nombre: servicio.nombre || '',
            descripcion: servicio.descripcion || '',
            visible: Boolean(servicio.visible),
        });
    };

    const guardarServicio = async (evento) => {
        evento.preventDefault();

        if (!formularioServicio.categoria.trim() || !formularioServicio.nombre.trim()) {
            setAlerta({
                tipo: 'error',
                titulo: 'Faltan datos',
                mensaje: 'Escribe la categoría y el nombre del tratamiento.',
            });
            return;
        }

        try {
            setGuardandoServicio(true);
            const datos = {
                ...formularioServicio,
                categoria: formularioServicio.categoria.trim(),
                nombre: formularioServicio.nombre.trim(),
                descripcion: formularioServicio.descripcion.trim(),
            };

            if (servicioEditando) {
                await api.put(`/web/servicios/${servicioEditando.id_servicio_web}`, datos);
            } else {
                await api.post('/web/servicios', datos);
            }

            await cargarServiciosWeb();
            nuevoServicio();
            setAlerta({
                tipo: 'success',
                titulo: servicioEditando ? 'Tratamiento actualizado' : 'Tratamiento agregado',
                mensaje: servicioEditando
                    ? 'Los cambios se guardaron correctamente.'
                    : 'El nuevo tratamiento se agregó correctamente.',
            });
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo guardar el tratamiento',
                mensaje: error.response?.data?.message || 'Verifica la información e inténtalo nuevamente.',
            });
        } finally {
            setGuardandoServicio(false);
        }
    };

    const solicitarEliminarServicio = (servicio) => {
        setAccionServicioPendiente(servicio);
        setAlerta({
            tipo: 'confirm',
            titulo: '¿Eliminar tratamiento?',
            mensaje: `¿Estás segura de eliminar "${servicio.nombre}"? Esta acción no se puede deshacer.`,
        });
    };

    const eliminarServicio = async () => {
        if (!accionServicioPendiente) return;

        try {
            setGuardandoServicio(true);
            await api.delete(`/web/servicios/${accionServicioPendiente.id_servicio_web}`);
            setServiciosWeb((actuales) =>
                actuales.filter((item) => item.id_servicio_web !== accionServicioPendiente.id_servicio_web)
            );
            setAccionServicioPendiente(null);
            setAlerta({
                tipo: 'success',
                titulo: 'Tratamiento eliminado',
                mensaje: 'El tratamiento se eliminó correctamente.',
            });
        } catch (error) {
            setAccionServicioPendiente(null);
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo eliminar',
                mensaje: error.response?.data?.message || 'Ocurrió un error al eliminar el tratamiento.',
            });
        } finally {
            setGuardandoServicio(false);
        }
    };

    useEffect(() => {

        // Si no hay imagen seleccionada, limpiamos la vista previa.
        if (!imagenSeleccionada) {
            setUrlVistaPrevia(null);
            return;
        }

        // Generamos una URL temporal del archivo.
        const urlTemporal = URL.createObjectURL(imagenSeleccionada);

        // Guardamos la URL para mostrarla en pantalla.
        setUrlVistaPrevia(urlTemporal);

        // Liberamos la URL cuando cambie la imagen
        // o cuando el componente se desmonte.
        return () => {
            URL.revokeObjectURL(urlTemporal);
        };

    }, [imagenSeleccionada]);

    const abrirEdicion = (seccion) => {

        // Evita abrir el formulario antes de terminar la consulta a Laravel.
        if (cargandoContenido) return;

        // Recuperamos el registro correspondiente a la sección.
        const contenidoActual = obtenerContenido(seccion.clave);

        if (!contenidoActual) {
            setAlerta({
                tipo: 'error',
                titulo: 'Contenido no disponible',
                mensaje: 'No se encontró la información de esta sección. Actualiza la página e inténtalo nuevamente.',
            });
            return;
        }

        setSeccionSeleccionada(seccion);

        if (seccion.clave === 'contacto') {
            setFormularioContacto(interpretarDatosContacto(contenidoActual.contenido));
        }

        // Si Hero tiene valores null en la base de datos, mostramos
        // los mismos textos predeterminados que ve el público.
        const tituloGuardado = (contenidoActual.titulo || '').trim();
        const subtituloGuardado = (contenidoActual.subtitulo || '').trim();
        const esTituloAnteriorConsejos =
            seccion.clave === 'consejos' && tituloGuardado.toLocaleLowerCase() === 'consejos dentales';
        const esSubtituloAnteriorConsejos =
            seccion.clave === 'consejos' && subtituloGuardado.toLocaleLowerCase() === 'cuida tu sonrisa';

        setFormularioEdicion({
            titulo: esTituloAnteriorConsejos
                ? 'Nuestras instalaciones'
                : (contenidoActual.titulo ?? (
                    seccion.clave === 'hero' ? valoresPredeterminadosHero.titulo : ''
                )),
            subtitulo: esSubtituloAnteriorConsejos
                ? 'CONOCE NUESTRA CLÍNICA'
                : (contenidoActual.subtitulo ?? (
                    seccion.clave === 'hero' ? valoresPredeterminadosHero.subtitulo : ''
                )),
            contenido: contenidoActual.contenido ?? '',
            imagen: contenidoActual.imagen ?? '',
            visible: contenidoActual.visible ?? true,
        });

        setImagenSeleccionada(null);
        setImagenesNuevasHero([]);
        setImagenesNuevasInstalaciones([]);
        setImagenesInstalacionesEdicion(
            seccion.clave === 'consejos'
                ? (Array.isArray(contenidoActual.imagenes)
                    ? contenidoActual.imagenes.map((imagen, index) => ({
                        id_imagen: imagen.id_imagen,
                        url: imagen.url || imagen.ruta || '',
                        ruta: imagen.ruta || '',
                        descripcion: imagen.descripcion || '',
                        orden: imagen.orden ?? index,
                        archivo: null,
                        previewUrl: null,
                    }))
                    : [])
                : []
        );
        setAccionImagenPendiente(null);
        setAlerta(null);
    };

    // Cierra el formulario y limpia los cambios temporales sin alterar una alerta activa.
    const cerrarFormularioSinAlerta = () => {
        setSeccionSeleccionada(null);
        setImagenSeleccionada(null);
        setImagenesNuevasHero([]);
        setImagenesNuevasInstalaciones([]);
        setImagenesInstalacionesEdicion([]);
        setAccionImagenPendiente(null);
    };

    const cerrarModal = () => {
        cerrarFormularioSinAlerta();
        setAlerta(null);
    };

    const actualizarCampo = (campo, valor) => {

        setFormularioEdicion((formularioAnterior) => ({
            ...formularioAnterior,

            // Actualizamos el campo indicado.
            [campo]: valor,
        }));
    };

    const actualizarCampoContacto = (campo, valor) => {
        setFormularioContacto((actual) => ({ ...actual, [campo]: valor }));
    };

    const seleccionarImagen = (evento) => {

        // Recuperamos el archivo seleccionado.
        const archivo = evento.target.files?.[0];

        if (!archivo) return;

        const formatosPermitidos = [
            'image/jpeg',
            'image/png',
            'image/webp',
        ];

        // Validamos el formato.
        if (!formatosPermitidos.includes(archivo.type)) {

            setAlerta({
                tipo: 'error',
                titulo: 'Formato de imagen no válido',
                mensaje: 'Selecciona una imagen JPG, PNG o WebP.',
            });

            evento.target.value = '';
            return;
        }

        // Máximo permitido: 5 MB.
        const limiteImagen = 5 * 1024 * 1024;

        if (archivo.size > limiteImagen) {

            setAlerta({
                tipo: 'error',
                titulo: 'La imagen es demasiado grande',
                mensaje: 'La imagen no debe superar los 5 MB.',
            });

            evento.target.value = '';
            return;
        }

        setImagenSeleccionada(archivo);

        setAlerta(null);
    };

    const subirImagenPortada = async (clave) => {

        // Si no se seleccionó una nueva imagen, no subimos nada.
        if (!imagenSeleccionada) return null;

        // Creamos un FormData para enviar el archivo.
        const datosImagen = new FormData();

        // Agregamos el archivo con el nombre esperado por Laravel.
        datosImagen.append('imagen', imagenSeleccionada);

        // Enviamos la imagen al backend.
        const respuesta = await api.post(
            `/web/contenido/${clave}/imagen`,
            datosImagen
        );

        return respuesta.data;
    };

    // ============================================================
    // FOTOGRAFÍA ÚNICA DE LA SECCIÓN NOSOTROS
    // Se guarda independientemente de los textos y la visibilidad.
    // ============================================================

    const guardarImagenNosotros = async (archivo) => {
        if (!archivo) return;

        const formatosPermitidos = ['image/jpeg', 'image/png'];
        const limiteImagen = 5 * 1024 * 1024;

        if (!formatosPermitidos.includes(archivo.type)) {
            setAlerta({
                tipo: 'error',
                titulo: 'Formato de imagen no válido',
                mensaje: 'Selecciona una fotografía JPG o PNG.',
            });
            return;
        }

        if (archivo.size > limiteImagen) {
            setAlerta({
                tipo: 'error',
                titulo: 'La imagen es demasiado grande',
                mensaje: 'La fotografía no debe superar los 5 MB.',
            });
            return;
        }

        try {
            setProcesandoImagenes(true);
            setAlerta(null);

            const datosImagen = new FormData();
            datosImagen.append('imagen', archivo);

            // Reutiliza el endpoint de imagen única que ya existe en Laravel.
            await api.post('/web/contenido/nosotros/imagen', datosImagen);

            await cargarContenidoWeb();

            setAlerta({
                tipo: 'success',
                titulo: 'Fotografía actualizada',
                mensaje: 'La fotografía de Nosotros se guardó correctamente.',
            });
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo guardar la fotografía',
                mensaje: error.response?.data?.message ||
                    'Ocurrió un error al subir la fotografía. Inténtalo nuevamente.',
            });
        } finally {
            setProcesandoImagenes(false);
        }
    };

    const eliminarImagenNosotros = async () => {
        try {
            setProcesandoImagenes(true);
            setAlerta(null);

            await api.delete('/web/contenido/nosotros/imagen');

            await cargarContenidoWeb();

            setAccionImagenPendiente(null);
            setAlerta({
                tipo: 'success',
                titulo: 'Fotografía eliminada',
                mensaje: 'La fotografía de Nosotros se eliminó correctamente.',
            });
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo eliminar la fotografía',
                mensaje: error.response?.data?.message ||
                    'Ocurrió un error al eliminar la fotografía. Inténtalo nuevamente.',
            });
        } finally {
            setProcesandoImagenes(false);
        }
    };

    const validarArchivosCarrusel = (archivos) => {
        const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
        const limiteImagen = 5 * 1024 * 1024;

        if (!archivos.length) {
            throw new Error('Selecciona al menos una imagen.');
        }
        if (archivos.some((archivo) => !formatosPermitidos.includes(archivo.type))) {
            throw new Error('Solo se permiten imágenes JPG, PNG o WebP.');
        }
        if (archivos.some((archivo) => archivo.size > limiteImagen)) {
            throw new Error('Cada imagen debe tener un tamaño máximo de 5 MB.');
        }
    };

    const validarArchivosInstalaciones = (archivos) => {
        const formatosPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
        const limiteImagen = 5 * 1024 * 1024;
        if (!archivos.length) throw new Error('Selecciona al menos una fotografía.');
        if (archivos.some((archivo) => !formatosPermitidos.includes(archivo.type))) {
            throw new Error('Solo se permiten fotografías JPG, PNG o WebP.');
        }
        if (archivos.some((archivo) => archivo.size > limiteImagen)) {
            throw new Error('Cada fotografía debe tener un tamaño máximo de 5 MB.');
        }
    };

    const recargarDespuesDeImagen = async (mensaje) => {
        await cargarContenidoWeb();
        setImagenesNuevasHero([]);
        setAlerta({ tipo: 'success', titulo: 'Carrusel actualizado', mensaje });
    };

    const agregarImagenesHero = async () => {
        const imagenesActuales = obtenerContenido('hero')?.imagenes || [];
        try {
            validarArchivosCarrusel(imagenesNuevasHero);
            if (imagenesActuales.length + imagenesNuevasHero.length > 4) {
                throw new Error('El carrusel admite un máximo de cuatro imágenes.');
            }

            setProcesandoImagenes(true);
            const datos = new FormData();
            imagenesNuevasHero.forEach((archivo) => datos.append('imagenes[]', archivo));
            await api.post('/web/contenido/hero/imagenes', datos);
            await recargarDespuesDeImagen('Las fotografías se agregaron correctamente.');
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudieron agregar las imágenes',
                mensaje: error.response?.data?.message || error.message || 'Ocurrió un error al cargar las fotografías.',
            });
        } finally {
            setProcesandoImagenes(false);
        }
    };

    const reemplazarImagenHero = async (id, archivo) => {
        try {
            validarArchivosCarrusel([archivo]);
            setProcesandoImagenes(true);
            const datos = new FormData();
            datos.append('imagen', archivo);
            datos.append('_method', 'PUT');
            await api.post(`/web/contenido/hero/imagenes/${id}`, datos);
            await recargarDespuesDeImagen('La fotografía seleccionada fue reemplazada.');
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo reemplazar la imagen',
                mensaje: error.response?.data?.message || error.message || 'Ocurrió un error al reemplazar la fotografía.',
            });
        } finally {
            setProcesandoImagenes(false);
        }
    };

    const eliminarImagenHero = async (id) => {
        try {
            setProcesandoImagenes(true);
            await api.delete(`/web/contenido/hero/imagenes/${id}`);
            setAccionImagenPendiente(null);
            await cargarContenidoWeb();
            setImagenesNuevasHero([]);
            setAlerta({
                tipo: 'confirm',
                titulo: 'Imagen eliminada',
                mensaje: 'La fotografía se eliminó correctamente. ¿Deseas agregar una nueva imagen ahora?',
            });
            setAccionImagenPendiente({ tipo: 'agregarDespuesEliminar' });
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo eliminar la imagen',
                mensaje: error.response?.data?.message || 'Ocurrió un error al eliminar la fotografía.',
            });
        } finally {
            setProcesandoImagenes(false);
        }
    };

    const crearVistaPreviaInstalaciones = (archivo) => URL.createObjectURL(archivo);

    const seleccionarImagenNuevaInstalaciones = (evento) => {
        const archivos = Array.from(evento.target.files || []);
        evento.target.value = '';
        if (!archivos.length) return;

        try {
            validarArchivosInstalaciones(archivos);
            const cantidadActual = imagenesInstalacionesEdicion.length + imagenesNuevasInstalaciones.length;
            if (cantidadActual + archivos.length > 4) {
                throw new Error(`Instalaciones admite un máximo de cuatro fotografías. Puedes agregar ${Math.max(0, 4 - cantidadActual)} más.`);
            }

            const nuevas = archivos.map((archivo, index) => ({
                idTemporal: `${Date.now()}-${index}-${archivo.name}`,
                archivo,
                descripcion: '',
                previewUrl: crearVistaPreviaInstalaciones(archivo),
            }));
            setImagenesNuevasInstalaciones((actuales) => [...actuales, ...nuevas]);
            setAlerta(null);
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudieron seleccionar las fotografías',
                mensaje: error.message || 'Verifica el formato y tamaño de las imágenes.',
            });
        }
    };

    const reemplazarImagenInstalacionesPendiente = (id, archivo) => {
        if (!archivo) return;
        try {
            validarArchivosInstalaciones([archivo]);
            const previewUrl = crearVistaPreviaInstalaciones(archivo);
            setImagenesInstalacionesEdicion((actuales) => actuales.map((imagen) => {
                if (imagen.id_imagen !== id) return imagen;
                if (imagen.previewUrl) URL.revokeObjectURL(imagen.previewUrl);
                return { ...imagen, archivo, previewUrl };
            }));
            setAlerta(null);
        } catch (error) {
            setAlerta({
                tipo: 'error',
                titulo: 'No se pudo seleccionar la nueva fotografía',
                mensaje: error.message || 'Verifica el formato y tamaño de la imagen.',
            });
        }
    };

    const quitarImagenInstalacionesPendiente = (id) => {
        setImagenesInstalacionesEdicion((actuales) => {
            const imagen = actuales.find((item) => item.id_imagen === id);
            if (imagen?.previewUrl) URL.revokeObjectURL(imagen.previewUrl);
            return actuales.filter((item) => item.id_imagen !== id);
        });
    };

    const quitarImagenNuevaInstalaciones = (idTemporal) => {
        setImagenesNuevasInstalaciones((actuales) => {
            const imagen = actuales.find((item) => item.idTemporal === idTemporal);
            if (imagen?.previewUrl) URL.revokeObjectURL(imagen.previewUrl);
            return actuales.filter((item) => item.idTemporal !== idTemporal);
        });
    };

    const actualizarDescripcionInstalacion = (id, descripcion, nueva = false) => {
        if (nueva) {
            setImagenesNuevasInstalaciones((actuales) => actuales.map((imagen) =>
                imagen.idTemporal === id ? { ...imagen, descripcion } : imagen
            ));
        } else {
            setImagenesInstalacionesEdicion((actuales) => actuales.map((imagen) =>
                imagen.id_imagen === id ? { ...imagen, descripcion } : imagen
            ));
        }
    };

    const guardarCarruselInstalaciones = async () => {
        const cantidadTotal = imagenesInstalacionesEdicion.length + imagenesNuevasInstalaciones.length;
        if (cantidadTotal > 4) {
            throw new Error('El carrusel de instalaciones admite un máximo de cuatro fotografías.');
        }

        const datos = new FormData();
        datos.append('imagenes_actuales', JSON.stringify(
            imagenesInstalacionesEdicion.map((imagen, index) => ({
                id_imagen: imagen.id_imagen,
                descripcion: (imagen.descripcion || '').trim(),
                orden: index,
            }))
        ));

        imagenesInstalacionesEdicion.forEach((imagen) => {
            if (imagen.archivo) {
                datos.append(`reemplazos[${imagen.id_imagen}]`, imagen.archivo);
            }
        });

        imagenesNuevasInstalaciones.forEach((imagen) => {
            datos.append('imagenes_nuevas[]', imagen.archivo);
            datos.append('descripciones_nuevas[]', (imagen.descripcion || '').trim());
        });

        await api.post('/web/contenido/instalaciones/guardar', datos);
    };

    const guardarCambios = async () => {
        // Verificamos que exista una sección seleccionada.
        if (!seccionSeleccionada) return;

        // Cerramos la alerta de confirmación antes de guardar.
        setAlerta(null);

        try {
            // Activamos estado de guardado.
            setGuardando(true);

            // 1. Guardar texto y visibilidad.
            const datosSeccion = seccionSeleccionada.clave === 'contacto'
                ? {
                    ...formularioEdicion,
                    contenido: JSON.stringify({
                        direccion: formularioContacto.direccion.trim(),
                        telefono: formularioContacto.telefono.trim(),
                        horarioSemana: formularioContacto.horarioSemana.trim(),
                        horarioSabado: formularioContacto.horarioSabado.trim(),
                        enlaceMaps: formularioContacto.enlaceMaps.trim(),
                        mapaEmbedUrl: formularioContacto.mapaEmbedUrl.trim(),
                    }),
                }
                : formularioEdicion;

            await api.put(
                `/web/contenido/${seccionSeleccionada.clave}`,
                datosSeccion
            );

            // 2. Guardar en una sola operación las fotografías, sus descripciones,
            // reemplazos y eliminaciones de Instalaciones. Solo se ejecuta al confirmar Guardar cambios.
            if (seccionSeleccionada.clave === 'consejos') {
                await guardarCarruselInstalaciones();
            }

            // 3. Subir imagen si se seleccionó una nueva para Hero.
            if (
                seccionSeleccionada.clave === 'hero' &&
                imagenSeleccionada
            ) {
                await subirImagenPortada(seccionSeleccionada.clave);
            }

            // 4. Recargar el contenido desde Laravel y limpiar el borrador local de Instalaciones.
            await cargarContenidoWeb();
            if (seccionSeleccionada.clave === 'consejos') {
                imagenesNuevasInstalaciones.forEach((imagen) => {
                    if (imagen.previewUrl) URL.revokeObjectURL(imagen.previewUrl);
                });
                imagenesInstalacionesEdicion.forEach((imagen) => {
                    if (imagen.previewUrl) URL.revokeObjectURL(imagen.previewUrl);
                });
                setImagenesNuevasInstalaciones([]);
                setImagenesInstalacionesEdicion([]);
            }

            // 5. Cerrar el formulario de Instalaciones al terminar de guardar,
            // conservando visible la alerta final de éxito.
            if (['consejos', 'contacto'].includes(seccionSeleccionada.clave)) {
                cerrarFormularioSinAlerta();
            }

            // Mostrar alerta de éxito después de cerrar el formulario.
            setAlerta({
                tipo: 'success',
                titulo: '¡Cambios guardados!',
                mensaje: 'El contenido de tu página web se actualizó correctamente.',
            });

        } catch (error) {
            console.error(
                'Error al guardar contenido de la página web:',
                error
            );

            setAlerta({
                tipo: 'error',
                titulo: 'No se pudieron guardar los cambios',
                mensaje:
                    error.response?.data?.message ||
                    'Ocurrió un error al guardar los cambios. Intenta nuevamente.',
            });

        } finally {
            // Finalizamos el estado de guardado.
            setGuardando(false);
        }
    };

    return (
        <div className="pagina-web-admin">


            {/* =================================================
                14.1 ENCABEZADO
                ================================================= */}

            <div className="pagina-web-header">
                <div>
                    <h1>Administración de página web</h1>

                    <p>
                        Administra el contenido público de Dental Romo
                        desde un solo lugar.
                    </p>
                </div>
            </div>

            {cargandoContenido && (
                <p className="pagina-web-cargando">
                    Cargando contenido de la página web...
                </p>
            )}

            <div className="pagina-web-grid">

                {seccionesWeb.map((seccion) => (
                    <div
                        className="pagina-web-card"
                        key={seccion.clave}
                    >

                        {/* Icono */}
                        <div className="pagina-web-card-icon">
                            {seccion.icono}
                        </div>

                        {/* Información */}
                        <div className="pagina-web-card-info">
                            <h3>{seccion.titulo}</h3>
                            <p>{seccion.descripcion}</p>
                        </div>

                        {/* Botón Editar */}
                        <button
                            className="pagina-web-btn-editar"
                            type="button"
                            onClick={() => seccion.clave === 'servicios' ? abrirAdministracionServicios() : abrirEdicion(seccion)}
                            disabled={cargandoContenido}
                        >
                            Editar
                        </button>

                    </div>
                ))}

            </div>


            {modalServicios && (
                <div className="pagina-web-modal-overlay">
                    <div className="pagina-web-modal pagina-web-servicios-modal">
                        <div className="pagina-web-modal-header">
                            <div>
                                <h2>Servicios odontológicos</h2>
                                <p>Agrega, modifica o elimina los tratamientos que aparecen en la página pública.</p>
                            </div>
                            <button type="button" className="pagina-web-modal-cerrar" onClick={() => setModalServicios(false)} aria-label="Cerrar">×</button>
                        </div>

                        <div className="pagina-web-modal-body">
                            <div className="pagina-web-form-group">
                                <label>Visibilidad de la sección</label>
                                <label className="pagina-web-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={serviciosSeccionVisible}
                                        onChange={(e) => setServiciosSeccionVisible(e.target.checked)}
                                        disabled={guardandoVisibilidadServicios}
                                    />
                                    Mostrar sección Servicios en la página pública
                                </label>
                                <button
                                    type="button"
                                    className="pagina-web-btn-guardar"
                                    onClick={guardarVisibilidadServicios}
                                    disabled={guardandoVisibilidadServicios}
                                >
                                    {guardandoVisibilidadServicios ? 'Guardando...' : 'Guardar visibilidad'}
                                </button>
                            </div>
                            <form className="pagina-web-servicio-form" onSubmit={guardarServicio}>
                                <h3>{servicioEditando ? 'Modificar tratamiento' : 'Agregar tratamiento'}</h3>
                                <p className="pagina-web-servicio-ayuda">Cada tratamiento pertenece a un área. Selecciona el área existente o escribe una nueva.</p>
                                <label>
                                    Área / categoría
                                    <input
                                        type="text"
                                        value={formularioServicio.categoria}
                                        onChange={(e) => setFormularioServicio((actual) => ({ ...actual, categoria: e.target.value }))}
                                        placeholder="Ej. Rehabilitación oral"
                                        maxLength={120}
                                        required
                                    />
                                </label>
                                <label>
                                    Nombre del tratamiento
                                    <input
                                        type="text"
                                        value={formularioServicio.nombre}
                                        onChange={(e) => setFormularioServicio((actual) => ({ ...actual, nombre: e.target.value }))}
                                        placeholder="Ej. Prótesis fija"
                                        maxLength={180}
                                        required
                                    />
                                </label>
                                <label>
                                    Descripción (opcional)
                                    <textarea
                                        value={formularioServicio.descripcion}
                                        onChange={(e) => setFormularioServicio((actual) => ({ ...actual, descripcion: e.target.value }))}
                                        placeholder="Breve descripción del tratamiento"
                                        rows={3}
                                        maxLength={1000}
                                    />
                                </label>
                                <label className="pagina-web-servicio-visible">
                                    <input
                                        type="checkbox"
                                        checked={formularioServicio.visible}
                                        onChange={(e) => setFormularioServicio((actual) => ({ ...actual, visible: e.target.checked }))}
                                    />
                                    Mostrar en la página pública
                                </label>
                                <div className="pagina-web-servicio-form-acciones">
                                    {servicioEditando && (
                                        <button type="button" className="pagina-web-btn-cancelar" onClick={() => nuevoServicio(formularioServicio.categoria)}>
                                            Cancelar edición
                                        </button>
                                    )}
                                    <button type="submit" className="pagina-web-btn-guardar" disabled={guardandoServicio}>
                                        {guardandoServicio ? 'Guardando...' : servicioEditando ? 'Guardar tratamiento' : 'Agregar tratamiento'}
                                    </button>
                                </div>
                            </form>

                            <div className="pagina-web-servicios-lista">
                                <div className="pagina-web-servicios-lista-encabezado">
                                    <h3>Áreas y tratamientos registrados</h3>
                                    <span>{serviciosAgrupados.length} área(s)</span>
                                </div>
                                {cargandoServicios ? (
                                    <p className="pagina-web-servicios-vacio">Cargando áreas y tratamientos...</p>
                                ) : serviciosWeb.length === 0 ? (
                                    <p className="pagina-web-servicios-vacio">Todavía no hay áreas ni tratamientos registrados.</p>
                                ) : (
                                    serviciosAgrupados.map((grupo) => (
                                        <section className="pagina-web-servicio-grupo" key={grupo.nombre}>
                                            <div className="pagina-web-servicio-grupo-encabezado">
                                                <h4>{grupo.nombre}</h4>
                                                <div className="pagina-web-servicio-grupo-acciones">
                                                    <button type="button" onClick={() => iniciarEdicionCategoria(grupo.nombre)} disabled={guardandoServicio}>Editar área</button>
                                                    <button type="button" onClick={() => agregarTratamientoEnCategoria(grupo.nombre)} disabled={guardandoServicio}>+ Tratamiento</button>
                                                </div>
                                            </div>
                                            {categoriaEditando === grupo.nombre && (
                                                <form className="pagina-web-categoria-edicion" onSubmit={(e) => guardarCategoria(e, grupo)}>
                                                    <label>Nombre del área
                                                        <input type="text" value={nombreCategoriaEditado} onChange={(e) => setNombreCategoriaEditado(e.target.value)} maxLength={120} required />
                                                    </label>
                                                    <div>
                                                        <button type="button" className="pagina-web-btn-cancelar" onClick={cancelarEdicionCategoria} disabled={guardandoServicio}>Cancelar</button>
                                                        <button type="submit" className="pagina-web-btn-guardar" disabled={guardandoServicio}>{guardandoServicio ? 'Guardando...' : 'Guardar área'}</button>
                                                    </div>
                                                </form>
                                            )}
                                            <ul className="pagina-web-servicio-tratamientos">
                                                {grupo.tratamientos.map((servicio) => (
                                                    <li key={servicio.id_servicio_web}>
                                                        <div className="pagina-web-servicio-tratamiento-info">
                                                            <strong>{servicio.nombre}</strong>
                                                            {servicio.descripcion && <p>{servicio.descripcion}</p>}
                                                            {!servicio.visible && <small>Oculto en la página pública</small>}
                                                        </div>
                                                        <div className="pagina-web-servicio-item-acciones">
                                                            <button type="button" onClick={() => editarServicio(servicio)} disabled={guardandoServicio}>Editar</button>
                                                            <button type="button" onClick={() => solicitarEliminarServicio(servicio)} disabled={guardandoServicio}>Eliminar</button>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {seccionSeleccionada && (
                <div className="pagina-web-modal-overlay">

                    <div className="pagina-web-modal">

                        <div className="pagina-web-modal-header">

                            <div>
                                <h2>
                                    Editar {seccionSeleccionada.titulo}
                                </h2>

                                <p>
                                    Modifica el contenido de esta sección
                                    de tu página web.
                                </p>
                            </div>

                            {/* Botón cerrar */}
                            <button
                                type="button"
                                className="pagina-web-modal-cerrar"
                                onClick={cerrarModal}
                                disabled={guardando}
                            >
                                ×
                            </button>

                        </div>


                        <div className="pagina-web-modal-body">

                            <div className="pagina-web-form-group">
                                <label htmlFor="web-titulo">
                                    Título
                                </label>

                                <input
                                    id="web-titulo"
                                    type="text"
                                    value={formularioEdicion.titulo}
                                    onChange={(e) =>
                                        actualizarCampo(
                                            'titulo',
                                            e.target.value
                                        )
                                    }
                                    placeholder="Escribe el título de la sección"
                                />
                            </div>

                          <div className="pagina-web-form-group">
                                <label htmlFor="web-subtitulo">
                                    Subtítulo
                                </label>

                                <input
                                    id="web-subtitulo"
                                    type="text"
                                    value={formularioEdicion.subtitulo}
                                    onChange={(e) =>
                                        actualizarCampo(
                                            'subtitulo',
                                            e.target.value
                                        )
                                    }
                                    placeholder="Escribe el subtítulo"
                                />
                            </div>


                            {/* =====================================
                                CAMPO CONTENIDO
                                Se oculta para la sección HERO.
                                ===================================== */}

                            {!['hero', 'contacto'].includes(seccionSeleccionada.clave) && (
                                <div className="pagina-web-form-group">

                                    <label htmlFor="web-contenido">
                                        Descripción / Contenido
                                    </label>

                                    <textarea
                                        id="web-contenido"
                                        rows="5"
                                        value={formularioEdicion.contenido}
                                        onChange={(e) =>
                                            actualizarCampo(
                                                'contenido',
                                                e.target.value
                                            )
                                        }
                                        placeholder="Escribe el contenido de esta sección"
                                    />
                                </div>
                            )}


                            {/* =====================================
                                ADMINISTRACIÓN DE LA FOTOGRAFÍA ÚNICA DE NOSOTROS
                                ===================================== */}
                            {seccionSeleccionada.clave === 'nosotros' && (() => {
                                const contenidoNosotros = obtenerContenido('nosotros');
                                const rutaFotografia = contenidoNosotros?.imagen;

                                return (
                                    <div className="pagina-web-form-group pagina-web-carrusel-admin">
                                        <div className="pagina-web-carrusel-titulo">
                                            <div>
                                                <label>Fotografía de Nosotros</label>
                                                <p>
                                                    Administra una sola fotografía fija que se mostrará
                                                    en la sección Nosotros de la página pública.
                                                </p>
                                            </div>
                                        </div>

                                        {rutaFotografia ? (
                                            <div className="pagina-web-carrusel-item">
                                                <img
                                                    src={obtenerUrlImagenCMS(rutaFotografia)}
                                                    alt="Fotografía actual de la sección Nosotros"
                                                />

                                                <div className="pagina-web-carrusel-item-info">
                                                    <strong>Fotografía actual</strong>

                                                    <div className="pagina-web-carrusel-item-acciones">
                                                        <label className="pagina-web-carrusel-btn-cambiar">
                                                            Reemplazar fotografía
                                                            <input
                                                                type="file"
                                                                accept="image/jpeg,image/png"
                                                                hidden
                                                                disabled={procesandoImagenes}
                                                                onChange={(e) => {
                                                                    const archivo = e.target.files?.[0];
                                                                    e.target.value = '';
                                                                    if (archivo) guardarImagenNosotros(archivo);
                                                                }}
                                                            />
                                                        </label>

                                                        <button
                                                            type="button"
                                                            className="pagina-web-carrusel-btn-eliminar"
                                                            disabled={procesandoImagenes}
                                                            onClick={() => {
                                                                setAccionImagenPendiente({ tipo: 'eliminarNosotros' });
                                                                setAlerta({
                                                                    tipo: 'confirm',
                                                                    titulo: '¿Eliminar fotografía?',
                                                                    mensaje: 'La fotografía dejará de mostrarse en la sección Nosotros de la página pública.',
                                                                });
                                                            }}
                                                        >
                                                            Eliminar fotografía
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="pagina-web-carrusel-panel">
                                                <div>
                                                    <strong>Aún no hay una fotografía</strong>
                                                    <p>
                                                        Selecciona una imagen JPG o PNG de máximo 5 MB.
                                                    </p>
                                                </div>

                                                <label className="pagina-web-carrusel-btn-agregar">
                                                    Agregar fotografía
                                                    <input
                                                        type="file"
                                                        accept="image/jpeg,image/png"
                                                        hidden
                                                        disabled={procesandoImagenes}
                                                        onChange={(e) => {
                                                            const archivo = e.target.files?.[0];
                                                            e.target.value = '';
                                                            if (archivo) guardarImagenNosotros(archivo);
                                                        }}
                                                    />
                                                </label>
                                            </div>
                                        )}

                                        {procesandoImagenes && (
                                            <p className="pagina-web-carrusel-archivos">
                                                Procesando fotografía...
                                            </p>
                                        )}
                                    </div>
                                );
                            })()}


                            {/* =====================================
                                ADMINISTRACIÓN DEL CONTACTO PÚBLICO
                                Estos datos se muestran también en el footer.
                                ===================================== */}
                            {seccionSeleccionada.clave === 'contacto' && (
                                <div className="pagina-web-contacto-admin">
                                    <div className="pagina-web-contacto-nota">
                                        Los datos que captures aquí se reflejarán automáticamente en la sección Contacto y en el apartado Información del pie de página.
                                    </div>

                                    <div className="pagina-web-contacto-grid">
                                        <div className="pagina-web-contacto-campo pagina-web-contacto-campo-completo">
                                            <label htmlFor="contacto-direccion">Dirección de la clínica</label>
                                            <textarea
                                                id="contacto-direccion"
                                                rows="2"
                                                value={formularioContacto.direccion}
                                                onChange={(e) => actualizarCampoContacto('direccion', e.target.value)}
                                                placeholder="Escribe la dirección completa"
                                                maxLength={500}
                                            />
                                        </div>

                                        <div className="pagina-web-contacto-campo">
                                            <label htmlFor="contacto-telefono">Teléfono de contacto</label>
                                            <input
                                                id="contacto-telefono"
                                                type="tel"
                                                value={formularioContacto.telefono}
                                                onChange={(e) => actualizarCampoContacto('telefono', e.target.value)}
                                                placeholder="Ej. 963 146 8536"
                                                maxLength={30}
                                            />
                                        </div>

                                        <div className="pagina-web-contacto-campo">
                                            <label htmlFor="contacto-horario-semana">Horario de lunes a viernes</label>
                                            <input
                                                id="contacto-horario-semana"
                                                type="text"
                                                value={formularioContacto.horarioSemana}
                                                onChange={(e) => actualizarCampoContacto('horarioSemana', e.target.value)}
                                                placeholder="Ej. 9:00 a. m. – 5:00 p. m."
                                                maxLength={120}
                                            />
                                        </div>

                                        <div className="pagina-web-contacto-campo pagina-web-contacto-campo-completo">
                                            <label htmlFor="contacto-horario-sabado">Horario de sábado</label>
                                            <input
                                                id="contacto-horario-sabado"
                                                type="text"
                                                value={formularioContacto.horarioSabado}
                                                onChange={(e) => actualizarCampoContacto('horarioSabado', e.target.value)}
                                                placeholder="Ej. 9:00 a. m. – 2:00 p. m. o Cerrado"
                                                maxLength={120}
                                            />
                                        </div>

                                        <div className="pagina-web-contacto-campo pagina-web-contacto-campo-completo">
                                            <label htmlFor="contacto-enlace-maps">Enlace de Google Maps para «Cómo llegar»</label>
                                            <input
                                                id="contacto-enlace-maps"
                                                type="url"
                                                value={formularioContacto.enlaceMaps}
                                                onChange={(e) => actualizarCampoContacto('enlaceMaps', e.target.value)}
                                                placeholder="https://maps.app.goo.gl/..."
                                                maxLength={1000}
                                            />
                                        </div>

                                        <div className="pagina-web-contacto-campo pagina-web-contacto-campo-completo">
                                            <label htmlFor="contacto-mapa-embed">URL para mostrar el mapa de Google Maps</label>
                                            <input
                                                id="contacto-mapa-embed"
                                                type="url"
                                                value={formularioContacto.mapaEmbedUrl}
                                                onChange={(e) => actualizarCampoContacto('mapaEmbedUrl', e.target.value)}
                                                placeholder="https://www.google.com/maps/embed?..."
                                                maxLength={1500}
                                            />
                                            <small>En Google Maps selecciona Compartir → Insertar un mapa → copia únicamente la URL que aparece dentro de src, no todo el código iframe.</small>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* =====================================
                                ADMINISTRACIÓN DEL CARRUSEL HERO
                                ===================================== */}

                            {seccionSeleccionada.clave === 'hero' && (() => {
                                const imagenesActuales = Array.isArray(obtenerContenido('hero')?.imagenes)
                                    ? obtenerContenido('hero').imagenes
                                    : [];
                                const cantidadActual = imagenesActuales.length;

                                return (
                                    <div className="pagina-web-form-group pagina-web-carrusel-admin">
                                        <div className="pagina-web-carrusel-titulo">
                                            <div>
                                                <label>Imágenes del carrusel principal</label>
                                                <p>Administra hasta cuatro fotografías que se mostrarán en la portada pública.</p>
                                            </div>
                                            <span className="pagina-web-carrusel-contador">{cantidadActual}/4</span>
                                        </div>

                                        {imagenesActuales.length > 0 ? (
                                            <div className="pagina-web-carrusel-grid">
                                                {imagenesActuales.map((imagen, index) => (
                                                    <div className="pagina-web-carrusel-item" key={imagen.id_imagen || imagen.id || index}>
                                                        <img
                                                            src={obtenerUrlImagenCMS(imagen.url || imagen.ruta)}
                                                            alt={`Imagen ${index + 1} del carrusel`}
                                                        />
                                                        <div className="pagina-web-carrusel-item-info">
                                                            <strong>Imagen {index + 1}</strong>
                                                            <div className="pagina-web-carrusel-item-acciones">
                                                                <label className="pagina-web-carrusel-btn-cambiar">
                                                                    Reemplazar
                                                                    <input
                                                                        type="file"
                                                                        accept="image/jpeg,image/png,image/webp"
                                                                        disabled={procesandoImagenes || !imagen.id_imagen}
                                                                        onChange={(e) => {
                                                                            const archivo = e.target.files?.[0];
                                                                            if (archivo) reemplazarImagenHero(imagen.id_imagen, archivo);
                                                                            e.target.value = '';
                                                                        }}
                                                                    />
                                                                </label>
                                                                <button
                                                                    type="button"
                                                                    className="pagina-web-carrusel-btn-eliminar"
                                                                    disabled={procesandoImagenes || !imagen.id_imagen}
                                                                    onClick={() => {
                                                                        setAccionImagenPendiente({ tipo: 'eliminar', id: imagen.id_imagen });
                                                                        setAlerta({
                                                                            tipo: 'confirm',
                                                                            titulo: '¿Eliminar esta imagen?',
                                                                            mensaje: 'La fotografía dejará de mostrarse en el carrusel de la página pública.',
                                                                        });
                                                                    }}
                                                                >
                                                                    Eliminar
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="pagina-web-carrusel-vacio">
                                                Todavía no hay fotografías cargadas. Puedes agregar hasta cuatro imágenes.
                                            </p>
                                        )}

                                        <input
                                            ref={inputAgregarTrasEliminarRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            style={{ display: 'none' }}
                                            disabled={procesandoImagenes || cantidadActual >= 4}
                                            onChange={async (e) => {
                                                const archivo = e.target.files?.[0];
                                                e.target.value = '';
                                                if (!archivo) return;
                                                try {
                                                    validarArchivosCarrusel([archivo]);
                                                    const actuales = obtenerContenido('hero')?.imagenes || [];
                                                    if (actuales.length >= 4) {
                                                        throw new Error('El carrusel ya tiene cuatro imágenes.');
                                                    }
                                                    setProcesandoImagenes(true);
                                                    const datos = new FormData();
                                                    datos.append('imagenes[]', archivo);
                                                    await api.post('/web/contenido/hero/imagenes', datos);
                                                    await recargarDespuesDeImagen('La nueva fotografía se agregó correctamente.');
                                                } catch (error) {
                                                    setAlerta({
                                                        tipo: 'error',
                                                        titulo: 'No se pudo agregar la imagen',
                                                        mensaje: error.response?.data?.message || error.message || 'Ocurrió un error al cargar la fotografía.',
                                                    });
                                                } finally {
                                                    setProcesandoImagenes(false);
                                                }
                                            }}
                                        />

                                        <div className="pagina-web-carrusel-panel">
                                            <div>
                                                <strong>Agregar imágenes</strong>
                                                <p>Selecciona una o varias fotografías. Puedes agregar {Math.max(0, 4 - cantidadActual)} más.</p>
                                            </div>
                                            <input
                                                ref={inputAgregarImagenesRef}
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                multiple
                                                hidden
                                                disabled={procesandoImagenes || cantidadActual >= 4}
                                                onChange={(e) => {
                                                    const archivos = Array.from(e.target.files || []);
                                                    setImagenesNuevasHero(archivos);
                                                    e.target.value = '';
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className="pagina-web-carrusel-btn-seleccionar"
                                                disabled={procesandoImagenes || cantidadActual >= 4}
                                                onClick={() => inputAgregarImagenesRef.current?.click()}
                                            >
                                                Elegir fotografías
                                            </button>
                                            {imagenesNuevasHero.length > 0 && (
                                                <p className="pagina-web-carrusel-archivos">
                                                    {imagenesNuevasHero.length} archivo(s) seleccionado(s): {imagenesNuevasHero.map((archivo) => archivo.name).join(', ')}
                                                </p>
                                            )}
                                            <button
                                                type="button"
                                                className="pagina-web-carrusel-btn-agregar"
                                                disabled={procesandoImagenes || imagenesNuevasHero.length === 0}
                                                onClick={agregarImagenesHero}
                                            >
                                                {procesandoImagenes ? 'Procesando...' : 'Agregar al carrusel'}
                                            </button>
                                        </div>

                                    </div>
                                );
                            })()}


                            {/* =====================================
                                ADMINISTRACIÓN DEL CARRUSEL DE INSTALACIONES
                                ===================================== */}

                            {seccionSeleccionada.clave === 'consejos' && (() => {
                                const cantidadTotal = imagenesInstalacionesEdicion.length + imagenesNuevasInstalaciones.length;

                                return (
                                    <div className="pagina-web-form-group pagina-web-carrusel-admin pagina-web-instalaciones-admin">
                                        <div className="pagina-web-carrusel-titulo">
                                            <div>
                                                <label>Fotografías de las instalaciones</label>
                                                <p>Agrega hasta cuatro fotografías. Cada una puede tener su propia descripción, que aparecerá sobre la imagen en la página pública.</p>
                                            </div>
                                            <span className="pagina-web-carrusel-contador">{cantidadTotal}/4</span>
                                        </div>

                                        {cantidadTotal === 0 ? (
                                            <p className="pagina-web-carrusel-vacio">
                                                Todavía no hay fotografías cargadas. Puedes elegir hasta cuatro imágenes.
                                            </p>
                                        ) : (
                                            <div className="pagina-web-carrusel-grid pagina-web-instalaciones-grid">
                                                {imagenesInstalacionesEdicion.map((imagen, index) => (
                                                    <div className="pagina-web-carrusel-item pagina-web-instalacion-item" key={`actual-${imagen.id_imagen}`}>
                                                        <img
                                                            src={imagen.previewUrl || obtenerUrlImagenCMS(imagen.url || imagen.ruta)}
                                                            alt={`Fotografía ${index + 1} de instalaciones`}
                                                        />
                                                        <div className="pagina-web-carrusel-item-info">
                                                            <strong>Fotografía {index + 1}</strong>
                                                            <label className="pagina-web-instalacion-label" htmlFor={`descripcion-instalacion-${imagen.id_imagen}`}>
                                                                Descripción que aparecerá sobre la imagen
                                                            </label>
                                                            <textarea
                                                                id={`descripcion-instalacion-${imagen.id_imagen}`}
                                                                className="pagina-web-instalacion-descripcion"
                                                                rows="3"
                                                                maxLength="1000"
                                                                value={imagen.descripcion}
                                                                onChange={(e) => actualizarDescripcionInstalacion(imagen.id_imagen, e.target.value)}
                                                                placeholder="Ej. Ambiente cómodo mientras esperas tu turno, con café y agua para que disfrutes tu visita."
                                                            />
                                                            <div className="pagina-web-carrusel-item-acciones">
                                                                <label className="pagina-web-carrusel-btn-cambiar">
                                                                    Cambiar fotografía
                                                                    <input
                                                                        type="file"
                                                                        accept="image/jpeg,image/png,image/webp"
                                                                        disabled={guardando}
                                                                        onChange={(e) => {
                                                                            const archivo = e.target.files?.[0];
                                                                            reemplazarImagenInstalacionesPendiente(imagen.id_imagen, archivo);
                                                                            e.target.value = '';
                                                                        }}
                                                                    />
                                                                </label>
                                                                <button
                                                                    type="button"
                                                                    className="pagina-web-carrusel-btn-eliminar"
                                                                    disabled={guardando}
                                                                    onClick={() => quitarImagenInstalacionesPendiente(imagen.id_imagen)}
                                                                >
                                                                    Quitar
                                                                </button>
                                                            </div>
                                                            {imagen.archivo && (
                                                                <p className="pagina-web-carrusel-archivos">Nueva fotografía seleccionada: {imagen.archivo.name}. Se aplicará al presionar Guardar cambios.</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}

                                                {imagenesNuevasInstalaciones.map((imagen, index) => (
                                                    <div className="pagina-web-carrusel-item pagina-web-instalacion-item pagina-web-instalacion-nueva" key={imagen.idTemporal}>
                                                        <img src={imagen.previewUrl} alt={`Nueva fotografía ${index + 1} de instalaciones`} />
                                                        <div className="pagina-web-carrusel-item-info">
                                                            <strong>Nueva fotografía {index + 1}</strong>
                                                            <label className="pagina-web-instalacion-label" htmlFor={`descripcion-instalacion-nueva-${imagen.idTemporal}`}>
                                                                Descripción que aparecerá sobre la imagen
                                                            </label>
                                                            <textarea
                                                                id={`descripcion-instalacion-nueva-${imagen.idTemporal}`}
                                                                className="pagina-web-instalacion-descripcion"
                                                                rows="3"
                                                                maxLength="1000"
                                                                value={imagen.descripcion}
                                                                onChange={(e) => actualizarDescripcionInstalacion(imagen.idTemporal, e.target.value, true)}
                                                                placeholder="Ej. Ambiente cómodo mientras esperas tu turno, con café y agua para que disfrutes tu visita."
                                                            />
                                                            <div className="pagina-web-carrusel-item-acciones">
                                                                <button
                                                                    type="button"
                                                                    className="pagina-web-carrusel-btn-eliminar"
                                                                    disabled={guardando}
                                                                    onClick={() => quitarImagenNuevaInstalaciones(imagen.idTemporal)}
                                                                >
                                                                    Quitar fotografía
                                                                </button>
                                                            </div>
                                                            <p className="pagina-web-carrusel-archivos">{imagen.archivo.name}. Se agregará al presionar Guardar cambios.</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="pagina-web-carrusel-panel pagina-web-instalaciones-selector">
                                            <div>
                                                <strong>Agregar fotografías</strong>
                                                <p>Selecciona una o varias imágenes. Puedes agregar {Math.max(0, 4 - cantidadTotal)} más. Cada foto nueva tendrá su propio campo de descripción.</p>
                                            </div>
                                            <input
                                                ref={inputAgregarInstalacionesRef}
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                multiple
                                                hidden
                                                disabled={guardando || cantidadTotal >= 4}
                                                onChange={seleccionarImagenNuevaInstalaciones}
                                            />
                                            <button
                                                type="button"
                                                className="pagina-web-carrusel-btn-agregar pagina-web-instalaciones-btn-elegir"
                                                disabled={guardando || cantidadTotal >= 4}
                                                onClick={() => inputAgregarInstalacionesRef.current?.click()}
                                            >
                                                Elegir fotografías
                                            </button>
                                            <p className="pagina-web-instalaciones-guardar-ayuda">Los cambios de fotografías y descripciones se guardarán únicamente al presionar el botón «Guardar cambios» al final del formulario.</p>
                                        </div>
                                    </div>
                                );
                            })()}


                            {/* =====================================
                                VISIBILIDAD DE LA SECCIÓN
                                ===================================== */}

                            <div className="pagina-web-form-group">

                                <label>
                                    Visibilidad de la sección
                                </label>

                                <label className="pagina-web-checkbox">

                                    <input
                                        type="checkbox"
                                        checked={formularioEdicion.visible}
                                        onChange={(e) =>
                                            actualizarCampo(
                                                'visible',
                                                e.target.checked
                                            )
                                        }
                                        disabled={guardando}
                                    />

                                    Mostrar sección en la página pública

                                </label>

                            </div>


                        </div>


                        {/* -----------------------------------------
                            14.4.3 FOOTER DEL MODAL DE EDICIÓN
                            ----------------------------------------- */}

                        <div className="pagina-web-modal-footer">

                            {/* Botón cancelar */}
                            <button
                                type="button"
                                className="pagina-web-btn-cancelar"
                                onClick={cerrarModal}
                                disabled={guardando || procesandoImagenes}
                            >
                                Cancelar
                            </button>


                            {/* Botón que ABRE la alerta personalizada */}
                            <button
                                type="button"
                                className="pagina-web-btn-guardar"
                                onClick={() =>
                                    setAlerta({
                                        tipo: 'confirm',
                                        titulo: '¿Guardar cambios?',
                                        mensaje: 'Estás a punto de actualizar el contenido de tu página web.',
                                    })
                                }
                                disabled={guardando}
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : 'Guardar cambios'}
                            </button>

                        </div>

                    </div>
                </div>
            )}


            {/* =================================================
                15. ALERTA COMPARTIDA DENTAL ROMO
                ================================================= */}

            {alerta && (
                <AlertaDentalRomo
                    tipo={alerta.tipo}
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    confirmar={alerta.tipo === 'confirm'}
                    textoCancelar="Cancelar"
                    textoConfirmar={
                        alerta.tipo === 'confirm'
                            ? (accionImagenPendiente?.tipo === 'eliminarNosotros'
                                ? 'Sí, eliminar'
                                : (accionImagenPendiente ? 'Sí, continuar' : 'Sí, guardar'))
                            : 'Aceptar'
                    }
                    procesando={guardando || procesandoImagenes}
                    alCancelar={() => {
                        setAlerta(null);
                        setAccionImagenPendiente(null);
                        setAccionServicioPendiente(null);
                    }}
                    alConfirmar={() => {
                        if (alerta.tipo === 'confirm' && accionImagenPendiente?.tipo === 'eliminarNosotros') {
                            eliminarImagenNosotros();
                        } else if (alerta.tipo === 'confirm' && accionImagenPendiente?.tipo === 'eliminar') {
                            eliminarImagenHero(accionImagenPendiente.id);
                        } else if (alerta.tipo === 'confirm' && accionImagenPendiente?.tipo === 'agregarDespuesEliminar') {
                            setAlerta(null);
                            setAccionImagenPendiente(null);
                            inputAgregarTrasEliminarRef.current?.click();
                        } else if (alerta.tipo === 'confirm' && accionServicioPendiente) {
                            setAlerta(null);
                            eliminarServicio();
                        } else if (alerta.tipo === 'confirm') {
                            guardarCambios();
                        } else if (alerta.tipo === 'success') {
                            setAlerta(null);
                            if (modalServicios) {
                                // El editor de Servicios conserva su comportamiento actual.
                            } else {
                                cerrarModal();
                            }
                        } else {
                            setAlerta(null);
                        }
                    }}
                />
            )}
        </div>
    );
};
// ============================================================
// 16. EXPORTAR COMPONENTE
// ============================================================
export default PaginaWebDoctora;
