import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

import {
    Phone,
    MapPin,
    Mail,
    Calendar,
    Clock,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    X
} from 'lucide-react';

import api from '../../../api/axios';
import '../styles/LoginGeneral.css';
import '../styles/HomePortal.css';

export default function HomePublica() {
    const [showModal, setShowModal] = useState(false);
    const [activeTab, setActiveTab] = useState('login');

    // FORMULARIO LOGIN
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [loadingLogin, setLoadingLogin] = useState(false);

    // FORMULARIO REGISTRO
    const [nombre, setNombre] = useState('');
    const [apellidos, setApellidos] = useState('');
    const [fechaNacimiento, setFechaNacimiento] = useState('');
    const [sexo, setSexo] = useState('Masculino');
    const [telefono, setTelefono] = useState('');
    const [direccion, setDireccion] = useState('');
    const [correo, setCorreo] = useState('');
    const [usuarioReg, setUsuarioReg] = useState('');
    const [passReg, setPassReg] = useState('');
    const [showPassReg, setShowPassReg] = useState(false);
    const [msgReg, setMsgReg] = useState('');
    const [errorReg, setErrorReg] = useState('');
    const [loadingRegistro, setLoadingRegistro] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    // SERVICIOS DEL CARRUSEL
    const [currentSlide, setCurrentSlide] = useState(0);

    const servicios = [
        {
            id: 1,
            categoria: 'Limpieza y Prevención',
            titulo: 'Profilaxis Dental & Flúor',
            descripcion:
                'Profilaxis dental completa, eliminación de sarro y aplicación de flúor para mantener tus dientes y encías sanos.',
            imagen:
                'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&q=80&w=1000'
        },
        {
            id: 2,
            categoria: 'Odontología Estética',
            titulo: 'Resinas & Blanqueamiento Dental',
            descripcion:
                'Resinas del color natural del diente, blanqueamiento e incrustaciones de alta durabilidad para una sonrisa saludable.',
            imagen:
                'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&q=80&w=1000'
        },
        {
            id: 3,
            categoria: 'Atención Personalizada',
            titulo: 'Diagnóstico por la Dra. Viridiana Romo',
            descripcion:
                'Valoración, diagnóstico integral y seguimiento personalizado en cada etapa de tu tratamiento odontológico.',
            imagen:
                'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&q=80&w=1000'
        },
        {
            id: 4,
            categoria: 'Especialidades',
            titulo: 'Ortodoncia & Restauración',
            descripcion:
                'Alineación dental con brackets o alineadores y rehabilitación de piezas dentales dañadas.',
            imagen:
                'https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&q=80&w=1000'
        }
    ];

    // CAMBIO AUTOMÁTICO DEL CARRUSEL
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % servicios.length);
        }, 5000);

        return () => clearInterval(timer);
    }, []);

    // =====================================================
    // INICIAR SESIÓN SEGÚN EL ROL
    // =====================================================

    const handleLogin = async (e) => {
        e.preventDefault();

        if (loadingLogin) return;

        if (!email.trim() || !password.trim()) {
            setErrorMessage('* Campos obligatorios');
            return;
        }

        setErrorMessage('');
        setLoadingLogin(true);

        try {
            const res = await login(
                email.trim(),
                password
            );

            const rol = Number(res?.user?.id_rol);

            // ROL 1: DENTISTA
            if (rol === 1) {
                setShowModal(false);

                navigate('/doctora', {
                    replace: true
                });

                return;
            }

            // ROL 2: RECEPCIONISTA
            if (rol === 2) {
                setShowModal(false);

                navigate('/secretaria', {
                    replace: true
                });

                return;
            }

            // ROL 3: PACIENTE
            if (rol === 3) {
                setShowModal(false);

                navigate('/cliente', {
                    replace: true
                });

                return;
            }

            setErrorMessage(
                'La cuenta no tiene un rol válido.'
            );

        } catch (err) {
            console.error(
                'Error al iniciar sesión:',
                err
            );

            setErrorMessage(
                err.response?.data?.message ||
                err.message ||
                'Credenciales incorrectas'
            );

        } finally {
            setLoadingLogin(false);
        }
    };

    // =====================================================
    // REGISTRAR PACIENTE
    // =====================================================

    const handleRegister = async (e) => {
        e.preventDefault();

        if (loadingRegistro) return;

        setErrorReg('');
        setMsgReg('');

        if (
            !nombre.trim() ||
            !apellidos.trim() ||
            !fechaNacimiento ||
            !telefono.trim() ||
            !correo.trim() ||
            !usuarioReg.trim() ||
            !passReg.trim()
        ) {
            setErrorReg(
                '* Por favor completa los campos obligatorios'
            );

            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
            setErrorReg(
                'Ingresa un correo electrónico válido.'
            );

            return;
        }

        if (passReg.length < 6) {
            setErrorReg(
                'La contraseña debe tener al menos 6 caracteres.'
            );

            return;
        }

        setLoadingRegistro(true);

        try {
            await api.post('/paciente/registro', {
                nombre: nombre.trim(),
                apellidos: apellidos.trim(),
                fecha_nacimiento: fechaNacimiento,
                sexo,
                telefono: telefono.trim(),
                direccion: direccion.trim(),
                correo: correo.trim(),
                nombre_usuario: usuarioReg.trim(),
                contrasena: passReg
            });

            setMsgReg(
                '¡Cuenta registrada exitosamente! Redirigiendo al inicio de sesión...'
            );

            setTimeout(() => {
                setActiveTab('login');
                setEmail(usuarioReg);
                setPassword('');
                setMsgReg('');
            }, 1800);

        } catch (err) {
            console.error(
                'Error al registrar paciente:',
                err
            );

            setErrorReg(
                err.response?.data?.message ||
                'Error al completar el registro.'
            );

        } finally {
            setLoadingRegistro(false);
        }
    };

    // =====================================================
    // INTERFAZ PRINCIPAL
    // =====================================================

    return (
        <div className="home-container">

            {/* HEADER */}
            <header className="home-header">

                <div className="home-brand-container">
                    <Sparkles
                        size={24}
                        className="home-brand-icon"
                    />

                    <span className="home-brand">
                        Dental Romo
                    </span>
                </div>

                <div className="home-header-actions">

                    <button
                        className="btn-login-header btn-login-plain"
                        onClick={() => {
                            setActiveTab('login');
                            setShowModal(true);
                        }}
                    >
                        Iniciar Sesión
                    </button>

                    <button
                        className="btn-login-header"
                        onClick={() => {
                            setActiveTab('register');
                            setShowModal(true);
                        }}
                    >
                        Agendar Cita / Registrarse
                    </button>

                </div>
            </header>

            <main className="home-main">

                {/* BANNER PRINCIPAL */}
                <section className="hero-card">

                    <div className="hero-content">

                        <span className="hero-tag">
                            <Sparkles size={14} />
                            Atención Odontológica Especializada
                        </span>

                        <h1 className="hero-title">
                            Cuidamos tu sonrisa con la mejor calidad médica
                        </h1>

                        <p className="hero-description">
                            Portal oficial del Centro Odontológico Dental Romo
                            para el agendamiento digital de citas y consulta
                            de expediente de pacientes.
                        </p>

                        <div className="hero-buttons">

                            <button
                                className="btn-hero-primary"
                                onClick={() => {
                                    setActiveTab('register');
                                    setShowModal(true);
                                }}
                            >
                                <Calendar size={18} />
                                <span>Solicitar Mi Cita</span>
                            </button>

                            <button
                                className="btn-hero-secondary"
                                onClick={() => {
                                    setActiveTab('login');
                                    setShowModal(true);
                                }}
                            >
                                Consultar Mis Citas
                            </button>

                        </div>

                    </div>

                </section>

                {/* CARRUSEL DE SERVICIOS */}
                <section className="services-section">

                    <div className="section-header-portal">

                        <h2 className="section-title-portal">
                            Nuestros Servicios Odontológicos
                        </h2>

                        <p className="section-subtitle-portal">
                            Tratamientos diseñados para la salud y el bienestar
                            bucal de nuestra comunidad
                        </p>

                    </div>

                    <div className="services-carousel-container">

                        <div className="carousel-slide">

                            <div className="carousel-image-wrapper">

                                <img
                                    src={servicios[currentSlide].imagen}
                                    alt={servicios[currentSlide].titulo}
                                />

                            </div>

                            <div className="carousel-info">

                                <span className="carousel-category">
                                    {servicios[currentSlide].categoria}
                                </span>

                                <h3 className="carousel-title">
                                    {servicios[currentSlide].titulo}
                                </h3>

                                <p className="carousel-description">
                                    {servicios[currentSlide].descripcion}
                                </p>

                                <div
                                    className="carousel-dots"
                                    aria-label="Seleccionar servicio"
                                >

                                    {servicios.map((servicio, index) => (
                                        <button
                                            key={servicio.id}
                                            type="button"
                                            aria-label={`Ver servicio ${index + 1}`}
                                            aria-current={index === currentSlide}
                                            className={`dot ${
                                                index === currentSlide
                                                    ? 'active'
                                                    : ''
                                            }`}
                                            onClick={() => setCurrentSlide(index)}
                                        />
                                    ))}

                                </div>

                            </div>

                        </div>

                        <div className="carousel-controls">

                            <button
                                type="button"
                                className="carousel-btn"
                                onClick={() =>
                                    setCurrentSlide(
                                        (prev) =>
                                            (prev - 1 + servicios.length) %
                                            servicios.length
                                    )
                                }
                                aria-label="Servicio anterior"
                            >
                                <ChevronLeft size={22} />
                            </button>

                            <button
                                type="button"
                                className="carousel-btn"
                                onClick={() =>
                                    setCurrentSlide(
                                        (prev) =>
                                            (prev + 1) % servicios.length
                                    )
                                }
                                aria-label="Servicio siguiente"
                            >
                                <ChevronRight size={22} />
                            </button>

                        </div>

                    </div>

                </section>

                {/* UBICACIÓN Y CONTACTO */}
                <section className="location-section">

                    <div className="section-header-portal">

                        <h2 className="section-title-portal">
                            Ubicación y Horarios de Atención
                        </h2>

                        <p className="section-subtitle-portal">
                            Visítanos en el Centro Odontológico Dental Romo
                        </p>

                    </div>

                    <div className="location-grid">

                        <div className="location-info">

                            <div className="info-item">

                                <div className="info-icon">
                                    <MapPin size={22} />
                                </div>

                                <div className="info-text">
                                    <h4>Dirección de la Clínica</h4>

                                    <p>
                                        1ra Av. Norte Poniente S/N,
                                        Barrio Alborada, Frontera Comalapa,
                                        Chiapas.
                                    </p>
                                </div>

                            </div>

                            <div className="info-item">

                                <div className="info-icon">
                                    <Phone size={22} />
                                </div>

                                <div className="info-text">
                                    <h4>Teléfono de Contacto</h4>
                                    <p>963-146-8536</p>
                                </div>

                            </div>

                            <div className="info-item">

                                <div className="info-icon">
                                    <Mail size={22} />
                                </div>

                                <div className="info-text">
                                    <h4>Correo Electrónico</h4>
                                    <p>Dentalromo@outlook.com</p>
                                </div>

                            </div>

                            <div className="info-item">

                                <div className="info-icon">
                                    <Clock size={22} />
                                </div>

                                <div className="info-text">
                                    <h4>Horario de Atención</h4>
                                    <p>Lunes a Viernes: 9:00 AM – 6:00 PM</p>
                                    <p>Sábados: 9:00 AM – 2:00 PM</p>
                                </div>

                            </div>

                        </div>

                        {/* MAPA CORREGIDO */}
                        <div className="map-wrapper">

                            <iframe
                                title="Ubicación Dental Romo"
                                src="https://maps.google.com/maps?q=1ra%20Av.%20Norte%20Poniente%20S%2FN%2C%20Barrio%20Alborada%2C%20Frontera%20Comalapa%2C%20Chiapas&t=&z=16&ie=UTF8&iwloc=&output=embed"
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                            />

                        </div>

                    </div>

                </section>

            </main>

            {/* FOOTER */}
            <footer className="home-footer">

                <div className="footer-content">

                    <div className="footer-column">

                        <h4>
                            Centro Odontológico "Dental Romo"
                        </h4>

                        <p>
                            Atención odontológica integral comprometida
                            con la salud bucal de nuestra comunidad.
                        </p>

                    </div>

                    <div className="footer-column">

                        <h4>Contacto</h4>

                        <p>
                            1ra Av. Norte Poniente S/N,
                            Barrio Alborada, Frontera Comalapa, Chis.
                        </p>

                        <p>Teléfono: 963-146-8536</p>

                        <p>Correo: Viridiana_rom@hotmail.com</p>

                    </div>

                    <div className="footer-column">

                        <h4>Horarios</h4>

                        <p>Lunes a Viernes: 9:00 AM - 6:00 PM</p>

                        <p>Sábados: 9:00 AM - 2:00 PM</p>

                    </div>

                </div>

            </footer>

            {/* =================================================
                MODAL ORIGINAL DE AUTENTICACIÓN Y REGISTRO
                ================================================= */}

            {showModal && (

                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">

                    <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border-t-8 border-azul-marino relative max-h-[90vh] flex flex-col">

                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 bg-slate-100 p-1.5 rounded-full z-10"
                            type="button"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        {/* PESTAÑAS */}
                        <div className="flex border-b border-slate-200 bg-slate-50 pt-4 px-6 shrink-0">

                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('login');
                                    setErrorMessage('');
                                }}
                                className={`pb-3 font-bold text-sm flex-1 text-center border-b-2 transition ${
                                    activeTab === 'login'
                                        ? 'border-azul-marino text-azul-marino'
                                        : 'border-transparent text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                Iniciar Sesión
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('register');
                                    setErrorReg('');
                                }}
                                className={`pb-3 font-bold text-sm flex-1 text-center border-b-2 transition ${
                                    activeTab === 'register'
                                        ? 'border-azul-marino text-azul-marino'
                                        : 'border-transparent text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                Registrarme
                            </button>

                        </div>

                        <div className="p-6 overflow-y-auto">

                            {/* FORMULARIO INICIAR SESIÓN */}
                            {activeTab === 'login' ? (

                                <div className="login-container">

                                    <div className="login-card">

                                        <div className="login-header">

                                            <h1 className="login-title">
                                                Clínica Dental
                                            </h1>

                                            <h2 className="login-brand">
                                                ROMO
                                            </h2>

                                        </div>

                                        <form
                                            onSubmit={handleLogin}
                                            className="login-form"
                                        >

                                            <div className="input-group">

                                                <label>
                                                    Correo Electrónico / Usuario
                                                </label>

                                                <input
                                                    type="text"
                                                    value={email}
                                                    onChange={(e) => {
                                                        setEmail(e.target.value);
                                                        setErrorMessage('');
                                                    }}
                                                    placeholder="Ingrese Correo o Usuario"
                                                    required
                                                    autoComplete="username"
                                                />

                                            </div>

                                            <div className="input-group">

                                                <label>
                                                    Contraseña
                                                </label>

                                                <div className="password-input-container">

                                                    <input
                                                        type={
                                                            showPassword
                                                                ? 'text'
                                                                : 'password'
                                                        }
                                                        value={password}
                                                        onChange={(e) => {
                                                            setPassword(e.target.value);
                                                            setErrorMessage('');
                                                        }}
                                                        placeholder="Ingrese Contraseña"
                                                        required
                                                        autoComplete="current-password"
                                                    />

                                                    <button
                                                        type="button"
                                                        className="toggle-password-btn"
                                                        onClick={() =>
                                                            setShowPassword(!showPassword)
                                                        }
                                                        title={
                                                            showPassword
                                                                ? 'Ocultar contraseña'
                                                                : 'Ver contraseña'
                                                        }
                                                    >
                                                        {showPassword ? '🙈' : '👁️'}
                                                    </button>

                                                </div>

                                                <div className="forgot-password-container">

                                                    <Link to="/olvide-contrasena">
                                                        ¿Olvidaste tu contraseña?
                                                    </Link>

                                                </div>

                                            </div>

                                            {errorMessage && (
                                                <div className="error-message">
                                                    {errorMessage}
                                                </div>
                                            )}

                                            <button
                                                type="submit"
                                                className="login-button"
                                                disabled={loadingLogin}
                                            >
                                                {loadingLogin
                                                    ? 'Ingresando...'
                                                    : 'Ingresar'
                                                }
                                            </button>

                                        </form>

                                    </div>

                                </div>

                            ) : (

                                /* FORMULARIO REGISTRO PACIENTE */
                                <div className="login-container">

                                    <div className="login-card">

                                        <div className="login-header">

                                            <h1 className="login-title">
                                                CREAR CUENTA
                                            </h1>

                                            <h2 className="login-brand">
                                                PACIENTE
                                            </h2>

                                        </div>

                                        <form
                                            onSubmit={handleRegister}
                                            className="login-form"
                                            noValidate
                                        >

                                            {msgReg && (
                                                <div className="bg-green-100 text-green-800 p-2.5 rounded-xl text-xs text-center font-bold border border-green-300 mb-2">
                                                    {msgReg}
                                                </div>
                                            )}

                                            {errorReg && (
                                                <div className="error-message mb-2">
                                                    {errorReg}
                                                </div>
                                            )}

                                            {/* NOMBRE Y APELLIDOS */}
                                            <div className="grid grid-cols-2 gap-3">

                                                <div className="input-group">

                                                    <label>Nombre(s) *</label>

                                                    <input
                                                        type="text"
                                                        value={nombre}
                                                        onChange={(e) => {
                                                            setNombre(e.target.value);
                                                            setErrorReg('');
                                                        }}
                                                        placeholder="Nombre(s)"
                                                    />

                                                </div>

                                                <div className="input-group">

                                                    <label>Apellidos *</label>

                                                    <input
                                                        type="text"
                                                        value={apellidos}
                                                        onChange={(e) => {
                                                            setApellidos(e.target.value);
                                                            setErrorReg('');
                                                        }}
                                                        placeholder="Apellidos"
                                                    />

                                                </div>

                                            </div>

                                            {/* FECHA DE NACIMIENTO Y SEXO */}
                                            <div className="grid grid-cols-2 gap-3">

                                                <div className="input-group">

                                                    <label>Fecha Nacimiento *</label>

                                                    <input
                                                        type="date"
                                                        value={fechaNacimiento}
                                                        onChange={(e) => {
                                                            setFechaNacimiento(e.target.value);
                                                            setErrorReg('');
                                                        }}
                                                    />

                                                </div>

                                                <div className="input-group">

                                                    <label>Sexo *</label>

                                                    <select
                                                        value={sexo}
                                                        onChange={(e) =>
                                                            setSexo(e.target.value)
                                                        }
                                                    >
                                                        <option value="Masculino">
                                                            Masculino
                                                        </option>

                                                        <option value="Femenino">
                                                            Femenino
                                                        </option>

                                                        <option value="Otro">
                                                            Otro
                                                        </option>
                                                    </select>

                                                </div>

                                            </div>

                                            {/* TELÉFONO Y CORREO */}
                                            <div className="grid grid-cols-2 gap-3">

                                                <div className="input-group">

                                                    <label>Teléfono *</label>

                                                    <input
                                                        type="tel"
                                                        value={telefono}
                                                        onChange={(e) => {
                                                            setTelefono(e.target.value);
                                                            setErrorReg('');
                                                        }}
                                                        placeholder="Ej. 9631234567"
                                                    />

                                                </div>

                                                <div className="input-group">

                                                    <label>Correo Electrónico *</label>

                                                    <input
                                                        type="email"
                                                        value={correo}
                                                        onChange={(e) => {
                                                            setCorreo(e.target.value);
                                                            setErrorReg('');
                                                        }}
                                                        placeholder="ejemplo@correo.com"
                                                    />

                                                </div>

                                            </div>

                                            {/* DIRECCIÓN */}
                                            <div className="input-group">

                                                <label>
                                                    Dirección / Localidad
                                                </label>

                                                <input
                                                    type="text"
                                                    value={direccion}
                                                    onChange={(e) =>
                                                        setDireccion(e.target.value)
                                                    }
                                                    placeholder="Barrio, Calle o Referencia"
                                                />

                                            </div>

                                            {/* USUARIO Y CONTRASEÑA */}
                                            <div className="grid grid-cols-2 gap-3">

                                                <div className="input-group">

                                                    <label>Usuario *</label>

                                                    <input
                                                        type="text"
                                                        value={usuarioReg}
                                                        onChange={(e) => {
                                                            setUsuarioReg(e.target.value);
                                                            setErrorReg('');
                                                        }}
                                                        placeholder="Usuario"
                                                    />

                                                </div>

                                                <div className="input-group">

                                                    <label>Contraseña *</label>

                                                    <div className="password-input-container">

                                                        <input
                                                            type={
                                                                showPassReg
                                                                    ? 'text'
                                                                    : 'password'
                                                            }
                                                            value={passReg}
                                                            onChange={(e) => {
                                                                setPassReg(e.target.value);
                                                                setErrorReg('');
                                                            }}
                                                            placeholder="Contraseña"
                                                        />

                                                        <button
                                                            type="button"
                                                            className="toggle-password-btn"
                                                            onClick={() =>
                                                                setShowPassReg(!showPassReg)
                                                            }
                                                            title={
                                                                showPassReg
                                                                    ? 'Ocultar contraseña'
                                                                    : 'Ver contraseña'
                                                            }
                                                        >
                                                            {showPassReg ? '🙈' : '👁️'}
                                                        </button>

                                                    </div>

                                                </div>

                                            </div>

                                            {/* BOTÓN REGISTRO */}
                                            <button
                                                type="submit"
                                                className="login-button mt-2"
                                                disabled={loadingRegistro}
                                            >
                                                {loadingRegistro
                                                    ? 'Registrando...'
                                                    : 'Completar Registro'
                                                }
                                            </button>

                                        </form>

                                    </div>

                                </div>

                            )}

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}