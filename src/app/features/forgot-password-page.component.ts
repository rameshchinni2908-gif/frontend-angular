import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
    selector: 'app-forgot-password-page',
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
    templateUrl: './forgot-password-page.component.html',
    styleUrl: './forgot-password-page.component.scss'
})
export class ForgotPasswordPageComponent {
    private readonly destroyRef = inject(DestroyRef);

    email = '';
    readonly loading = signal(false);
    readonly errorMessage = signal<string | null>(null);
    readonly successMessage = signal<string | null>(null);

    constructor(private readonly authService: AuthService) { }

    onSubmit() {
        this.errorMessage.set(null);
        this.successMessage.set(null);
        this.loading.set(true);

        this.authService
            .forgotPassword(this.email)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (message) => {
                    this.loading.set(false);
                    this.successMessage.set(message);
                },
                error: (error: any) => {
                    this.loading.set(false);
                    this.errorMessage.set(error.message || 'Unable to process request.');
                }
            });
    }
}
