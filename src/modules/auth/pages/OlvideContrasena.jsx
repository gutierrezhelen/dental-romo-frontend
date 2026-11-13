
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, LockKeyhole, ArrowLeft } from 'lucide-react';

import api from '../../../api/axios';
import '../styles/RecuperacionContrasena.css';

export default function OlvideContrasena() {
    const [correo, setCorreo] = useState('');
    const [cargando, setCargando] = useState(false);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    const solicitarRecuperacion = async (e) => {
        e.preventDefault();

        setMensaje('');
        setError('');

        if (!correo.trim()) {
            setError('Ingresa tu correo electrónico.');
            return;
        }

        try {
            setCargando(true);

            const respuesta = await api.post('/recuperar-contrasena', {
                correo: correo.trim()
            });

            setMensaje(respuesta.data.message);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'No fue posible procesar la solicitud. Inténtalo nuevamente.'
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

                <h1>¿Olvidaste tu contraseña?</h1>

                <p className="recuperacion-descripcion">
                    No te preocupes. Ingresa el correo electrónico
                    asociado a tu cuenta de Dental Romo y te enviaremos
                    un enlace para crear una contraseña nueva.
                </p>

                <form onSubmit={solicitarRecuperacion}>

                    <label htmlFor="correo-recuperacion">
                        Correo electrónico
                    </label>

                    <div className="recuperacion-input">
                        <Mail size={19} />

                        <input
                            id="correo-recuperacion"
                            type="email"
                            placeholder="Ingresa tu correo electrónico"
                            value={correo}
                            onChange={(e) => {
                                setCorreo(e.target.value);
                                setError('');
                                setMensaje('');
                            }}
                            required
                            autoComplete="email"
                        />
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
                        disabled={cargando}
                        className="recuperacion-boton"
                    >
                        {cargando
                            ? 'Enviando...'
                            : 'Enviar enlace de recuperación'}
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
