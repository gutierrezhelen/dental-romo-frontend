import { useState, useEffect, useMemo } from 'react';

import {
    CalendarDays,
    CalendarClock,
    Plus,
    Search,
    Filter,
    Check,
    X,
    Flag,
    CheckCircle,
    Brush,
    LoaderCircle,
    AlertCircle,
    FileText,
    FileDown,
    ChevronDown,
} from 'lucide-react';

import '../../doctora/styles/CitasDoctora.css';
import '../../doctora/styles/Paginador.css';

import api from '../../../api/axios';
import ModalNuevaCita from '../../doctora/components/ModalNuevaCita';
import Paginador from '../../doctora/components/Paginador';

const CITAS_POR_PAGINA = 5;

const normalizarTexto = (texto) =>
    String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

const formatearHora = (hora) => {
    if (!hora) return '';

    const partes = String(hora).split(':');
    const horas = Number(partes[0]);
    const minutos = partes[1] ?? '00';

    if (
        !Number.isInteger(horas) ||
        horas < 0 ||
        horas > 23 ||
        !/^\d{1,2}$/.test(minutos) ||
        Number(minutos) < 0 ||
        Number(minutos) > 59
    ) {
        return hora;
    }

    return `${horas % 12 || 12}:${minutos.padStart(2, '0')} ${
        horas >= 12 ? 'PM' : 'AM'
    }`;
};

const obtenerFecha = (fecha) =>
    fecha ? String(fecha).slice(0, 10) : '';

const obtenerEstado = (cita) => {
    if (cita.estatus?.descripcion) {
        return cita.estatus.descripcion;
    }

    const estadosPorId = {
        1: 'Activo',
        2: 'Inactivo',
        3: 'Pendiente',
        4: 'Cancelado',
        5: 'Finalizado',
    };

    return estadosPorId[Number(cita.id_estatus)] || 'Pendiente';
};

