export interface ApiError {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
    requestId?: string | null;
}

export interface User {
    id: string;
    name: string;
    email: string;
}

export interface AuthLoginResponse {
    token: string;
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
    user: User;
}

export interface AuthRefreshResponse {
    accessToken: string;
    refreshToken?: string;
    expiresIn: string;
}

export interface Task {
    _id: string;
    title: string;
    description?: string;
    status: 'Pending' | 'In Progress' | 'Completed';
    completed: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface TaskListResponse {
    data: Task[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}
