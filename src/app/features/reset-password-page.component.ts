import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
    selector: 'app-reset-password-page',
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
    templateUrl: './reset-password-page.component.html',
    styleUrl: './reset-password-page.component.scss'
})
export class ResetPasswordPageComponent {
    private readonly destroyRef = inject(DestroyRef);

    newPassword = '';
    confirmPassword = '';
    readonly loading = signal(false);
    readonly errorMessage = signal<string | null>(null);
    readonly successMessage = signal<string | null>(null);

    constructor(
        private readonly authService: AuthService,
        private readonly route: ActivatedRoute,
        private readonly router: Router
    ) { }

    onSubmit() {
        this.errorMessage.set(null);
        this.successMessage.set(null);

        const token = this.route.snapshot.queryParamMap.get('token');

        if (!token) {
            this.errorMessage.set('Reset token is missing.');
            return;
        }

        if (this.newPassword !== this.confirmPassword) {
            this.errorMessage.set('Passwords do not match.');
            return;
        }

        this.loading.set(true);

        this.authService
            .resetPassword(token, this.newPassword)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (message) => {
                    this.loading.set(false);
                    this.successMessage.set(message);
                    setTimeout(() => this.router.navigateByUrl('/'), 1000);
                },
                error: (error: any) => {
                    this.loading.set(false);
                    this.errorMessage.set(error.message || 'Unable to reset password.');
                }
            });
    }
}
