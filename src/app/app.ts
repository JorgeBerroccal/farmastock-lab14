import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MatToolbarModule, MatIconModule],
  template: `
    <mat-toolbar class="barra">
      <mat-icon>medication</mat-icon>
      <span class="marca">FarmaStock</span>
      <span class="rol">Panel de administración · Supervisor</span>
    </mat-toolbar>
    <router-outlet />
  `,
  styles: `
    .barra { background: var(--mat-sys-primary); color: var(--mat-sys-on-primary); gap: 8px; }
    .marca { font-weight: 600; }
    .rol { margin-left: auto; font: var(--mat-sys-body-medium); opacity: .85; }
  `,
})
export class App {}
