import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Task } from '../core/models';
import { TaskActions } from '../state/tasks/tasks.actions';
import { DEFAULT_TASK_PAGINATION, DEFAULT_TASK_QUERY } from '../state/tasks/tasks.models';
import {
    selectErrorCode,
    selectErrorMessage,
    selectLoading,
    selectPagination,
    selectQuery,
    selectTasks
} from '../state/tasks/tasks.reducer';
import { selectSafeTotalPages } from '../state/tasks/tasks.selectors';

@Component({
    selector: 'app-dashboard-page',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatButtonModule,
        MatCardModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatInputModule,
        MatProgressSpinnerModule,
        MatSelectModule,
        MatTableModule,
        MatToolbarModule
    ],
    templateUrl: './dashboard-page.component.html',
    styleUrl: './dashboard-page.component.scss'
})
export class DashboardPageComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly authService = inject(AuthService);
    private readonly store = inject(Store);
    private readonly router = inject(Router);

    newTaskTitle = '';
    readonly displayedColumns = ['completed', 'title', 'status', 'actions'];

    readonly tasks = toSignal(this.store.select(selectTasks), { initialValue: [] });
    readonly loading = toSignal(this.store.select(selectLoading), { initialValue: false });
    readonly errorMessage = toSignal(this.store.select(selectErrorMessage), { initialValue: null });
    readonly errorCode = toSignal(this.store.select(selectErrorCode), { initialValue: null });
    readonly query = toSignal(this.store.select(selectQuery), { initialValue: DEFAULT_TASK_QUERY });
    readonly pagination = toSignal(this.store.select(selectPagination), { initialValue: DEFAULT_TASK_PAGINATION });
    readonly safeTotalPages = toSignal(this.store.select(selectSafeTotalPages), { initialValue: 1 });
    readonly fromDateInput = computed(() => this.toInputDate(this.query().from));
    readonly toDateInput = computed(() => this.toInputDate(this.query().to));

    ngOnInit(): void {
        this.store.dispatch(TaskActions.loadTasks({}));
    }

    private toInputDate(value: string): string {
        if (!value) {
            return '';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '';
        }

        const month = `${date.getUTCMonth() + 1}`.padStart(2, '0');
        const day = `${date.getUTCDate()}`.padStart(2, '0');
        return `${date.getUTCFullYear()}-${month}-${day}`;
    }

    onAddTask() {
        const title = this.newTaskTitle.trim();

        if (!title) {
            return;
        }

        this.store.dispatch(TaskActions.addTask({ title }));
        this.newTaskTitle = '';
    }

    onToggle(task: Task, checked: boolean) {
        this.store.dispatch(TaskActions.updateTask({
            id: task._id,
            updates: { completed: checked },
            previousTask: task
        }));
    }

    onDelete(task: Task) {
        this.store.dispatch(TaskActions.deleteTask({ task }));
    }

    onSearchChange(value: string) {
        this.store.dispatch(TaskActions.loadTasks({ overrides: { search: value, page: 1 } }));
    }

    onStatusChange(value: Task['status'] | '') {
        this.store.dispatch(TaskActions.loadTasks({ overrides: { status: value, page: 1 } }));
    }

    onSortByChange(value: 'createdAt' | 'updatedAt' | 'title' | 'status') {
        this.store.dispatch(TaskActions.loadTasks({ overrides: { sortBy: value } }));
    }

    onOrderChange(value: 'asc' | 'desc') {
        this.store.dispatch(TaskActions.loadTasks({ overrides: { order: value } }));
    }

    onLimitChange(limit: number) {
        this.store.dispatch(TaskActions.loadTasks({ overrides: { limit, page: 1 } }));
    }

    onFromChange(inputDate: string) {
        const iso = inputDate ? new Date(inputDate).toISOString() : '';
        this.store.dispatch(TaskActions.loadTasks({ overrides: { from: iso, page: 1 } }));
    }

    onToChange(inputDate: string) {
        const iso = inputDate ? new Date(`${inputDate}T23:59:59.999Z`).toISOString() : '';
        this.store.dispatch(TaskActions.loadTasks({ overrides: { to: iso, page: 1 } }));
    }

    onPrevPage() {
        this.store.dispatch(TaskActions.loadTasks({
            overrides: { page: Math.max(this.pagination().page - 1, 1) }
        }));
    }

    onNextPage() {
        this.store.dispatch(TaskActions.loadTasks({
            overrides: { page: this.pagination().page + 1 }
        }));
    }

    goToReports() {
        this.router.navigateByUrl('/reports');
    }

    goToChangePassword() {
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
