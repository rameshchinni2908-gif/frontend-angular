import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
    selector: 'app-login-page',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterLink,
        MatButtonModule,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule
    ],
    templateUrl: './login-page.component.html',
    styleUrl: './login-page.component.scss'
})
export class LoginPageComponent {
    private readonly destroyRef = inject(DestroyRef);

    email = '';
    password = '';
    readonly loading = signal(false);
    readonly errorMessage = signal<string | null>(null);

    constructor(
        private readonly authService: AuthService,
        private readonly router: Router
    ) { }

    onLogin() {
        this.errorMessage.set(null);

        if (!this.email || !this.password) {
            this.errorMessage.set('Email and password are required.');
            return;
        }

        this.loading.set(true);
        this.authService
            .login(this.email, this.password)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.loading.set(false);
                    this.router.navigateByUrl('/dashboard');
                },
                error: (error: any) => {
                    this.loading.set(false);
                    this.errorMessage.set(error.message || 'Login failed.');
                }
            });
    }
}
