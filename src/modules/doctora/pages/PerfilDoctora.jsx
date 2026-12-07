
import { useEffect, useState } from 'react';

import {
    UserRound,
    Pencil,
    Save,
    X
} from 'lucide-react';

import api from '../../../api/axios';

import '../styles/PerfilDoctora.css';

import AlertaDentalRomo from '../components/AlertaDentalRomo';

const PerfilDoctora = () => {

    const [editando, setEditando] = useState(false);

    const [cargando, setCargando] = useState(true);

    const [guardando, setGuardando] = useState(false);

    const [nombre, setNombre] = useState('');
    const [apellidos, setApellidos] = useState('');
    const [telefono, setTelefono] = useState('');
    const [correo, setCorreo] = useState('');

    const [datosOriginales, setDatosOriginales] = useState({
        nombre: '',
        apellidos: '',
        telefono: '',
        correo: ''
    });

    const [errores, setErrores] = useState({});

    const [alerta, setAlerta] = useState(null);

    const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    /*
    |--------------------------------------------------------------------------
    | MOSTRAR ALERTA
    |--------------------------------------------------------------------------
    */

    const mostrarAlerta = (
        tipo,
        titulo,
        mensaje,
        textoConfirmar = 'Aceptar'
    ) => {

        setAlerta({
            tipo,
            titulo,
            mensaje,
            textoConfirmar
        });

    };

    /*
    |--------------------------------------------------------------------------
    | CERRAR ALERTA
    |--------------------------------------------------------------------------
    */

    const cerrarAlerta = () => {

        setAlerta(null);

    };

    /*
    |--------------------------------------------------------------------------
    | CARGAR INFORMACIÓN DEL PERFIL
    |--------------------------------------------------------------------------
    */

    const cargarPerfil = async () => {

        setCargando(true);

        try {

            const respuesta = await api.get(
                '/doctora/perfil'
            );

            const datos = respuesta.data.usuario
                ?? respuesta.data;

            const perfil = {

                nombre: datos.nombre ?? '',

                apellidos: datos.apellidos ?? '',

                telefono: datos.telefono ?? '',

                correo: datos.correo ?? ''

            };

            setNombre(perfil.nombre);
            setApellidos(perfil.apellidos);
            setTelefono(perfil.telefono);
            setCorreo(perfil.correo);

            setDatosOriginales(perfil);

        } catch (error) {

            console.error(
                'Error al cargar el perfil:',
                error
            );

            mostrarAlerta(
                'error',
                'Error al cargar el perfil',
                error.response?.data?.message
                    || 'No fue posible consultar tu información personal.'
            );

        } finally {

            setCargando(false);

        }

    };

    useEffect(() => {

        cargarPerfil();

    }, []);

    /*
    |--------------------------------------------------------------------------
    | ACTIVAR EDICIÓN
    |--------------------------------------------------------------------------
    */

    const activarEdicion = () => {

        setEditando(true);

        setErrores({});

    };

    /*
    |--------------------------------------------------------------------------
    | CANCELAR EDICIÓN
    |--------------------------------------------------------------------------
    */

    const cancelarEdicion = () => {

        setNombre(datosOriginales.nombre);

        setApellidos(datosOriginales.apellidos);

        setTelefono(datosOriginales.telefono);

        setCorreo(datosOriginales.correo);

        setErrores({});

        setEditando(false);

        mostrarAlerta(
            'warning',
            'Edición cancelada',
            'Los cambios realizados no fueron guardados.'
        );

    };

    /*
    |--------------------------------------------------------------------------
    | VALIDAR INFORMACIÓN
    |--------------------------------------------------------------------------
    */

    const validarFormulario = () => {

        const nuevosErrores = {};

        if (!nombre.trim()) {

            nuevosErrores.nombre =
                'El nombre es obligatorio';

        }

        if (!apellidos.trim()) {

            nuevosErrores.apellidos =
                'Los apellidos son obligatorios';

        }

        if (!correo.trim()) {

            nuevosErrores.correo =
                'El correo electrónico es obligatorio';

        } else if (!correoValido.test(correo.trim())) {

            nuevosErrores.correo =
                'Ingresa un correo electrónico válido';

        }

        setErrores(nuevosErrores);

        return Object.keys(nuevosErrores).length === 0;

    };

    /*
    |--------------------------------------------------------------------------
    | GUARDAR CAMBIOS
    |--------------------------------------------------------------------------
    */

    const guardarCambios = async (e) => {

        e.preventDefault();

        if (!validarFormulario()) {

            mostrarAlerta(
                'warning',
                'Información incompleta',
                'Verifica los campos obligatorios antes de continuar.'
            );

            return;

        }

        setGuardando(true);

        try {

            const datosActualizados = {

                nombre: nombre.trim(),

                apellidos: apellidos.trim(),

                telefono: telefono.trim(),

                correo: correo.trim()

            };

            const respuesta = await api.put(
                '/doctora/perfil',
                datosActualizados
            );

            const datos = respuesta.data.usuario
                ?? respuesta.data;

            const perfil = {

                nombre: datos.nombre ?? datosActualizados.nombre,

                apellidos: datos.apellidos
                    ?? datosActualizados.apellidos,

                telefono: datos.telefono
                    ?? datosActualizados.telefono,

                correo: datos.correo
                    ?? datosActualizados.correo

            };

            setNombre(perfil.nombre);

            setApellidos(perfil.apellidos);

            setTelefono(perfil.telefono);

            setCorreo(perfil.correo);

            setDatosOriginales(perfil);

            setEditando(false);

            setErrores({});

            mostrarAlerta(
                'success',
                '¡Perfil actualizado!',
                respuesta.data.message
                    || 'Tu información personal se guardó correctamente.'
            );

        } catch (error) {

            console.error(
                'Error al guardar el perfil:',
                error
            );

            const erroresBackend =
                error.response?.data?.errors;

            if (erroresBackend) {

                const erroresFormulario = {};

                Object.keys(erroresBackend).forEach((campo) => {

                    erroresFormulario[campo] =
                        erroresBackend[campo][0];

                });

                setErrores(erroresFormulario);

            }

            mostrarAlerta(
                'error',
                'No se pudo guardar',
                error.response?.data?.message
                    || 'Ocurrió un problema al actualizar tu perfil.'
            );

        } finally {

            setGuardando(false);

        }

    };

    /*
    |--------------------------------------------------------------------------
    | PANTALLA DE CARGA
    |--------------------------------------------------------------------------
    */

    if (cargando) {

        return (

            <div className="perfil-doctora">

                <main className="perfil-content">

                    <p>
                        Cargando información del perfil...
                    </p>

                </main>

            </div>

        );

    }

    /*
    |--------------------------------------------------------------------------
    | VISTA PRINCIPAL
    |--------------------------------------------------------------------------
    */

    return (

        <div className="perfil-doctora">

            <main className="perfil-content">

                <header className="perfil-header">

                    <div className="perfil-header-texto">

                        <h1>Mi perfil</h1>

                        <p className="perfil-description">

                            Consulta y administra tu información personal.

                        </p>

                    </div>

                </header>

                <section className="perfil-card">

                    <div className="perfil-card-header">

                        <div className="perfil-avatar">

                            <UserRound size={32} />

                        </div>

                        <div className="perfil-card-title">

                            <h2>Información personal</h2>

                            <p>

                                Datos asociados a tu cuenta dentro del sistema.

                            </p>

                        </div>

                    </div>

                    <form
                        className="perfil-form"
                        onSubmit={guardarCambios}
                        noValidate
                    >

                        <div className="perfil-form-row">

                            <div className="perfil-form-group">

                                <label htmlFor="perfilNombre">

                                    Nombre <span>*</span>

                                </label>

                                <input
                                    id="perfilNombre"
                                    type="text"
                                    value={nombre}
                                    placeholder="Nombre"
                                    disabled={!editando || guardando}
                                    onChange={(e) => {

                                        setNombre(e.target.value);

                                        setErrores((prev) => ({
                                            ...prev,
                                            nombre: ''
                                        }));

                                    }}
                                />

                                {errores.nombre && (

                                    <small className="perfil-form-error">

                                        {errores.nombre}

                                    </small>

                                )}

                            </div>

                            <div className="perfil-form-group">

                                <label htmlFor="perfilApellidos">

                                    Apellidos <span>*</span>

                                </label>

                                <input
                                    id="perfilApellidos"
                                    type="text"
                                    value={apellidos}
                                    placeholder="Apellidos"
                                    disabled={!editando || guardando}
                                    onChange={(e) => {

                                        setApellidos(e.target.value);

                                        setErrores((prev) => ({
                                            ...prev,
                                            apellidos: ''
                                        }));

                                    }}
                                />

                                {errores.apellidos && (

                                    <small className="perfil-form-error">

                                        {errores.apellidos}

                                    </small>

                                )}

                            </div>

                        </div>

                        <div className="perfil-form-row">

                            <div className="perfil-form-group">

                                <label htmlFor="perfilTelefono">

                                    Teléfono

                                </label>

                                <input
                                    id="perfilTelefono"
                                    type="tel"
                                    value={telefono}
                                    placeholder="Teléfono"
                                    disabled={!editando || guardando}
                                    onChange={(e) => {

                                        setTelefono(e.target.value);

                                    }}
                                />

                            </div>

                            <div className="perfil-form-group">

                                <label htmlFor="perfilCorreo">

                                    Correo electrónico <span>*</span>

                                </label>

                                <input
                                    id="perfilCorreo"
                                    type="email"
                                    value={correo}
                                    placeholder="Correo electrónico"
                                    disabled={!editando || guardando}
                                    onChange={(e) => {

                                        setCorreo(e.target.value);

                                        setErrores((prev) => ({
                                            ...prev,
                                            correo: ''
                                        }));

                                    }}
                                />

                                {errores.correo && (

                                    <small className="perfil-form-error">

                                        {errores.correo}

                                    </small>

                                )}

                            </div>

                        </div>

                        <div className="perfil-actions">

                            {!editando ? (

                                <button
                                    type="button"
                                    className="perfil-edit-button"
                                    onClick={activarEdicion}
                                >

                                    <Pencil size={17} />

                                    <span>
                                        Editar información
                                    </span>

                                </button>

                            ) : (

                                <div className="perfil-edit-actions">

                                    <button
                                        type="button"
                                        className="perfil-cancel-button"
                                        onClick={cancelarEdicion}
                                        disabled={guardando}
                                    >

                                        <X size={17} />

                                        <span>
                                            Cancelar
                                        </span>

                                    </button>

                                    <button
                                        type="submit"
                                        className="perfil-save-button"
                                        disabled={guardando}
                                    >

                                        <Save size={17} />

                                        <span>

                                            {guardando
                                                ? 'Guardando...'
                                                : 'Guardar cambios'
                                            }

                                        </span>

                                    </button>

                                </div>

                            )}

                        </div>

                    </form>

                </section>

            </main>

            {/* ALERTA GENERAL DE DENTAL ROMO */}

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

                    procesando={guardando}

                />

            )}

        </div>

    );

};

export default PerfilDoctora;
