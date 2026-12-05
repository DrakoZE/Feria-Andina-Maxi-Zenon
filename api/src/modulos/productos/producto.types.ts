export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  descripcion?: string | null;
  unidad_medida?: string;
  sku?: string;
}

export interface FiltrosListarProductos {
  cooperativaId: number;
  pagina: number;
}

export interface ProductoEntrada {
  sku: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  stock: number;
  unidad_medida: string;
}
