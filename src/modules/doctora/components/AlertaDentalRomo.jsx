
import {
    CheckCircle,
    AlertTriangle,
    CircleHelp,
    X,
    LogOut
} from 'lucide-react';

import '../styles/AlertaDentalRomo.css';

const iconos = {
    success: CheckCircle,
    warning: AlertTriangle,
    confirm: CircleHelp,
    error: AlertTriangle,
    logout: LogOut
};

const AlertaDentalRomo = ({
    titulo = '¿Estás segura?',
    mensaje = '',
    tipo = 'confirm',
    textoCancelar = 'Cancelar',
    textoConfirmar = 'Aceptar',
    confirmar = false,
    alCancelar,
    alConfirmar,
    procesando = false
}) => {
    const Icono = iconos[tipo] || CircleHelp;

    return (
        <div className="romo-alert-overlay">
            <section
                className="romo-alert-card"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="romo-alert-title"
                aria-describedby="romo-alert-message"
            >
                <div className={`romo-alert-icon romo-alert-icon-${tipo}`}>
                    <Icono size={42} strokeWidth={2.2} />
                </div>

                <h2 id="romo-alert-title">{titulo}</h2>

                <p id="romo-alert-message">{mensaje}</p>

                <div className="romo-alert-actions">
                    {confirmar && (
                        <button
                            type="button"
                            className="romo-alert-cancel"
                            onClick={alCancelar}
                            disabled={procesando}
                        >
                            {textoCancelar}
                        </button>
                    )}

                    <button
                        type="button"
                        className="romo-alert-confirm"
                        onClick={alConfirmar}
                        disabled={procesando}
                    >
                        {procesando ? 'Procesando...' : textoConfirmar}
                    </button>
                </div>

                {!confirmar && (
                    <button
                        type="button"
                        className="romo-alert-close"
                        onClick={alConfirmar}
                        aria-label="Cerrar alerta"
                    >
                        <X size={19} />
                    </button>
                )}
            </section>
        </div>
    );
};

export default AlertaDentalRomo;
