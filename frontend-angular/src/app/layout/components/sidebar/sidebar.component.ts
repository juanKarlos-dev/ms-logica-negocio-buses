import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { ContextService } from '../../../core/services/context.service';
import { EmpresasService } from '../../../core/services/empresas.service';
import { ConductoresService } from '../../../core/services/conductores.service';
import { Empresa, Conductor } from '../../../core/models/negocio.models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, MatIconModule, MatTooltipModule, MatButtonModule, MatSelectModule, MatFormFieldModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent {
  readonly auth = inject(AuthService);
  readonly permissionService = inject(PermissionService);
  readonly ctx = inject(ContextService);
  private readonly empresasSvc = inject(EmpresasService);
  private readonly conductoresSvc = inject(ConductoresService);

  readonly esConductor = computed(() =>
    this.auth.roleDisplayNames().some(r => r.toLowerCase().includes('conductor'))
  );
  readonly esAdminEmpresa = computed(() =>
    this.auth.roleDisplayNames().some(r => r.toLowerCase().includes('administrador empresa'))
  );

  empresas = signal<Empresa[]>([]);
  conductores = signal<Conductor[]>([]);
  selectedEmpresaId = signal<number | null>(this.ctx.empresaId());
  selectedConductorId = signal<number | null>(this.ctx.conductorId());

  constructor() {
    this.empresasSvc.list().subscribe(e => {
      this.empresas.set(e);

      const payload = this.auth.payload();
      console.log('JWT payload completo:', payload);
      console.log('empresaId del JWT:', payload?.empresaId);
      console.log('empresaNombre del JWT:', payload?.empresaNombre);
      console.log('esAdminEmpresa (signal):', this.esAdminEmpresa());
      console.log('roleDisplayNames:', this.auth.roleDisplayNames());

      // Doble verificación: signal reactivo + claims crudos del JWT
      // (el signal puede estar vacío si la API de roles aún no respondió)
      const rolesJwt = [...(payload?.roles ?? []), payload?.role ?? ''];
      const esAdminPorJwt = rolesJwt.some(r => r.toLowerCase().includes('administrador empresa'));
      const esAdmin = this.esAdminEmpresa() || esAdminPorJwt;

      console.log('esAdmin (combinado):', esAdmin);

      if (esAdmin && this.ctx.empresaId() == null) {
        const empresaId = payload?.empresaId ? Number(payload.empresaId) : null;
        const empresaNombre = payload?.empresaNombre ?? null;

        console.log('Intentando setEmpresa con:', { empresaId, empresaNombre });

        if (empresaId && empresaNombre) {
          this.ctx.setEmpresa({ id: empresaId, nombre: empresaNombre });
          this.selectedEmpresaId.set(empresaId);
        } else {
          // Fallback: si hay una sola empresa en la lista, auto-seleccionarla
          const unica = e.length === 1 ? e[0] : null;
          if (unica?.id != null) {
            this.ctx.setEmpresa(unica);
            this.selectedEmpresaId.set(unica.id);
          }
        }
      }
    });

    effect(() => {
      const empresaId = this.ctx.empresaId();
      console.log('Empresa activa al cargar conductores:', empresaId);
      if (empresaId) {
        this.conductoresSvc.list().subscribe(c => {
          console.log('Conductores cargados:', c);
          this.conductores.set(c);
          if (this.esConductor() && this.ctx.conductorId() == null) {
            const email = this.auth.currentUserSnapshot()?.email;
            const miConductor = c.find(cond =>
              cond.persona?.email === email || cond.email === email
            );
            if (miConductor?.id != null) {
              this.onConductorChange(miConductor.id);
            }
          }
        });
      }
    });
  }

  onEmpresaChange(id: number | null): void {
    const empresa = this.empresas().find(e => e.id === id) ?? null;
    this.ctx.setEmpresa(empresa);
    this.selectedEmpresaId.set(id);
  }

  onConductorChange(id: number | null): void {
    const conductor = this.conductores().find(c => c.id === id) ?? null;
    this.ctx.setConductor(conductor);
    this.selectedConductorId.set(id);
  }

  readonly userLabel = computed(() => {
    const user = this.auth.currentUserSnapshot();
    return user ? user.username || user.name || '' : 'Usuario';
  });

  readonly userRoles = computed(() => this.auth.roleDisplayNames());

  readonly userRoleDisplay = computed(() => {
    const roles = this.userRoles();
    if (roles.length === 0) return 'Sin rol';
    if (roles.length <= 3) return roles.join(', ');
    const visible = roles.slice(0, 3).join(', ');
    return `${visible} +${roles.length - 3}`;
  });

  readonly userRoleTooltip = computed(() => {
    const roles = this.userRoles();
    return roles.length > 0 ? roles.join(', ') : 'Sin rol asignado';
  });

  readonly userInitials = computed(() => {
    const label = this.userLabel().trim();
    if (!label) return 'US';
    const parts = label.split(/\s+/).filter(Boolean);
    const a = parts[0]?.[0] || label[0] || '?';
    const b = parts.length > 1 ? parts[1]?.[0] || '' : label[1] || '';
    return `${a}${b}`.toUpperCase().slice(0, 3);
  });

  /** Visible mientras no se haya hidratado (evita menú vacío tras F5). */
  readonly showUsers = computed(() => {
    if (!this.permissionService.isHydrated()) return true;
    return (
      this.permissionService.hasModuleAccess('User') || this.permissionService.hasModuleAccess('UserRole')
    );
  });

  readonly showRoles = computed(() => {
    if (!this.permissionService.isHydrated()) return true;
    return this.permissionService.hasModuleAccess('Role');
  });

  readonly showPermissions = computed(() => {
    if (!this.permissionService.isHydrated()) return true;
    return (
      this.permissionService.hasModuleAccess('Permission') ||
      this.permissionService.hasModuleAccess('RolePermission')
    );
  });

  // --- Módulos de negocio: visibilidad basada en nombres de rol (case-insensitive) ---

  private hasAnyRole(...names: string[]): boolean {
    const lower = this.auth.roleDisplayNames().map((r) => r.trim().toLowerCase());
    return names.map((n) => n.toLowerCase()).some((n) => lower.includes(n));
  }

  readonly showEmpresas = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa')
  );
  readonly showBuses = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa')
  );
  readonly showConductores = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa')
  );
  readonly showParaderos = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'ciudadano')
  );
  readonly showRutas = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'ciudadano')
  );
  readonly showTurnos = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'supervisor', 'conductor')
  );
  readonly showProgramaciones = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'supervisor')
  );
  readonly showBoletos = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'supervisor', 'ciudadano')
  );
  readonly showIncidentes = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'supervisor', 'conductor')
  );
  readonly showCiudadanos = computed(() =>
    this.hasAnyRole('administrador sistema')
  );
  readonly showMetodosPago = computed(() =>
    this.hasAnyRole('administrador sistema', 'ciudadano')
  );
  readonly showReportes = computed(() =>
    this.hasAnyRole('administrador sistema', 'administrador empresa', 'supervisor')
  );

  logout(): void {
    this.auth.logout(true);
  }
}
