import { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function HistorialConsultas() {
    const [consultas, setConsultas] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/cliente/historial-consultas')
            .then(res => setConsultas(res.data.consultas_pasadas || []))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="max-w-4xl mx-auto p-6">
            <h1 className="text-xl font-bold text-slate-800 mb-2">Fechas de Consultas Pasadas</h1>
            <p className="text-slate-500 text-sm mb-6">Listado histórico de asistencias a la clínica.</p>

            {loading ? (
                <p className="text-slate-500">Cargando fechas...</p>
            ) : consultas.length === 0 ? (
                <div className="bg-white p-6 rounded-xl text-center text-slate-500 border border-slate-200">
                    No se registran consultas concluidas previamente.
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm">
                            <tr>
                                <th className="p-4">Fecha</th>
                                <th className="p-4">Hora</th>
                                <th className="p-4">Atendido Por</th>
                                <th className="p-4">Estatus</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {consultas.map(c => (
                                <tr key={c.id_cita}>
                                    <td className="p-4 font-medium text-slate-800">{c.fecha}</td>
                                    <td className="p-4 text-slate-600">{c.hora}</td>
                                    <td className="p-4 text-slate-600">Dra. Viridiana Romo</td>
                                    <td className="p-4">
                                        <span className="bg-green-100 text-green-800 text-xs px-2.5 py-1 rounded-full">
                                            Finalizada
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}