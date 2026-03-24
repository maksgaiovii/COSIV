import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login-success',
  standalone: true,
  template: `<div class="min-h-screen flex items-center justify-center bg-indigo-50">
    <p class="text-indigo-400 text-sm animate-pulse">Signing you in…</p>
  </div>`
})
export class LoginSuccessComponent implements OnInit {
  private readonly route      = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly router     = inject(Router);

  ngOnInit() {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (token) {
      this.authService.saveToken(token);
      this.router.navigate(['/dashboard'], { replaceUrl: true });
    } else {
      this.router.navigate(['/login'], { replaceUrl: true });
    }
  }
}
