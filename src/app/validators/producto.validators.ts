import { AbstractControl, AsyncValidatorFn, FormGroupDirective, NgForm, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { Observable, catchError, debounceTime, map, of, startWith, switchMap, take } from 'rxjs';
import { ProductosService } from '../services/productos.service';

/** SKU con formato AAA-0000 (tres letras, guion y cuatro dígitos). */
export const SKU_PATTERN = /^[A-Z]{3}-\d{4}$/;

/** Validador asíncrono: consulta a la API si el SKU ya existe mientras se escribe. */
export function skuDisponibleValidator(servicio: ProductosService): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> =>
    control.valueChanges.pipe(
      startWith(control.value),
      debounceTime(350), // espera a que el usuario deje de escribir
      take(1),
      switchMap((sku: string) => servicio.verificarSku(sku)), // cancela la consulta anterior
      map((existe) => (existe ? { skuDuplicado: true } : null)),
      catchError(() => of(null)),
    );
}

/** Validador cruzado del grupo de precios: la venta debe superar al costo. */
export const precioVentaMayorQueCosto: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const costo = grupo.get('costoCompra')?.value;
  const venta = grupo.get('precioVenta')?.value;
  if (costo == null || venta == null) return null;
  return venta <= costo ? { precioNoRentable: true } : null;
};

/** Stock mínimo: número entero. */
export const enteroValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  c.value == null || c.value === '' || Number.isInteger(Number(c.value)) ? null : { entero: true };

/** Muestra el error del grupo de precios en el campo "Precio de venta". */
export class PrecioErrorMatcher implements ErrorStateMatcher {
  isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const invalido = !!control && (control.invalid || !!control.parent?.hasError('precioNoRentable'));
    return invalido && !!(control?.touched || form?.submitted);
  }
}
