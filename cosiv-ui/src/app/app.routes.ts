import { Routes } from '@angular/router';
import { LayoutComponent } from './core/layout/layout.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'login/success',
    loadComponent: () =>
      import('./features/auth/login-success/login-success.component').then(m => m.LoginSuccessComponent)
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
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
      },
      {
        path: 'plans',
        loadComponent: () =>
          import('./features/plans/plans.component').then(m => m.PlansComponent)
      },
      {
        path: 'planner',
        loadComponent: () =>
          import('./features/smart-planner/smart-planner.component').then(m => m.SmartPlannerComponent)
      },
      {
        path: 'sports',
        loadComponent: () =>
          import('./features/sports/sports.component').then(m => m.SportsComponent)
      }
    ]
  }
];
