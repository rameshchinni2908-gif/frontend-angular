import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { TaskService } from '../core/task.service';

@Component({
    selector: 'app-reports-page',
    standalone: true,
    imports: [
        CommonModule,
        MatButtonModule,
        MatCardModule,
        MatProgressBarModule,
        MatProgressSpinnerModule,
        MatToolbarModule
    ],
    templateUrl: './reports-page.component.html',
    styleUrl: './reports-page.component.scss'
})
export class ReportsPageComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly authService = inject(AuthService);
    private readonly taskService = inject(TaskService);
    private readonly router = inject(Router);

    readonly tasks = this.taskService.tasks;
    readonly loading = this.taskService.loading;

    readonly tasksByTitle = computed(() => {
        return this.tasks().reduce((acc, task) => {
            const first = task.title?.charAt(0).toUpperCase() || '?';
            acc[first] = (acc[first] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    });

    readonly completionPercentage = computed(() => {
        const list = this.tasks();

        if (list.length === 0) {
            return 0;
        }

        return Math.round((list.filter((task) => task.completed).length / list.length) * 100);
    });

    ngOnInit(): void {
        this.taskService.loadTasks().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }

    goToDashboard() {
        this.router.navigateByUrl('/dashboard');
    }

    onChangePassword() {
        this.router.navigateByUrl('/change-password');
    }

    onLogout() {
        this.authService
            .logout()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.router.navigateByUrl('/');
            });
    }
}
