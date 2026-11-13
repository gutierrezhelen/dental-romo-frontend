
import { useState } from 'react';
import {
    Link,
    useNavigate,
    useSearchParams
} from 'react-router-dom';

import {
    ArrowLeft,
    LockKeyhole,
    Eye,
    EyeOff
} from 'lucide-react';

import api from '../../../api/axios';
import '../styles/RecuperacionContrasena.css';

export default function RestablecerContrasena() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const token = searchParams.get('token') || '';
    const correo = searchParams.get('email') || '';

    const [contrasena, setContrasena] = useState('');
    const [confirmacion, setConfirmacion] = useState('');

    const [mostrarContrasena, setMostrarContrasena] = useState(false);
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);

    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const restablecer = async (e) => {
        e.preventDefault();

        setError('');
        setMensaje('');

        if (!token || !correo) {
            setError(
                'El enlace de recuperación está incompleto o no es válido.'
            );
            return;
        }

        if (contrasena.length < 8) {
            setError(
                'La contraseña debe tener al menos 8 caracteres.'
            );
            return;
        }

        if (contrasena !== confirmacion) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        try {
            setCargando(true);

            const respuesta = await api.post('/restablecer-contrasena', {
                correo,
                token,
                contrasena,
                contrasena_confirmation: confirmacion
            });

            setMensaje(respuesta.data.message);

            setTimeout(() => {
                navigate('/', { replace: true });
            }, 2500);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'No fue posible cambiar la contraseña.'
            );
        } finally {
            setCargando(false);
        }
    };

    return (
        <main className="recuperacion-pagina">
            <section className="recuperacion-card">

                <div className="recuperacion-icono">
                    <LockKeyhole size={30} />
                </div>

                <h1>Crear nueva contraseña</h1>

                <p className="recuperacion-descripcion">
                    Ingresa tu nueva contraseña para recuperar
                    el acceso a tu cuenta de Dental Romo.
                </p>

                <form onSubmit={restablecer}>

                    <label htmlFor="nueva-contrasena">
                        Nueva contraseña
                    </label>

                    <div className="recuperacion-input">
                        <LockKeyhole size={19} />

                        <input
                            id="nueva-contrasena"
                            type={
                                mostrarContrasena ? 'text' : 'password'
                            }
                            placeholder="Mínimo 8 caracteres"
                            value={contrasena}
                            onChange={(e) =>
                                setContrasena(e.target.value)
                            }
                            minLength={8}
                            required
                            autoComplete="new-password"
                        />

                        <button
                            type="button"
                            className="recuperacion-ver"
                            onClick={() =>
                                setMostrarContrasena(!mostrarContrasena)
                            }
                            aria-label="Mostrar u ocultar contraseña"
                        >
                            {mostrarContrasena
                                ? <EyeOff size={18} />
                                : <Eye size={18} />}
                        </button>
                    </div>

                    <label htmlFor="confirmar-contrasena">
                        Confirmar contraseña
                    </label>

                    <div className="recuperacion-input">
                        <LockKeyhole size={19} />

                        <input
                            id="confirmar-contrasena"
                            type={
                                mostrarConfirmacion ? 'text' : 'password'
                            }
                            placeholder="Confirma tu contraseña"
                            value={confirmacion}
                            onChange={(e) =>
                                setConfirmacion(e.target.value)
                            }
                            required
                            autoComplete="new-password"
                        />

                        <button
                            type="button"
                            className="recuperacion-ver"
                            onClick={() =>
                                setMostrarConfirmacion(!mostrarConfirmacion)
                            }
                            aria-label="Mostrar u ocultar confirmación"
                        >
                            {mostrarConfirmacion
                                ? <EyeOff size={18} />
                                : <Eye size={18} />}
                        </button>
                    </div>

                    {error && (
                        <p className="recuperacion-error">
                            {error}
                        </p>
                    )}

                    {mensaje && (
                        <p className="recuperacion-exito">
                            {mensaje}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="recuperacion-boton"
                        disabled={cargando || !!mensaje}
                    >
                        {cargando
                            ? 'Actualizando...'
                            : 'Guardar nueva contraseña'}
                    </button>

                </form>

                <Link
                    to="/"
                    className="recuperacion-regresar"
                >
                    <ArrowLeft size={17} />
                    Regresar al inicio de sesión
                </Link>

            </section>
        </main>
    );
}
