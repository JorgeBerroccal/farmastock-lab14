import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { filter } from 'rxjs';
import { ConfirmarDialog } from '../confirmar-dialog/confirmar-dialog';
import { CATEGORIAS, Producto, ProductoInput } from '../models/producto';
import { ProductosService } from '../services/productos.service';
import {
  PrecioErrorMatcher,
  SKU_PATTERN,
  enteroValidator,
  precioVentaMayorQueCosto,
  skuDisponibleValidator,
} from '../validators/producto.validators';

export interface ProductoDialogData {
  producto?: Producto; // si llega, el modal está en modo edición
}

@Component({
  selector: 'app-producto-dialog',
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatDatepickerModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './producto-dialog.html',
  styleUrl: './producto-dialog.scss',
})
export class ProductoDialog {
  private fb = inject(FormBuilder);
  private servicio = inject(ProductosService);
  private dialogRef = inject(MatDialogRef<ProductoDialog, Producto>);
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);
  private data = inject<ProductoDialogData>(MAT_DIALOG_DATA);

  readonly categorias = CATEGORIAS;
  readonly esEdicion = !!this.data.producto;
  readonly precioMatcher = new PrecioErrorMatcher();
  readonly hoy = new Date();
  guardando = signal(false);
  errorApi = signal<string | null>(null);
  estado = signal(''); // refresca la vista cuando cambia la validez (modo zoneless)

  form = this.fb.group({
    identificacion: this.fb.group({
      sku: ['', {
        validators: [Validators.required, Validators.pattern(SKU_PATTERN)],
        asyncValidators: [skuDisponibleValidator(this.servicio)],
      }],
      nombre: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(80)]],
      categoria: ['', Validators.required],
    }),
    precios: this.fb.group(
      {
        costoCompra: [null as number | null, [Validators.required, Validators.min(0.01)]],
        precioVenta: [null as number | null, [Validators.required, Validators.min(0.01)]],
      },
      { validators: precioVentaMayorQueCosto },
    ),
    inventario: this.fb.group({
      stockMinimo: [null as number | null, [Validators.required, Validators.min(1), enteroValidator]],
      esPerecedero: [false],
      fechaVencimiento: [{ value: null as Date | null, disabled: true }],
    }),
  });

  get sku() { return this.form.controls.identificacion.controls.sku; }
  get nombre() { return this.form.controls.identificacion.controls.nombre; }
  get precios() { return this.form.controls.precios; }
  get inventario() { return this.form.controls.inventario.controls; }

  constructor() {
    this.form.statusChanges
      .pipe(takeUntilDestroyed())
      .subscribe((s) => this.estado.set(s));

    // Validación condicional: la fecha de vencimiento solo aplica a perecederos
    this.inventario.esPerecedero.valueChanges.pipe(takeUntilDestroyed()).subscribe((perecedero) => {
      const fecha = this.inventario.fechaVencimiento;
      if (perecedero) {
        fecha.enable();
        fecha.setValidators(Validators.required);
      } else {
        fecha.reset(null);
        fecha.clearValidators();
        fecha.disable();
      }
      fecha.updateValueAndValidity();
    });

    // Modo edición: precarga datos y bloquea el SKU
    const p = this.data.producto;
    if (p) {
      this.sku.disable(); // regla de negocio: el SKU no se edita
      this.form.patchValue({
        identificacion: { sku: p.sku, nombre: p.nombre, categoria: p.categoria },
        precios: { costoCompra: p.costoCompra, precioVenta: p.precioVenta },
        inventario: {
          stockMinimo: p.stockMinimo,
          esPerecedero: p.esPerecedero,
          fechaVencimiento: p.fechaVencimiento ? new Date(`${p.fechaVencimiento}T00:00:00`) : null,
        },
      });
    }

    // Cierre controlado: clic fuera o Escape pasan por la confirmación
    this.dialogRef.disableClose = true;
    this.dialogRef.backdropClick().pipe(takeUntilDestroyed()).subscribe(() => this.cerrar());
    this.dialogRef
      .keydownEvents()
      .pipe(filter((e) => e.key === 'Escape'), takeUntilDestroyed())
      .subscribe(() => this.cerrar());
  }

  cerrar(): void {
    if (!this.form.dirty) {
      this.dialogRef.close();
      return;
    }
    this.dialog
      .open(ConfirmarDialog, { width: '380px' })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((descartar) => descartar && this.dialogRef.close());
  }

  guardar(): void {
    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }
    const { identificacion, precios, inventario } = this.form.getRawValue();
    const datos: ProductoInput = {
      sku: identificacion.sku!.toUpperCase(),
      nombre: identificacion.nombre!.trim(),
      categoria: identificacion.categoria!,
      costoCompra: Number(precios.costoCompra),
      precioVenta: Number(precios.precioVenta),
      stockMinimo: Number(inventario.stockMinimo),
      esPerecedero: !!inventario.esPerecedero,
      fechaVencimiento: inventario.esPerecedero && inventario.fechaVencimiento
        ? this.aIso(inventario.fechaVencimiento)
        : null,
    };

    this.guardando.set(true);
    this.errorApi.set(null);
    const peticion = this.esEdicion
      ? this.servicio.actualizarProducto(this.data.producto!.id, datos)
      : this.servicio.crearProducto(datos);

    peticion.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (producto) => this.dialogRef.close(producto), // el padre refresca la tabla
      error: (e: Error) => {
        this.errorApi.set(e.message);
        this.guardando.set(false);
      },
    });
  }

  private aIso(fecha: Date): string {
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mm}-${dd}`;
  }
}
