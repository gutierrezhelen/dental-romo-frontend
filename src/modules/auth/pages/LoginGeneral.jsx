import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle, Phone, Calendar, MapPin, Clock,
  ChevronRight, ShieldCheck, HeartHandshake,
  Award, Stethoscope, Smile, Activity, Sparkles, ArrowUpRight,
  X, Eye, EyeOff, UserPlus, LogIn
} from 'lucide-react';

import api from '../../../api/axios';

// Convierte la ruta del CMS a una URL que el navegador pueda cargar.
const obtenerUrlImagenCMS = (ruta) => {
  if (!ruta) return '';
  if (/^https?:\/\//i.test(ruta)) return ruta;

  const origenAPI = (api.defaults.baseURL || '').replace(/\/api\/?$/, '');
  const origen = origenAPI || window.location.origin;
  const rutaLimpia = ruta.replace(/^\/+/, '');
  const rutaStorage = rutaLimpia.startsWith('storage/')
    ? rutaLimpia
    : `storage/${rutaLimpia}`;

  return `${origen}/${rutaStorage}`;
};
import { useAuth } from '../../../context/AuthContext';
import '../styles/LoginGeneral.css';
import '../styles/HomePortal.css';

// Datos predeterminados de contacto. La doctora puede modificarlos desde el CMS.
const CONTACTO_PREDETERMINADO = {
  direccion: '1a. Avenida Pte. Nte. 106, Centro, 30140 Frontera Comalapa, Chiapas.',
  telefono: '963 146 8536',
  horarioSemana: '9:00 a. m. – 5:00 p. m.',
  horarioSabado: 'Horario por confirmar',
  enlaceMaps: 'https://maps.app.goo.gl/QVMcb8GWxynHuVVj9',
  mapaEmbedUrl: 'https://maps.google.com/maps?q=1a.%20Avenida%20Pte.%20Nte.%20106%2C%20Frontera%20Comalapa%2C%20Chiapas&t=&z=16&ie=UTF8&iwloc=&output=embed',
};

// El CMS guarda los datos de Contacto como JSON dentro del campo contenido
// que ya existe en contenido_web, por lo que no se necesita otra migración.
const leerDatosContacto = (contenido) => {
  if (!contenido) return { ...CONTACTO_PREDETERMINADO };

  try {
    const datos = JSON.parse(contenido);
    if (datos && typeof datos === 'object' && !Array.isArray(datos)) {
      return { ...CONTACTO_PREDETERMINADO, ...datos };
    }
  } catch (error) {
    // Si existe texto legado que no es JSON, se mantienen los valores predeterminados.
  }

  return { ...CONTACTO_PREDETERMINADO };
};

const serviciosPredeterminados = [
  {
    titulo: 'Prevención y diagnóstico',
    icono: ShieldCheck,
    tratamientos: [
      'Limpieza ultrasónica',
      'Sellador de fosetas y fisuras',
      'Aplicación de flúor',
      'Radiografías digitales periapicales'
    ]
  },
  {
    titulo: 'Estética dental',
    icono: Sparkles,
    tratamientos: [
      'Resinas estéticas',
      'Aclaramiento dental',
      'Carillas de resina',
      'Carillas E-Max'
    ]
  },
  {
    titulo: 'Endodoncia',
    icono: Activity,
    tratamientos: [
      'Endodoncia',
      'Retratamiento endodóntico',
      'Endopostes'
    ]
  },
  {
    titulo: 'Rehabilitación oral',
    icono: Smile,
    tratamientos: [
      'Incrustaciones de resina y E-Max',
      'Prótesis fija: porcelana, E-Max y zirconia',
      'Prótesis removible: flexibles, metálicas e híbridas',
      'Prótesis total'
    ]
  },
  {
    titulo: 'Cirugía dental',
    icono: Stethoscope,
    tratamientos: [
      'Extracciones dentales',
      'Cirugías de terceros molares'
    ]
  },
  {
    titulo: 'Ortodoncia y protección',
    icono: HeartHandshake,
    tratamientos: [
      'Ortodoncia',
      'Guardas de acetato',
      'Guardas acrílicas'
    ]
  }
];

const valores = [
  {
    titulo: 'Profesionalismo',
    texto: 'Ejercemos nuestra práctica con responsabilidad, preparación, disciplina y compromiso.'
  },
  {
    titulo: 'Ética',
    texto: 'Actuamos con honestidad, integridad y transparencia, priorizando el bienestar del paciente.'
  },
  {
    titulo: 'Atención humana',
    texto: 'Escuchamos, orientamos y acompañamos con empatía, respeto y calidez.'
  },
  {
    titulo: 'Innovación y tecnología',
    texto: 'Incorporamos tecnología, materiales y técnicas actualizadas.'
  },
  {
    titulo: 'Compromiso',
    texto: 'Nos comprometemos con la salud, función y conservación de los dientes.'
  },
  {
    titulo: 'Seguridad y calidad',
    texto: 'Trabajamos bajo protocolos que garantizan procedimientos seguros y de calidad.'
  },
  {
    titulo: 'Confianza',
    texto: 'Construimos relaciones basadas en la comunicación clara, honestidad y respeto.'
  },
  {
    titulo: 'Actualización continua',
    texto: 'Mantenemos un compromiso permanente con el aprendizaje y la actualización profesional.'
  }
];



export default function HomePortal() {
  const navigate = useNavigate();
const { login, logout, user, esDentista, autenticado } = useAuth();

  const [currentTip, setCurrentTip] = useState(0);
  const [seccionActiva, setSeccionActiva] = useState('inicio');
  const [contenidoWeb, setContenidoWeb] = useState([]);
  const [contenidoWebCargado, setContenidoWebCargado] = useState(false);
  const [serviciosWeb, setServiciosWeb] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);

  // Estado para controlar la imagen activa del carrusel Hero
  const [imagenHeroActual, setImagenHeroActual] = useState(0);
  const [imagenNosotrosActual, setImagenNosotrosActual] = useState(0);

  // Detecta la sección visible para resaltar automáticamente el enlace del navbar.
  useEffect(() => {
    const secciones = ['inicio', 'nosotros', 'servicios', 'instalaciones', 'mision-vision', 'valores', 'contacto'];

    const actualizarSeccionActiva = () => {
      // Línea de referencia debajo del navbar: la sección que cruza esta
      // posición se considera la sección activa.
      const lineaReferencia = 180;
      let seccionEncontrada = 'inicio';

      secciones.forEach((id) => {
        const elemento = document.getElementById(id);
        if (!elemento) return;

        const posicionSuperior = elemento.getBoundingClientRect().top;
        if (posicionSuperior <= lineaReferencia) {
          seccionEncontrada = id;
        }
      });

      // Al llegar al final de la página, Contacto se marca como activo.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5) {
        seccionEncontrada = 'contacto';
      }

      setSeccionActiva((actual) => actual === seccionEncontrada ? actual : seccionEncontrada);
    };

    actualizarSeccionActiva();
    window.addEventListener('scroll', actualizarSeccionActiva, { passive: true });
    window.addEventListener('resize', actualizarSeccionActiva);

    return () => {
      window.removeEventListener('scroll', actualizarSeccionActiva);
      window.removeEventListener('resize', actualizarSeccionActiva);
    };
  }, []);

  const obtenerContenido = (clave) => {
  return contenidoWeb.find((item) => item.clave === clave);
};

  // El endpoint público devuelve únicamente las secciones visibles.
  // Mientras carga la respuesta se conservan visibles para evitar parpadeos.
  const seccionVisible = (clave) => {
    if (!contenidoWebCargado) return true;
    const contenido = obtenerContenido(clave);
    return Boolean(contenido && contenido.visible !== false);
  };

  // Una sola fuente de datos para Contacto: se reutiliza arriba y en el footer.
  const contactoContenido = obtenerContenido('contacto');
  const contactoWeb = leerDatosContacto(contactoContenido?.contenido);
  const telefonoContactoLimpio = String(contactoWeb.telefono || '').replace(/[^0-9+]/g, '');
  const telefonoContactoHref = telefonoContactoLimpio ? `tel:${telefonoContactoLimpio}` : undefined;
  const numeroWhatsApp = String(contactoWeb.telefono || '').replace(/\D/g, '').replace(/^52/, '');
  const enlaceWhatsApp = numeroWhatsApp ? `https://wa.me/52${numeroWhatsApp}` : 'https://wa.me/529631468536';

  // Colección de imágenes del carrusel recibida desde Laravel.
  // El campo imagen se conserva como respaldo para instalaciones antiguas.
  const heroContenido = obtenerContenido('hero');
  const imagenesHeroGuardadas = Array.isArray(heroContenido?.imagenes)
    ? heroContenido.imagenes
        .map((item) => {
          // La API puede entregar cada imagen como texto o como objeto.
          const ruta = typeof item === 'string'
            ? item
            : item?.url || item?.ruta || item?.imagen || item?.path;
          return obtenerUrlImagenCMS(ruta);
        })
        .filter(Boolean)
    : [];
  const imagenesHero = imagenesHeroGuardadas.length > 0
    ? imagenesHeroGuardadas
    : [obtenerUrlImagenCMS(heroContenido?.imagen) || '/images/sonrisas-hero.jpg'];
  const indiceHeroActualSeguro = imagenHeroActual % imagenesHero.length;

  // El carrusel de Nosotros usa sus propias imágenes e índice, independiente de Hero.
  const nosotrosContenido = obtenerContenido('nosotros');
  const imagenesNosotrosGuardadas = Array.isArray(nosotrosContenido?.imagenes)
    ? nosotrosContenido.imagenes
        .map((item) => {
          const ruta = typeof item === 'string'
            ? item
            : item?.url || item?.ruta || item?.imagen || item?.path;
          return obtenerUrlImagenCMS(ruta);
        })
        .filter(Boolean)
    : [];
  const imagenesNosotros = imagenesNosotrosGuardadas.length > 0
    ? imagenesNosotrosGuardadas
    : [obtenerUrlImagenCMS(nosotrosContenido?.imagen) || 'https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&q=80&w=1000'];
  const indiceNosotrosActualSeguro = imagenNosotrosActual % imagenesNosotros.length;

  // Carrusel de fotografías reales de las instalaciones (máximo cuatro).
  const instalacionesContenido = obtenerContenido('consejos');
  const imagenesInstalaciones = Array.isArray(instalacionesContenido?.imagenes)
    ? instalacionesContenido.imagenes
        .map((item) => {
          if (typeof item === 'string') {
            return { url: obtenerUrlImagenCMS(item), descripcion: '' };
          }
          return {
            url: obtenerUrlImagenCMS(item?.url || item?.ruta || item?.imagen || item?.path),
            descripcion: item?.descripcion || '',
          };
        })
        .filter((item) => item.url)
    : [];
  const indiceInstalacionesSeguro = imagenesInstalaciones.length
    ? currentTip % imagenesInstalaciones.length
    : 0;


  const siguienteImagenNosotros = () => {
    setImagenNosotrosActual((actual) => (actual + 1) % imagenesNosotros.length);
  };

  const imagenAnteriorNosotros = () => {
    setImagenNosotrosActual((actual) =>
      (actual - 1 + imagenesNosotros.length) % imagenesNosotros.length
    );
  };

  const textoNosotrosPredeterminado = 'Somos un centro odontológico comprometido con brindar atención profesional, ética y personalizada. Buscamos conocer las necesidades de cada paciente para ofrecer alternativas de tratamiento acordes con su situación.\n\nNos distinguimos por nuestra atención humana, la responsabilidad clínica y el compromiso con la conservación de la salud dental.';
  const parrafosNosotros = (nosotrosContenido?.contenido || textoNosotrosPredeterminado)
    .split(/\n\s*\n/)
    .map((parrafo) => parrafo.trim())
    .filter(Boolean);

  // Navegación manual del carrusel.
  const siguienteImagenHero = () => {
    setImagenHeroActual((actual) => (actual + 1) % imagenesHero.length);
  };

  const imagenAnteriorHero = () => {
    setImagenHeroActual((actual) =>
      (actual - 1 + imagenesHero.length) % imagenesHero.length
    );
  };

  // Cambio automático cada cinco segundos. El temporizador se reinicia
  // cuando cambia la cantidad de imágenes y se limpia al desmontar.
  useEffect(() => {
    if (imagenesHero.length <= 1) {
      setImagenHeroActual(0);
      return undefined;
    }

    const timer = setInterval(() => {
      setImagenHeroActual((actual) => (actual + 1) % imagenesHero.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [imagenesHero.length]);

  // Cambio automático del carrusel de Instalaciones.
  useEffect(() => {
    if (imagenesInstalaciones.length <= 1) {
      setCurrentTip(0);
      return undefined;
    }
    const timer = setInterval(() => {
      setCurrentTip((actual) => (actual + 1) % imagenesInstalaciones.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [imagenesInstalaciones.length]);

  // Cambio automático de las imágenes de Nosotros cada cinco segundos.
  useEffect(() => {
    if (imagenesNosotros.length <= 1) {
      setImagenNosotrosActual(0);
      return undefined;
    }

    const timer = setInterval(() => {
      setImagenNosotrosActual((actual) => (actual + 1) % imagenesNosotros.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [imagenesNosotros.length]);


  useEffect(() => {
    const cargarContenidoWeb = async () => {
      try {
        const respuesta = await api.get('/web/contenido');
        setContenidoWeb(Array.isArray(respuesta.data) ? respuesta.data : []);
        console.log('Contenido CMS cargado:', respuesta.data);
      } catch (error) {
        console.error('Error al cargar contenido del CMS:', error);
      } finally {
        setContenidoWebCargado(true);
      }
    };

    cargarContenidoWeb();
  }, []);

  // Consulta los tratamientos publicados y administrados desde el panel de la doctora.
  useEffect(() => {
    const cargarServiciosWeb = async () => {
      try {
        const respuesta = await api.get('/web/servicios');
        setServiciosWeb(Array.isArray(respuesta.data) ? respuesta.data : []);
      } catch (error) {
        console.error('Error al cargar servicios odontológicos:', error);
        // Si el endpoint no está disponible, se conserva temporalmente el contenido inicial.
        setServiciosWeb([]);
      }
    };

    cargarServiciosWeb();
  }, []);

  // Aquí continúa el resto de tu código...
  // Modal del portal
  const [modalPortal, setModalPortal] = useState(false);
  const [tabPortal, setTabPortal] = useState('login');

  // Inicio de sesión
  const [identificador, setIdentificador] = useState('');
  const [contrasenaLogin, setContrasenaLogin] = useState('');
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const [errorLogin, setErrorLogin] = useState('');
  const [cargandoLogin, setCargandoLogin] = useState(false);

  // Registro de paciente
  const [formRegistro, setFormRegistro] = useState({
    nombre: '',
    apellidos: '',
    fecha_nacimiento: '',
    sexo: '',
    telefono: '',
    correo: '',
    direccion: '',
    nombre_usuario: '',
    contrasena: ''
  });
  const [mostrarRegistro, setMostrarRegistro] = useState(false);
  const [errorRegistro, setErrorRegistro] = useState('');
  const [exitoRegistro, setExitoRegistro] = useState('');
  const [cargandoRegistro, setCargandoRegistro] = useState(false);


  const irAlPortal = () => {
    setModalPortal(true);
    setTabPortal('login');
    setErrorLogin('');
    setErrorRegistro('');
    setExitoRegistro('');
  };

  const cerrarModalPortal = () => {
    setModalPortal(false);
    setErrorLogin('');
    setErrorRegistro('');
    setExitoRegistro('');
  };

  const cambiarTabPortal = (tab) => {
    setTabPortal(tab);
    setErrorLogin('');
    setErrorRegistro('');
    setExitoRegistro('');
  };

  const handleLoginPortal = async (e) => {
    e.preventDefault();
    setErrorLogin('');
    setCargandoLogin(true);
    try {
      const respuesta = await login(identificador.trim(), contrasenaLogin);
      const usuario = respuesta?.user;
      const rol = Number(usuario?.id_rol);

      // Redirigir según el rol del usuario autenticado.
      if (rol === 1) {
        cerrarModalPortal();
        navigate('/doctora', { replace: true });
      } else if (rol === 2) {
        cerrarModalPortal();
        navigate('/secretaria', { replace: true });
      } else if (rol === 3) {
        cerrarModalPortal();
        navigate('/cliente', { replace: true });
      } else {
        await logout();
        setErrorLogin('Tu cuenta no tiene un rol válido para acceder al sistema.');
      }
    } catch (error) {
      setErrorLogin(error.response?.data?.message || error.message || 'No fue posible iniciar sesión. Verifica tus datos.');
    } finally {
      setCargandoLogin(false);
    }
  };

  const actualizarRegistro = (e) => {
    const { name, value } = e.target;
    setFormRegistro((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegistroPortal = async (e) => {
    e.preventDefault();
    setErrorRegistro('');
    setExitoRegistro('');
    setCargandoRegistro(true);
    try {
      await api.post('/paciente/registro', formRegistro);
      setExitoRegistro('¡Tu registro se realizó correctamente! Ya puedes iniciar sesión.');
      setIdentificador(formRegistro.nombre_usuario);
      setContrasenaLogin('');
      setFormRegistro({
        nombre: '', apellidos: '', fecha_nacimiento: '', sexo: '', telefono: '',
        correo: '', direccion: '', nombre_usuario: '', contrasena: ''
      });
    } catch (error) {
      const erroresValidacion = error.response?.data?.errors;
      if (erroresValidacion) {
        const primerError = Object.values(erroresValidacion).flat().find(Boolean);
        setErrorRegistro(primerError || 'Verifica los datos ingresados.');
      } else {
        setErrorRegistro(error.response?.data?.message || 'No fue posible completar el registro. Intenta nuevamente.');
      }
    } finally {
      setCargandoRegistro(false);
    }
  };

  useEffect(() => {
    if (!modalPortal) return;
    const manejarEscape = (e) => { if (e.key === 'Escape') cerrarModalPortal(); };
    window.addEventListener('keydown', manejarEscape);
    return () => window.removeEventListener('keydown', manejarEscape);
  }, [modalPortal]);

  const iconosServicios = {
    'prevención y diagnóstico': ShieldCheck,
    'estética dental': Sparkles,
    'endodoncia': Activity,
    'rehabilitación oral': Smile,
    'cirugía dental': Stethoscope,
    'ortodoncia y protección': HeartHandshake,
  };

  const serviciosAgrupados = (() => {
    if (serviciosWeb === null) return serviciosPredeterminados;

    const grupos = new Map();
    serviciosWeb.filter((item) => item.visible).forEach((item) => {
      const categoria = item.categoria || 'Otros tratamientos';
      if (!grupos.has(categoria)) {
        grupos.set(categoria, {
          titulo: categoria,
          icono: iconosServicios[categoria.trim().toLocaleLowerCase('es')] || Stethoscope,
          tratamientos: [],
        });
      }
      grupos.get(categoria).tratamientos.push({
        nombre: item.nombre,
        descripcion: item.descripcion || '',
      });
    });

    return Array.from(grupos.values());
  })();

  return (
    <div className="home-container">

      {/* NAVBAR */}
      <header className="navbar-modern">
        <a href="#inicio" className="navbar-brand">
          <img
            src="/images/dental-romo-logo.png"
            alt="Dental Romo Centro Odontológico"
          />
        </a>

        <nav className="navbar-links">
          {[
            { id: 'inicio', label: 'Inicio', clave: 'hero' },
            { id: 'nosotros', label: 'Conócenos', clave: 'nosotros' },
            { id: 'servicios', label: 'Servicios', clave: 'servicios' },
            { id: 'instalaciones', label: 'Instalaciones', clave: 'consejos' },
            { id: 'mision-vision', label: 'Misión y visión' },
            { id: 'valores', label: 'Valores' },
            { id: 'contacto', label: 'Contacto', clave: 'contacto' }
          ].filter((seccion) => !seccion.clave || seccionVisible(seccion.clave)).map((seccion) => (
            <a
              key={seccion.id}
              href={`#${seccion.id}`}
              className={seccionActiva === seccion.id ? 'activo' : ''}
              aria-current={seccionActiva === seccion.id ? 'location' : undefined}
            >
              {seccion.label}
            </a>
          ))}
        </nav>

        <button className="btn-portal-nav" onClick={irAlPortal}>
          Inicia Sesión / Registrarme
          <ArrowUpRight size={17} />
        </button>

      </header>

      <main>

        {/* HERO */}
        {seccionVisible('hero') && (
        <section className="hero-modern" id="inicio">
          <div className="hero-left">
            <span className="location-pill">
              <MapPin size={15} />
              FRONTERA COMALAPA, CHIAPAS
            </span>

            <span className="hero-eyebrow">
              DENTAL ROMO · CENTRO ODONTOLÓGICO
            </span>

<h1 className="hero-title">
  {obtenerContenido('hero')?.titulo || 'Tu salud dental, nuestra prioridad.'}
</h1>

<p className="hero-subtitle">
  {obtenerContenido('hero')?.subtitulo ||
    'Atención odontológica profesional, humana y personalizada. Trabajamos por preservar la salud y función de tus dientes, brindándote confianza y bienestar en cada consulta.'}
</p>

            <div className="hero-action-buttons">
              <button className="btn-agenda-modern" onClick={irAlPortal}>
                <Calendar size={19} />
                Solicitar una cita
              </button>

              <a href={telefonoContactoHref || 'tel:9631468536'} className="btn-llamanos-modern">
                <Phone size={19} />
                {contactoWeb.telefono}
              </a>
            </div>

            <div className="hero-professional">
              <div className="professional-line"></div>
              <div>
                <strong>Dra. Viridiana Roblero Morales</strong>
                <span>Cédula profesional: 13546975</span>
              </div>
            </div>
          </div>


<div className="hero-right">

    {/* CARRUSEL DE IMÁGENES HERO */}
    <div className="hero-carousel">
      <img
        key={indiceHeroActualSeguro}
        src={imagenesHero[indiceHeroActualSeguro] || imagenesHero[0]}
        alt={`Sonrisas Dental Romo - imagen ${indiceHeroActualSeguro + 1} de ${imagenesHero.length}`}
        className="hero-main-image hero-carousel-image-activa"
      />

      {imagenesHero.length > 1 && (
        <>
          <button
            type="button"
            className="hero-carousel-arrow hero-carousel-prev"
            onClick={imagenAnteriorHero}
            aria-label="Imagen anterior"
          >
            ‹
          </button>

          <button
            type="button"
            className="hero-carousel-arrow hero-carousel-next"
            onClick={siguienteImagenHero}
            aria-label="Imagen siguiente"
          >
            ›
          </button>

          <div className="hero-carousel-indicators">
            {imagenesHero.map((imagen, index) => (
              <button
                type="button"
                key={index}
                className={`hero-carousel-dot ${
                  indiceHeroActualSeguro === index ? 'activo' : ''
                }`}
                onClick={() => setImagenHeroActual(index)}
                aria-label={`Mostrar imagen ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>

    {/* Etiqueta informativa sobre la imagen */}
    <div className="hero-image-label">
      <ShieldCheck size={22}/>
      <div>
        <strong>Atención profesional</strong>
        <span>Cuidado y confianza en cada consulta</span>
      </div>
    </div>

</div>
        </section>

        )}

        {/* NOSOTROS */}
        {seccionVisible('nosotros') && (
        <section className="about-section" id="nosotros">
          <div className="section-heading">
            <span className="section-label">CONÓCENOS</span>
            <h2>{nosotrosContenido?.titulo || 'Una atención que comienza con la confianza'}</h2>
            <p>
              {nosotrosContenido?.subtitulo || 'En Dental Romo creemos que cada sonrisa merece atención, compromiso y un trato humano.'}
            </p>
          </div>

          <div className="about-content">
            <div className="about-image about-carousel">
              <img
                key={indiceNosotrosActualSeguro}
                src={imagenesNosotros[indiceNosotrosActualSeguro] || imagenesNosotros[0]}
                alt={`Atención odontológica en Dental Romo, imagen ${indiceNosotrosActualSeguro + 1} de ${imagenesNosotros.length}`}
                className="about-carousel-image"
              />

              {imagenesNosotros.length > 1 && (
                <>
                  <button
                    type="button"
                    className="about-carousel-arrow about-carousel-prev"
                    onClick={imagenAnteriorNosotros}
                    aria-label="Imagen anterior de Nosotros"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="about-carousel-arrow about-carousel-next"
                    onClick={siguienteImagenNosotros}
                    aria-label="Imagen siguiente de Nosotros"
                  >
                    ›
                  </button>
                  <div className="about-carousel-indicators">
                    {imagenesNosotros.map((imagen, index) => (
                      <button
                        type="button"
                        key={index}
                        className={`about-carousel-dot ${indiceNosotrosActualSeguro === index ? 'activo' : ''}`}
                        onClick={() => setImagenNosotrosActual(index)}
                        aria-label={`Mostrar imagen ${index + 1} de Nosotros`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="about-information">
              <span className="section-label">DENTAL ROMO</span>
              <h3>{nosotrosContenido?.titulo_secundario || 'Tu bienestar dental es nuestra razón de ser.'}</h3>

              {parrafosNosotros.map((parrafo, index) => (
                <p key={index}>{parrafo}</p>
              ))}

              <div className="professional-card">
                <Award size={30} />
                <div>
                  <strong>Dra. Viridiana Roblero Morales</strong>
                  <span>Cédula profesional: 13546975</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        )}

        {/* SERVICIOS */}
        {seccionVisible('servicios') && (
        <section className="services-section" id="servicios">
          <div className="section-heading">
            <span className="section-label">NUESTROS TRATAMIENTOS</span>
            <h2>Servicios odontológicos</h2>
            <p>
              Contamos con diferentes tratamientos para atender
              las necesidades de tu salud bucal.
            </p>
          </div>

          <div className="services-grid">
            {serviciosAgrupados.map((servicio, index) => {
              const Icono = servicio.icono;

              return (
                <article className="service-card" key={servicio.titulo}>
                  <div className="service-icon">
                    <Icono size={27} />
                  </div>

                  <h3>{servicio.titulo}</h3>

                  <ul>
                    {servicio.tratamientos.map((tratamiento, i) => {
                      const nombre = typeof tratamiento === 'string'
                        ? tratamiento
                        : tratamiento.nombre;

                      const descripcion = typeof tratamiento === 'string'
                        ? ''
                        : tratamiento.descripcion;

                      return (
                        <li key={`${nombre}-${i}`}>
                          <ChevronRight size={15} />
                          <span>
                            {nombre}
                            {descripcion && <small className="service-treatment-description">{descripcion}</small>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </article>
              );
            })}
          </div>

          <div className="services-cta">
            <p>¿Necesitas atención odontológica?</p>
            <button onClick={irAlPortal} className="btn-agenda-modern">
              <Calendar size={18} />
              Agenda tu consulta
            </button>
          </div>
        </section>

        )}

        {/* INSTALACIONES */}
        {seccionVisible('consejos') && (
          <section className="instalaciones-section" id="instalaciones">
            <div className="section-heading">
              <span className="section-label">
                {instalacionesContenido?.subtitulo && instalacionesContenido.subtitulo.trim().toLocaleLowerCase() !== 'cuida tu sonrisa'
                  ? instalacionesContenido.subtitulo
                  : 'CONOCE NUESTRA CLÍNICA'}
              </span>
              <h2>
                {instalacionesContenido?.titulo && instalacionesContenido.titulo.trim().toLocaleLowerCase() !== 'consejos dentales'
                  ? instalacionesContenido.titulo
                  : 'Nuestras instalaciones'}
              </h2>
            </div>

            {imagenesInstalaciones.length > 0 ? (
              <div className="tips-slider-container instalaciones-carousel">
                <img
                  key={indiceInstalacionesSeguro}
                  src={imagenesInstalaciones[indiceInstalacionesSeguro].url}
                  alt={`Instalaciones de Dental Romo, fotografía ${indiceInstalacionesSeguro + 1}`}
                  className="instalaciones-carousel-image"
                />

                {imagenesInstalaciones[indiceInstalacionesSeguro]?.descripcion?.trim() && (
                  <div className="instalaciones-carousel-descripcion">
                    <p>{imagenesInstalaciones[indiceInstalacionesSeguro].descripcion}</p>
                  </div>
                )}

                {imagenesInstalaciones.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="instalaciones-carousel-arrow instalaciones-carousel-prev"
                      onClick={() => setCurrentTip((actual) => (actual - 1 + imagenesInstalaciones.length) % imagenesInstalaciones.length)}
                      aria-label="Fotografía anterior"
                    >‹</button>
                    <button
                      type="button"
                      className="instalaciones-carousel-arrow instalaciones-carousel-next"
                      onClick={() => setCurrentTip((actual) => (actual + 1) % imagenesInstalaciones.length)}
                      aria-label="Fotografía siguiente"
                    >›</button>
                    <div className="tip-dots">
                      {imagenesInstalaciones.map((_, index) => (
                        <button
                          key={index}
                          type="button"
                          aria-label={`Ver fotografía ${index + 1}`}
                          className={`tip-dot ${index === indiceInstalacionesSeguro ? 'active' : ''}`}
                          onClick={() => setCurrentTip(index)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <p className="instalaciones-sin-imagenes">Próximamente podrás conocer nuestras instalaciones.</p>
            )}
          </section>
        )}


        {/* MISIÓN Y VISIÓN */}
        <section className="mission-section" id="mision-vision">
          <div className="mission-card">
            <span className="section-label">NUESTRO PROPÓSITO</span>
            <h2>Misión</h2>
            <p>
              Brindar atención odontológica especializada en endodoncia,
              ofreciendo tratamientos de alta calidad, seguros y
              personalizados, mediante el uso de tecnología y técnicas
              clínicas actualizadas. Nos comprometemos a preservar la
              salud y función de los dientes de nuestros pacientes,
              proporcionando una atención humana, ética y profesional
              que genere confianza, tranquilidad y bienestar en cada consulta.
            </p>
          </div>

          <div className="mission-card vision-card">
            <span className="section-label">HACIA DÓNDE VAMOS</span>
            <h2>Visión</h2>
            <p>
              Ser el consultorio de referencia en endodoncia en la región,
              reconocido por la excelencia en cada tratamiento, el uso de
              tecnología de vanguardia, la atención humana y el compromiso
              de preservar la salud dental de nuestros pacientes,
              generando confianza y bienestar en cada consulta.
            </p>
          </div>
        </section>

        {/* VALORES */}
        <section className="values-section" id="valores">
          <div className="section-heading">
            <span className="section-label">NUESTRA FILOSOFÍA</span>
            <h2>Los valores que nos distinguen</h2>
            <p>
              Principios que guían nuestra práctica y nuestra relación
              con cada paciente.
            </p>
          </div>

          <div className="values-grid">
            {valores.map((valor, index) => (
              <article className="value-card" key={index}>
                <span className="value-number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3>{valor.titulo}</h3>
                <p>{valor.texto}</p>
              </article>
            ))}
          </div>
        </section>

        {/* CONTACTO */}
        {seccionVisible('contacto') && (
        <section className="contact-section" id="contacto">
          <div className="section-heading">
            <span className="section-label">ESTAMOS PARA ATENDERTE</span>
            <h2>{contactoContenido?.titulo || 'Visítanos en Dental Romo'}</h2>
            <p>
              {contactoContenido?.subtitulo || 'Estamos listos para acompañarte en el cuidado de tu salud dental.'}
            </p>
          </div>

          <div className="contact-grid">
            <article className="contact-card">
              <MapPin size={30} />
              <h3>Ubicación</h3>
              <p>{contactoWeb.direccion}</p>
              <a
                href={contactoWeb.enlaceMaps || CONTACTO_PREDETERMINADO.enlaceMaps}
                target="_blank"
                rel="noopener noreferrer"
              >
                Cómo llegar <ArrowUpRight size={16} />
              </a>
            </article>

            <article className="contact-card">
              <Phone size={30} />
              <h3>Contáctanos</h3>
              <p>{contactoWeb.telefono}</p>
              <a href={telefonoContactoHref || 'tel:9631468536'}>
                Llamar ahora <ArrowUpRight size={16} />
              </a>
            </article>

            <article className="contact-card">
              <Clock size={30} />
              <h3>Horario de atención</h3>
              <p>Lunes a viernes</p>
              <strong>{contactoWeb.horarioSemana}</strong>
              <span>Sábado: {contactoWeb.horarioSabado}</span>
            </article>
          </div>

          <div className="contact-map">
            <iframe
              title="Ubicación de Dental Romo"
              src={contactoWeb.mapaEmbedUrl || CONTACTO_PREDETERMINADO.mapaEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </section>
        )}

      </main>

      {/* FOOTER */}
      <footer className="footer-modern">
        <div className="footer-main">

          <div className="footer-brand">
            <img
              src="/images/dental-romo-logo.png"
              alt="Dental Romo"
            />
            <p>
              Centro Odontológico comprometido con la salud,
              conservación y bienestar de tu sonrisa.
            </p>
            <span>Dra. Viridiana Roblero Morales</span>
            <small>Cédula profesional: 13546975</small>
          </div>

          <div className="footer-column">
            <h3>Enlaces rápidos</h3>
            {seccionVisible('hero') && <a href="#inicio">Inicio</a>}
            {seccionVisible('nosotros') && <a href="#nosotros">Quiénes somos</a>}
            {seccionVisible('servicios') && <a href="#servicios">Servicios</a>}
            {seccionVisible('consejos') && <a href="#instalaciones">Instalaciones</a>}
            <a href="#mision-vision">Misión y visión</a>
            <a href="#valores">Nuestros valores</a>
            {seccionVisible('contacto') && <a href="#contacto">Contacto</a>}
          </div>

          <div className="footer-column">
            <h3>Información</h3>
            <p><MapPin size={16} /> {contactoWeb.direccion}</p>
            <a href={telefonoContactoHref || 'tel:9631468536'}>
              <Phone size={16} /> {contactoWeb.telefono}
            </a>
            <p><Clock size={16} /> Lunes a viernes</p>
            <p>{contactoWeb.horarioSemana}</p>
            <p>Sábado: {contactoWeb.horarioSabado}</p>
            <a
              href={contactoWeb.enlaceMaps || CONTACTO_PREDETERMINADO.enlaceMaps}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPin size={16} /> Ver ubicación
            </a>
          </div>

          <div className="footer-column">
            <h3>Portal de pacientes</h3>
            <p>
              Accede a nuestro portal para gestionar tus citas y
              consultar los servicios disponibles.
            </p>

            <button className="footer-portal-button" onClick={irAlPortal}>
              Ingresar al portal <ArrowUpRight size={17} />
            </button>

            <h3 className="footer-social-title">Síguenos</h3>
            <div className="footer-social">
              <span>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
                Dental_romo
              </span>
              <span>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                DentalRomo
              </span>
            </div>
          </div>

        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} Dental Romo · Centro Odontológico.
            Todos los derechos reservados.
          </p>
          <span>Tu salud dental, nuestra prioridad.</span>
        </div>
      </footer>

      {/* MODAL PORTAL DE PACIENTES */}
      {modalPortal && (
        <div className="portal-modal-overlay" onClick={cerrarModalPortal}>
          <div className="portal-modal" role="dialog" aria-modal="true" aria-labelledby="portal-modal-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="portal-modal-close" onClick={cerrarModalPortal} aria-label="Cerrar modal">
              <X size={22} />
            </button>

            <div className="portal-modal-header">
              <div className="portal-modal-icon"><ShieldCheck size={28} /></div>
              <span className="portal-modal-subtitle">DENTAL ROMO · CENTRO ODONTOLÓGICO</span>
              <p>Tu sonrisa, siempre en buenas manos.</p>
            </div>

            <div className="portal-modal-tabs">
              <button type="button" className={`portal-tab ${tabPortal === 'login' ? 'active' : ''}`} onClick={() => cambiarTabPortal('login')}>
                <LogIn size={17} /> Iniciar sesión
              </button>
              <button type="button" className={`portal-tab ${tabPortal === 'registro' ? 'active' : ''}`} onClick={() => cambiarTabPortal('registro')}>
                <UserPlus size={17} /> Registrarme
              </button>
            </div>

            {tabPortal === 'login' && (
              <form className="portal-modal-form" onSubmit={handleLoginPortal}>
                <div className="input-group">
                  <label htmlFor="portal-identificador">Usuario o correo electrónico</label>
                  <input id="portal-identificador" type="text" placeholder="Ingresa tu usuario o correo" value={identificador} onChange={(e) => setIdentificador(e.target.value)} autoComplete="username" required />
                </div>
                <div className="input-group">
                  <label htmlFor="portal-login-password">Contraseña</label>
                  <div className="password-input-container">
                    <input id="portal-login-password" type={mostrarLogin ? 'text' : 'password'} placeholder="Ingresa tu contraseña" value={contrasenaLogin} onChange={(e) => setContrasenaLogin(e.target.value)} autoComplete="current-password" required />
                    <button type="button" className="toggle-password-btn" onClick={() => setMostrarLogin(!mostrarLogin)} aria-label={mostrarLogin ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                      {mostrarLogin ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>
                <div className="forgot-password-container">
                  <a href="/olvide-contrasena" onClick={cerrarModalPortal}>¿Olvidaste tu contraseña?</a>
                </div>
                {errorLogin && <div className="error-message" role="alert">{errorLogin}</div>}
                <button type="submit" className="login-button portal-submit-button" disabled={cargandoLogin}>
                  {cargandoLogin ? 'Verificando acceso...' : 'Iniciar sesión'}
                </button>
                <p className="portal-modal-bottom-text">
                  ¿Aún no tienes una cuenta? <button type="button" onClick={() => cambiarTabPortal('registro')}>Regístrate aquí</button>
                </p>
              </form>
            )}

            {tabPortal === 'registro' && (
              <form className="portal-modal-form portal-register-form" onSubmit={handleRegistroPortal}>
                <div className="portal-register-grid">
                  <div className="input-group">
                    <label htmlFor="registro-nombre">Nombre(s)</label>
                    <input id="registro-nombre" name="nombre" type="text" placeholder="Nombre(s)" value={formRegistro.nombre} onChange={actualizarRegistro} maxLength={100} autoComplete="given-name" required />
                  </div>
                  <div className="input-group">
                    <label htmlFor="registro-apellidos">Apellidos</label>
                    <input id="registro-apellidos" name="apellidos" type="text" placeholder="Apellidos" value={formRegistro.apellidos} onChange={actualizarRegistro} maxLength={100} autoComplete="family-name" required />
                  </div>
                  <div className="input-group">
                    <label htmlFor="registro-fecha">Fecha de nacimiento</label>
                    <input id="registro-fecha" name="fecha_nacimiento" type="date" value={formRegistro.fecha_nacimiento} onChange={actualizarRegistro} max={new Date().toISOString().split('T')[0]} required />
                  </div>
                  <div className="input-group">
                    <label htmlFor="registro-sexo">Sexo</label>
                    <select id="registro-sexo" name="sexo" value={formRegistro.sexo} onChange={actualizarRegistro} required>
                      <option value="">Seleccionar</option>
                      <option value="Masculino">Masculino</option>
                      <option value="Femenino">Femenino</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label htmlFor="registro-telefono">Teléfono</label>
                    <input id="registro-telefono" name="telefono" type="tel" placeholder="Número de teléfono" value={formRegistro.telefono} onChange={actualizarRegistro} maxLength={15} autoComplete="tel" required />
                  </div>
                  <div className="input-group">
                    <label htmlFor="registro-correo">Correo electrónico</label>
                    <input id="registro-correo" name="correo" type="email" placeholder="correo@ejemplo.com" value={formRegistro.correo} onChange={actualizarRegistro} maxLength={150} autoComplete="email" required />
                  </div>
                </div>
                <div className="input-group">
                  <label htmlFor="registro-direccion">Dirección</label>
                  <input id="registro-direccion" name="direccion" type="text" placeholder="Calle, colonia, ciudad..." value={formRegistro.direccion} onChange={actualizarRegistro} maxLength={255} autoComplete="street-address" />
                </div>
                <div className="input-group">
                  <label htmlFor="registro-usuario">Nombre de usuario</label>
                  <input id="registro-usuario" name="nombre_usuario" type="text" placeholder="Crea tu nombre de usuario" value={formRegistro.nombre_usuario} onChange={actualizarRegistro} autoComplete="username" required />
                </div>
                <div className="input-group">
                  <label htmlFor="registro-password">Contraseña</label>
                  <div className="password-input-container">
                    <input id="registro-password" name="contrasena" type={mostrarRegistro ? 'text' : 'password'} placeholder="Mínimo 6 caracteres" value={formRegistro.contrasena} onChange={actualizarRegistro} minLength={6} autoComplete="new-password" required />
                    <button type="button" className="toggle-password-btn" onClick={() => setMostrarRegistro(!mostrarRegistro)} aria-label={mostrarRegistro ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                      {mostrarRegistro ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>
                {errorRegistro && <div className="error-message" role="alert">{errorRegistro}</div>}
                {exitoRegistro && <div className="portal-success-message" role="status">{exitoRegistro}</div>}
                <button type="submit" className="login-button portal-submit-button" disabled={cargandoRegistro}>
                  {cargandoRegistro ? 'Registrando paciente...' : 'Crear mi cuenta'}
                </button>
                <p className="portal-modal-bottom-text">
                  ¿Ya tienes una cuenta? <button type="button" onClick={() => cambiarTabPortal('login')}>Inicia sesión</button>
                </p>
              </form>
            )}
          </div>
        </div>
      )}

      {/* WHATSAPP FLOTANTE */}
      <a
        href={enlaceWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-whatsapp"
        title="Contáctanos por WhatsApp"
      >
        <MessageCircle size={29} />
      </a>

    </div>
  );
}
