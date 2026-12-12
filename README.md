# FarmaStock – Panel de administración de catálogo (Laboratorio 14, IS-882)

Angular 22 + Angular Material. Listado con búsqueda RxJS (`debounceTime`, `distinctUntilChanged`,
`switchMap`, `combineLatest`), modal reutilizable para crear/editar con formularios reactivos,
pruebas Jasmine del servicio HTTP, Docker multi-stage y GitHub Actions.

## Requisitos

- Node.js **22.22 o superior** (Angular 22 no funciona con Node 20). Comprueba con `node -v`.
- Docker Desktop (solo para la parte de contenedores).

## Ejecutar en local

```bash
npm install
npm run api        # terminal 1: json-server en http://localhost:3000/productos
npm start          # terminal 2: app en http://localhost:4200
```

## Pruebas unitarias (Jasmine + Karma)

```bash
npm test -- --watch=false --browsers=ChromeHeadless
```

## Docker

```bash
docker build -t farmastock .
docker run --rm -p 8080:80 farmastock          # http://localhost:8080

# o todo junto (web en 8080 + json-server en 3000):
docker compose up --build
```

## Estructura

```
src/app/
├── models/producto.ts                 Interfaz Producto y regla de stock crítico
├── services/productos.service.ts      buscarProductos, verificarSku, crearProducto, actualizarProducto
├── services/productos.service.spec.ts 7 pruebas Jasmine
├── validators/producto.validators.ts  SKU asíncrono, validación cruzada de precios, entero
├── productos-lista/                   Tabla Material + filtros RxJS + paginación
├── producto-dialog/                   Modal crear/editar con formulario reactivo
└── confirmar-dialog/                  Confirmación al cerrar con cambios sin guardar
Dockerfile · nginx.conf · .dockerignore · docker-compose.yml · .github/workflows/ci-cd.yml
```
