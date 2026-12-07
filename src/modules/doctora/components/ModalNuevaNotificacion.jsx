/* Se importan los hooks necesarios para manejar el formulario. */
import {
    useEffect,
    useState
} from 'react';

/* Se importan los iconos utilizados en el encabezado del modal. */
import {
    X,
    BellPlus
} from 'lucide-react';

/* Se importan los estilos correspondientes al formulario. */
import '../styles/ModalNuevaNotificacion.css';

/* Se importa el buscador reutilizable para seleccionar registros relacionados. */
import BuscadorRelacion from './BuscadorRelacion';

/* Se importa Axios configurado para comunicarse con Laravel. */
import api from '../../../api/axios';

/* Se importa la alerta reutilizable utilizada en el módulo de Pagos. */
import AlertaDentalRomo from '../components/AlertaDentalRomo';

/* Se crea el componente utilizado para registrar una nueva notificación. */
const ModalNuevaNotificacion = ({
    cerrarModal,
    alGuardar,
    notificacionEditar = null
}) => {

    /*
    |--------------------------------------------------------------------------
    | ESTADOS DEL FORMULARIO
    |--------------------------------------------------------------------------
    */

    /* Se almacena el tipo de notificación seleccionado. */
    const [
        tipoNotificacion,
        setTipoNotificacion
    ] = useState(null);

    /* Se almacena el paciente seleccionado. */
    const [
        paciente,
        setPaciente
    ] = useState(null);

    /* Se almacena la cita relacionada seleccionada. */
    const [
        citaSel,
        setCitaSel
    ] = useState(null);

    /* Se almacena el pago relacionado seleccionado. */
    const [
        pago,
        setPago
    ] = useState(null);

    /* Se almacena el título de la notificación. */
    const [
        titulo,
        setTitulo
    ] = useState('');

    /* Se almacena el mensaje de la notificación. */
    const [
        mensaje,
        setMensaje
    ] = useState('');

    /* Se almacena la fecha programada. */
    const [
        fechaProgramada,
        setFechaProgramada
    ] = useState('');

    /* Se almacena el estado seleccionado. */
    const [
        estado,
        setEstado
    ] = useState('');

    /* Se almacenan las opciones obtenidas desde Laravel. */
    const [
        opciones,
        setOpciones
    ] = useState({

        tipos: [],

        pacientes: [],

        citas: [],

        pagos: [],

        estatus: []

    });

    /* Se almacenan los errores de validación. */
    const [
        errores,
        setErrores
    ] = useState({});

    /* Se controla la carga de las opciones. */
    const [
        cargandoOpciones,
        setCargandoOpciones
    ] = useState(true);

    /* Se controla el proceso de guardado. */
    const [
        guardando,
        setGuardando
    ] = useState(false);

    /* Se controla la alerta general de Dental Romo. */
    const [alerta, setAlerta] = useState(null);

    /* Se almacena la acción que se ejecutará al cerrar la alerta. */
    const [accionAlerta, setAccionAlerta] = useState(null);


    /*
    |--------------------------------------------------------------------------
    | ALERTAS GENERALES
    |--------------------------------------------------------------------------
    */

    /* Se muestra una alerta general sin modificar los errores por campo. */
    const mostrarAlerta = (
        tipo,
        titulo,
        mensaje,
        accion = null
    ) => {

        setAlerta({

            tipo,

            titulo,

            mensaje,

            textoConfirmar: 'Aceptar'

        });

        setAccionAlerta(() => accion);

    };


    /* Se cierra la alerta y se ejecuta la acción posterior si existe. */
    const cerrarAlerta = () => {

        const accion = accionAlerta;

        setAlerta(null);

        setAccionAlerta(null);

        if (typeof accion === 'function') {

            accion();

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CONSULTAR OPCIONES DEL FORMULARIO
    |--------------------------------------------------------------------------
    */

    const cargarOpciones = async () => {

        try {

            setCargandoOpciones(true);

            const respuesta = await api.get(
                '/doctora/notificaciones/opciones'
            );

            const datos = respuesta.data?.data || {};


            /*
            |--------------------------------------------------------------------------
            | TIPOS DE NOTIFICACIONES
            |--------------------------------------------------------------------------
            */

            const tipos = (
                datos.tipos || []
            ).map((tipo) => ({

                ...tipo,

                id: Number(tipo.id),

                label: tipo.nombre

            }));


            /*
            |--------------------------------------------------------------------------
            | PACIENTES
            |--------------------------------------------------------------------------
            */

            const pacientes = (
                datos.pacientes || []
            ).map((paciente) => ({

                ...paciente,

                id: Number(paciente.id),

                label: paciente.nombre_completo ||
                    `${paciente.nombre} ${paciente.apellidos}`

            }));


            /*
            |--------------------------------------------------------------------------
            | CITAS
            |--------------------------------------------------------------------------
            */

            const citas = (
                datos.citas || []
            ).map((cita) => ({

                ...cita,

                id: Number(cita.id),

                id_paciente: Number(cita.id_paciente),

                label: `${cita.nombre_paciente} - ${cita.fecha} ${String(
                    cita.hora || ''
                ).slice(0, 5)} - ${cita.motivo || 'Cita'}`

            }));


            /*
            |--------------------------------------------------------------------------
            | PAGOS
            |--------------------------------------------------------------------------
            */

            const pagos = (
                datos.pagos || []
            ).map((pago) => ({

                ...pago,

                id: Number(pago.id),

                id_paciente: Number(pago.id_paciente),

                label: `${pago.nombre_paciente} - ${pago.concepto} - $${Number(
                    pago.monto_abono || 0
                ).toFixed(2)}`

            }));


            /*
            |--------------------------------------------------------------------------
            | ESTATUS
            |--------------------------------------------------------------------------
            */

            const estatus = (
                datos.estatus || []
            ).map((estatus) => ({

                ...estatus,

                id: Number(estatus.id),

                label: estatus.nombre

            }));


            /*
            |--------------------------------------------------------------------------
            | GUARDAR OPCIONES
            |--------------------------------------------------------------------------
            */

            setOpciones({

                tipos,

                pacientes,

                citas,

                pagos,

                estatus

            });

        } catch (error) {

            console.error(
                'Error al cargar opciones de notificaciones:',
                error
            );

            mostrarAlerta(
                'error',
                'No fue posible cargar las opciones',
                error.response?.data?.mensaje ||
                'No fue posible cargar las opciones del formulario.'
            );

        } finally {

            setCargandoOpciones(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | CARGA INICIAL
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        cargarOpciones();

    }, []);

    /*
    |--------------------------------------------------------------------------
    | CARGAR DATOS DE LA NOTIFICACIÓN SELECCIONADA PARA EDITAR
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        if (!notificacionEditar || cargandoOpciones) {
            return;
        }

        const tipoSeleccionado = opciones.tipos.find(
            (tipo) => Number(tipo.id) === Number(
                notificacionEditar.id_tipo_notificacion
            )
        ) || null;

        const pacienteSeleccionado = opciones.pacientes.find(
            (item) => Number(item.id) === Number(
                notificacionEditar.id_paciente
            )
        ) || null;

        const citaSeleccionada = opciones.citas.find(
            (item) => Number(item.id) === Number(
                notificacionEditar.id_cita
            )
        ) || null;

        const pagoSeleccionado = opciones.pagos.find(
            (item) => Number(item.id) === Number(
                notificacionEditar.id_pago
            )
        ) || null;

        setTipoNotificacion(tipoSeleccionado);
        setPaciente(pacienteSeleccionado);
        setCitaSel(citaSeleccionada);
        setPago(pagoSeleccionado);
        setTitulo(notificacionEditar.titulo || '');
        setMensaje(notificacionEditar.mensaje || '');
        setFechaProgramada(
            notificacionEditar.fecha_programada
                ? String(notificacionEditar.fecha_programada)
                    .replace(' ', 'T')
                    .slice(0, 16)
                : ''
        );
        setEstado(
            notificacionEditar.id_estatus != null
                ? String(notificacionEditar.id_estatus)
                : ''
        );

    }, [notificacionEditar, cargandoOpciones, opciones]);



    /*
    |--------------------------------------------------------------------------
    | OPCIONES RELACIONADAS CON EL PACIENTE
    |--------------------------------------------------------------------------
    */

    /* Se muestran las citas correspondientes al paciente seleccionado. */
    const citasPaciente = opciones.citas.filter((cita) => {

        if (!paciente) {

            return true;

        }

        return (

            Number(cita.id_paciente) ===
            Number(paciente.id)

        );

    });


    /* Se muestran los pagos correspondientes al paciente seleccionado. */
    const pagosPaciente = opciones.pagos.filter((pago) => {

        if (!paciente) {

            return true;

        }

        return (

            Number(pago.id_paciente) ===
            Number(paciente.id)

        );

    });


    /*
    |--------------------------------------------------------------------------
    | CAMBIAR PACIENTE
    |--------------------------------------------------------------------------
    */

    const cambiarPaciente = (nuevoPaciente) => {

        /* Se impide seleccionar pacientes inactivos al registrar una notificación nueva. */
        if (
            !notificacionEditar &&
            nuevoPaciente &&
            Number(nuevoPaciente.id_estatus) === 2
        ) {
            setErrores((erroresAnteriores) => ({
                ...erroresAnteriores,
                paciente: 'No se puede registrar una notificación para un paciente inactivo.'
            }));

            return;
        }

        setPaciente(nuevoPaciente);

        /* Se limpian las relaciones anteriores. */
        setCitaSel(null);

        setPago(null);

        /* Se eliminan los errores relacionados. */
        setErrores((erroresAnteriores) => ({

            ...erroresAnteriores,

            paciente: '',

            cita: '',

            pago: ''

        }));

    };


    /*
    |--------------------------------------------------------------------------
    | VALIDAR FORMULARIO
    |--------------------------------------------------------------------------
    */

    const validarFormulario = () => {

        const nuevosErrores = {};


        /* Se valida el tipo de notificación. */
        if (!tipoNotificacion?.id) {

            nuevosErrores.tipoNotificacion =
                'Debes seleccionar un tipo de notificación.';

        }


        /* Se valida el paciente. */
        if (!paciente?.id) {

            nuevosErrores.paciente =
                'Debes seleccionar un paciente.';

        }

        /* Se impide registrar notificaciones nuevas para pacientes inactivos. */
        if (
            !notificacionEditar &&
            paciente &&
            Number(paciente.id_estatus) === 2
        ) {
            nuevosErrores.paciente =
                'No se puede registrar una notificación para un paciente inactivo.';
        }


        /* Se valida el título. */
        if (!titulo.trim()) {

            nuevosErrores.titulo =
                'El título es obligatorio.';

        }


        /* Se valida el mensaje. */
        if (!mensaje.trim()) {

            nuevosErrores.mensaje =
                'El mensaje es obligatorio.';

        }


        /* Se valida el estado. */
        if (!estado) {

            nuevosErrores.estado =
                'Debes seleccionar un estado.';

        }


        /* Se verifica que la cita pertenezca al paciente seleccionado. */
        if (
            citaSel &&
            paciente &&
            Number(citaSel.id_paciente) !==
            Number(paciente.id)
        ) {

            nuevosErrores.cita =
                'La cita seleccionada no corresponde al paciente.';

        }


        /* Se verifica que el pago pertenezca al paciente seleccionado. */
        if (
            pago &&
            paciente &&
            Number(pago.id_paciente) !==
            Number(paciente.id)
        ) {

            nuevosErrores.pago =
                'El pago seleccionado no corresponde al paciente.';

        }


        setErrores(nuevosErrores);

        return (

            Object.keys(nuevosErrores).length === 0

        );

    };


    /*
    |--------------------------------------------------------------------------
    | GUARDAR NOTIFICACIÓN
    |--------------------------------------------------------------------------
    */

    const guardarNotificacion = async (e) => {

        /* Se evita que el formulario recargue la página. */
        e.preventDefault();


        /* Se evita enviar el formulario mientras se están cargando opciones. */
        if (cargandoOpciones) {

            return;

        }


        /* Se valida la información ingresada. */
        if (!validarFormulario()) {

            return;

        }


        try {

            setGuardando(true);


            /*
            |--------------------------------------------------------------------------
            | DATOS QUE SE ENVÍAN A LARAVEL
            |--------------------------------------------------------------------------
            */

            const datosNotificacion = {

                id_tipo_notificacion: Number(
                    tipoNotificacion.id
                ),

                id_paciente: Number(
                    paciente.id
                ),

                id_cita: citaSel
                    ? Number(citaSel.id)
                    : null,

                id_pago: pago
                    ? Number(pago.id)
                    : null,

                titulo: titulo.trim(),

                mensaje: mensaje.trim(),

                fecha_programada: fechaProgramada
                    ? fechaProgramada.replace('T', ' ') + ':00'
                    : null,

                id_estatus: Number(estado)

            };


            /*
            |--------------------------------------------------------------------------
            | PETICIÓN POST
            |--------------------------------------------------------------------------
            */

            const respuesta = notificacionEditar
                ? await api.put(
                    `/doctora/notificaciones/${notificacionEditar.id_notificacion}`,
                    datosNotificacion
                )
                : await api.post(
                    '/doctora/notificaciones',
                    datosNotificacion
                );


            /*
            |--------------------------------------------------------------------------
            | RESPUESTA EXITOSA
            |--------------------------------------------------------------------------
            */

            if (respuesta.data?.success) {

                mostrarAlerta(
                    'success',
                    notificacionEditar
                        ? '¡Notificación actualizada!'
                        : '¡Notificación registrada!',
                    respuesta.data?.mensaje ||
                    (notificacionEditar
                        ? 'La notificación se actualizó correctamente.'
                        : 'La notificación se registró correctamente.'),
                    () => {

                        /* Se actualiza la tabla principal. */
                        if (typeof alGuardar === 'function') {

                            alGuardar();

                        } else {

                            cerrarModal();

                        }

                    }
                );

            } else {

                mostrarAlerta(
                    'error',
                    notificacionEditar
                        ? 'No se pudo actualizar'
                        : 'No se pudo registrar',
                    respuesta.data?.mensaje ||
                    (notificacionEditar
                        ? 'No fue posible actualizar la notificación.'
                        : 'No fue posible registrar la notificación.')
                );

            }

        } catch (error) {

            console.error(
                'Error al guardar la notificación:',
                error
            );


            /*
            |--------------------------------------------------------------------------
            | ERRORES DE VALIDACIÓN DE LARAVEL
            |--------------------------------------------------------------------------
            */

            if (
                error.response?.status === 422 &&
                error.response?.data?.errores
            ) {

                const erroresBackend = (
                    error.response.data.errores
                );

                const nuevosErrores = {};


                Object.entries(erroresBackend).forEach(
                    ([campo, mensajes]) => {

                        const mensajeError = Array.isArray(mensajes)
                            ? mensajes[0]
                            : mensajes;


                        if (
                            campo === 'id_tipo_notificacion'
                        ) {

                            nuevosErrores.tipoNotificacion =
                                mensajeError;

                        } else if (
                            campo === 'id_paciente'
                        ) {

                            nuevosErrores.paciente =
                                mensajeError;

                        } else if (
                            campo === 'id_cita'
                        ) {

                            nuevosErrores.cita =
                                mensajeError;

                        } else if (
                            campo === 'id_pago'
                        ) {

                            nuevosErrores.pago =
                                mensajeError;

                        } else if (
                            campo === 'id_estatus'
                        ) {

                            nuevosErrores.estado =
                                mensajeError;

                        } else {

                            nuevosErrores[campo] =
                                mensajeError;

                        }

                    }
                );


                /* Se conservan los errores debajo de cada campo. */
                setErrores(nuevosErrores);


                /* Se muestra la alerta general de validación. */
                mostrarAlerta(
                    'error',
                    'Verifica los datos',
                    error.response.data?.mensaje ||
                    'Verifica los datos del formulario.'
                );

            } else {

                /* Se muestra el error general sin alterar el formulario. */
                mostrarAlerta(
                    'error',
                    'Ocurrió un error',
                    error.response?.data?.mensaje ||
                    error.response?.data?.message ||
                    error.message ||
                    (notificacionEditar
                        ? 'Ocurrió un error al actualizar la notificación.'
                        : 'Ocurrió un error al registrar la notificación.')
                );

            }

        } finally {

            setGuardando(false);

        }

    };


    /*
    |--------------------------------------------------------------------------
    | RETORNAR FORMULARIO
    |--------------------------------------------------------------------------
    */

    return (

        <div className="notification-modal-overlay">

            <div className="notification-modal">

                {/* ENCABEZADO DEL MODAL */}

                <div className="notification-modal-header">

                    <div className="notification-modal-icon">

                        <BellPlus size={22} />

                    </div>

                    <div className="notification-modal-title">

                        <h2>
                            {notificacionEditar
                                ? 'Editar notificación'
                                : 'Nueva notificación'}
                        </h2>

                        {notificacionEditar && (
                            <p className="notification-edit-patient">
                                Paciente: {
                                    notificacionEditar.nombre_paciente ||
                                    notificacionEditar.nombre_completo_paciente ||
                                    notificacionEditar.paciente?.nombre_completo ||
                                    notificacionEditar.paciente?.nombre ||
                                    paciente?.label ||
                                    'Paciente seleccionado'
                                }
                            </p>
                        )}

                        <p>
                            {notificacionEditar
                                ? 'Actualiza la información de la notificación.'
                                : 'Registra la información de la notificación.'}
                        </p>

                    </div>

                    <button
                        type="button"
                        className="notification-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                        disabled={guardando}
                    >

                        <X size={21} />

                    </button>

                </div>


                {/* FORMULARIO */}

                <form
                    className="notification-form"
                    onSubmit={guardarNotificacion}
                    noValidate
                >


                    {/* TIPO DE NOTIFICACIÓN */}

                    <div className="notification-form-group notification-full-field">

                        <label htmlFor="tipoNotificacion">

                            Tipo de notificación

                            <span>
                                *
                            </span>

                        </label>

                        <BuscadorRelacion

                            opciones={opciones.tipos}

                            valor={tipoNotificacion}

                            onChange={(opcion) => {

                                setTipoNotificacion(opcion);

                                setErrores((erroresAnteriores) => ({

                                    ...erroresAnteriores,

                                    tipoNotificacion: ''

                                }));

                            }}

                            placeholder={
                                cargandoOpciones
                                    ? 'Cargando tipos de notificación...'
                                    : 'Buscar tipo de notificación...'
                            }

                        />

                        {errores.tipoNotificacion && (

                            <small className="notification-form-error">

                                {errores.tipoNotificacion}

                            </small>

                        )}

                    </div>


                    {/* PACIENTE Y CITA */}

                    <div className="notification-form-row">


                        {/* PACIENTE */}

                        <div className="notification-form-group">

                            <label htmlFor="pacienteNotificacion">

                                Paciente

                                <span>
                                    *
                                </span>

                            </label>

                            <BuscadorRelacion

                                opciones={opciones.pacientes}

                                valor={paciente}

                                onChange={cambiarPaciente}

                                esInactivo={(paciente) => Number(paciente.id_estatus) === 2}

                                placeholder={
                                    cargandoOpciones
                                        ? 'Cargando pacientes...'
                                        : 'Buscar paciente...'
                                }

                            />

                            {errores.paciente && (

                                <small className="notification-form-error">

                                    {errores.paciente}

                                </small>

                            )}

                        </div>


                        {/* CITA */}

                        <div className="notification-form-group">

                            <label htmlFor="citaNotificacion">

                                Cita relacionada

                            </label>

                            <BuscadorRelacion

                                opciones={citasPaciente}

                                valor={citaSel}

                                onChange={(opcion) => {

                                    setCitaSel(opcion);

                                    setErrores((erroresAnteriores) => ({

                                        ...erroresAnteriores,

                                        cita: ''

                                    }));

                                }}

                                placeholder={
                                    !paciente
                                        ? 'Selecciona primero un paciente'
                                        : 'Buscar cita relacionada...'
                                }

                            />

                            {errores.cita && (

                                <small className="notification-form-error">

                                    {errores.cita}

                                </small>

                            )}

                        </div>

                    </div>


                    {/* PAGO RELACIONADO */}

                    <div className="notification-form-group notification-full-field">

                        <label htmlFor="pagoNotificacion">

                            Pago relacionado

                        </label>

                        <BuscadorRelacion

                            opciones={pagosPaciente}

                            valor={pago}

                            onChange={(opcion) => {

                                setPago(opcion);

                                setErrores((erroresAnteriores) => ({

                                    ...erroresAnteriores,

                                    pago: ''

                                }));

                            }}

                            placeholder={
                                !paciente
                                    ? 'Selecciona primero un paciente'
                                    : 'Buscar pago relacionado...'
                            }

                        />

                        {errores.pago && (

                            <small className="notification-form-error">

                                {errores.pago}

                            </small>

                        )}

                    </div>


                    {/* TÍTULO */}

                    <div className="notification-form-group notification-full-field">

                        <label htmlFor="tituloNotificacion">

                            Título

                            <span>
                                *
                            </span>

                        </label>

                        <input

                            id="tituloNotificacion"

                            type="text"

                            maxLength={150}

                            placeholder="Ingrese el título de la notificación"

                            value={titulo}

                            onChange={(e) => {

                                setTitulo(e.target.value);

                                setErrores((erroresAnteriores) => ({

                                    ...erroresAnteriores,

                                    titulo: ''

                                }));

                            }}

                        />

                        {errores.titulo && (

                            <small className="notification-form-error">

                                {errores.titulo}

                            </small>

                        )}

                    </div>


                    {/* MENSAJE */}

                    <div className="notification-form-group notification-full-field">

                        <label htmlFor="mensajeNotificacion">

                            Mensaje

                            <span>
                                *
                            </span>

                        </label>

                        <textarea

                            id="mensajeNotificacion"

                            rows="4"

                            placeholder="Escribe el mensaje de la notificación..."

                            value={mensaje}

                            onChange={(e) => {

                                setMensaje(e.target.value);

                                setErrores((erroresAnteriores) => ({

                                    ...erroresAnteriores,

                                    mensaje: ''

                                }));

                            }}

                        />

                        {errores.mensaje && (

                            <small className="notification-form-error">

                                {errores.mensaje}

                            </small>

                        )}

                    </div>


                    {/* FECHA PROGRAMADA Y ESTADO */}

                    <div className="notification-form-row">


                        {/* FECHA PROGRAMADA */}

                        <div className="notification-form-group">

                            <label htmlFor="fechaProgramada">

                                Fecha programada

                            </label>

                            <input

                                id="fechaProgramada"

                                type="datetime-local"

                                value={fechaProgramada}

                                onChange={(e) => {

                                    setFechaProgramada(
                                        e.target.value
                                    );

                                }}

                            />

                        </div>


                        {/* ESTADO */}

                        <div className="notification-form-group">

                            <label htmlFor="estadoNotificacion">

                                Estado

                                <span>
                                    *
                                </span>

                            </label>

                            <select

                                id="estadoNotificacion"

                                value={estado}

                                onChange={(e) => {

                                    setEstado(e.target.value);

                                    setErrores((erroresAnteriores) => ({

                                        ...erroresAnteriores,

                                        estado: ''

                                    }));

                                }}

                            >

                                <option value="">

                                    Seleccionar estado

                                </option>

                                {opciones.estatus.map((estatus) => (

                                    <option

                                        key={estatus.id}

                                        value={estatus.id}

                                    >

                                        {estatus.nombre}

                                    </option>

                                ))}

                            </select>

                            {errores.estado && (

                                <small className="notification-form-error">

                                    {errores.estado}

                                </small>

                            )}

                        </div>

                    </div>


                    {/* BOTONES */}

                    <div className="notification-form-actions">


                        {/* CANCELAR */}

                        <button

                            type="button"

                            className="notification-cancel-button"

                            onClick={cerrarModal}

                            disabled={guardando}

                        >

                            Cancelar

                        </button>


                        {/* GUARDAR */}

                        <button

                            type="submit"

                            className="notification-save-button"

                            disabled={
                                guardando ||
                                cargandoOpciones
                            }

                        >

                            {guardando
                                ? (notificacionEditar ? 'Actualizando...' : 'Guardando...')
                                : (notificacionEditar ? 'Guardar cambios' : 'Guardar notificación')
                            }

                        </button>

                    </div>

                </form>

            </div>


            {/* ALERTA GENERAL CON EL DISEÑO DE DENTAL ROMO */}

            {alerta && (

                <AlertaDentalRomo

                    tipo={alerta.tipo}

                    titulo={alerta.titulo}

                    mensaje={alerta.mensaje}

                    textoConfirmar={
                        alerta.textoConfirmar || 'Aceptar'
                    }

                    confirmar={false}

                    alConfirmar={cerrarAlerta}

                />

            )}

        </div>

    );

};


/* Se exporta el componente para utilizarlo desde la pantalla de notificaciones. */
export default ModalNuevaNotificacion;