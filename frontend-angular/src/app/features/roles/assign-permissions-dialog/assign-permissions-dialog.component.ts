import { Component, computed, Inject, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatExpansionModule } from '@angular/material/expansion';
import { CommonModule } from '@angular/common';
import { firstValueFrom, forkJoin } from 'rxjs';
import { Permission } from '../../../core/models/api.models';
import { Role } from '../../../core/models/role.model';
import { PermissionsApiService } from '../../../core/services/permissions-api.service';
import { RolePermissionApiService } from '../../../core/services/role-permission-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionService } from '../../../core/services/permission.service';
import { TECHNICAL_MODELS, friendlyPermissionLabel, normalizeModuleKey } from '../../../core/utils/permission-presenter';

interface PermissionGroup {
  module: string;
  permissions: Permission[];
}

@Component({
  selector: 'app-assign-permissions-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    MatDividerModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatExpansionModule,
  ],
  templateUrl: './assign-permissions-dialog.component.html',
  styleUrl: './assign-permissions-dialog.component.scss',
})
export class AssignPermissionsDialogComponent implements OnInit {
  private readonly permissionsApi = inject(PermissionsApiService);
  private readonly rpApi = inject(RolePermissionApiService);
  private readonly notify = inject(NotificationService);
  private readonly permissionService = inject(PermissionService);

  mainGroups = signal<PermissionGroup[]>([]);
  advancedGroups = signal<PermissionGroup[]>([]);

  selectedIds = signal<Set<string>>(new Set());
  originalIds = new Set<string>();
  mapping = new Map<string, string>();

  loading = signal(false);
  saving = signal(false);
  hasChanges = signal(false);
  showTechnical = signal(false);

  readonly canManage = computed(() => {
    if (!this.permissionService.isHydrated()) return true;
    return (
      this.permissionService.canCall('POST', '/api/role-permission/role/{id}/permission/{id}') ||
      (this.permissionService.hasModuleAccess('Role') && this.permissionService.hasModuleAccess('Permission'))
    );
  });

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { role: Role },
    private dialogRef: MatDialogRef<AssignPermissionsDialogComponent, boolean>,
  ) {}

  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    try {
      const [all, assigned] = await firstValueFrom(
        forkJoin([this.permissionsApi.list(), this.rpApi.byRole(this.data.role.id!)]),
      );

      const mainMap = new Map<string, Permission[]>();
      const advMap = new Map<string, Permission[]>();

      all.forEach((p) => {
        const raw = (p.model || 'General').trim();
        const label = normalizeModuleKey(raw);
        const bucket = TECHNICAL_MODELS.has(raw) ? advMap : mainMap;
        if (!bucket.has(label)) bucket.set(label, []);
        bucket.get(label)!.push(p);
      });

      this.mainGroups.set(this.mapToSortedGroups(mainMap));
      this.advancedGroups.set(this.mapToSortedGroups(advMap));

      const ids = new Set<string>();
      assigned.forEach((a) => {
        if (a.permissionId) {
          ids.add(a.permissionId);
          if (a.rolePermissionId) this.mapping.set(a.permissionId, a.rolePermissionId);
        }
      });
      this.selectedIds.set(ids);
      this.originalIds = new Set(ids);
    } catch {
      this.notify.error('Error al cargar permisos');
    } finally {
      this.loading.set(false);
    }
  }

  private mapToSortedGroups(m: Map<string, Permission[]>): PermissionGroup[] {
    return [...m.entries()]
      .map(([module, permissions]) => ({
        module,
        permissions: this.sortPermissions(permissions),
      }))
      .sort((a, b) => a.module.localeCompare(b.module));
  }

  private sortPermissions(perms: Permission[]): Permission[] {
    const order = { GET: 1, POST: 2, PUT: 3, PATCH: 4, DELETE: 5 } as const;
    return [...perms].sort((a, b) => {
      const ao = order[(a.method || '').toUpperCase() as keyof typeof order] ?? 99;
      const bo = order[(b.method || '').toUpperCase() as keyof typeof order] ?? 99;
      if (ao !== bo) return ao - bo;
      return (a.url || '').localeCompare(b.url || '');
    });
  }

  labelFor(perm: Permission, moduleLabel: string): string {
    return friendlyPermissionLabel(perm, moduleLabel);
  }

  isSelected(id: string): boolean {
    return this.selectedIds().has(id);
  }

  togglePermission(id: string): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.selectedIds.set(next);
    this.checkChanges();
  }

  toggleGroup(group: PermissionGroup): void {
    const next = new Set(this.selectedIds());
    const allInGroup = group.permissions.every((p) => p.id && next.has(p.id));
    group.permissions.forEach((p) => {
      if (!p.id) return;
      if (allInGroup) next.delete(p.id);
      else next.add(p.id);
    });
    this.selectedIds.set(next);
    this.checkChanges();
  }

  isGroupAllSelected(group: PermissionGroup): boolean {
    return group.permissions.every((p) => p.id && this.isSelected(p.id));
  }

  private checkChanges(): void {
    const current = this.selectedIds();
    const added = [...current].some((id) => !this.originalIds.has(id));
    const removed = [...this.originalIds].some((id) => !current.has(id));
    this.hasChanges.set(added || removed);
  }

  async save(): Promise<void> {
    this.saving.set(true);
    const current = this.selectedIds();
    const roleId = this.data.role.id!;
    const toAdd = [...current].filter((id) => !this.originalIds.has(id));
    const toRemove = [...this.originalIds].filter((id) => !current.has(id));

    const adds = toAdd.map((id) => this.rpApi.assign(roleId, id));
    const removes = toRemove
      .map((id) => this.mapping.get(id))
      .filter((rpId): rpId is string => !!rpId)
      .map((rpId) => this.rpApi.remove(rpId));
    const requests = [...adds, ...removes];

    if (requests.length === 0) {
      this.dialogRef.close();
      this.saving.set(false);
      return;
    }

    try {
      await firstValueFrom(forkJoin(requests));
      this.notify.success('Permisos actualizados correctamente');
      this.dialogRef.close(true);
    } catch {
      this.notify.error('Error al guardar cambios');
    } finally {
      this.saving.set(false);
    }
  }

  getIcon(mod: string): string {
    const icons: Record<string, string> = {
      Usuarios: 'person',
      Roles: 'shield',
      Permisos: 'key',
      Buses: 'directions_bus',
      Rutas: 'map',
      Programaciones: 'schedule',
      Reportes: 'assessment',
      Incidentes: 'report_problem',
      'Mensajes masivos': 'email',
      'Mensajería Masiva': 'email',
    };
    return icons[mod] || 'folder';
  }
}
