export interface Producto {
  id: string;
  sku: string;
  nombre: string;
  categoria: string;
  costoCompra: number;
  precioVenta: number;
  stockActual: number;
  stockMinimo: number;
  esPerecedero: boolean;
  fechaVencimiento: string | null;
  activo: boolean;
}

/** Datos que el supervisor puede enviar: el stock actual no se edita a mano. */
export type ProductoInput = Omit<Producto, 'id' | 'stockActual' | 'activo'>;

export const CATEGORIAS = [
  'Analgésicos',
  'Antibióticos',
  'Antiinflamatorios',
  'Antialérgicos',
  'Vitaminas',
  'Material médico',
] as const;

/** Punto de reorden: stock actual menor o igual al stock mínimo. */
export const esStockCritico = (p: Producto): boolean => p.stockActual <= p.stockMinimo;
