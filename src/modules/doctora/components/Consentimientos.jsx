import { useState } from 'react';
import {
    ClipboardList,
    Stethoscope
} from 'lucide-react';

import ConsentimientoInterrogatorio from './ConsentimientoInterrogatorio';
import ConsentimientoDiagnostico from './ConsentimientoDiagnostico';
import ConsentimientosRegistrados from './ConsentimientosRegistrados';

import '../styles/Consentimientos.css';

const Consentimientos = ({ idPaciente, nombrePaciente }) => {
    const [tipoSeleccionado, setTipoSeleccionado] = useState('');

    const regresar = () => setTipoSeleccionado('');

    if (tipoSeleccionado === 'interrogatorio') {
        return (
            <ConsentimientoInterrogatorio
                idPaciente={idPaciente}
                nombrePaciente={nombrePaciente}
                regresar={regresar}
            />
        );
    }

    if (tipoSeleccionado === 'diagnostico') {
        return (
            <ConsentimientoDiagnostico
                idPaciente={idPaciente}
                nombrePaciente={nombrePaciente}
                regresar={regresar}
            />
        );
    }

    return (
        <div className="consentimientos-contenedor">
            <div className="consentimientos-encabezado">
                <div>
                    <h2>Consentimientos informados</h2>
                    <p>
                        Selecciona el documento que deseas registrar para{' '}
                        {nombrePaciente || 'el paciente'}.
                    </p>
                </div>
            </div>

            <div className="consentimientos-opciones">
                <button
                    type="button"
                    className="consentimiento-opcion"
                    onClick={() => setTipoSeleccionado('interrogatorio')}
                >
                    <div className="consentimiento-opcion-icono">
                        <ClipboardList size={28} />
                    </div>

                    <div className="consentimiento-opcion-texto">
                        <h3>Historia clínica</h3>
                        <p>
                            Registro de antecedentes personales, familiares,
                            información general y datos clínicos del paciente.
                        </p>
                    </div>
                </button>

                <button
                    type="button"
                    className="consentimiento-opcion"
                    onClick={() => setTipoSeleccionado('diagnostico')}
                >
                    <div className="consentimiento-opcion-icono">
                        <Stethoscope size={28} />
                    </div>

                    <div className="consentimiento-opcion-texto">
                        <h3>Consentimiento de diagnóstico</h3>
                        <p>
                            Registro del diagnóstico, procedimiento propuesto
                            y aceptación del paciente.
                        </p>
                    </div>
                </button>
            </div>

            <ConsentimientosRegistrados
                idPaciente={idPaciente}
                nombrePaciente={nombrePaciente}
            />
        </div>
    );
};

export default Consentimientos;

