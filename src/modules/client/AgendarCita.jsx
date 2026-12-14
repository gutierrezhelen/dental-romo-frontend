import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import AlertaDentalRomo from '../doctora/components/AlertaDentalRomo';

export default function AgendarCita() {
    const [fecha, setFecha] = useState('');
    const [hora, setHora] = useState('');
    const [motivo, setMotivo] = useState('');
    const [procesando, setProcesando] = useState(false);
    const [alerta, setAlerta] = useState(null);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (procesando) return;

        if (!fecha || !hora || !motivo.trim()) {
            setAlerta({
                tipo: 'error',
                titulo: 'Datos incompletos',
                mensaje: 'Por favor, completa todos los campos para solicitar tu cita.'
            });
            return;
        }

        setProcesando(true);

        try {
            const respuesta = await api.post('/cliente/agendar-cita', {
                fecha,
                hora,
                motivo: motivo.trim()
            });

            console.log('Cita registrada:', respuesta.data);

            setFecha('');
            setHora('');
            setMotivo('');

            setAlerta({
                tipo: 'success',
                titulo: '¡Solicitud enviada!',
                mensaje:
                    respuesta.data?.message ||
                    'Tu cita ha sido solicitada exitosamente. Espera la confirmación de la doctora.'
            });

        } catch (err) {
            console.error(
                'Error al agendar la cita:',
                err.response?.data || err.message
            );

            const mensaje =
                err.response?.data?.message ||
                (err.response?.status === 500
                    ? 'Ocurrió un error interno al registrar tu solicitud. Inténtalo nuevamente más tarde.'
                    : 'Ocurrió un problema al solicitar tu cita. Inténtalo nuevamente.');

            setAlerta({
                tipo: 'error',
                titulo: 'No fue posible agendar',
                mensaje
            });

        } finally {
            setProcesando(false);
        }
    };

    const cerrarAlerta = () => {
        const fueExito = alerta?.tipo === 'success';

        setAlerta(null);

        if (fueExito) {
            navigate('/cliente');
        }
    };

    return (
        <div className="max-w-xl mx-auto p-6">

            <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200">

                <h1 className="text-xl font-bold text-slate-800 mb-4">
                    Agendar Nueva Cita
                </h1>

                <form onSubmit={handleSubmit} className="space-y-4">

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Fecha
                        </label>

                        <input
                            type="date"
                            required
                            min={new Date().toLocaleDateString('en-CA')}
                            className="w-full border border-slate-300 rounded-xl p-3"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Hora Preferida
                        </label>

                        <input
                            type="time"
                            required
                            className="w-full border border-slate-300 rounded-xl p-3"
                            value={hora}
                            onChange={(e) => setHora(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Motivo de Consulta
                        </label>

                        <textarea
                            required
                            rows="3"
                            maxLength={255}
                            placeholder="Ej. Revisión general, dolor de muela..."
                            className="w-full border border-slate-300 rounded-xl p-3"
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={procesando}
                        className="w-full bg-cyan-700 hover:bg-cyan-800 disabled:opacity-60 text-white font-medium py-3 rounded-xl transition"
                    >
                        {procesando
                            ? 'Enviando solicitud...'
                            : 'Confirmar Solicitud'}
                    </button>

                </form>

            </div>

            {alerta && (
                <AlertaDentalRomo
                    tipo={alerta.tipo}
                    titulo={alerta.titulo}
                    mensaje={alerta.mensaje}
                    textoConfirmar="Aceptar"
                    confirmar={false}
                    alConfirmar={cerrarAlerta}
                />
            )}

        </div>
    );
}
