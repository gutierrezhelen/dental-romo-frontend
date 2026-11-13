import { useEffect, useState } from 'react';

import { X, Stethoscope } from 'lucide-react';

import api from '../../../api/axios';

import '../styles/ModalNuevoPersonalMedico.css';

import BuscadorRelacion from './BuscadorRelacion';

import AlertaDentalRomo from './AlertaDentalRomo';

const ModalNuevoPersonalMedico = ({
    cerrarModal,
    onGuardado,
    personalEditar = null
}) => {

    const modoEdicion = Boolean(personalEditar);

    const [usuario, setUsuario] = useState(null);

    const [cedulaProfesional, setCedulaProfesional] = useState(
        personalEditar?.cedula_profesional || ''
    );

    const [especialidad, setEspecialidad] = useState(
        personalEditar?.especialidad || ''
    );

    const [horarioAtencion, setHorarioAtencion] = useState(
        personalEditar?.horario_atencion || ''
    );

    const [estado, setEstado] = useState(
        personalEditar?.id_estatus
            ? String(personalEditar.id_estatus)
            : ''
    );

    const [opciones, setOpciones] = useState({
        usuarios: [],
        estatus: []
    });

    const [errores, setErrores] = useState({});

    const [cargando, setCargando] = useState(true);

    const [guardando, setGuardando] = useState(false);

    const [alerta, setAlerta] = useState(null);

    /*
    |--------------------------------------------------------------------------
    | CARGAR USUARIOS Y ESTADOS
    |--------------------------------------------------------------------------
    */

    useEffect(() => {

        const cargar = async () => {

            try {

                const { data } = await api.get(
                    '/doctora/personal-medico/opciones'
                );

                setOpciones({

                    usuarios: data.usuarios || [],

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

        cargar();

    }, []);

    /*
    |--------------------------------------------------------------------------
    | ACTUALIZAR CAMPOS
    |--------------------------------------------------------------------------
    */

    const cambiarCampo = (campo, valor, setter) => {

        setter(valor);

        setErrores(prev => ({
            ...prev,
            [campo]: ''
        }));

    };

    /*
    |--------------------------------------------------------------------------
    | VALIDAR Y GUARDAR PERSONAL MÉDICO
    |--------------------------------------------------------------------------
    */

    const validarFormulario = async (e) => {

        e.preventDefault();

        const nuevos = {};

        /*
         * Al registrar se necesita seleccionar un usuario.
         * Al editar se conserva el usuario relacionado.
         */

        if (!modoEdicion && !usuario?.id) {

            nuevos.usuario =
                'Selecciona un usuario relacionado';

        }

        if (!cedulaProfesional.trim()) {

            nuevos.cedulaProfesional =
                'Campo obligatorio';

        }

        if (!especialidad.trim()) {

            nuevos.especialidad =
                'Campo obligatorio';

        }

        if (!horarioAtencion.trim()) {

            nuevos.horarioAtencion =
                'Campo obligatorio';

        }

        if (!estado) {

            nuevos.estado =
                'Selecciona un estado';

        }

        setErrores(nuevos);

        if (Object.keys(nuevos).length > 0) {
            return;
        }

        setGuardando(true);

        try {

            const payload = {

                cedula_profesional:
                    cedulaProfesional.trim(),

                especialidad:
                    especialidad.trim(),

                horario_atencion:
                    horarioAtencion.trim(),

                id_estatus:
                    Number(estado)

            };

            let data;

            if (modoEdicion) {

                /*
                 * ACTUALIZAR PERSONAL MÉDICO
                 *
                 * Se actualizan los datos profesionales.
                 * No se modifica id_usuario.
                 */

                const respuesta = await api.put(
                    `/doctora/personal-medico/${personalEditar.id_dentista}`,
                    payload
                );

                data = respuesta.data;

            } else {

                /*
                 * REGISTRAR PERSONAL MÉDICO
                 */

                const respuesta = await api.post(
                    '/doctora/personal-medico',
                    {
                        ...payload,
                        id_usuario: Number(usuario.id)
                    }
                );

                data = respuesta.data;

            }

            onGuardado?.(

                data.message ||

                (
                    modoEdicion
                        ? 'Personal médico actualizado correctamente.'
                        : 'Personal médico registrado correctamente.'
                )

            );

            cerrarModal();

        } catch (error) {

            const respuesta = error.response?.data;

            /*
             * ERRORES DE VALIDACIÓN DE LARAVEL
             */

            if (respuesta?.errors) {

                const campos = {};

                Object.entries(respuesta.errors).forEach(
                    ([campo, mensajes]) => {

                        campos[campo] = mensajes[0];

                    }
                );

                if (campos.id_usuario) {

                    campos.usuario =
                        campos.id_usuario;

                }

                if (campos.id_estatus) {

                    campos.estado =
                        campos.id_estatus;

                }

                if (campos.cedula_profesional) {

                    campos.cedulaProfesional =
                        campos.cedula_profesional;

                }

                if (campos.horario_atencion) {

                    campos.horarioAtencion =
                        campos.horario_atencion;

                }

                setErrores(campos);

            }

            setAlerta({

                tipo: 'error',

                titulo: modoEdicion
                    ? 'No se pudo actualizar el personal médico'
                    : 'No se pudo registrar el personal médico',

                mensaje:
                    respuesta?.message ||
                    'Ocurrió un error al guardar el registro.'

            });

        } finally {

            setGuardando(false);

        }

    };

    /*
    |--------------------------------------------------------------------------
    | INTERFAZ
    |--------------------------------------------------------------------------
    */

    return (

        <div className="medical-modal-overlay">

            <div className="medical-modal">

                <div className="medical-modal-header">

                    <div className="medical-modal-icon">

                        <Stethoscope size={22} />

                    </div>

                    <div className="medical-modal-title">

                        <h2>

                            {modoEdicion
                                ? 'Editar personal médico'
                                : 'Registrar personal médico'
                            }

                        </h2>

                        <p>

                            {modoEdicion
                                ? 'Modifica la información profesional del personal.'
                                : 'Registra la información profesional del personal.'
                            }

                        </p>

                    </div>

                    <button
                        type="button"
                        className="medical-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                    >

                        <X size={21} />

                    </button>

                </div>

                <form
                    className="medical-form"
                    onSubmit={validarFormulario}
                    noValidate
                >

                    {/* USUARIO RELACIONADO */}

                    {!modoEdicion && (

                        <div className="medical-form-group medical-full-field">

                            <label htmlFor="usuarioMedico">

                                Usuario relacionado

                                <span>*</span>

                            </label>

                            <BuscadorRelacion
                                opciones={opciones.usuarios}
                                valor={usuario}
                                onChange={(opcion) => {

                                    setUsuario(opcion);

                                    setErrores(prev => ({
                                        ...prev,
                                        usuario: ''
                                    }));

                                }}
                                placeholder={
                                    cargando
                                        ? 'Cargando usuarios...'
                                        : 'Buscar usuario...'
                                }
                            />

                            {errores.usuario && (

                                <small className="medical-form-error">

                                    {errores.usuario}

                                </small>

                            )}

                            {!cargando &&
                                opciones.usuarios.length === 0 && (

                                    <small className="medical-form-error">

                                        No hay usuarios disponibles sin registro de personal médico.

                                    </small>

                                )
                            }

                        </div>

                    )}

                    {/* PERSONA RELACIONADA AL EDITAR */}

                    {modoEdicion && (

                        <div className="medical-form-group medical-full-field">

                            <label htmlFor="personaRelacionada">

                                Persona relacionada

                            </label>

                            <input
                                id="personaRelacionada"
                                type="text"
                                value={
                                    `${personalEditar?.nombre || ''} ${personalEditar?.apellidos || ''}`.trim()
                                }
                                readOnly
                            />

                        </div>

                    )}

                    {/* CÉDULA Y ESPECIALIDAD */}

                    <div className="medical-form-row">

                        {/* CÉDULA */}

                        <div className="medical-form-group">

                            <label htmlFor="cedulaProfesional">

                                Cédula profesional

                                <span>*</span>

                            </label>

                            <input
                                id="cedulaProfesional"
                                type="text"
                                placeholder="Ingrese la cédula profesional"
                                value={cedulaProfesional}
                                onChange={e =>
                                    cambiarCampo(
                                        'cedulaProfesional',
                                        e.target.value,
                                        setCedulaProfesional
                                    )
                                }
                            />

                            {errores.cedulaProfesional && (

                                <small className="medical-form-error">

                                    {errores.cedulaProfesional}

                                </small>

                            )}

                        </div>

                        {/* ESPECIALIDAD */}

                        <div className="medical-form-group">

                            <label htmlFor="especialidadMedico">

                                Especialidad

                                <span>*</span>

                            </label>

                            <input
                                id="especialidadMedico"
                                type="text"
                                placeholder="Ingrese la especialidad"
                                value={especialidad}
                                onChange={e =>
                                    cambiarCampo(
                                        'especialidad',
                                        e.target.value,
                                        setEspecialidad
                                    )
                                }
                            />

                            {errores.especialidad && (

                                <small className="medical-form-error">

                                    {errores.especialidad}

                                </small>

                            )}

                        </div>

                    </div>

                    {/* HORARIO */}

                    <div className="medical-form-group medical-full-field">

                        <label htmlFor="horarioAtencion">

                            Horario de atención

                            <span>*</span>

                        </label>

                        <input
                            id="horarioAtencion"
                            type="text"
                            placeholder="Ingrese el horario de atención"
                            value={horarioAtencion}
                            onChange={e =>
                                cambiarCampo(
                                    'horarioAtencion',
                                    e.target.value,
                                    setHorarioAtencion
                                )
                            }
                        />

                        {errores.horarioAtencion && (

                            <small className="medical-form-error">

                                {errores.horarioAtencion}

                            </small>

                        )}

                    </div>

                    {/* ESTADO */}

                    <div className="medical-form-group medical-full-field">

                        <label htmlFor="estadoMedico">

                            Estado

                            <span>*</span>

                        </label>

                        <select
                            id="estadoMedico"
                            value={estado}
                            onChange={e =>
                                cambiarCampo(
                                    'estado',
                                    e.target.value,
                                    setEstado
                                )
                            }
                        >

                            <option value="">

                                {cargando
                                    ? 'Cargando estados...'
                                    : 'Seleccionar estado'
                                }

                            </option>

                            {opciones.estatus.map(s => (

                                <option
                                    key={s.id}
                                    value={s.id}
                                >

                                    {s.label}

                                </option>

                            ))}

                        </select>

                        {errores.estado && (

                            <small className="medical-form-error">

                                {errores.estado}

                            </small>

                        )}

                    </div>

                    {/* BOTONES */}

                    <div className="medical-form-actions">

                        <button
                            type="button"
                            className="medical-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >

                            Cancelar

                        </button>

                        <button
                            type="submit"
                            className="medical-save-button"
                            disabled={guardando || cargando}
                        >

                            {guardando
                                ? 'Guardando...'
                                : modoEdicion
                                    ? 'Actualizar personal'
                                    : 'Guardar personal'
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

export default ModalNuevoPersonalMedico;