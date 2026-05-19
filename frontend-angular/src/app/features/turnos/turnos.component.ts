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
import { AuthService } from '../../core/services/auth.service';
import { TurnosService } from '../../core/services/turnos.service';
import { BusesService } from '../../core/services/buses.service';
import { ConductoresService } from '../../core/services/conductores.service';
import { NotificationService } from '../../core/services/notification.service';
import { ContextService } from '../../core/services/context.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { EstadoBadgePipe } from '../../shared/pipes/estado-badge.pipe';
import { Turno, Bus, Conductor } from '../../core/models/negocio.models';

@Component({
  selector: 'app-turnos',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    MatCardModule, MatTableModule, MatButtonModule, MatIconModule,
    MatInputModule, MatFormFieldModule, MatSelectModule, MatDialogModule, MatTooltipModule,
    EstadoBadgePipe,
  ],
  templateUrl: './turnos.component.html',
  styleUrls: ['./turnos.component.scss'],
})
export class TurnosComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly svc = inject(TurnosService);
  private readonly busesSvc = inject(BusesService);
  private readonly conductoresSvc = inject(ConductoresService);
  private readonly notify = inject(NotificationService);
  private readonly ctx = inject(ContextService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly esConductor = computed(() =>
    this.auth.roleDisplayNames().some(r => r.toLowerCase().includes('conductor'))
  );
  readonly esSupervisor = computed(() =>
    this.auth.roleDisplayNames().some(r => r.toLowerCase().includes('supervisor'))
  );
  readonly esSoloLectura = computed(() => this.esSupervisor());

  turnos = signal<Turno[]>([]);
  buses = signal<Bus[]>([]);
  conductores = signal<Conductor[]>([]);
  editingId = signal<number | null>(null);
  showForm = signal(false);
  iniciando = signal(false);
  iniciarTarget = signal<Turno | null>(null);
  estadoConfirmadoBus = signal<string>('OPERATIVO');

  finalizando = signal(false);
  finalizarTarget = signal<Turno | null>(null);
  observacionesCierre = '';

  estadosBus = ['OPERATIVO', 'MANTENIMIENTO', 'FUERA_DE_SERVICIO'];
  columns = ['fechaInicioProgramada', 'fechaFinProgramada', 'estado', 'acciones'];

  form = this.fb.group({
    busId: [null as number | null, Validators.required],
    conductorId: [null as number | null, Validators.required],
    fechaInicioProgramada: ['', Validators.required],
    fechaFinProgramada: ['', Validators.required],
  });

  ngOnInit(): void {
    this.load();
    this.busesSvc.list().subscribe(d => this.buses.set(d));
    this.conductoresSvc.list().subscribe(d => this.conductores.set(d));
  }

  load(): void {
    this.svc.list().subscribe(d => {
      if (this.esConductor()) {
        const email = this.auth.payload()?.email;
        this.turnos.set(d.filter(t => t.conductor?.persona?.email === email || t.conductor?.email === email));
      } else {
        this.turnos.set(d);
      }
    });
  }

  openNew(): void { this.editingId.set(null); this.form.reset(); this.showForm.set(true); }

  openEdit(t: Turno): void {
    this.editingId.set(t.id!);
    this.form.patchValue({
      busId: t.bus?.id ?? t.busId ?? null,
      conductorId: t.conductor?.id ?? t.conductorId ?? null,
      fechaInicioProgramada: t.fechaInicioProgramada?.slice(0, 16) ?? '',
      fechaFinProgramada: t.fechaFinProgramada?.slice(0, 16) ?? '',
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) return;
    const toISO = (v: string) => v.length === 16 ? v + ':00' : v;
    const id = this.editingId();
    const v = this.form.value;
    const body = {
      conductorId: Number(v.conductorId),
      busId: Number(v.busId),
      fechaInicioProgramada: toISO(v.fechaInicioProgramada ?? ''),
      fechaFinProgramada: toISO(v.fechaFinProgramada ?? ''),
    };
    const op$ = id ? this.svc.update(id, body) : this.svc.create(body);
    op$.subscribe({ next: () => { this.notify.success(id ? 'Turno actualizado' : 'Turno creado'); this.showForm.set(false); this.load(); } });
  }

  abrirInicioTurno(t: Turno): void {
    this.iniciarTarget.set(t);
    this.estadoConfirmadoBus.set('OPERATIVO');
  }

  cancelarInicio(): void { this.iniciarTarget.set(null); }

  confirmarInicio(): void {
    const t = this.iniciarTarget();
    if (!t) return;
    this.iniciando.set(true);
    this.svc.iniciar(t.id!, { estadoConfirmadoBus: this.estadoConfirmadoBus() }).subscribe({
      next: () => {
        this.notify.success('Turno iniciado correctamente');
        this.iniciarTarget.set(null);
        this.iniciando.set(false);
        this.load();
      },
      error: () => this.iniciando.set(false),
    });
  }

  abrirFinalizacionTurno(t: Turno): void {
    this.finalizarTarget.set(t);
    this.observacionesCierre = '';
  }

  cancelarFinalizacion(): void { this.finalizarTarget.set(null); }

  confirmarFinalizacion(): void {
    const t = this.finalizarTarget();
    if (!t) return;
    this.finalizando.set(true);
    this.svc.finalizar(t.id!, { observacionesCierre: this.observacionesCierre || undefined }).subscribe({
      next: () => {
        this.notify.success('Turno finalizado correctamente');
        this.finalizarTarget.set(null);
        this.finalizando.set(false);
        this.load();
      },
      error: () => this.finalizando.set(false),
    });
  }

  delete(t: Turno): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Eliminar turno', message: `¿Eliminar este turno?`, danger: true },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.svc.delete(t.id!).subscribe(() => { this.notify.success('Turno eliminado'); this.load(); });
    });
  }

  cancel(): void { this.showForm.set(false); }
}
