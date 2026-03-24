import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="flex min-h-screen bg-gray-100">

      <!-- Sidebar -->
      <aside class="w-60 bg-white shadow-md flex flex-col fixed inset-y-0 left-0">
        <div class="px-6 py-5 border-b border-gray-100">
          <span class="text-lg font-bold text-indigo-600">COSIV</span>
          <span class="text-xs text-gray-400 block">MentalBalancer 2.0</span>
        </div>
        <nav class="flex-1 px-3 py-4 space-y-1">
          @for (item of navItems; track item.path) {
            <a [routerLink]="item.path"
               routerLinkActive="bg-indigo-50 text-indigo-700 font-semibold"
               [routerLinkActiveOptions]="{ exact: false }"
               class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
              <span>{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>
        <div class="px-3 py-4 border-t border-gray-100">
          <button
            data-testid="logout-btn"
            (click)="authService.logout()"
            class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <!-- Main content -->
      <main class="flex-1 ml-60">
        <router-outlet />
      </main>

    </div>
  `
})
export class LayoutComponent {
  readonly authService = inject(AuthService);

  readonly navItems: NavItem[] = [
    { label: 'Dashboard',      icon: '⚡', path: '/dashboard' },
    { label: 'Library',        icon: '📚', path: '/library' },
    { label: 'Plans',          icon: '📝', path: '/plans' },
    { label: 'Focus',          icon: '🎯', path: '/focus' },
    { label: 'Sports',         icon: '⚽', path: '/sports' },
    { label: 'Smart Planner',  icon: '✨', path: '/planner' }
  ];
}
