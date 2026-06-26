import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './models';

export const normalizeApiError = (error: unknown): ApiError => {
    if (error instanceof HttpErrorResponse) {
        const payload = error.error || {};

        return {
            code: payload.code || 'UNKNOWN_ERROR',
            message: payload.message || payload.msg || error.message || 'Something went wrong.',
            details: payload.details,
            requestId: payload.requestId || null
        };
    }

    return {
        code: 'UNKNOWN_ERROR',
        message: 'Something went wrong.'
    };
};
