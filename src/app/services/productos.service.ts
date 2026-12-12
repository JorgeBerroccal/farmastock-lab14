import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Producto, ProductoInput, esStockCritico } from '../models/producto';

export const API_URL = new InjectionToken<string>('API_URL', {
  factory: () => 'http://localhost:3000',
});

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private http = inject(HttpClient);
  private url = `${inject(API_URL)}/productos`;

  buscarProductos(termino: string, categoria: string, soloCriticos: boolean): Observable<Producto[]> {
    let params = new HttpParams().set('activo', true);
    if (termino.trim()) params = params.set('q', termino.trim());
    if (categoria) params = params.set('categoria', categoria);

    return this.http.get<Producto[]>(this.url, { params }).pipe(
      // json-server no compara dos campos; el stock crítico se filtra aquí
      map((lista) => (soloCriticos ? lista.filter(esStockCritico) : lista)),
    );
  }

  verificarSku(sku: string): Observable<boolean> {
    const params = new HttpParams().set('sku', sku.toUpperCase());
    return this.http.get<Producto[]>(this.url, { params }).pipe(map((lista) => lista.length > 0));
  }

  crearProducto(data: ProductoInput): Observable<Producto> {
    // Un producto nuevo empieza sin existencias: el stock solo cambia con movimientos
    const nuevo = { ...data, stockActual: 0, activo: true };
    return this.http
      .post<Producto>(this.url, nuevo)
      .pipe(catchError((e) => this.manejarError(e, 'crear el producto')));
  }

  actualizarProducto(id: string, data: Partial<ProductoInput>): Observable<Producto> {
    return this.http
      .patch<Producto>(`${this.url}/${id}`, data)
      .pipe(catchError((e) => this.manejarError(e, 'actualizar el producto')));
  }

  private manejarError(error: HttpErrorResponse, accion: string): Observable<never> {
    const motivo =
      error.status === 0
        ? 'no hay conexión con el servidor'
        : error.status === 404
          ? 'el recurso no existe (404)'
          : error.status >= 500
            ? `error interno del servidor (${error.status})`
            : `error ${error.status}`;
    return throwError(() => new Error(`No se pudo ${accion}: ${motivo}.`));
  }
}
