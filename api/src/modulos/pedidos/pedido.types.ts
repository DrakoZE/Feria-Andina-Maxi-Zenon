export const ESTADOS_PEDIDO = [
  'recibido',
  'preparado',
  'entregado',
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export interface DetallePedidoEntrada {
  producto_id: number;
  cantidad: number;
  descuento: number;
}

export interface CrearPedidoEntrada {
  observaciones: string | null;
  detalles: DetallePedidoEntrada[];
}

export interface DetallePedido {
  id: number;
  pedido_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  codigo: string;
  estado: EstadoPedido;
  total: number;
  observaciones: string | null;
  creado_en: string;
  actualizado_en: string;
}

export interface PedidoConDetalles extends Pedido {
  detalles: DetallePedido[];
}
