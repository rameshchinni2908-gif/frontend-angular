import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { defer, of, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
    let http: HttpClient;
    let httpMock: HttpTestingController;
    let token = 'access-token-1';

    const authServiceStub = {
        accessToken: jasmine.createSpy('accessToken').and.callFake(() => token),
        refreshAccessToken: jasmine.createSpy('refreshAccessToken').and.callFake(() => {
            token = 'access-token-2';
            return of('access-token-2');
        }),
        clearSession: jasmine.createSpy('clearSession')
    };

    beforeEach(() => {
        token = 'access-token-1';
        authServiceStub.accessToken.calls.reset();
        authServiceStub.refreshAccessToken.calls.reset();
        authServiceStub.clearSession.calls.reset();
        authServiceStub.refreshAccessToken.and.callFake(() => {
            token = 'access-token-2';
            return of('access-token-2');
        });

        TestBed.configureTestingModule({
            providers: [
                { provide: AuthService, useValue: authServiceStub },
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting()
            ]
        });

        http = TestBed.inject(HttpClient);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('adds auth header and retries once after 401 using refreshed token', () => {
        let responseBody: unknown;

        http.get('/protected').subscribe((response) => {
            responseBody = response;
        });

        const firstReq = httpMock.expectOne((request) => request.url.endsWith('/protected'));
        expect(firstReq.request.headers.get('Authorization')).toBe('Bearer access-token-1');
        firstReq.flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });

        const retryReq = httpMock.expectOne((request) => request.url.endsWith('/protected'));
        expect(retryReq.request.headers.get('Authorization')).toBe('Bearer access-token-2');
        retryReq.flush({ ok: true });

        expect(authServiceStub.refreshAccessToken).toHaveBeenCalledTimes(1);
        expect(responseBody).toEqual({ ok: true });
    });

    it('clears session when refresh fails', () => {
        authServiceStub.refreshAccessToken.and.returnValue(defer(() => throwError(() => new Error('refresh failed'))));

        let failed = false;

        http.get('/protected').subscribe({
            next: () => {
                failed = false;
            },
            error: () => {
                failed = true;
            }
        });

        const firstReq = httpMock.expectOne((request) => request.url.endsWith('/protected'));
        firstReq.flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });

        expect(authServiceStub.clearSession).toHaveBeenCalledTimes(1);
        expect(failed).toBeTrue();
    });
});
