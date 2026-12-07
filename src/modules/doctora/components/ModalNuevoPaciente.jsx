
import { useEffect, useState } from 'react';
import { UserPlus, Pencil, X } from 'lucide-react';
import api from '../../../api/axios';
import '../styles/ModalNuevoPaciente.css';

const formularioInicial = {
    nombre: '',
    apellidos: '',
    fecha_nacimiento: '',
    sexo: '',
    telefono: '',
    correo: '',
    direccion: ''
};

const ModalNuevoPaciente = ({
    cerrarModal,
    alGuardar,
    paciente = null
}) => {
    const esEdicion = Boolean(paciente);

    const [formulario, setFormulario] = useState(formularioInicial);
    const [errores, setErrores] = useState({});
    const [errorServidor, setErrorServidor] = useState('');
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        if (paciente) {
            setFormulario({
                nombre: paciente.nombre || '',
                apellidos: paciente.apellidos || '',
                fecha_nacimiento: paciente.fecha_nacimiento
                    ? String(paciente.fecha_nacimiento).slice(0, 10)
                    : '',
                sexo: paciente.sexo || '',
                telefono: paciente.telefono || '',
                correo: paciente.correo || '',
                direccion: paciente.direccion || ''
            });
        } else {
            setFormulario({ ...formularioInicial });
        }
    }, [paciente]);

    const cambiarCampo = (e) => {
        const { name, value } = e.target;

        setFormulario((actual) => ({
            ...actual,
            [name]: value
        }));

        setErrores((actual) => ({
            ...actual,
            [name]: ''
        }));
    };

    const guardarFormulario = async (e) => {
        e.preventDefault();

        const nuevosErrores = {};

        [
            'nombre',
            'apellidos',
            'fecha_nacimiento',
            'sexo',
            'telefono',
            'correo'
        ].forEach((campo) => {
            if (!String(formulario[campo] || '').trim()) {
                nuevosErrores[campo] = 'Este campo es obligatorio.';
            }
        });

        if (
            formulario.fecha_nacimiento &&
            formulario.fecha_nacimiento > new Date().toLocaleDateString('en-CA')
        ) {
            nuevosErrores.fecha_nacimiento =
                'La fecha no puede ser futura.';
        }

        if (
            formulario.correo &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.correo)
        ) {
            nuevosErrores.correo = 'Ingresa un correo válido.';
        }

        setErrores(nuevosErrores);
        setErrorServidor('');

        if (Object.keys(nuevosErrores).length > 0) return;

        setGuardando(true);

        try {
            const datos = {
                ...formulario,
                nombre: formulario.nombre.trim(),
                apellidos: formulario.apellidos.trim(),
                telefono: formulario.telefono.trim(),
                correo: formulario.correo.trim(),
                direccion: formulario.direccion.trim() || null
            };

            if (esEdicion) {
                const id = paciente.id_paciente ?? paciente.id;

                await api.put(`/doctora/pacientes/${id}`, datos);
            } else {
                await api.post('/doctora/pacientes', datos);
            }

            await alGuardar?.();
        } catch (e) {
            console.error(
                'Error al guardar paciente:',
                e.response?.data || e.message
            );

            if (e.response?.data?.errors) {
                const erroresBackend = {};

                Object.entries(e.response.data.errors).forEach(
                    ([campo, mensajes]) => {
                        erroresBackend[campo] = Array.isArray(mensajes)
                            ? mensajes[0]
                            : String(mensajes);
                    }
                );

                setErrores(erroresBackend);
            }

            setErrorServidor(
                e.response?.data?.message ||
                `No se pudo ${esEdicion ? 'actualizar' : 'registrar'} al paciente.`
            );
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div
            className="patient-modal-overlay"
            onMouseDown={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !guardando
                ) {
                    cerrarModal();
                }
            }}
        >
            <div
                className="patient-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="patient-modal-heading"
            >
                <header className="patient-modal-header">
                    <div className="patient-modal-icon">
                        {esEdicion
                            ? <Pencil size={22} />
                            : <UserPlus size={22} />}
                    </div>

                    <div className="patient-modal-title">
                        <h2 id="patient-modal-heading">
                            {esEdicion ? 'Editar paciente' : 'Nuevo paciente'}
                        </h2>
                        <p>
                            {esEdicion
                                ? 'Actualiza la información del paciente.'
                                : 'Registra la información del paciente.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="patient-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                        disabled={guardando}
                    >
                        <X size={21} />
                    </button>
                </header>

                <form
                    className="patient-form"
                    onSubmit={guardarFormulario}
                    noValidate
                >
                    {errorServidor && (
                        <p className="patient-error" role="alert">
                            {errorServidor}
                        </p>
                    )}

                    <div className="patient-form-row">
                        <div className="patient-form-group">
                            <label htmlFor="paciente-nombre">
                                Nombre <span>*</span>
                            </label>
                            <input
                                id="paciente-nombre"
                                name="nombre"
                                value={formulario.nombre}
                                onChange={cambiarCampo}
                                required
                            />
                            {errores.nombre && (
                                <small className="patient-error">{errores.nombre}</small>
                            )}
                        </div>

                        <div className="patient-form-group">
                            <label htmlFor="paciente-apellidos">
                                Apellidos <span>*</span>
                            </label>
                            <input
                                id="paciente-apellidos"
                                name="apellidos"
                                value={formulario.apellidos}
                                onChange={cambiarCampo}
                                required
                            />
                            {errores.apellidos && (
                                <small className="patient-error">{errores.apellidos}</small>
                            )}
                        </div>
                    </div>

                    <div className="patient-form-row">
                        <div className="patient-form-group">
                            <label htmlFor="paciente-fecha">
                                Fecha de nacimiento <span>*</span>
                            </label>
                            <input
                                id="paciente-fecha"
                                type="date"
                                name="fecha_nacimiento"
                                value={formulario.fecha_nacimiento}
                                onChange={cambiarCampo}
                                required
                            />
                            {errores.fecha_nacimiento && (
                                <small className="patient-error">
                                    {errores.fecha_nacimiento}
                                </small>
                            )}
                        </div>

                        <div className="patient-form-group">
                            <label htmlFor="paciente-sexo">
                                Sexo <span>*</span>
                            </label>
                            <select
                                id="paciente-sexo"
                                name="sexo"
                                value={formulario.sexo}
                                onChange={cambiarCampo}
                                required
                            >
                                <option value="">Seleccionar</option>
                                <option value="F">Femenino</option>
                                <option value="M">Masculino</option>
                            </select>
                            {errores.sexo && (
                                <small className="patient-error">{errores.sexo}</small>
                            )}
                        </div>
                    </div>

                    <div className="patient-form-row">
                        <div className="patient-form-group">
                            <label htmlFor="paciente-telefono">
                                Teléfono <span>*</span>
                            </label>
                            <input
                                id="paciente-telefono"
                                name="telefono"
                                value={formulario.telefono}
                                onChange={cambiarCampo}
                                required
                            />
                            {errores.telefono && (
                                <small className="patient-error">{errores.telefono}</small>
                            )}
                        </div>

                        <div className="patient-form-group">
                            <label htmlFor="paciente-correo">
                                Correo electrónico <span>*</span>
                            </label>
                            <input
                                id="paciente-correo"
                                type="email"
                                name="correo"
                                value={formulario.correo}
                                onChange={cambiarCampo}
                                required
                            />
                            {errores.correo && (
                                <small className="patient-error">{errores.correo}</small>
                            )}
                        </div>
                    </div>

                    <div className="patient-form-group patient-full-field">
                        <label htmlFor="paciente-direccion">Dirección</label>
                        <textarea
                            id="paciente-direccion"
                            name="direccion"
                            rows="3"
                            value={formulario.direccion}
                            onChange={cambiarCampo}
                        />
                    </div>

                    <div className="patient-form-actions">
                        <button
                            type="button"
                            className="patient-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="patient-save-button"
                            disabled={guardando}
                        >
                            {guardando
                                ? 'Guardando...'
                                : esEdicion
                                    ? 'Guardar cambios'
                                    : 'Guardar paciente'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ModalNuevoPaciente;
