# Guía para presentar la demo de PANELLI

Demo comercial de una tienda de instrumentos de Bahía Blanca: tienda, compra simulada, administración e importación de planillas. Todo es ilustrativo y queda guardado solo en el navegador donde se usa.

## Preparación

- **URL de inicio**: la raíz del sitio publicado (`/`). En local: `pnpm build && pnpm start`, y después `http://localhost:3000`.
- **Administración**: `/admin`. Es pública y no tiene usuarios. No es un panel seguro y así lo dice en pantalla.
- **Navegador recomendado**: Chrome o Edge actualizados, en una ventana normal (no de incógnito, para que los cambios sobrevivan a recargar). Para mostrar la versión móvil, usá un teléfono real o las herramientas de desarrollo en 375 px.
- **Empezar de cero**: en `/admin`, «Restablecer datos de demostración» → «Sí, restablecer». Vuelve el catálogo original y se borran el carrito y los pedidos de demo, solo en ese navegador. Conviene hacerlo antes de cada presentación.
- **Planillas de ejemplo** (se descargan desde `/admin/importar`; todos los datos son ficticios, con «Marca Demo»):
  - `ejemplo-valido.csv` / `ejemplo-valido.xlsx`: 4 productos nuevos, 3 actualizaciones de precio o stock y 1 fila sin cambios.
  - `ejemplo-invalido.csv`: SKU repetido, precios con decimales o texto, stock negativo, marca inexistente, campo faltante y subcategoría equivocada.
  - `plantilla-importacion.csv`: solo los encabezados.
  - `catalogo-3000.csv`: 3.000 productos, para mostrar volumen (opcional).

## Recorrido sugerido (15 a 20 minutos)

1. **Portada.** Mostrá el hero y la animación de entrada. Bajá despacio para que aparezcan las secciones. Señalá la barra superior: «Precios y stock ilustrativos».
2. **Categorías y búsqueda.** Abrí el menú de Guitarras, entrá a una categoría y probá filtros y orden. Buscá «stratocaster» en el buscador.
3. **Producto y variante.** Entrá a la Fender Player II Stratocaster y cambiá el acabado: se actualizan la imagen, el precio, el SKU y el stock. Abrí la galería con «Ampliar».
4. **Compra simulada.** Agregá al carrito, ajustá la cantidad (no deja pasar el stock), seguí al checkout, elegí entrega y pago simulados y confirmá. Mostrá el número de pedido `DEMO-…`: no hay cobro ni datos personales.
5. **Pedido en la administración.** Abrí `/admin`: el pedido aparece en «Últimos pedidos». Entrá al detalle para ver el precio histórico de cada línea.
6. **Cambiar precio o stock.** En «Inventario», cambiá el precio o el stock de un SKU y tocá «Guardar cambios».
7. **Ver el cambio en la tienda.** Con «Ver tienda», volvé al producto: ya muestra el precio y el stock nuevos. Si el producto estaba en el carrito, el carrito se recalcula.
8. **Importar la planilla válida.** En «Importar», cargá `ejemplo-valido.csv` o `ejemplo-valido.xlsx`. Mostrá la vista previa (nuevos, actualizaciones con precio antes y después, sin cambios) y remarcá que todavía no se guardó nada. Confirmá.
9. **Productos nuevos.** En la tienda, buscá «marca demo» o abrí «Recién llegados»: aparecen los productos importados, con su ficha y la etiqueta «Ilustración temporal».
10. **Validación (opcional).** Cargá `ejemplo-invalido.csv`: cada fila muestra el error concreto y la importación queda bloqueada hasta corregir la planilla.

Al terminar, «Restablecer datos de demostración» deja todo listo para la próxima presentación.

## Límites importantes

- **Los datos quedan en el navegador.** Productos, cambios, importaciones y pedidos se guardan solo en ese navegador. Otra persona, otro navegador u otra computadora ven el catálogo original.
- **Las imágenes son temporales.** Son ilustraciones propias, marcadas como «Ilustración temporal». Se reemplazan por fotos propias o autorizadas.
- **Los pagos son simulados.** No hay Mercado Pago, transferencia ni cobro real.
- **El stock no se descuenta.** Una compra simulada no reserva ni descuenta stock.
- **No hay login.** La administración es pública. Para una demo publicada, conviene activar la protección de acceso del hosting.
- **No hay datos reales de clientes.** El checkout usa un cliente ficticio y no pide nombre, DNI, dirección ni tarjeta.
- **Los datos del comercio están sin confirmar.** Horarios, dirección, teléfono y redes figuran como «A confirmar».

## Qué muestra la demo y qué es del proyecto real

| Ya lo muestra la demo | Para el proyecto en producción |
| --- | --- |
| Tienda completa: portada, categorías, búsqueda, filtros, fichas con variantes | Fotos reales y fichas técnicas confirmadas |
| Carrito con control de stock y checkout simulado | Pagos reales (Mercado Pago, transferencia) y facturación |
| Pedidos de demostración visibles en la administración | Pedidos guardados en un servidor, con estados y avisos al cliente |
| Alta y edición de productos, variantes, precios y stock | Base de datos compartida y usuarios con permisos |
| Importación CSV/XLSX con vista previa y validación | Importación conectada al sistema de stock del local |
| Cambios visibles al instante en la tienda del mismo navegador | Cambios visibles para todos los clientes |
| Sin datos personales | Datos de clientes con resguardo y políticas de privacidad |
| — | Reserva y descuento de stock, envíos reales, dominio propio |
