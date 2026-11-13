import { useEffect, useState } from 'react';
import { X, UserPlus, Eye, EyeOff } from 'lucide-react';

import api from '../../../api/axios';

import '../styles/ModalNuevoUsuario.css';

import AlertaDentalRomo from './AlertaDentalRomo';

const ModalNuevoUsuario = ({
    cerrarModal,
    onGuardado,
    usuarioEditar = null
}) => {

    const modoEdicion = Boolean(usuarioEditar);

    const [form, setForm] = useState({
        nombre: usuarioEditar?.nombre || '',
        apellidos: usuarioEditar?.apellidos || '',
        telefono: usuarioEditar?.telefono || '',
        correo: usuarioEditar?.correo || '',
        nombre_usuario: usuarioEditar?.nombre_usuario || '',
        contrasena: '',
        confirmarContrasena: '',
        id_rol: usuarioEditar?.id_rol
            ? String(usuarioEditar.id_rol)
            : '',
        id_estatus: usuarioEditar?.id_estatus
            ? String(usuarioEditar.id_estatus)
            : ''
    });

    const [opciones, setOpciones] = useState({
        roles: [],
        estatus: []
    });

    const [errores, setErrores] = useState({});

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [mostrarContrasena, setMostrarContrasena] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);

    const [alerta, setAlerta] = useState(null);

    /*
    |--------------------------------------------------------------------------
    | CARGAR ROLES Y ESTADOS
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        const cargarOpciones = async () => {

            try {

                const { data } = await api.get(
                    '/doctora/usuarios/opciones'
                );

                setOpciones({
                    roles: data.roles || [],
                    estatus: data.estatus || []
                });

            } catch (error) {

                setAlerta({
                    tipo: 'error',
                    titulo: 'No se pudieron cargar las opciones',
                    mensaje:
                        error.response?.data?.message ||
                        'Verifica tu conexión con el servidor.'
                });

            } finally {

                setCargando(false);

            }
        };

        cargarOpciones();

    }, []);

    /*
    |--------------------------------------------------------------------------
    | ACTUALIZAR CAMPOS
    |--------------------------------------------------------------------------
    */

    const cambiar = (campo, valor) => {

        setForm(prev => ({
            ...prev,
            [campo]: valor
        }));

        setErrores(prev => ({
            ...prev,
            [campo]: ''
        }));

    };

    /*
    |--------------------------------------------------------------------------
    | VALIDAR Y GUARDAR USUARIO
    |--------------------------------------------------------------------------
    */

    const guardar = async (e) => {

        e.preventDefault();

        const nuevos = {};

        const camposObligatorios = [
            'nombre',
            'apellidos',
            'telefono',
            'nombre_usuario',
            'id_rol',
            'id_estatus'
        ];

        camposObligatorios.forEach(campo => {

            if (!String(form[campo] ?? '').trim()) {

                nuevos[campo] = 'Campo obligatorio';

            }

        });

        /*
         * Al registrar, la contraseña es obligatoria.
         * Al editar, solo se cambia si se captura una nueva.
         */

        if (!modoEdicion) {

            if (!form.contrasena.trim()) {
                nuevos.contrasena = 'Campo obligatorio';
            }

            if (!form.confirmarContrasena.trim()) {
                nuevos.confirmarContrasena = 'Campo obligatorio';
            }

        }

        /*
         * Validar correo.
         */

        if (
            form.correo &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo)
        ) {

            nuevos.correo = 'Ingresa un correo válido';

        }

        /*
         * Validar longitud de contraseña.
         */

        if (
            form.contrasena &&
            form.contrasena.length < 6
        ) {

            nuevos.contrasena =
                'La contraseña debe tener al menos 6 caracteres';

        }

        /*
         * Validar confirmación.
         */

        if (
            form.contrasena ||
            form.confirmarContrasena
        ) {

            if (
                form.contrasena !== form.confirmarContrasena
            ) {

                nuevos.confirmarContrasena =
                    'Las contraseñas no coinciden';

            }

        }

        setErrores(nuevos);

        if (Object.keys(nuevos).length > 0) {
            return;
        }

        setGuardando(true);

        try {

            const payload = {

                nombre: form.nombre.trim(),

                apellidos: form.apellidos.trim(),

                telefono: form.telefono.trim(),

                correo: form.correo.trim() || null,

                nombre_usuario: form.nombre_usuario.trim(),

                id_rol: Number(form.id_rol),

                id_estatus: Number(form.id_estatus)

            };

            /*
             * Solo se envía la contraseña si fue capturada.
             */

            if (form.contrasena.trim()) {

                payload.contrasena = form.contrasena;

            }

            let data;

            if (modoEdicion) {

                /*
                 * ACTUALIZAR USUARIO
                 */

                const respuesta = await api.put(
                    `/doctora/usuarios/${usuarioEditar.id_usuario}`,
                    payload
                );

                data = respuesta.data;

            } else {

                /*
                 * REGISTRAR USUARIO
                 */

                const respuesta = await api.post(
                    '/doctora/usuarios',
                    {
                        ...payload,
                        contrasena: form.contrasena
                    }
                );

                data = respuesta.data;

            }

            onGuardado?.(
                data.message ||
                (
                    modoEdicion
                        ? 'Usuario actualizado correctamente.'
                        : 'Usuario registrado correctamente.'
                )
            );

            cerrarModal();

        } catch (error) {

            const respuesta = error.response?.data;

            /*
             * Errores de validación de Laravel.
             */

            if (respuesta?.errors) {

                const campos = {};

                Object.entries(respuesta.errors).forEach(
                    ([campo, mensajes]) => {

                        campos[campo] = mensajes[0];

                    }
                );

                setErrores(campos);

            }

            setAlerta({

                tipo: 'error',

                titulo: modoEdicion
                    ? 'No se pudo actualizar el usuario'
                    : 'No se pudo registrar el usuario',

                mensaje:
                    respuesta?.message ||
                    'Ocurrió un error al guardar el usuario.'

            });

        } finally {

            setGuardando(false);

        }

    };

    /*
    |--------------------------------------------------------------------------
    | COMPONENTE PARA LOS CAMPOS
    |--------------------------------------------------------------------------
    */

    const campo = (
        label,
        name,
        placeholder,
        type = 'text',
        requerido = false
    ) => (

        <div className="user-form-group">

            <label htmlFor={`usuario-${name}`}>

                {label}

                {requerido && <span>*</span>}

            </label>

            <input
                id={`usuario-${name}`}
                type={type}
                placeholder={placeholder}
                value={form[name]}
                onChange={e => cambiar(name, e.target.value)}
            />

            {errores[name] && (

                <small className="user-form-error">
                    {errores[name]}
                </small>

            )}

        </div>

    );

    /*
    |--------------------------------------------------------------------------
    | INTERFAZ
    |--------------------------------------------------------------------------
    */

    return (

        <div className="user-modal-overlay">

            <div className="user-modal">

                <div className="user-modal-header">

                    <div className="user-modal-icon">

                        <UserPlus size={22} />

                    </div>

                    <div className="user-modal-title">

                        <h2>
                            {modoEdicion
                                ? 'Editar usuario'
                                : 'Nuevo usuario'
                            }
                        </h2>

                        <p>
                            {modoEdicion
                                ? 'Modifica la información del usuario seleccionado.'
                                : 'Registra la información y los datos de acceso del usuario.'
                            }
                        </p>

                    </div>

                    <button
                        type="button"
                        className="user-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                    >

                        <X size={21} />

                    </button>

                </div>

                <form
                    className="user-form"
                    onSubmit={guardar}
                    noValidate
                >

                    {/* NOMBRE Y APELLIDOS */}

                    <div className="user-form-row">

                        {campo(
                            'Nombre',
                            'nombre',
                            'Ingrese el nombre',
                            'text',
                            true
                        )}

                        {campo(
                            'Apellidos',
                            'apellidos',
                            'Ingrese los apellidos',
                            'text',
                            true
                        )}

                    </div>

                    {/* TELÉFONO Y CORREO */}

                    <div className="user-form-row">

                        {campo(
                            'Teléfono',
                            'telefono',
                            'Ingrese el teléfono',
                            'tel',
                            true
                        )}

                        {campo(
                            'Correo electrónico',
                            'correo',
                            'Ingrese el correo electrónico',
                            'email'
                        )}

                    </div>

                    {/* NOMBRE DE USUARIO */}

                    <div className="user-form-group user-full-field">

                        <label htmlFor="nombreAcceso">

                            Nombre de usuario

                            <span>*</span>

                        </label>

                        <input
                            id="nombreAcceso"
                            type="text"
                            placeholder="Ingrese el nombre de usuario"
                            value={form.nombre_usuario}
                            onChange={e =>
                                cambiar(
                                    'nombre_usuario',
                                    e.target.value
                                )
                            }
                        />

                        {errores.nombre_usuario && (

                            <small className="user-form-error">

                                {errores.nombre_usuario}

                            </small>

                        )}

                    </div>

                    {/* CONTRASEÑAS */}

                    <div className="user-form-row">

                        {/* CONTRASEÑA */}

                        <div className="user-form-group">

                            <label htmlFor="contrasenaUsuario">

                                Contraseña

                                {!modoEdicion && <span>*</span>}

                            </label>

                            <div className="user-password-field">

                                <input
                                    id="contrasenaUsuario"
                                    type={
                                        mostrarContrasena
                                            ? 'text'
                                            : 'password'
                                    }
                                    placeholder={
                                        modoEdicion
                                            ? 'Dejar vacío para conservar'
                                            : 'Ingrese la contraseña'
                                    }
                                    value={form.contrasena}
                                    onChange={e =>
                                        cambiar(
                                            'contrasena',
                                            e.target.value
                                        )
                                    }
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setMostrarContrasena(
                                            v => !v
                                        )
                                    }
                                    aria-label="Mostrar u ocultar contraseña"
                                >

                                    {mostrarContrasena
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }

                                </button>

                            </div>

                            {errores.contrasena && (

                                <small className="user-form-error">

                                    {errores.contrasena}

                                </small>

                            )}

                        </div>

                        {/* CONFIRMAR CONTRASEÑA */}

                        <div className="user-form-group">

                            <label htmlFor="confirmarContrasena">

                                Confirmar contraseña

                                {!modoEdicion && <span>*</span>}

                            </label>

                            <div className="user-password-field">

                                <input
                                    id="confirmarContrasena"
                                    type={
                                        mostrarConfirmacion
                                            ? 'text'
                                            : 'password'
                                    }
                                    placeholder={
                                        modoEdicion
                                            ? 'Confirmar nueva contraseña'
                                            : 'Confirma la contraseña'
                                    }
                                    value={form.confirmarContrasena}
                                    onChange={e =>
                                        cambiar(
                                            'confirmarContrasena',
                                            e.target.value
                                        )
                                    }
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setMostrarConfirmacion(
                                            v => !v
                                        )
                                    }
                                    aria-label="Mostrar u ocultar confirmación"
                                >

                                    {mostrarConfirmacion
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }

                                </button>

                            </div>

                            {errores.confirmarContrasena && (

                                <small className="user-form-error">

                                    {errores.confirmarContrasena}

                                </small>

                            )}

                        </div>

                    </div>

                    {/* ROL Y ESTADO */}

                    <div className="user-form-row">

                        {/* ROL */}

                        <div className="user-form-group">

                            <label htmlFor="rolUsuario">

                                Rol

                                <span>*</span>

                            </label>

                            <select
                                id="rolUsuario"
                                value={form.id_rol}
                                onChange={e =>
                                    cambiar(
                                        'id_rol',
                                        e.target.value
                                    )
                                }
                            >

                                <option value="">

                                    {cargando
                                        ? 'Cargando roles...'
                                        : 'Seleccionar rol'
                                    }

                                </option>

                                {opciones.roles.map(rol => (

                                    <option
                                        key={rol.id}
                                        value={rol.id}
                                    >

                                        {rol.label}

                                    </option>

                                ))}

                            </select>

                            {errores.id_rol && (

                                <small className="user-form-error">

                                    {errores.id_rol}

                                </small>

                            )}

                        </div>

                        {/* ESTADO */}

                        <div className="user-form-group">

                            <label htmlFor="estadoUsuario">

                                Estado

                                <span>*</span>

                            </label>

                            <select
                                id="estadoUsuario"
                                value={form.id_estatus}
                                onChange={e =>
                                    cambiar(
                                        'id_estatus',
                                        e.target.value
                                    )
                                }
                            >

                                <option value="">

                                    {cargando
                                        ? 'Cargando estados...'
                                        : 'Seleccionar estado'
                                    }

                                </option>

                                {opciones.estatus.map(estado => (

                                    <option
                                        key={estado.id}
                                        value={estado.id}
                                    >

                                        {estado.label}

                                    </option>

                                ))}

                            </select>

                            {errores.id_estatus && (

                                <small className="user-form-error">

                                    {errores.id_estatus}

                                </small>

                            )}

                        </div>

                    </div>

                    {/* BOTONES */}

                    <div className="user-form-actions">

                        <button
                            type="button"
                            className="user-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >

                            Cancelar

                        </button>

                        <button
                            type="submit"
                            className="user-save-button"
                            disabled={guardando || cargando}
                        >

                            {guardando
                                ? 'Guardando...'
                                : modoEdicion
                                    ? 'Actualizar usuario'
                                    : 'Guardar usuario'
                            }

                        </button>

                    </div>

                </form>

            </div>

            {/* ALERTAS */}

            {alerta && (

                <AlertaDentalRomo
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    tipo={alerta.tipo}
                    confirmar={false}
                    textoConfirmar="Aceptar"
                    alConfirmar={() => setAlerta(null)}
                />

            )}

        </div>

    );

};

export default ModalNuevoUsuario;