/* Utilidades para generar los reportes de citas. */
const escaparHTML = (texto) =>
    String(texto ?? '').replace(/[&<>"']/g, (caracter) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[caracter]);

const fechaReporte = (fecha) => {
    const valor = obtenerFecha(fecha);
    if (!valor) return 'Sin fecha';
    const [anio, mes, dia] = valor.split('-');
    return `${dia}/${mes}/${anio}`;
};

const obtenerPacienteReporte = (cita) => {
    const paciente = cita.paciente;
    return paciente
        ? `${paciente.nombre || ''} ${paciente.apellidos || ''}`.trim() || 'Paciente N/A'
        : 'Paciente N/A';
};

const obtenerDentistaReporte = (cita) => {
    const usuario = cita.dentista?.usuario;
    return usuario
        ? `${usuario.nombre || ''} ${usuario.apellidos || ''}`.trim() || 'Dentista N/A'
        : 'Dentista N/A';
};


/* Cargar el logo e incrustarlo en el documento para que Word lo muestre inmediatamente. */
const obtenerLogoBase64 = async () => {
    const respuesta = await fetch(
        `${window.location.origin}/images/dental-romo-logo.png`
    );

    if (!respuesta.ok) {
        throw new Error('No se pudo cargar el logo de Dental Romo.');
    }

    const imagen = await respuesta.blob();

    return new Promise((resolve, reject) => {
        const lector = new FileReader();

        lector.onloadend = () => resolve(lector.result);
        lector.onerror = () => reject(
            new Error('No se pudo preparar la imagen del logo.')
        );

        lector.readAsDataURL(imagen);
    });
};

/* Crear un MHTML con el logo realmente incrustado para que Word no dependa de una ruta externa. */
const generarMHTMLWord = (contenidoHTML, logoBase64) => {
    const coincidencia = String(logoBase64).match(
        /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/
    );

    if (!coincidencia) {
        throw new Error('El logo no tiene un formato de imagen válido.');
    }

    const tipoImagen = coincidencia[1];
    const datosImagen = coincidencia[2].replace(/\s/g, '');
    const limite = `----=_DentalRomo_${Date.now()}`;
    const htmlWord = contenidoHTML.replace(
        /src="data:image\/[^"]+"/i,
        'src="cid:logoDentalRomo"'
    );

    if (htmlWord === contenidoHTML) {
        throw new Error('No se encontró la imagen del logo dentro del reporte.');
    }

    // MIME requiere líneas de base64 de máximo 76 caracteres.
    const imagenBase64Formateada = datosImagen.match(/.{1,76}/g).join('\r\n');

    return [
        'MIME-Version: 1.0',
        `Content-Type: multipart/related; type="text/html"; start="<documentoDentalRomo>"; boundary="${limite}"`,
        '',
        `--${limite}`,
        'Content-Type: text/html; charset="utf-8"',
        'Content-Transfer-Encoding: 8bit',
        'Content-ID: <documentoDentalRomo>',
        'Content-Location: Reporte_Citas_Dental_Romo.html',
        '',
        htmlWord,
        '',
        `--${limite}`,
        `Content-Type: ${tipoImagen}; name="logoDentalRomo.png"`,
        'Content-Transfer-Encoding: base64',
        'Content-ID: <logoDentalRomo>',
        'Content-Disposition: inline; filename="logoDentalRomo.png"',
        'Content-Location: logoDentalRomo.png',
        '',
        imagenBase64Formateada,
        '',
        `--${limite}--`,
        '',
    ].join('\r\n');
};

const CitasSecretaria = () => {

    const [modalAbierto, setModalAbierto] = useState(false);
    const [citaReprogramar, setCitaReprogramar] = useState(null);

    const [citas, setCitas] = useState([]);
    const [pacientes, setPacientes] = useState([]);
    const [cargando, setCargando] = useState(true);

    const [busqueda, setBusqueda] = useState('');
    const [fechaSeleccionada, setFechaSeleccionada] = useState('');
    const [estadoSeleccionado, setEstadoSeleccionado] = useState('');

    const [paginaActual, setPaginaActual] = useState(1);
    const [actualizandoId, setActualizandoId] = useState(null);
    const [alerta, setAlerta] = useState(null);
    const [menuReporteAbierto, setMenuReporteAbierto] = useState(false);

    // Mostrar alerta.
    const mostrarAlerta = (tipo, titulo, mensaje) => {
        setAlerta({ tipo, titulo, mensaje });
    };

    const cerrarAlerta = () => setAlerta(null);

    // Consultar citas.
    const obtenerCitas = async () => {
        try {
            setCargando(true);

            const response = await api.get('/doctora/citas');

            const datos = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data)
                    ? response.data.data
                    : [];

            setCitas(datos);

        } catch (error) {
            console.error(
                'Error al obtener las citas:',
                error.response?.data || error.message
            );

            mostrarAlerta(
                'error',
                'No se pudieron cargar las citas',
                error.response?.data?.message ||
                'Verifica la conexión con el servidor e inténtalo nuevamente.'
            );

        } finally {
            setCargando(false);
        }
    };

    // Consultar pacientes para el formulario.
    const obtenerPacientes = async () => {
        try {
            const response = await api.get('/doctora/pacientes');

            const datos = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data)
                    ? response.data.data
                    : [];

            setPacientes(datos);

        } catch (error) {
            console.error(
                'Error al obtener los pacientes:',
                error.response?.data || error.message
            );
        }
    };

    useEffect(() => {
        obtenerCitas();
        obtenerPacientes();
    }, []);

    // Cambiar el estado de una cita.
    const cambiarEstado = async (cita, nuevoEstado, nombreEstado) => {

        const idCita = cita.id_cita ?? cita.id;

        if (!idCita) {
            mostrarAlerta(
                'error',
                'No se pudo actualizar la cita',
                'No se encontró el identificador de esta cita.'
            );
            return;
        }

        if (actualizandoId !== null) return;

        try {
            setActualizandoId(idCita);

            await api.put(`/doctora/citas/${idCita}`, {
                id_estatus: nuevoEstado,
            });

            await obtenerCitas();

            mostrarAlerta(
                'success',
                '¡Cita actualizada!',
                `La cita se actualizó a "${nombreEstado}".`
            );

        } catch (error) {
            console.error(
                'Error al actualizar el estado:',
                error.response?.data || error.message
            );

            mostrarAlerta(
                'error',
                'No se pudo actualizar la cita',
                error.response?.data?.message ||
                'No se pudo actualizar el estado de la cita.'
            );

        } finally {
            setActualizandoId(null);
        }
    };

    // Filtrar citas.
    const citasFiltradas = citas.filter((cita) => {

        const paciente = cita.paciente
            ? `${cita.paciente.nombre || ''} ${
                cita.paciente.apellidos || ''
            }`.trim()
            : 'Paciente N/A';

        const dentista = cita.dentista?.usuario
            ? `${cita.dentista.usuario.nombre || ''} ${
                cita.dentista.usuario.apellidos || ''
            }`.trim()
            : 'Dentista N/A';

        const fecha = obtenerFecha(cita.fecha);
        const hora = formatearHora(cita.hora);
        const estado = obtenerEstado(cita);

        const texto = normalizarTexto([
            paciente,
            dentista,
            fecha,
            hora,
            cita.hora,
            cita.motivo || 'Consulta general',
            estado,
        ].join(' '));

        const coincideBusqueda =
            !busqueda.trim() ||
            texto.includes(normalizarTexto(busqueda));

        const coincideFecha =
            !fechaSeleccionada || fecha === fechaSeleccionada;

        const coincideEstado =
            !estadoSeleccionado ||
            normalizarTexto(estado) === normalizarTexto(estadoSeleccionado);

        return coincideBusqueda && coincideFecha && coincideEstado;
    });

    // Paginación.
    const totalPaginas = Math.ceil(
        citasFiltradas.length / CITAS_POR_PAGINA
    );

    // Mantener la página actual dentro del rango válido.
    const paginaSegura = Math.min(
        Math.max(1, paginaActual),
        Math.max(1, totalPaginas)
    );

    // Obtener únicamente las citas de la página actual.
    const citasPaginadas = useMemo(() => {
        const indiceInicial =
            (paginaSegura - 1) * CITAS_POR_PAGINA;

        return citasFiltradas.slice(
            indiceInicial,
            indiceInicial + CITAS_POR_PAGINA
        );
    }, [citasFiltradas, paginaSegura]);

    const cambiarPagina = (pagina) => {
        const numero = Number(pagina);

        if (
            Number.isInteger(numero) &&
            numero >= 1 &&
            numero <= totalPaginas
        ) {
            setPaginaActual(numero);
        }
    };

    // Limpiar filtros.
    const limpiarFiltros = () => {
        setBusqueda('');
        setFechaSeleccionada('');
        setEstadoSeleccionado('');
        setPaginaActual(1);
    };

    // Abrir ventana para reprogramar una cita.
    const abrirReprogramacion = (cita) => {
        if (actualizandoId !== null) return;
        setCitaReprogramar(cita);
    };

    // Cerrar ventana de reprogramación.
    const cerrarReprogramacion = () => {
        setCitaReprogramar(null);
    };

    // Actualizar el listado después de reprogramar.
    const guardarReprogramacion = async () => {
        setCitaReprogramar(null);
        setPaginaActual(1);
        await obtenerCitas();
    };

    // Generar el contenido común para los reportes Word y PDF.
    const generarHTMLReporte = (logoBase64) => {
        const grupos = [
            { titulo: 'Pendientes', citas: citas.filter((c) => normalizarTexto(obtenerEstado(c)) === 'pendiente') },
            { titulo: 'Activas / confirmadas', citas: citas.filter((c) => normalizarTexto(obtenerEstado(c)) === 'activo') },
            { titulo: 'Atendidas', citas: citas.filter((c) => normalizarTexto(obtenerEstado(c)) === 'finalizado') },
            { titulo: 'Canceladas', citas: citas.filter((c) => normalizarTexto(obtenerEstado(c)) === 'cancelado') },
            { titulo: 'Inactivas', citas: citas.filter((c) => normalizarTexto(obtenerEstado(c)) === 'inactivo') },
        ];

        const filas = (lista) => lista.map((cita) => `
            <tr>
                <td>${escaparHTML(obtenerPacienteReporte(cita))}</td>
                <td>${escaparHTML(obtenerDentistaReporte(cita))}</td>
                <td>${escaparHTML(fechaReporte(cita.fecha))}</td>
                <td>${escaparHTML(formatearHora(cita.hora) || 'Sin hora')}</td>
                <td>${escaparHTML(cita.motivo || 'Consulta general')}</td>
                <td>${escaparHTML(obtenerEstado(cita))}</td>
            </tr>
        `).join('');

        const secciones = grupos.map((grupo) => `
            <section>
                <h2>${escaparHTML(grupo.titulo)} (${grupo.citas.length})</h2>
                ${grupo.citas.length ? `
                    <table>
                        <thead><tr>
                            <th>Paciente</th><th>Dentista</th><th>Fecha</th>
                            <th>Hora</th><th>Motivo</th><th>Estado</th>
                        </tr></thead>
                        <tbody>${filas(grupo.citas)}</tbody>
                    </table>
                ` : '<p class="vacio">No hay citas en este apartado.</p>'}
            </section>
        `).join('');

        const fechaGeneracion = new Date().toLocaleString('es-MX');

        return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Reporte de citas - Dental Romo</title>
<style>
    body{font-family:Arial,sans-serif;color:#323232;margin:28px}
    header{width:100%;border-bottom:3px solid #213F99;padding-bottom:14px;margin-bottom:22px}
    .encabezado-reporte{width:100%;border-collapse:collapse;border:0}
    .encabezado-reporte td{border:0;padding:0;vertical-align:middle}
    .logo-reporte{display:block;width:86px;height:86px;max-width:86px;max-height:86px;object-fit:contain}
    .encabezado-reporte-texto{padding-left:18px!important;text-align:left}
    h1{color:#213F99;margin:0 0 6px;font-size:24px}
    header p{margin:4px 0;color:#666}
    .resumen{background:#f4f2ed;padding:12px 16px;border-radius:8px;margin-bottom:22px}
    h2{color:#213F99;font-size:16px;margin:24px 0 10px}
    table{width:100%;border-collapse:collapse;margin-bottom:18px;font-size:11px}
    th{background:#213F99;color:white;text-align:left}
    th,td{border:1px solid #d9d9d9;padding:8px;vertical-align:top}
    tr:nth-child(even){background:#f8f7f5}
    .vacio{color:#777;font-size:12px}
    footer{margin-top:28px;border-top:1px solid #ddd;padding-top:10px;color:#777;font-size:10px}
    @media print{body{margin:15mm}section{break-inside:avoid}table{break-inside:auto}tr{break-inside:avoid}}
</style>
</head>
<body>
<header>
    <table class="encabezado-reporte" role="presentation">
        <tr>
            <td width="86" style="width:86px;text-align:center;">
                <img
                    class="logo-reporte"
                    src="${escaparHTML(logoBase64)}"
                    alt="Logo Dental Romo"
                    width="86"
                    height="86"
                    style="display:block;width:86px;height:86px;max-width:86px;max-height:86px;"
                >
            </td>
            <td class="encabezado-reporte-texto" style="padding-left:18px;text-align:left;">
                <h1>CLÍNICA DENTAL ROMO</h1>
                <p>Reporte general de citas</p>
                <p>Fecha de generación: ${escaparHTML(fechaGeneracion)}</p>
            </td>
        </tr>
    </table>
</header>
<div class="resumen">
    <strong>Total de citas registradas: ${citas.length}</strong><br>
    Pendientes: ${grupos[0].citas.length} |
    Activas: ${grupos[1].citas.length} |
    Atendidas: ${grupos[2].citas.length} |
    Canceladas: ${grupos[3].citas.length} |
    Inactivas: ${grupos[4].citas.length}
</div>
${secciones}
<footer>Documento generado por el sistema administrativo de Clínica Dental ROMO.</footer>
</body>
</html>`;
    };
  const descargarReporteWord = async () => {
    if (!citas.length) {
      mostrarAlerta(
        'error',
        'Sin citas para reportar',
        'No hay citas registradas para generar el reporte.'
      );
      return;
    }

    try {
      // El logo se incrusta dentro del MHTML; Word no necesita acceder a una ruta externa.
      const logoBase64 = await obtenerLogoBase64();
      const contenido = generarHTMLReporte(logoBase64);
      const documentoWord = generarMHTMLWord(contenido, logoBase64);
      const blob = new Blob(['\ufeff', documentoWord], {
        type: 'multipart/related;charset=utf-8',
      });

      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `Reporte_Citas_Dental_Romo_${new Date().toISOString().slice(0, 10)}.mht`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setMenuReporteAbierto(false);
    } catch (error) {
      console.error('Error al generar el reporte Word:', error);
      mostrarAlerta(
        'error',
        'No se pudo generar el reporte',
        error.message || 'No fue posible preparar el logo de Dental Romo. Inténtalo nuevamente.'
      );
    }
  };

  const descargarReportePDF = async () => {
    if (!citas.length) {
      mostrarAlerta(
        'error',
        'Sin citas para reportar',
        'No hay citas registradas para generar el reporte.'
      );
      return;
    }

    try {
      const logoBase64 = await obtenerLogoBase64();
      const contenido = generarHTMLReporte(logoBase64);

      const iframe = document.createElement('iframe');

      iframe.title = 'Reporte de citas para imprimir';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.left = '-10000px';
      iframe.style.top = '0';
      iframe.style.width = '800px';
      iframe.style.height = '1100px';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';

      let temporizadorLimpieza;

      iframe.onload = () => {
        const ventanaImpresion = iframe.contentWindow;

        if (!ventanaImpresion) {
          iframe.remove();

          mostrarAlerta(
            'error',
            'No se pudo generar el PDF',
            'Intenta nuevamente.'
          );

          return;
        }

        ventanaImpresion.onafterprint = () => {
          window.clearTimeout(temporizadorLimpieza);
          iframe.remove();
        };

        const prepararImpresion = async () => {
          try {
            const imagenLogo = iframe.contentDocument?.querySelector('.logo-reporte');

            if (imagenLogo) {
              if (!imagenLogo.complete) {
                await new Promise((resolve) => {
                  imagenLogo.onload = resolve;
                  imagenLogo.onerror = resolve;
                });
              }

              if (imagenLogo.decode) {
                await imagenLogo.decode().catch(() => {});
              }
            }
          } catch (error) {
            console.warn('No se pudo confirmar la carga del logo:', error);
          }

          ventanaImpresion.focus();
          ventanaImpresion.print();

          temporizadorLimpieza = window.setTimeout(() => {
            if (iframe.isConnected) iframe.remove();
          }, 60000);
        };

        window.setTimeout(prepararImpresion, 300);
      };

      iframe.srcdoc = contenido;
      document.body.appendChild(iframe);

      setMenuReporteAbierto(false);

    } catch (error) {
      console.error('Error al generar el reporte PDF:', error);

      mostrarAlerta(
        'error',
        'No se pudo generar el reporte',
        'No fue posible cargar el logo de Dental Romo. Inténtalo nuevamente.'
      );
    }
  };

  return (
        <div className="citas-doctora">

            <main className="citas-content">

                {/* Encabezado */}
                <header className="citas-header">

                    <div className="citas-header-texto">
                        <h1>Citas</h1>

                        <p className="citas-description">
                            Gestión y seguimiento de las citas de la clínica.
                        </p>
                    </div>

                    <button
                        className="new-appointment-button"
                        type="button"
                        onClick={() => setModalAbierto(true)}
                    >
                        <Plus size={19} />
                        <span>Nueva cita</span>
                    </button>

                </header>

                {/* Buscador y filtros */}
                <section className="citas-toolbar">

                    <div className="search-box">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Buscar cita..."
                            aria-label="Buscar cita"
                            value={busqueda}
                            onChange={(e) => {
                                setBusqueda(e.target.value);
                                setPaginaActual(1);
                            }}
                        />
                    </div>

                    <div className="filter-box">
                        <CalendarDays size={18} />

                        <input
                            type="date"
                            aria-label="Filtrar por fecha"
                            value={fechaSeleccionada}
                            onChange={(e) => {
                                setFechaSeleccionada(e.target.value);
                                setPaginaActual(1);
                            }}
                        />
                    </div>

                    <div className="filter-box">
                        <Filter size={18} />

                        <select
                            value={estadoSeleccionado}
                            onChange={(e) => {
                                setEstadoSeleccionado(e.target.value);
                                setPaginaActual(1);
                            }}
                            aria-label="Filtrar por estado"
                        >
                            <option value="">Todos los estados</option>
                            <option value="pendiente">Pendiente</option>
                            <option value="activo">Activo</option>
                            <option value="finalizado">Finalizado</option>
                            <option value="cancelado">Cancelado</option>
                        </select>
                    </div>

                    <div className="reporte-contenedor">
                        <button
                            type="button"
                            className="btn-reporte"
                            onClick={() => setMenuReporteAbierto((abierto) => !abierto)}
                            aria-expanded={menuReporteAbierto}
                            aria-haspopup="true"
                        >
                            <FileText size={19} />
                            <span>Reporte</span>
                            <ChevronDown size={16} />
                        </button>

                        {menuReporteAbierto && (
                            <div className="reporte-menu">
                                <button
                                    type="button"
                                    onClick={descargarReportePDF}
                                    disabled={cargando || citas.length === 0}
                                >
                                    <FileDown size={17} />
                                    Descargar PDF
                                </button>
                                <button
                                    type="button"
                                    onClick={descargarReporteWord}
                                    disabled={cargando || citas.length === 0}
                                >
                                    <FileText size={17} />
                                    Descargar Word
                                </button>
                            </div>
                        )}
                    </div>

                    {(busqueda || fechaSeleccionada || estadoSeleccionado) && (
                        <button
                            type="button"
                            className="btn-limpiar-filtros"
                            onClick={limpiarFiltros}
                            title="Limpiar filtros"
                            aria-label="Limpiar filtros"
                        >
                            <Brush size={19} />
                        </button>
                    )}

                </section>

                {/* Tabla de citas */}
                <section className="citas-table-section">

                    <div className="table-title">
                        <div>
                            <h2>Listado de citas</h2>

                            <p>
                                Consulta las citas registradas en la clínica.
                            </p>

                            {!cargando && (
                                <p>
                                    {citasFiltradas.length}{' '}
                                    {citasFiltradas.length === 1
                                        ? 'cita encontrada'
                                        : 'citas encontradas'}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="citas-table-container">

                        <table className="citas-table">

                            <thead>
                                <tr>
                                    <th>Paciente</th>
                                    <th>Dentista</th>
                                    <th>Fecha</th>
                                    <th>Hora</th>
                                    <th>Motivo</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>

                                {cargando ? (

                                    <tr>
                                        <td colSpan="7" className="empty-table">
                                            Cargando citas...
                                        </td>
                                    </tr>

                                ) : citasPaginadas.length === 0 ? (

                                    <tr>
                                        <td colSpan="7" className="empty-table">

                                            <div className="empty-table-content">
                                                <CalendarDays size={34} />

                                                <p>No se encontraron citas</p>

                                                <span>
                                                    Prueba con otro nombre, fecha o estado.
                                                </span>
                                            </div>

                                        </td>
                                    </tr>

                                ) : (

                                    citasPaginadas.map((cita) => {

                                        const estado = obtenerEstado(cita);
                                        const estadoNormalizado = normalizarTexto(estado);
                                        const idCita = cita.id_cita ?? cita.id;
                                        const estaActualizando = actualizandoId === idCita;

                                        const paciente = cita.paciente
                                            ? `${cita.paciente.nombre || ''} ${
                                                cita.paciente.apellidos || ''
                                            }`.trim()
                                            : 'Paciente N/A';

                                        const dentista = cita.dentista?.usuario
                                            ? `${cita.dentista.usuario.nombre || ''} ${
                                                cita.dentista.usuario.apellidos || ''
                                            }`.trim()
                                            : 'Dentista N/A';

                                        const claseEstatus = estadoNormalizado.replace(
                                            /\s+/g,
                                            '-'
                                        );

                                        return (
                                            <tr key={idCita}>

                                                <td>{paciente}</td>
                                                <td>{dentista}</td>
                                                <td>{obtenerFecha(cita.fecha)}</td>
                                                <td>{formatearHora(cita.hora)}</td>
                                                <td>{cita.motivo || 'Consulta general'}</td>

                                                <td>
                                                    <span className={`badge-estado ${claseEstatus}`}>
                                                        {estado}
                                                    </span>
                                                </td>

                                                <td>

                                                    <div className="citas-acciones">

                                                        {/* Reprogramar citas pendientes o confirmadas */}
                                                        {['pendiente', 'activo'].includes(
                                                            estadoNormalizado
                                                        ) && (
                                                            <button
                                                                type="button"
                                                                className="btn-icono-accion aceptar"
                                                                disabled={estaActualizando}
                                                                title="Reprogramar cita"
                                                                aria-label="Reprogramar cita"
                                                                onClick={() => abrirReprogramacion(cita)}
                                                            >
                                                                <CalendarClock size={19} />
                                                            </button>
                                                        )}

                                                        {estadoNormalizado === 'pendiente' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="btn-icono-accion aceptar"
                                                                    disabled={estaActualizando}
                                                                    title="Aceptar cita"
                                                                    aria-label="Aceptar cita"
                                                                    onClick={() =>
                                                                        cambiarEstado(cita, 1, 'Activo')
                                                                    }
                                                                >
                                                                    {estaActualizando ? (
                                                                        <LoaderCircle
                                                                            size={18}
                                                                            className="icono-cargando"
                                                                        />
                                                                    ) : (
                                                                        <Check size={19} />
                                                                    )}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="btn-icono-accion rechazar"
                                                                    disabled={estaActualizando}
                                                                    title="Rechazar cita"
                                                                    aria-label="Rechazar cita"
                                                                    onClick={() =>
                                                                        cambiarEstado(cita, 4, 'Cancelado')
                                                                    }
                                                                >
                                                                    <X size={19} />
                                                                </button>
                                                            </>
                                                        )}

                                                        {estadoNormalizado === 'activo' && (
                                                            <button
                                                                type="button"
                                                                className="btn-icono-accion finalizar"
                                                                disabled={estaActualizando}
                                                                title="Finalizar cita"
                                                                aria-label="Finalizar cita"
                                                                onClick={() =>
                                                                    cambiarEstado(cita, 5, 'Finalizado')
                                                                }
                                                            >
                                                                {estaActualizando ? (
                                                                    <LoaderCircle
                                                                        size={18}
                                                                        className="icono-cargando"
                                                                    />
                                                                ) : (
                                                                    <Flag size={18} />
                                                                )}
                                                            </button>
                                                        )}

                                                        {estadoNormalizado === 'finalizado' && (
                                                            <span
                                                                className="estado-icono atendida"
                                                                title="Atendida"
                                                                aria-label="Atendida"
                                                            >
                                                                <CheckCircle size={19} />
                                                            </span>
                                                        )}

                                                        {estadoNormalizado === 'cancelado' && (
                                                            <span
                                                                className="estado-icono cancelada"
                                                                title="Rechazada"
                                                                aria-label="Rechazada"
                                                            >
                                                                <X size={19} />
                                                            </span>
                                                        )}

                                                        {estadoNormalizado === 'inactivo' && (
                                                            <span
                                                                className="estado-icono"
                                                                title="Inactivo"
                                                                aria-label="Inactivo"
                                                            >
                                                                <X size={19} />
                                                            </span>
                                                        )}

                                                    </div>

                                                </td>

                                            </tr>
                                        );
                                    })

                                )}

                            </tbody>

                        </table>

                    </div>

                    <Paginador
                        paginaActual={paginaSegura}
                        totalPaginas={Math.max(1, totalPaginas)}
                        cambiarPagina={cambiarPagina}
                        activo={!cargando && citasFiltradas.length > 0}
                    />

                </section>

            </main>

            {/* Modal para registrar cita */}
            {modalAbierto && (
                <ModalNuevaCita
                    pacientes={pacientes}
                    cerrarModal={() => setModalAbierto(false)}
                    alGuardar={() => {
                        setModalAbierto(false);
                        setPaginaActual(1);
                        obtenerCitas();
                    }}
                />
            )}

            {/* Modal para reprogramar una cita */}
            {citaReprogramar && (
                <ModalNuevaCita
                    citaReprogramar={citaReprogramar}
                    cerrarModal={cerrarReprogramacion}
                    alGuardar={guardarReprogramacion}
                />
            )}

            {/* Alertas */}
            {alerta && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4"
                    role="presentation"
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="alerta-citas-titulo"
                    >

                        <div className="flex flex-col items-center text-center">

                            <div
                                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                                    alerta.tipo === 'success'
                                        ? 'bg-green-100'
                                        : 'bg-rosa-caverna/20'
                                }`}
                            >
                                {alerta.tipo === 'success' ? (
                                    <CheckCircle className="h-9 w-9 text-green-600" />
                                ) : (
                                    <AlertCircle className="h-9 w-9 text-azul-marino" />
                                )}
                            </div>

                            <h2
                                id="alerta-citas-titulo"
                                className="text-xl font-bold text-azul-marino"
                            >
                                {alerta.titulo}
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-slate-600">
                                {alerta.mensaje}
                            </p>

                        </div>

                        <div className="mt-7 flex justify-center">
                            <button
                                type="button"
                                onClick={cerrarAlerta}
                                className="rounded-xl bg-rosa-caverna px-6 py-2.5 font-bold text-gris-oscuro transition hover:bg-rosa-claro"
                            >
                                Aceptar
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

export default CitasSecretaria;
