import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { normalizeApiError } from './error.utils';
import { Task, TaskListResponse } from './models';
import { DEFAULT_TASK_QUERY, TaskPagination, TaskQuery } from '../state/tasks/tasks.models';

@Injectable({ providedIn: 'root' })
export class TaskService {
    private readonly http = inject(HttpClient);

    readonly tasks = signal<Task[]>([]);
    readonly loading = signal(false);
    readonly errorMessage = signal<string | null>(null);
    readonly errorCode = signal<string | null>(null);
    readonly query = signal<TaskQuery>(DEFAULT_TASK_QUERY);
    readonly pagination = signal({ page: 1, limit: 10, total: 0, totalPages: 0 });

    readonly stats = computed(() => {
        const list = this.tasks();

        return {
            total: list.length,
            completed: list.filter((task) => task.completed).length,
            pending: list.filter((task) => !task.completed).length
        };
    });

    private normalizeTask(task: Task): Task {
        if (typeof task.completed === 'boolean') {
            return {
                ...task,
                status: task.completed ? 'Completed' : task.status === 'Completed' ? 'Pending' : task.status
            };
        }

        return {
            ...task,
            completed: task.status === 'Completed'
        };
    }

    private setApiError(error: unknown) {
        const apiError = normalizeApiError(error);
        this.errorMessage.set(apiError.message);
        this.errorCode.set(apiError.code);
    }

    fetchTasks(query: TaskQuery): Observable<{ tasks: Task[]; pagination: TaskPagination }> {
        const params = Object.fromEntries(
            Object.entries(query).filter(([, value]) => value !== '' && value !== null && value !== undefined)
        );

        return this.http.get<TaskListResponse | Task[]>(`${API_BASE_URL}/tasks`, { params }).pipe(
            map((response) => {
                if (Array.isArray(response)) {
                    const normalized = response.map((task) => this.normalizeTask(task));

                    return {
                        tasks: normalized,
                        pagination: {
                            page: 1,
                            limit: normalized.length,
                            total: normalized.length,
                            totalPages: 1
                        }
                    };
                }

                return {
                    tasks: (response.data || []).map((task) => this.normalizeTask(task)),
                    pagination: {
                        page: response.page,
                        limit: response.limit,
                        total: response.total,
                        totalPages: response.totalPages
                    }
                };
            })
        );
    }

    createTaskRequest(title: string): Observable<Task> {
        return this.http.post<Task>(`${API_BASE_URL}/tasks`, { title }).pipe(
            map((task) => this.normalizeTask(task))
        );
    }

    updateTaskRequest(id: string, updates: Partial<Task>): Observable<Task> {
        return this.http.put<Task>(`${API_BASE_URL}/tasks/${id}`, updates).pipe(
            map((task) => this.normalizeTask(task))
        );
    }

    deleteTaskRequest(id: string): Observable<void> {
        return this.http.delete(`${API_BASE_URL}/tasks/${id}`).pipe(
            map(() => void 0)
        );
    }

    loadTasks(overrides: Partial<TaskQuery> = {}): Observable<Task[]> {
        const nextQuery = { ...this.query(), ...overrides };
        this.query.set(nextQuery);
        this.loading.set(true);
        this.errorMessage.set(null);
        this.errorCode.set(null);

        const params = Object.fromEntries(
            Object.entries(nextQuery).filter(([, value]) => value !== '' && value !== null && value !== undefined)
        );

        return this.http.get<TaskListResponse | Task[]>(`${API_BASE_URL}/tasks`, { params }).pipe(
            tap((response) => {
                if (Array.isArray(response)) {
                    const normalized = response.map((task) => this.normalizeTask(task));
                    this.tasks.set(normalized);
                    this.pagination.set({
                        page: 1,
                        limit: normalized.length,
                        total: normalized.length,
                        totalPages: 1
                    });
                    return;
                }

                this.tasks.set((response.data || []).map((task) => this.normalizeTask(task)));
                this.pagination.set({
                    page: response.page,
                    limit: response.limit,
                    total: response.total,
                    totalPages: response.totalPages
                });
            }),
            map(() => this.tasks()),
            catchError((error) => {
                this.setApiError(error);
                return of(this.tasks());
            }),
            tap(() => this.loading.set(false))
        );
    }

    addTask(title: string): Observable<void> {
        const tempId = `temp-${Date.now()}`;
        const optimisticTask: Task = {
            _id: tempId,
            title,
            completed: false,
            status: 'Pending'
        };

        this.errorMessage.set(null);
        this.errorCode.set(null);
        this.tasks.set([optimisticTask, ...this.tasks()]);
        this.pagination.update((prev) => ({ ...prev, total: prev.total + 1 }));

        return this.http.post<Task>(`${API_BASE_URL}/tasks`, { title }).pipe(
            tap((response) => {
                this.tasks.update((list) =>
                    list.map((task) => (task._id === tempId ? this.normalizeTask(response) : task))
                );
            }),
            map(() => void 0),
            catchError((error) => {
                this.tasks.update((list) => list.filter((task) => task._id !== tempId));
                this.pagination.update((prev) => ({ ...prev, total: Math.max(prev.total - 1, 0) }));
                this.setApiError(error);
                return of(void 0);
            })
        );
    }

    updateTask(id: string, updates: Partial<Task>): Observable<void> {
        const previousTasks = this.tasks();

        this.errorMessage.set(null);
        this.errorCode.set(null);

        this.tasks.update((list) => list.map((task) => {
            if (task._id !== id) {
                return task;
            }

            const merged = { ...task, ...updates } as Task;

            if (typeof updates.completed === 'boolean') {
                merged.status = updates.completed ? 'Completed' : 'Pending';
            }

            return this.normalizeTask(merged);
        }));

        return this.http.put<Task>(`${API_BASE_URL}/tasks/${id}`, updates).pipe(
            tap((response) => {
                this.tasks.update((list) => list.map((task) => (task._id === id ? this.normalizeTask(response) : task)));
            }),
            map(() => void 0),
            catchError((error) => {
                this.tasks.set(previousTasks);
                this.setApiError(error);
                return of(void 0);
            })
        );
    }

    deleteTask(id: string): Observable<void> {
        const previousTasks = this.tasks();
        const removedTask = previousTasks.find((task) => task._id === id);

        this.errorMessage.set(null);
        this.errorCode.set(null);

        this.tasks.set(previousTasks.filter((task) => task._id !== id));

        if (removedTask) {
            this.pagination.update((prev) => ({ ...prev, total: Math.max(prev.total - 1, 0) }));
        }

        return this.http.delete(`${API_BASE_URL}/tasks/${id}`).pipe(
            map(() => void 0),
            catchError((error) => {
                this.tasks.set(previousTasks);
                if (removedTask) {
                    this.pagination.update((prev) => ({ ...prev, total: prev.total + 1 }));
                }
                this.setApiError(error);
                return of(void 0);
            })
        );
    }
}
