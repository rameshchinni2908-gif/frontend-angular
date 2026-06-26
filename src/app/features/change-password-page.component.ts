import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../core/auth.service';

@Component({
    selector: 'app-change-password-page',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatButtonModule,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule
    ],
    templateUrl: './change-password-page.component.html',
    styleUrl: './change-password-page.component.scss'
})
export class ChangePasswordPageComponent {
    private readonly destroyRef = inject(DestroyRef);

    currentPassword = '';
    newPassword = '';
    confirmPassword = '';
    readonly loading = signal(false);
    readonly errorMessage = signal<string | null>(null);
    readonly successMessage = signal<string | null>(null);

    constructor(
        private readonly authService: AuthService,
        private readonly router: Router
    ) { }

    onSubmit() {
        this.errorMessage.set(null);
        this.successMessage.set(null);

        if (this.newPassword !== this.confirmPassword) {
            this.errorMessage.set('New password and confirmation do not match.');
            return;
        }

        this.loading.set(true);

        this.authService
            .changePassword(this.currentPassword, this.newPassword)
            .pipe(
                switchMap((message) => {
                    this.successMessage.set(message);
                    return this.authService.logout();
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.loading.set(false);
                    this.router.navigateByUrl('/');
                },
                error: (error: any) => {
                    this.loading.set(false);
                    this.errorMessage.set(error.message || 'Unable to update password.');
                }
            });
    }

    onBack() {
        this.router.navigateByUrl('/dashboard');
    }
}
