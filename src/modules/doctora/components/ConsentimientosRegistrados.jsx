
import { useEffect, useState } from 'react';

import {
    FileText,
    Eye,
    RefreshCw,
    CalendarDays,
    Stethoscope,
    ClipboardList,
    X,
    Download
} from 'lucide-react';

import {
    Document,
    Packer,
    Paragraph,
    TextRun,
    ImageRun,
    HeadingLevel,
    AlignmentType,
    BorderStyle,
    Table,
    TableRow,
    TableCell,
    WidthType
} from 'docx';

import { jsPDF } from 'jspdf';

import api from '../../../api/axios';
import logoDentalRomo from '../../../assets/logo-dental-romo.png';
import '../styles/ConsentimientosRegistrados.css';

const ConsentimientosRegistrados = ({
    idPaciente,
    nombrePaciente
}) => {
    const [consentimientos, setConsentimientos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [consentimientoSeleccionado, setConsentimientoSeleccionado] =
        useState(null);

    const [descargando, setDescargando] = useState(false);

    // Consultar los consentimientos registrados del paciente.
    const cargarConsentimientos = async () => {
        try {
            setCargando(true);
            setError('');

            const respuesta = await api.get(
                `/doctora/pacientes/${idPaciente}/consentimientos`
            );

            setConsentimientos(
                respuesta.data.consentimientos || []
            );
        } catch (err) {
            console.error(
                'Error al consultar consentimientos:',
                err
            );

            setError(
                err.response?.data?.mensaje ||
                'No fue posible cargar los consentimientos registrados.'
            );
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        if (idPaciente) {
            cargarConsentimientos();
        }
    }, [idPaciente]);

    // Convertir contenido JSON a objeto.
    const obtenerContenido = (contenido) => {
        if (!contenido) {
            return {};
        }

        if (typeof contenido === 'object') {
            return contenido;
        }

        try {
            return JSON.parse(contenido);
        } catch {
            return {};
        }
    };

    // Formatear la fecha del consentimiento sin alterar el día por zona horaria.
    // fecha_consentimiento representa la fecha del documento, no la hora de consulta.
    const formatearFecha = (fecha) => {
        if (!fecha) {
            return 'Sin fecha';
        }

        const fechaTexto = String(fecha).trim();

        // Maneja valores DATE y TIMESTAMP que comienzan con YYYY-MM-DD.
        // Se construye la fecha local para evitar que UTC reste un día.
        const coincidencia = fechaTexto.match(/^(\\d{4})-(\\d{2})-(\\d{2})/);

        if (coincidencia) {
            const anio = Number(coincidencia[1]);
            const mes = Number(coincidencia[2]);
            const dia = Number(coincidencia[3]);

            const fechaLocal = new Date(anio, mes - 1, dia);

            // Evita mostrar fechas inválidas, por ejemplo 2026-02-31.
            if (
                fechaLocal.getFullYear() !== anio ||
                fechaLocal.getMonth() !== mes - 1 ||
                fechaLocal.getDate() !== dia
            ) {
                return fechaTexto;
            }

            return fechaLocal.toLocaleDateString('es-MX', {
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
        }

        // Respaldo para valores con un formato distinto al esperado.
        const fechaConvertida = new Date(fechaTexto);

        if (Number.isNaN(fechaConvertida.getTime())) {
            return fechaTexto;
        }

        return fechaConvertida.toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    // Obtener nombre del tipo de consentimiento.
    // Se conserva el valor interno para no afectar documentos anteriores.
    const obtenerTipo = (tipo) => {
        if (tipo === 'interrogatorio') {
            return 'Historia clínica';
        }

        if (tipo === 'diagnostico') {
            return 'Consentimiento de diagnóstico';
        }

        return tipo || 'Consentimiento';
    };

    // Convertir claves a etiquetas legibles.
    const formatearCampo = (campo) => {
        return campo
            .replace(/_/g, ' ')
            .replace(/\b\w/g, letra => letra.toUpperCase());
    };

    // Convertir valores del contenido en texto legible.
    const formatearValor = (valor) => {
        if (
            valor === null ||
            valor === undefined ||
            valor === ''
        ) {
            return 'No especificado';
        }

        if (typeof valor === 'boolean') {
            return valor ? 'Sí' : 'No';
        }

        if (Array.isArray(valor)) {
            return valor
                .map(item => formatearValor(item))
                .join(', ');
        }

        if (typeof valor === 'object') {
            return Object.entries(valor)
                .map(([clave, dato]) => {
                    return `${formatearCampo(clave)}: ${formatearValor(dato)}`;
                })
                .join('\n');
        }

        return String(valor);
    };

    // Convertir una imagen base64 a Uint8Array para Word.
    const convertirBase64ABytes = (base64) => {
        if (!base64 || typeof base64 !== 'string') {
            return null;
        }

        const base64Limpio = base64.includes(',')
            ? base64.split(',')[1]
            : base64;

        try {
            const binario = window.atob(base64Limpio);
            const bytes = new Uint8Array(binario.length);

            for (let i = 0; i < binario.length; i++) {
                bytes[i] = binario.charCodeAt(i);
            }

            return bytes;
        } catch (error) {
            console.error(
                'No fue posible convertir la imagen:',
                error
            );

            return null;
        }
    };

    // Crear párrafo para un campo del consentimiento.
    const crearParrafoCampo = (campo, valor) => {
        return new Paragraph({
            spacing: {
                after: 160
            },
            children: [
                new TextRun({
                    text: `${formatearCampo(campo)}: `,
                    bold: true,
                    color: '9B5D70',
                    size: 22
                }),

                new TextRun({
                    text: formatearValor(valor),
                    color: '393632',
                    size: 22
                })
            ]
        });
    };

    // Crear una versión tenue del logo para usarla como marca de agua.
    const crearLogoMarcaAgua = async (logoBlob) => {
        try {
            const imagen = await createImageBitmap(logoBlob);
            const lienzo = document.createElement('canvas');
            lienzo.width = imagen.width;
            lienzo.height = imagen.height;

            const contexto = lienzo.getContext('2d');
            contexto.clearRect(0, 0, lienzo.width, lienzo.height);
            contexto.globalAlpha = 0.07;
            contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);

            const blobTenue = await new Promise((resolve, reject) => {
                lienzo.toBlob((blob) => {
                    if (blob) resolve(blob);
                    else reject(new Error('No se pudo crear el logo tenue.'));
                }, 'image/png');
            });

            return new Uint8Array(await blobTenue.arrayBuffer());
        } catch (error) {
            console.warn('No se pudo crear la marca de agua:', error);
            return null;
        }
    };

    // Descargar consentimiento en Word respetando la distribución del documento de referencia.
    const descargarWord = async (consentimiento) => {
        try {
            setDescargando(true);

            const contenido = obtenerContenido(consentimiento.contenido);
            const tipoDocumento = obtenerTipo(consentimiento.tipo_consentimiento);
            const fechaDocumento = formatearFecha(consentimiento.fecha_consentimiento);
            const nombreArchivo = `Consentimiento_Dental_Romo_${consentimiento.id_consentimiento || 'documento'}.docx`;

            const respuestaLogo = await fetch(logoDentalRomo);
            if (!respuestaLogo.ok) {
                throw new Error('No fue posible cargar el logo de Dental Romo.');
            }

            const logoBlob = await respuestaLogo.blob();
            const logoBytes = new Uint8Array(await logoBlob.arrayBuffer());
            const logoMarcaAguaBytes = await crearLogoMarcaAgua(logoBlob);

            const normalizarCampo = (campo) => String(campo)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .trim();

            const etiquetas = {
                nombre: 'Nombre',
                diagnostico: 'Diagnóstico',
                procedimiento: 'Procedimiento',
                beneficios: 'Beneficios',
                riesgos: 'Riesgos',
                alternativas: 'Alternativas',
                observaciones: 'Observaciones'
            };

            const etiquetaCampo = (campo) =>
                etiquetas[normalizarCampo(campo)] || formatearCampo(campo);

            const textoRun = (text, options = {}) => new TextRun({
                text: String(text ?? ''),
                font: 'Arial',
                size: 22,
                color: '393632',
                ...options
            });

            const parrafo = (children, options = {}) => new Paragraph({
                style: 'Normal',
                spacing: { after: 80 },
                children,
                ...options
            });

            const campoConsentimiento = (campo, valor) => parrafo([
                textoRun(`${etiquetaCampo(campo)}: `, { bold: true }),
                textoRun(formatearValor(valor))
            ], { spacing: { after: 90 } });

            const elementos = [];

            // Encabezado: logo, nombre de la clínica y nombre del documento.
            elementos.push(
                new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    spacing: { before: 0, after: 50 },
                    children: [new ImageRun({
                        data: logoBytes,
                        transformation: { width: 190, height: 95 }
                    })]
                }),

                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 0, after: 45 },
                    children: [textoRun('DENTAL ROMO', {
                        bold: true,
                        color: '9B5D70',
                        size: 26
                    })]
                }),

                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 430 },
                    children: [textoRun(tipoDocumento.toUpperCase(), {
                        bold: true,
                        size: 24
                    })]
                })
            );

            // Secciones con el mismo orden y espacios del documento.
            elementos.push(
                new Paragraph({
                    spacing: { after: 120 },
                    border: {
                        bottom: {
                            style: BorderStyle.SINGLE,
                            size: 4,
                            color: 'D9A2B1',
                            space: 3
                        }
                    },
                    children: [textoRun('INFORMACIÓN DEL PACIENTE', {
                        bold: true,
                        color: '9B5D70',
                        size: 22
                    })]
                }),

                parrafo([
                    textoRun('Nombre del paciente: ', { bold: true }),
                    textoRun(nombrePaciente || 'No especificado')
                ], { spacing: { after: 70 } }),

                parrafo([
                    textoRun('Fecha del consentimiento: ', { bold: true }),
                    textoRun(fechaDocumento)
                ], { spacing: { after: 70 } }),

                new Paragraph({
                    spacing: { after: 110 },
                    children: [textoRun(' ')]
                }),

                new Paragraph({
                    spacing: { before: 170, after: 120 },
                    border: {
                        bottom: {
                            style: BorderStyle.SINGLE,
                            size: 4,
                            color: 'D9A2B1',
                            space: 3
                        }
                    },
                    children: [textoRun('INFORMACIÓN DEL DOCUMENTO', {
                        bold: true,
                        color: '9B5D70',
                        size: 22
                    })]
                })
            );

            // Se conserva el orden de los campos conocidos.
            // Los campos nuevos de historia clínica se agregan automáticamente.
            const ordenCampos = [
                'nombre',
                'edad',
                'sexo',
                'estado_civil',
                'ocupacion',
                'telefono',
                'domicilio',
                'motivo_consulta',
                'antecedentes_personales',
                'antecedentes_familiares',
                'alergias',
                'medicamentos',
                'embarazo',
                'meses_gestacion',
                'alcohol',
                'frecuencia_alcohol',
                'tabaco',
                'frecuencia_tabaco',
                'drogas',
                'frecuencia_drogas',
                'diagnostico',
                'procedimiento',
                'beneficios',
                'riesgos',
                'alternativas',
                'observaciones'
            ];

            const entradas = Object.entries(contenido);
            const usadas = new Set();

            ordenCampos.forEach((campoBuscado) => {
                const indice = entradas.findIndex(([campo], i) =>
                    !usadas.has(i) &&
                    normalizarCampo(campo) === campoBuscado
                );

                if (indice !== -1) {
                    const [campo, valor] = entradas[indice];
                    elementos.push(campoConsentimiento(campo, valor));
                    usadas.add(indice);
                }
            });

            entradas.forEach(([campo, valor], i) => {
                if (!usadas.has(i)) {
                    elementos.push(campoConsentimiento(campo, valor));
                }
            });

            if (
                consentimiento.observaciones &&
                !entradas.some(([campo]) =>
                    normalizarCampo(campo) === 'observaciones'
                )
            ) {
                elementos.push(
                    campoConsentimiento(
                        'Observaciones',
                        consentimiento.observaciones
                    )
                );
            }

            // Separación entre información y firma.
            elementos.push(
                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 1370, after: 100 },
                    children: [textoRun('FIRMA DEL PACIENTE', {
                        bold: true,
                        color: '393632',
                        size: 24
                    })]
                }),

                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 100 },
                    children: consentimiento.firma
                        ? [new ImageRun({
                            data: convertirBase64ABytes(consentimiento.firma),
                            transformation: { width: 115, height: 50 }
                        })]
                        : [textoRun(' ')]
                }),

                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 150, after: 100 },
                    children: [textoRun(consentimiento.aceptado
                        ? 'CONSENTIMIENTO ACEPTADO'
                        : 'CONSENTIMIENTO PENDIENTE', {
                        bold: true,
                        color: consentimiento.aceptado ? '438256' : 'A66B19',
                        size: 22
                    })]
                }),

                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 100, after: 0 },
                    children: [textoRun(
                        'Documento generado desde el sistema administrativo Dental Romo.',
                        { italics: true, color: '888278', size: 18 }
                    )]
                })
            );

            // Bloque de contacto al pie.
            const parrafoContacto = (contenido, opciones = {}) => new Paragraph({
                alignment: opciones.alignment ?? AlignmentType.LEFT,
                spacing: { before: 0, after: 0 },
                children: [textoRun(contenido, {
                    color: '000000',
                    bold: opciones.bold ?? false,
                    size: opciones.size ?? 18
                })]
            });

            const celdaContacto = (lineas, ancho) => new TableCell({
                width: { size: ancho, type: WidthType.DXA },
                margins: { top: 0, bottom: 0, left: 100, right: 100 },
                borders: {
                    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
                },
                children: lineas.map((linea) => parrafoContacto(
                    linea.texto,
                    {
                        bold: linea.bold,
                        size: linea.size,
                        alignment: linea.alignment
                    }
                ))
            });

            // Separación entre el texto de generación y el bloque de contacto.
            for (let i = 0; i < 13; i++) {
                elementos.push(new Paragraph({
                    spacing: { before: 0, after: 0 },
                    children: [textoRun(' ')]
                }));
            }

            elementos.push(new Table({
                width: { size: 10000, type: WidthType.DXA },
                columnWidths: [3400, 3300, 3300],
                rows: [
                    new TableRow({
                        children: [
                            celdaContacto([{ texto: 'Teléfono: 9631468536' }], 3400),
                            celdaContacto([{ texto: 'Cédula profesional: 13546975' }], 3300),
                            celdaContacto([{ texto: 'Redes sociales:', bold: true }], 3300)
                        ]
                    }),

                    new TableRow({
                        children: [
                            celdaContacto([{ texto: 'Dirección: 1ra AV. Nte. Pte.' }], 3400),
                            celdaContacto([{ texto: 'DRA. VIRIDIANA ROBLERO MORALES', bold: true, size: 18 }], 3300),
                            celdaContacto([{ texto: '@Dental_romo' }], 3300)
                        ]
                    }),

                    new TableRow({
                        children: [
                            celdaContacto([{ texto: 'Barrio Alborada' }], 3400),
                            celdaContacto([], 3300),
                            celdaContacto([{ texto: '@DentalRomo' }], 3300)
                        ]
                    })
                ]
            }));

            // Marca de agua tenue detrás del contenido.
            if (logoMarcaAguaBytes) {
                elementos.unshift(new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 0, after: 0 },
                    children: [new ImageRun({
                        data: logoMarcaAguaBytes,
                        transformation: { width: 760, height: 380 },
                        floating: {
                            horizontalPosition: {
                                relative: 'page',
                                offset: 16000
                            },
                            verticalPosition: {
                                relative: 'page',
                                offset: 4500000
                            },
                            behindDocument: true,
                            allowOverlap: true,
                            lockAnchor: true,
                            wrap: { type: 'none' }
                        }
                    })]
                }));
            }

            const documento = new Document({
                sections: [{
                    properties: {
                        page: {
                            size: { width: 11906, height: 16838 },
                            margin: {
                                top: 700,
                                right: 850,
                                bottom: 850,
                                left: 850
                            }
                        }
                    },
                    children: elementos
                }]
            });

            const blob = await Packer.toBlob(documento);
            const url = window.URL.createObjectURL(blob);
            const enlace = document.createElement('a');

            enlace.href = url;
            enlace.download = nombreArchivo;

            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();

            window.URL.revokeObjectURL(url);

        } catch (error) {
            console.error('Error al generar documento Word:', error);

            window.alert(
                'No fue posible generar el documento Word. Verifica que el consentimiento tenga información válida.'
            );
        } finally {
            setDescargando(false);
        }
    };

    // Descargar consentimiento en PDF.
    // Se conserva la funcionalidad original.
    const descargarPDF = async (consentimiento) => {
        try {
            setDescargando(true);

            const contenido = obtenerContenido(consentimiento.contenido);
            const tipoDocumento = obtenerTipo(consentimiento.tipo_consentimiento);
            const fechaDocumento = formatearFecha(consentimiento.fecha_consentimiento);

            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const anchoPagina = pdf.internal.pageSize.getWidth();
            const altoPagina = pdf.internal.pageSize.getHeight();
            const margen = 18;
            const anchoTexto = anchoPagina - margen * 2;
            let posicionY = 20;

            const revisarEspacio = (alto = 8) => {
                if (posicionY + alto > altoPagina - 20) {
                    pdf.addPage();
                    posicionY = 20;
                }
            };

            const agregarTexto = (texto, opciones = {}) => {
                const {
                    negrita = false,
                    color = [57, 54, 50],
                    tamano = 10,
                    alineacion = 'left',
                    espacioDespues = 4
                } = opciones;

                pdf.setFont('helvetica', negrita ? 'bold' : 'normal');
                pdf.setFontSize(tamano);
                pdf.setTextColor(...color);

                const lineas = pdf.splitTextToSize(
                    String(texto ?? 'No especificado'),
                    anchoTexto
                );

                const alto = lineas.length * (tamano * 0.42) + espacioDespues;
                revisarEspacio(alto);

                pdf.text(
                    lineas,
                    alineacion === 'center' ? anchoPagina / 2 : margen,
                    posicionY,
                    { align: alineacion }
                );

                posicionY += alto;
            };

            const agregarTituloSeccion = (titulo) => {
                revisarEspacio(13);

                pdf.setFont('helvetica', 'bold');
                pdf.setFontSize(11);
                pdf.setTextColor(155, 93, 112);
                pdf.text(titulo, margen, posicionY);

                pdf.setDrawColor(217, 162, 177);
                pdf.line(
                    margen,
                    posicionY + 2,
                    anchoPagina - margen,
                    posicionY + 2
                );

                posicionY += 9;
            };

            // Agregar logo si puede cargarse correctamente.
            try {
                const respuestaLogo = await fetch(logoDentalRomo);

                if (respuestaLogo.ok) {
                    const logoBlob = await respuestaLogo.blob();

                    const logoBase64 = await new Promise((resolve, reject) => {
                        const lector = new FileReader();
                        lector.onload = () => resolve(lector.result);
                        lector.onerror = reject;
                        lector.readAsDataURL(logoBlob);
                    });

                    const formatoLogo = String(logoBase64).startsWith('data:image/jpeg')
                        ? 'JPEG'
                        : 'PNG';

                    pdf.addImage(
                        logoBase64,
                        formatoLogo,
                        anchoPagina - margen - 42,
                        posicionY - 3,
                        42,
                        21
                    );
                }
            } catch (errorLogo) {
                console.warn('No se pudo agregar el logo al PDF:', errorLogo);
            }

            posicionY += 23;

            agregarTexto('DENTAL ROMO', {
                negrita: true,
                color: [155, 93, 112],
                tamano: 20,
                alineacion: 'center',
                espacioDespues: 5
            });

            agregarTexto(tipoDocumento.toUpperCase(), {
                negrita: true,
                tamano: 12,
                alineacion: 'center',
                espacioDespues: 13
            });

            agregarTituloSeccion('INFORMACIÓN DEL PACIENTE');

            agregarTexto(`Nombre del paciente: ${nombrePaciente || 'No especificado'}`);

            agregarTexto(`Fecha del consentimiento: ${fechaDocumento}`, {
                espacioDespues: 9
            });

            agregarTituloSeccion('INFORMACIÓN DEL DOCUMENTO');

            const normalizarCampo = (campo) => String(campo)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .trim();

            const ordenCampos = [
                'nombre',
                'edad',
                'sexo',
                'estado_civil',
                'ocupacion',
                'telefono',
                'domicilio',
                'motivo_consulta',
                'antecedentes_personales',
                'antecedentes_familiares',
                'alergias',
                'medicamentos',
                'embarazo',
                'meses_gestacion',
                'alcohol',
                'frecuencia_alcohol',
                'tabaco',
                'frecuencia_tabaco',
                'drogas',
                'frecuencia_drogas',
                'diagnostico',
                'procedimiento',
                'beneficios',
                'riesgos',
                'alternativas',
                'observaciones'
            ];

            const entradas = Object.entries(contenido);
            const usadas = new Set();

            ordenCampos.forEach((campoBuscado) => {
                const indice = entradas.findIndex(([campo], i) =>
                    !usadas.has(i) &&
                    normalizarCampo(campo) === campoBuscado
                );

                if (indice !== -1) {
                    const [campo, valor] = entradas[indice];

                    agregarTexto(
                        `${formatearCampo(campo)}: ${formatearValor(valor)}`
                    );

                    usadas.add(indice);
                }
            });

            entradas.forEach(([campo, valor], indice) => {
                if (!usadas.has(indice)) {
                    agregarTexto(
                        `${formatearCampo(campo)}: ${formatearValor(valor)}`
                    );
                }
            });

            if (
                consentimiento.observaciones &&
                !entradas.some(([campo]) =>
                    normalizarCampo(campo) === 'observaciones'
                )
            ) {
                agregarTexto(
                    `Observaciones: ${formatearValor(consentimiento.observaciones)}`
                );
            }

            posicionY += 12;
            revisarEspacio(42);

            agregarTexto('FIRMA DEL PACIENTE', {
                negrita: true,
                tamano: 12,
                alineacion: 'center',
                espacioDespues: 5
            });

            if (consentimiento.firma) {
                try {
                    const formatoFirma =
                        consentimiento.firma.includes('image/jpeg') ||
                        consentimiento.firma.includes('image/jpg')
                            ? 'JPEG'
                            : 'PNG';

                    pdf.addImage(
                        consentimiento.firma,
                        formatoFirma,
                        anchoPagina / 2 - 25,
                        posicionY,
                        50,
                        22
                    );

                    posicionY += 25;
                } catch (errorFirma) {
                    console.warn('No se pudo agregar la firma al PDF:', errorFirma);
                    posicionY += 8;
                }
            } else {
                posicionY += 10;
            }

            agregarTexto(
                consentimiento.aceptado
                    ? 'CONSENTIMIENTO ACEPTADO'
                    : 'CONSENTIMIENTO PENDIENTE',
                {
                    negrita: true,
                    color: consentimiento.aceptado
                        ? [67, 130, 86]
                        : [166, 107, 25],
                    tamano: 11,
                    alineacion: 'center',
                    espacioDespues: 8
                }
            );

            agregarTexto(
                'Documento generado desde el sistema administrativo Dental Romo.',
                {
                    color: [136, 130, 120],
                    tamano: 8,
                    alineacion: 'center',
                    espacioDespues: 12
                }
            );

            revisarEspacio(22);

            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(8);
            pdf.setTextColor(57, 54, 50);

            pdf.text(
                'Teléfono: 9631468536',
                margen,
                posicionY
            );

            pdf.text(
                'Redes sociales: @Dental_romo / @DentalRomo',
                anchoPagina - margen,
                posicionY,
                { align: 'right' }
            );

            posicionY += 5;

            pdf.text(
                'Dirección: 1ra AV. Nte. Pte. Barrio Alborada',
                margen,
                posicionY
            );

            pdf.text(
                'DRA. VIRIDIANA ROBLERO MORALES',
                anchoPagina - margen,
                posicionY,
                { align: 'right' }
            );

            posicionY += 5;

            // Cédula profesional debajo de la dirección.
            pdf.text(
                'Cédula profesional: 13546975',
                margen,
                posicionY
            );

            pdf.save(
                `Consentimiento_Dental_Romo_${consentimiento.id_consentimiento || 'documento'}.pdf`
            );

        } catch (error) {
            console.error('Error al generar documento PDF:', error);

            window.alert(
                'No fue posible generar el documento PDF. Verifica que el consentimiento tenga información válida.'
            );
        } finally {
            setDescargando(false);
        }
    };

    // Pantalla de carga.
    if (cargando) {
        return (
            <div className="consentimientos-registrados-cargando">
                <RefreshCw
                    size={22}
                    className="consentimientos-registrados-spinner"
                />

                <p>
                    Consultando consentimientos registrados...
                </p>
            </div>
        );
    }

    return (
        <section className="consentimientos-registrados">

            <div className="consentimientos-registrados-encabezado">
                <div>
                    <h2>Documentos registrados</h2>

                    <p>
                        Consulta y descarga los documentos guardados
                        en el expediente del paciente.
                    </p>
                </div>

                <button
                    type="button"
                    className="consentimientos-registrados-recargar"
                    onClick={cargarConsentimientos}
                    title="Actualizar lista"
                >
                    <RefreshCw size={18} />
                    Actualizar
                </button>
            </div>

            {error && (
                <div className="consentimientos-registrados-error">
                    {error}
                </div>
            )}

            {!error && consentimientos.length === 0 && (
                <div className="consentimientos-registrados-vacio">
                    <FileText size={42} />

                    <h3>
                        No hay documentos registrados
                    </h3>

                    <p>
                        Cuando se guarde una historia clínica o un
                        consentimiento, aparecerá aquí.
                    </p>
                </div>
            )}

            {consentimientos.length > 0 && (
                <div className="consentimientos-registrados-lista">

                    {consentimientos.map((consentimiento) => {
                        const contenido = obtenerContenido(
                            consentimiento.contenido
                        );

                        return (
                            <article
                                className="consentimiento-registrado-card"
                                key={consentimiento.id_consentimiento}
                            >

                                <div className="consentimiento-registrado-icono">
                                    {consentimiento.tipo_consentimiento ===
                                    'interrogatorio' ? (
                                        <ClipboardList size={25} />
                                    ) : (
                                        <Stethoscope size={25} />
                                    )}
                                </div>

                                <div className="consentimiento-registrado-informacion">

                                    <h3>
                                        {obtenerTipo(
                                            consentimiento.tipo_consentimiento
                                        )}
                                    </h3>

                                    <p className="consentimiento-registrado-fecha">
                                        <CalendarDays size={15} />

                                        {formatearFecha(
                                            consentimiento.fecha_consentimiento
                                        )}
                                    </p>

                                    <p>
                                        <Stethoscope size={15} />

                                        {consentimiento.tratamiento
                                            ?.nombre_tratamiento ||
                                            contenido.procedimiento ||
                                            'Sin tratamiento asociado'}
                                    </p>

                                    <span
                                        className={
                                            consentimiento.aceptado
                                                ? 'consentimiento-registrado-estado aceptado'
                                                : 'consentimiento-registrado-estado pendiente'
                                        }
                                    >
                                        {consentimiento.aceptado
                                            ? 'Aceptado'
                                            : 'Pendiente'}
                                    </span>

                                </div>

                                <div className="consentimiento-registrado-acciones">

                                    <button
                                        type="button"
                                        className="consentimiento-registrado-ver"
                                        onClick={() =>
                                            setConsentimientoSeleccionado(
                                                consentimiento
                                            )
                                        }
                                    >
                                        <Eye size={18} />
                                        Ver documento
                                    </button>

                                    <button
                                        type="button"
                                        className="consentimiento-registrado-word"
                                        onClick={() =>
                                            descargarWord(consentimiento)
                                        }
                                        disabled={descargando}
                                    >
                                        <Download size={18} />

                                        {descargando
                                            ? 'Generando...'
                                            : 'Descargar Word'}
                                    </button>

                                    <button
                                        type="button"
                                        className="consentimiento-registrado-pdf"
                                        onClick={() =>
                                            descargarPDF(consentimiento)
                                        }
                                        disabled={descargando}
                                    >
                                        <Download size={18} />

                                        {descargando
                                            ? 'Generando PDF...'
                                            : 'Descargar PDF'}
                                    </button>

                                </div>

                            </article>
                        );
                    })}

                </div>
            )}

            {/* Modal para visualizar documento */}
            {consentimientoSeleccionado && (
                <div
                    className="consentimiento-registrado-modal-overlay"
                    onClick={() =>
                        setConsentimientoSeleccionado(null)
                    }
                >
                    <div
                        className="consentimiento-registrado-modal"
                        onClick={(evento) => evento.stopPropagation()}
                    >

                        <div className="consentimiento-registrado-modal-header">

                            <div>
                                <h2>
                                    {obtenerTipo(
                                        consentimientoSeleccionado.tipo_consentimiento
                                    )}
                                </h2>

                                <p>
                                    {formatearFecha(
                                        consentimientoSeleccionado.fecha_consentimiento
                                    )}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setConsentimientoSeleccionado(null)
                                }
                                aria-label="Cerrar documento"
                            >
                                <X size={22} />
                            </button>

                        </div>

                        <div className="consentimiento-registrado-modal-body">

                            <div className="consentimiento-registrado-resumen">
                                <p>
                                    <strong>Paciente:</strong>{' '}
                                    {nombrePaciente || 'No especificado'}
                                </p>

                                <p>
                                    <strong>Estado:</strong>{' '}
                                    {consentimientoSeleccionado.aceptado
                                        ? 'Aceptado'
                                        : 'Pendiente'}
                                </p>
                            </div>

                            {Object.entries(
                                obtenerContenido(
                                    consentimientoSeleccionado.contenido
                                )
                            ).map(([campo, valor]) => (
                                <div
                                    className="consentimiento-registrado-campo"
                                    key={campo}
                                >
                                    <strong>
                                        {formatearCampo(campo)}
                                    </strong>

                                    <p>
                                        {formatearValor(valor)}
                                    </p>
                                </div>
                            ))}

                            {consentimientoSeleccionado.observaciones && (
                                <div className="consentimiento-registrado-campo">
                                    <strong>
                                        Observaciones
                                    </strong>

                                    <p>
                                        {
                                            consentimientoSeleccionado.observaciones
                                        }
                                    </p>
                                </div>
                            )}

                            {consentimientoSeleccionado.firma && (
                                <div className="consentimiento-registrado-firma">
                                    <strong>
                                        Firma del paciente
                                    </strong>

                                    <img
                                        src={
                                            consentimientoSeleccionado.firma
                                        }
                                        alt="Firma del paciente"
                                    />
                                </div>
                            )}

                        </div>

                        <div className="consentimiento-registrado-modal-footer">

                            <button
                                type="button"
                                className="consentimiento-registrado-word"
                                onClick={() =>
                                    descargarWord(
                                        consentimientoSeleccionado
                                    )
                                }
                                disabled={descargando}
                            >
                                <Download size={18} />

                                {descargando
                                    ? 'Generando Word...'
                                    : 'Descargar Word'}
                            </button>

                            <button
                                type="button"
                                className="consentimiento-registrado-pdf"
                                onClick={() =>
                                    descargarPDF(consentimientoSeleccionado)
                                }
                                disabled={descargando}
                            >
                                <Download size={18} />

                                {descargando
                                    ? 'Generando PDF...'
                                    : 'Descargar PDF'}
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setConsentimientoSeleccionado(null)
                                }
                            >
                                Cerrar
                            </button>

                        </div>

                    </div>
                </div>
            )}

        </section>
    );
};

export default ConsentimientosRegistrados;
