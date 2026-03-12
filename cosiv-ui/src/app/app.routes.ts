import { Routes } from '@angular/router';
import { LayoutComponent } from './core/layout/layout.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/energy-dashboard/energy-dashboard.component').then(
            m => m.EnergyDashboardComponent
          )
      },
      {
        path: 'library',
        loadComponent: () =>
          import('./features/library/library.component').then(m => m.LibraryComponent)
      },
      {
        path: 'library/:id',
        loadComponent: () =>
          import('./features/library/components/book-details/book-details.component').then(
            m => m.BookDetailsComponent
          )
      },
      {
        path: 'focus',
        loadComponent: () =>
          import('./features/focus/focus.component').then(m => m.FocusComponent)
      }
    ]
  }
];
