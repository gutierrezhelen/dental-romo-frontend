import { useState } from 'react';
import api from '../../api/axios';
import { useNavigate } from 'react-router-dom';

export default function AgendarCita() {
    const [fecha, setFecha] = useState('');
    const [hora, setHora] = useState('');
    const [motivo, setMotivo] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMensaje('');

        try {
            await api.post('/cliente/agendar-cita', {
                id_mcd: 1, // Doctora asignada por defecto
                fecha,
                hora,
                motivo
            });
            setMensaje('¡Cita solicitada exitosamente!');
            setTimeout(() => navigate('/cliente'), 1500);
        } catch (err) {
            setError(err.response?.data?.message || 'Error al agendar la cita.');
        }
    };

    return (
        <div className="max-w-xl mx-auto p-6">
            <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200">
                <h1 className="text-xl font-bold text-slate-800 mb-4">Agendar Nueva Cita</h1>

                {mensaje && <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-4 text-sm">{mensaje}</div>}
                {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Fecha</label>
                        <input
                            type="date"
                            required
                            className="w-full border border-slate-300 rounded-xl p-3"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Hora Preferida</label>
                        <input
                            type="time"
                            required
                            className="w-full border border-slate-300 rounded-xl p-3"
                            value={hora}
                            onChange={(e) => setHora(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Motivo de Consulta</label>
                        <textarea
                            required
                            rows="3"
                            placeholder="Ej. Revision general, dolor de muela..."
                            className="w-full border border-slate-300 rounded-xl p-3"
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                        ></textarea>
                    </div>
                    <button
                        type="submit"
                        className="w-full bg-cyan-700 hover:bg-cyan-800 text-white font-medium py-3 rounded-xl transition"
                    >
                        Confirmar Solicitud
                    </button>
                </form>
            </div>
        </div>
    );
}