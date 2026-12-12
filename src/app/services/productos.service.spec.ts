import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL, ProductosService } from './productos.service';
import { Producto, ProductoInput } from '../models/producto';

describe('ProductosService', () => {
  const URL = 'http://api.test/productos';
  let servicio: ProductosService;
  let http: HttpTestingController;

  const producto = (sku: string, stockActual: number, stockMinimo: number): Producto => ({
    id: sku, sku, nombre: 'Producto ' + sku, categoria: 'Analgésicos', costoCompra: 4.5,
    precioVenta: 8, stockActual, stockMinimo, esPerecedero: false, fechaVencimiento: null, activo: true,
  });

  const nuevo: ProductoInput = {
    sku: 'MED-9999', nombre: 'Ibuprofeno 400mg', categoria: 'Antiinflamatorios', costoCompra: 3.2,
    precioVenta: 6.5, stockMinimo: 10, esPerecedero: false, fechaVencimiento: null,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://api.test' },
      ],
    });
    servicio = TestBed.inject(ProductosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify()); // falla si quedó alguna petición sin atender

  it('buscarProductos hace un único GET con los query params filtrados', () => {
    let resultado: Producto[] = [];
    servicio.buscarProductos('  paracetamol ', 'Analgésicos', true).subscribe((r) => (resultado = r));

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('q')).toBe('paracetamol');
    expect(req.request.params.get('categoria')).toBe('Analgésicos');
    expect(req.request.params.get('activo')).toBe('true');

    req.flush([producto('MED-4821', 12, 20), producto('MED-1002', 45, 15)]);
    expect(resultado.map((p) => p.sku)).toEqual(['MED-4821']); // solo los críticos
  });

  it('buscarProductos omite los filtros vacíos', () => {
    servicio.buscarProductos('', '', false).subscribe();

    const req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.keys()).toEqual(['activo']);
    req.flush([]);
  });

  it('verificarSku devuelve true cuando el SKU ya existe', () => {
    let existe: boolean | undefined;
    servicio.verificarSku('MED-4821').subscribe((r) => (existe = r));

    const req = http.expectOne(`${URL}?sku=MED-4821`);
    req.flush([producto('MED-4821', 12, 20)]);
    expect(existe).toBeTrue();
  });

  it('verificarSku devuelve false cuando el SKU está disponible', () => {
    let existe: boolean | undefined;
    servicio.verificarSku('MED-0001').subscribe((r) => (existe = r));

    http.expectOne(`${URL}?sku=MED-0001`).flush([]);
    expect(existe).toBeFalse();
  });

  it('crearProducto envía stock 0 y activo true en el POST', () => {
    servicio.crearProducto(nuevo).subscribe();

    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ ...nuevo, stockActual: 0, activo: true });
    req.flush({ id: '200', ...nuevo, stockActual: 0, activo: true });
  });

  it('crearProducto convierte un error 500 en un mensaje controlado', () => {
    let mensaje = '';
    servicio.crearProducto(nuevo).subscribe({
      next: () => fail('no debía emitir un producto'),
      error: (e: Error) => (mensaje = e.message),
    });

    http.expectOne(URL).flush('Fallo', { status: 500, statusText: 'Internal Server Error' });
    expect(mensaje).toBe('No se pudo crear el producto: error interno del servidor (500).');
  });

  it('crearProducto convierte un error 404 en un mensaje controlado', () => {
    let mensaje = '';
    servicio.crearProducto(nuevo).subscribe({ error: (e: Error) => (mensaje = e.message) });

    http.expectOne(URL).flush('No existe', { status: 404, statusText: 'Not Found' });
    expect(mensaje).toBe('No se pudo crear el producto: el recurso no existe (404).');
  });
});
