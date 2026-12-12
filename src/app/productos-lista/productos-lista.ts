import { AfterViewInit, Component, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorIntl, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  BehaviorSubject, catchError, combineLatest, debounceTime, distinctUntilChanged,
  map, of, startWith, switchMap, tap,
} from 'rxjs';
import { CATEGORIAS, Producto, esStockCritico } from '../models/producto';
import { ProductosService } from '../services/productos.service';
import { ProductoDialog, ProductoDialogData } from '../producto-dialog/producto-dialog';
import { paginadorEspanol } from './paginador-es';

@Component({
  selector: 'app-productos-lista',
  imports: [
    ReactiveFormsModule, MatTableModule, MatPaginatorModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatSlideToggleModule, MatProgressBarModule, MatButtonModule, MatIconModule,
    MatTooltipModule, CurrencyPipe, DatePipe,
  ],
  providers: [{ provide: MatPaginatorIntl, useFactory: paginadorEspanol }],
  templateUrl: './productos-lista.html',
  styleUrl: './productos-lista.scss',
})
export class ProductosLista implements AfterViewInit {
  private servicio = inject(ProductosService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  readonly categorias = CATEGORIAS;
  readonly columnas = ['sku', 'nombre', 'categoria', 'costo', 'precio', 'stock', 'estado', 'vencimiento', 'acciones'];
  readonly esCritico = esStockCritico;

  busqueda = new FormControl('', { nonNullable: true });
  categoria = new FormControl('', { nonNullable: true });
  soloCriticos = new FormControl(false, { nonNullable: true });

  dataSource = new MatTableDataSource<Producto>([]);
  cargando = signal(false);
  total = signal(0);
  private refrescar$ = new BehaviorSubject<void>(undefined);

  constructor() {
    const termino$ = this.busqueda.valueChanges.pipe(
      map((t) => t.trim()),
      debounceTime(350), // espera a que el usuario deje de escribir
      startWith(''),
      distinctUntilChanged(), // no repite la consulta si el texto no cambió
    );

    combineLatest([
      termino$,
      this.categoria.valueChanges.pipe(startWith(this.categoria.value)),
      this.soloCriticos.valueChanges.pipe(startWith(this.soloCriticos.value)),
      this.refrescar$,
    ])
      .pipe(
        tap(() => this.cargando.set(true)),
        // switchMap cancela la petición anterior si llega un nuevo filtro
        switchMap(([termino, categoria, criticos]) =>
          this.servicio.buscarProductos(termino, categoria, criticos).pipe(
            catchError(() => {
              this.snackBar.open('No se pudo cargar el catálogo. ¿Está activo json-server?', 'Cerrar');
              return of([] as Producto[]); // el flujo del buscador sigue vivo
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((productos) => {
        this.dataSource.data = productos;
        this.total.set(productos.length);
        this.paginator?.firstPage();
        this.cargando.set(false);
      });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  abrirDialogo(producto?: Producto): void {
    this.dialog
      .open<ProductoDialog, ProductoDialogData, Producto>(ProductoDialog, {
        data: { producto },
        width: '640px',
        maxWidth: '95vw',
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .subscribe((guardado) => {
        if (!guardado) return;
        this.snackBar.open(
          `${guardado.sku} ${producto ? 'actualizado' : 'creado'} correctamente`,
          'OK',
          { duration: 3000 },
        );
        this.refrescar$.next(); // vuelve a consultar con los filtros actuales
      });
  }
}
