import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '../../core/services/auth.service';
import { ProgramacionesService } from '../../core/services/programaciones.service';
import { BusesService } from '../../core/services/buses.service';
import { RutasService } from '../../core/services/rutas.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { Programacion, Bus, Ruta } from '../../core/models/negocio.models';

@Component({
  selector: 'app-programaciones',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    MatCardModule, MatTableModule, MatButtonModule, MatIconModule,
    MatInputModule, MatFormFieldModule, MatSelectModule, MatDialogModule, MatTooltipModule, MatTabsModule,
  ],
  templateUrl: './programaciones.component.html',
  styleUrls: ['./programaciones.component.scss'],
})
export class ProgramacionesComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly svc = inject(ProgramacionesService);
  private readonly busesSvc = inject(BusesService);
  private readonly rutasSvc = inject(RutasService);
  private readonly notify = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly esSupervisor = computed(() =>
    this.auth.roleDisplayNames().some(r => r.toLowerCase().includes('supervisor'))
  );
  readonly esSoloLectura = computed(() => this.esSupervisor());

  programaciones = signal<Programacion[]>([]);
  visibles = signal<Programacion[]>([]);
  buses = signal<Bus[]>([]);
  rutas = signal<Ruta[]>([]);
  editingId = signal<number | null>(null);
  showForm = signal(false);

  tiposRecurrencia = [
    { value: 'NINGUNA',         label: 'Ninguna (una vez)' },
    { value: 'LUNES_A_VIERNES', label: 'Lunes a viernes' },
    { value: 'FINES_DE_SEMANA', label: 'Fines de semana' },
    { value: 'DIARIA',          label: 'Diaria' },
  ];
  columns = ['fechaHoraSalida', 'tipoRecurrencia', 'estado', 'acciones'];

  form = this.fb.group({
    fechaHoraSalida: ['', Validators.required],
    tipoRecurrencia: ['DIARIA', Validators.required],
    rutaId: [null as number | null, Validators.required],
    busId: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    this.load();
    this.busesSvc.list().subscribe(d => this.buses.set(d));
    this.rutasSvc.list().subscribe(d => this.rutas.set(d));
  }

  load(): void { this.svc.list().subscribe(d => this.programaciones.set(d)); }
  loadVisibles(): void { this.svc.getHorariosVisibles().subscribe(d => this.visibles.set(d)); }

  openNew(): void { this.editingId.set(null); this.form.reset(); this.showForm.set(true); }

  openEdit(p: Programacion): void {
    this.editingId.set(p.id!);
    this.form.patchValue({
      fechaHoraSalida: p.fechaHoraSalida?.slice(0, 16) ?? '',
      tipoRecurrencia: p.tipoRecurrencia ?? 'DIARIA',
      rutaId: p.ruta?.id ?? p.rutaId ?? null,
      busId: p.bus?.id ?? p.busId ?? null,
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) return;
    const toISO = (v: string) => v.length === 16 ? v + ':00' : v;
    const id = this.editingId();
    const v = this.form.value;
    const tipoRecurrencia = v.tipoRecurrencia ?? 'NINGUNA';
    const body = {
      rutaId:                  Number(v.rutaId),
      busId:                   Number(v.busId),
      fechaHoraSalida:         toISO(v.fechaHoraSalida ?? ''),
      tipoRecurrencia,
      recurrente:              tipoRecurrencia !== 'NINGUNA',
      margenToleranciaMinutos: 5,
    };
    const op$ = id ? this.svc.update(id, body) : this.svc.create(body);
    op$.subscribe({ next: () => { this.notify.success(id ? 'Programación actualizada' : 'Programación creada'); this.showForm.set(false); this.load(); } });
  }

  delete(p: Programacion): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Eliminar programación', message: '¿Eliminar esta programación?', danger: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.svc.delete(p.id!).subscribe(() => { this.notify.success('Programación eliminada'); this.load(); });
    });
  }

  cancel(): void { this.showForm.set(false); }
}
