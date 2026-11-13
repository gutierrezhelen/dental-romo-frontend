import { useEffect, useState } from 'react';
import { X, ArrowLeftRight } from 'lucide-react';

import api from '../../../api/axios';
import '../styles/ModalNuevoMovimiento.css';

import BuscadorRelacion from './BuscadorRelacion';

const ModalNuevoMovimiento = ({
    cerrarModal,
    alGuardar,
    mostrarAlerta
}) => {

    const [tipoMovimiento, setTipoMovimiento] = useState('');
    const [cantidad, setCantidad] = useState('');
    const [motivo, setMotivo] = useState('');
    const [observaciones, setObservaciones] = useState('');

    const [errores, setErrores] = useState({});
    const [productoS, setProductoS] = useState(null);
    const [productos, setProductos] = useState([]);

    const [guardando, setGuardando] = useState(false);

    // ==========================================
    // CARGAR PRODUCTOS
    // ==========================================
    useEffect(() => {
        let activo = true;

        const cargarProductos = async () => {
            try {
                const respuesta = await api.get(
                    '/doctora/inventario/opciones'
                );

                if (!activo) return;

                const lista = respuesta.data?.productos || [];

                setProductos(
                    lista.map((item) => ({
                        ...item,
                        id: item.id ?? item.id_producto,
                        id_producto: item.id_producto ?? item.id,
                        label:
                            item.label ||
                            item.nombre ||
                            'Producto'
                    }))
                );

            } catch (error) {
                if (!activo) return;

                console.error(
                    'Error al cargar productos:',
                    error.response?.data || error.message
                );

                mostrarAlerta?.(
                    'error',
                    'No se pudieron cargar los productos',
                    error.response?.data?.message ||
                    'No fue posible consultar los productos del inventario. Inténtalo nuevamente.'
                );
            }
        };

        cargarProductos();

        return () => {
            activo = false;
        };
    }, []);

    // ==========================================
    // VALIDAR Y REGISTRAR MOVIMIENTO
    // ==========================================
    const validarFormulario = async (e) => {
        e.preventDefault();

        const nuevosErrores = {};

        if (!productoS?.id) {
            nuevosErrores.producto = 'Selecciona un producto.';
        }

        if (!tipoMovimiento) {
            nuevosErrores.tipoMovimiento =
                'Selecciona el tipo de movimiento.';
        }

        if (
            cantidad === '' ||
            !Number.isFinite(Number(cantidad)) ||
            Number(cantidad) <= 0
        ) {
            nuevosErrores.cantidad =
                'La cantidad debe ser mayor que cero.';
        }

        if (!motivo.trim()) {
            nuevosErrores.motivo = 'Campo obligatorio.';
        }

        if (
            productoS &&
            tipoMovimiento === 'salida' &&
            Number(cantidad) > Number(productoS.cantidad)
        ) {
            nuevosErrores.cantidad =
                `Existencia disponible: ${productoS.cantidad} ${productoS.unidad_medida || ''}`;
        }

        setErrores(nuevosErrores);

        if (Object.keys(nuevosErrores).length > 0) {
            return;
        }

        setGuardando(true);

        try {
            await api.post(
                '/doctora/movimientos-inventario',
                {
                    id_producto: Number(
                        productoS.id_producto ?? productoS.id
                    ),

                    tipo_movimiento: tipoMovimiento,

                    cantidad: Number(cantidad),

                    motivo: motivo.trim(),

                    observaciones: observaciones.trim() || null
                }
            );

            if (alGuardar) {
                await alGuardar();
            }

            mostrarAlerta?.(
                'success',
                '¡Movimiento registrado!',
                'El movimiento del inventario se guardó correctamente.'
            );

            cerrarModal();

        } catch (error) {
            console.error(
                'Error al registrar movimiento:',
                error.response?.data || error.message
            );

            const erroresServidor =
                error.response?.data?.errors || {};

            const primerError =
                Object.values(erroresServidor).flat()[0];

            mostrarAlerta?.(
                'error',
                'No se pudo registrar el movimiento',
                primerError ||
                error.response?.data?.message ||
                'Ocurrió un error al registrar el movimiento. Inténtalo nuevamente.'
            );

        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="movement-modal-overlay">

            <div className="movement-modal">

                {/* ENCABEZADO */}
                <div className="movement-modal-header">

                    <div className="movement-modal-icon">
                        <ArrowLeftRight size={22} />
                    </div>

                    <div className="movement-modal-title">

                        <h2>Registrar movimiento</h2>

                        <p>
                            Registra una entrada o salida del inventario.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="movement-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                        disabled={guardando}
                    >
                        <X size={21} />
                    </button>

                </div>

                {/* FORMULARIO */}
                <form
                    className="movement-form"
                    onSubmit={validarFormulario}
                    noValidate
                >

                    {/* PRODUCTO */}
                    <div className="movement-form-group movement-full-field">

                        <label htmlFor="productoMovimiento">
                            Producto
                            <span>*</span>
                        </label>

                        <BuscadorRelacion
                            opciones={productos}
                            valor={productoS}
                            onChange={(opcion) => {
                                setProductoS(opcion);

                                setErrores((prev) => ({
                                    ...prev,
                                    producto: '',
                                    cantidad: ''
                                }));
                            }}
                            placeholder="Buscar producto..."
                        />

                        {errores.producto && (
                            <small className="movement-error">
                                {errores.producto}
                            </small>
                        )}

                    </div>

                    {/* TIPO Y CANTIDAD */}
                    <div className="movement-form-row">

                        <div className="movement-form-group">

                            <label htmlFor="tipoMovimiento">
                                Tipo de movimiento
                                <span>*</span>
                            </label>

                            <select
                                id="tipoMovimiento"
                                value={tipoMovimiento}
                                onChange={(e) => {
                                    setTipoMovimiento(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        tipoMovimiento: '',
                                        cantidad: ''
                                    }));
                                }}
                            >

                                <option value="">
                                    Seleccionar tipo
                                </option>

                                <option value="entrada">
                                    Entrada
                                </option>

                                <option value="salida">
                                    Salida
                                </option>

                            </select>

                            {errores.tipoMovimiento && (
                                <small className="movement-error">
                                    {errores.tipoMovimiento}
                                </small>
                            )}

                        </div>

                        <div className="movement-form-group">

                            <label htmlFor="cantidadMovimiento">
                                Cantidad
                                <span>*</span>
                            </label>

                            <input
                                id="cantidadMovimiento"
                                type="number"
                                min="0.01"
                                step="any"
                                placeholder="0"
                                value={cantidad}
                                onChange={(e) => {
                                    setCantidad(e.target.value);

                                    setErrores((prev) => ({
                                        ...prev,
                                        cantidad: ''
                                    }));
                                }}
                            />

                            {errores.cantidad && (
                                <small className="movement-error">
                                    {errores.cantidad}
                                </small>
                            )}

                        </div>

                    </div>

                    {/* MOTIVO */}
                    <div className="movement-form-group movement-full-field">

                        <label htmlFor="motivoMovimiento">
                            Motivo
                            <span>*</span>
                        </label>

                        <input
                            id="motivoMovimiento"
                            type="text"
                            placeholder="Ingrese el motivo del movimiento"
                            value={motivo}
                            onChange={(e) => {
                                setMotivo(e.target.value);

                                setErrores((prev) => ({
                                    ...prev,
                                    motivo: ''
                                }));
                            }}
                        />

                        {errores.motivo && (
                            <small className="movement-error">
                                {errores.motivo}
                            </small>
                        )}

                    </div>

                    {/* OBSERVACIONES */}
                    <div className="movement-form-group movement-full-field">

                        <label htmlFor="observacionesMovimiento">
                            Observaciones
                        </label>

                        <textarea
                            id="observacionesMovimiento"
                            rows="3"
                            placeholder="Agrega alguna observación si es necesario..."
                            value={observaciones}
                            onChange={(e) =>
                                setObservaciones(e.target.value)
                            }
                        />

                    </div>

                    {/* BOTONES */}
                    <div className="movement-form-actions">

                        <button
                            type="button"
                            className="movement-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="movement-save-button"
                            disabled={guardando}
                        >
                            {guardando
                                ? 'Registrando...'
                                : 'Registrar movimiento'}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
};

export default ModalNuevoMovimiento;