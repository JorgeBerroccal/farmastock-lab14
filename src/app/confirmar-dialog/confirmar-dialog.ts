import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-confirmar-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>¿Descartar cambios?</h2>
    <mat-dialog-content>Modificaste el formulario. Si cierras ahora, perderás los datos ingresados.</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">Seguir editando</button>
      <button mat-flat-button [mat-dialog-close]="true">Descartar</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmarDialog {}
