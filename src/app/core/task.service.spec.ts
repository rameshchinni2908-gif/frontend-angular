import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TaskService } from './task.service';

describe('TaskService', () => {
    let service: TaskService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                TaskService,
                provideHttpClient(),
                provideHttpClientTesting()
            ]
        });

        service = TestBed.inject(TaskService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('loads tasks and updates pagination metadata', () => {
        service.loadTasks().subscribe();

        const req = httpMock.expectOne((request) => request.url === 'http://localhost:5000/api/tasks');
        expect(req.request.method).toBe('GET');
        expect(req.request.params.get('page')).toBe('1');
        expect(req.request.params.get('limit')).toBe('10');
        expect(req.request.params.get('sortBy')).toBe('createdAt');
        expect(req.request.params.get('order')).toBe('desc');

        req.flush({
            data: [
                {
                    _id: 't1',
                    title: 'Task 1',
                    status: 'Pending',
                    completed: false
                }
            ],
            page: 1,
            limit: 10,
            total: 1,
            totalPages: 1
        });

        expect(service.tasks().length).toBe(1);
        expect(service.pagination().total).toBe(1);
        expect(service.errorMessage()).toBeNull();
    });

    it('rolls back optimistic add when create fails', () => {
        service.addTask('New Task').subscribe();

        expect(service.tasks().length).toBe(1);
        expect(service.tasks()[0].title).toBe('New Task');

        const req = httpMock.expectOne('http://localhost:5000/api/tasks');
        expect(req.request.method).toBe('POST');

        req.flush(
            { code: 'TASK_CREATE_FAILED', message: 'Failed to create task' },
            { status: 500, statusText: 'Server Error' }
        );

        expect(service.tasks().length).toBe(0);
        expect(service.errorCode()).toBe('TASK_CREATE_FAILED');
        expect(service.errorMessage()).toBe('Failed to create task');
    });
});
