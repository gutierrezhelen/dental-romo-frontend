import { useEffect, useState } from 'react';
import { X, PackagePlus } from 'lucide-react';

import api from '../../../api/axios';
import '../styles/ModalNuevoProducto.css';

const ModalNuevoProducto = ({
    cerrarModal,
    alGuardar,
    producto = null,
    mostrarAlerta
}) => {
    const modoEdicion = Boolean(producto);

    const [nombre, setNombre] = useState(producto?.nombre || '');
    const [descripcion, setDescripcion] = useState(producto?.descripcion || '');

    const [cantidad, setCantidad] = useState(
        producto?.cantidad !== undefined ? String(producto.cantidad) : ''
    );

    const [stockMinimo, setStockMinimo] = useState(
        producto?.stock_minimo !== undefined
            ? String(producto.stock_minimo)
            : ''
    );

    const [unidadMedida, setUnidadMedida] = useState(
        producto?.unidad_medida || ''
    );

    const [estado, setEstado] = useState(
        producto?.id_estatus !== undefined
            ? String(producto.id_estatus)
            : ''
    );

    const [estatus, setEstatus] = useState([]);
    const [errores, setErrores] = useState({});
    const [guardando, setGuardando] = useState(false);
    const [cargandoEstatus, setCargandoEstatus] = useState(true);

    // ==========================================
    // CARGAR ESTADOS
    // ==========================================
    useEffect(() => {
        let activo = true;

        const cargarEstatus = async () => {
            try {
                const respuesta = await api.get(
                    '/doctora/inventario/opciones'
                );

                if (!activo) return;

                const lista = respuesta.data?.estatus || [];
                setEstatus(lista);

                if (!modoEdicion) {
                    const estadoActivo = lista.find((e) =>
                        `${e.clave_estatus || ''} ${e.descripcion || ''}`
                            .toLowerCase()
                            .includes('activ')
                    );

                    if (estadoActivo) {
                        setEstado(
                            String(estadoActivo.id_estatus ?? estadoActivo.id)
                        );
                    } else if (lista.length) {
                        setEstado(
                            String(lista[0].id_estatus ?? lista[0].id)
                        );
                    }
                }

            } catch (error) {
                if (!activo) return;

                console.error(
                    'Error al cargar estados:',
                    error.response?.data || error.message
                );

                mostrarAlerta?.(
                    'error',
                    'No se pudieron cargar los estados',
                    error.response?.data?.message ||
                    'No fue posible consultar los estados del producto. Inténtalo nuevamente.'
                );

            } finally {
                if (activo) {
                    setCargandoEstatus(false);
                }
            }
        };

        cargarEstatus();

        return () => {
            activo = false;
        };
    }, [modoEdicion]);

    // ==========================================
    // VALIDAR Y GUARDAR / ACTUALIZAR
    // ==========================================
    const validarFormulario = async (e) => {
        e.preventDefault();

        const nuevosErrores = {};

        if (!nombre.trim()) {
            nuevosErrores.nombre = 'Campo obligatorio.';
        }

        if (
            cantidad === '' ||
            !Number.isInteger(Number(cantidad)) ||
            Number(cantidad) < 0
        ) {
            nuevosErrores.cantidad = 'Ingresa una cantidad entera válida.';
        }

        if (
            stockMinimo === '' ||
            !Number.isInteger(Number(stockMinimo)) ||
            Number(stockMinimo) < 0
        ) {
            nuevosErrores.stockMinimo = 'Ingresa un stock mínimo válido.';
        }

        if (!unidadMedida.trim()) {
            nuevosErrores.unidadMedida = 'Campo obligatorio.';
        }

        if (!estado) {
            nuevosErrores.estado = 'Selecciona un estado.';
        }

        setErrores(nuevosErrores);

        if (Object.keys(nuevosErrores).length > 0) {
            return;
        }

        const datos = {
            nombre: nombre.trim(),
            descripcion: descripcion.trim() || null,
            cantidad: Number(cantidad),
            stock_minimo: Number(stockMinimo),
            unidad_medida: unidadMedida.trim(),
            id_estatus: Number(estado)
        };

        setGuardando(true);

        try {
            if (modoEdicion) {
                await api.put(
                    `/doctora/productos/${producto.id_producto}`,
                    datos
                );
            } else {
                await api.post('/doctora/productos', datos);
            }

            if (alGuardar) {
                await alGuardar();
            }

            mostrarAlerta?.(
                'success',
                modoEdicion
                    ? '¡Producto actualizado!'
                    : '¡Producto registrado!',
                modoEdicion
                    ? 'La información del producto se actualizó correctamente.'
                    : 'El producto se registró correctamente.'
            );

            cerrarModal();

        } catch (error) {
            console.error(
                'Error al guardar producto:',
                error.response?.data || error.message
            );

            const erroresServidor = error.response?.data?.errors || {};
            const primerError = Object.values(erroresServidor).flat()[0];

            mostrarAlerta?.(
                'error',
                modoEdicion
                    ? 'No se pudo actualizar el producto'
                    : 'No se pudo registrar el producto',
                primerError ||
                error.response?.data?.message ||
                'Ocurrió un error al guardar la información. Inténtalo nuevamente.'
            );

        } finally {
            setGuardando(false);
        }
    };

    // ==========================================
    // CAMBIAR CAMPO Y LIMPIAR ERROR
    // ==========================================
    const cambiarCampo = (setter, campo) => (e) => {
        setter(e.target.value);

        setErrores((prev) => ({
            ...prev,
            [campo]: ''
        }));
    };

    return (
        <div className="product-modal-overlay">
            <div className="product-modal">

                <div className="product-modal-header">
                    <div className="product-modal-icon">
                        <PackagePlus size={22} />
                    </div>

                    <div className="product-modal-title">
                        <h2>
                            {modoEdicion ? 'Editar producto' : 'Nuevo producto'}
                        </h2>

                        <p>
                            {modoEdicion
                                ? `Modifica la información de ${producto.nombre}.`
                                : 'Registra la información del producto en el inventario.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="product-modal-close"
                        onClick={cerrarModal}
                        aria-label="Cerrar formulario"
                        disabled={guardando}
                    >
                        <X size={21} />
                    </button>
                </div>

                <form
                    className="product-form"
                    onSubmit={validarFormulario}
                    noValidate
                >
                    {/* NOMBRE */}
                    <div className="product-form-group product-full-field">
                        <label htmlFor="nombreProducto">
                            Nombre del producto <span>*</span>
                        </label>

                        <input
                            id="nombreProducto"
                            type="text"
                            maxLength="150"
                            placeholder="Ingrese el nombre del producto"
                            value={nombre}
                            onChange={cambiarCampo(setNombre, 'nombre')}
                        />

                        {errores.nombre && (
                            <small className="product-error">
                                {errores.nombre}
                            </small>
                        )}
                    </div>

                    {/* DESCRIPCIÓN */}
                    <div className="product-form-group product-full-field">
                        <label htmlFor="descripcionProducto">
                            Descripción
                        </label>

                        <textarea
                            id="descripcionProducto"
                            rows="3"
                            placeholder="Describe brevemente el producto..."
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                        />
                    </div>

                    {/* CANTIDAD Y STOCK */}
                    <div className="product-form-row">
                        <div className="product-form-group">
                            <label htmlFor="cantidad">
                                Cantidad <span>*</span>
                            </label>

                            <input
                                id="cantidad"
                                type="number"
                                min="0"
                                step="1"
                                placeholder="0"
                                value={cantidad}
                                onChange={cambiarCampo(setCantidad, 'cantidad')}
                            />

                            {errores.cantidad && (
                                <small className="product-error">
                                    {errores.cantidad}
                                </small>
                            )}
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="stockMinimo">
                                Stock mínimo <span>*</span>
                            </label>

                            <input
                                id="stockMinimo"
                                type="number"
                                min="0"
                                step="1"
                                placeholder="0"
                                value={stockMinimo}
                                onChange={cambiarCampo(
                                    setStockMinimo,
                                    'stockMinimo'
                                )}
                            />

                            {errores.stockMinimo && (
                                <small className="product-error">
                                    {errores.stockMinimo}
                                </small>
                            )}
                        </div>
                    </div>

                    {/* UNIDAD Y ESTADO */}
                    <div className="product-form-row">
                        <div className="product-form-group">
                            <label htmlFor="unidadMedida">
                                Unidad de medida <span>*</span>
                            </label>

                            <input
                                id="unidadMedida"
                                type="text"
                                maxLength="60"
                                placeholder="Ingrese la unidad de medida"
                                value={unidadMedida}
                                onChange={cambiarCampo(
                                    setUnidadMedida,
                                    'unidadMedida'
                                )}
                            />

                            {errores.unidadMedida && (
                                <small className="product-error">
                                    {errores.unidadMedida}
                                </small>
                            )}
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="estadoProducto">
                                Estado <span>*</span>
                            </label>

                            <select
                                id="estadoProducto"
                                value={estado}
                                onChange={cambiarCampo(setEstado, 'estado')}
                                disabled={cargandoEstatus}
                            >
                                <option value="">
                                    {cargandoEstatus
                                        ? 'Cargando estados...'
                                        : 'Seleccionar estado'}
                                </option>

                                {estatus.map((item) => (
                                    <option
                                        key={item.id_estatus ?? item.id}
                                        value={item.id_estatus ?? item.id}
                                    >
                                        {item.descripcion || item.label}
                                    </option>
                                ))}
                            </select>

                            {errores.estado && (
                                <small className="product-error">
                                    {errores.estado}
                                </small>
                            )}
                        </div>
                    </div>

                    {/* BOTONES */}
                    <div className="product-form-actions">
                        <button
                            type="button"
                            className="product-cancel-button"
                            onClick={cerrarModal}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="product-save-button"
                            disabled={guardando || cargandoEstatus}
                        >
                            {guardando
                                ? (
                                    modoEdicion
                                        ? 'Actualizando...'
                                        : 'Guardando...'
                                )
                                : (
                                    modoEdicion
                                        ? 'Actualizar producto'
                                        : 'Guardar producto'
                                )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ModalNuevoProducto;