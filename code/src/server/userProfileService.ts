/**
 * Copyright (c) 2024 Discover Financial Services
 * DocumentDB edition: sample app user profile service.
 *
 * Provides a simple in-memory user store for local development.
 * Replace with your LDAP / Okta / Cognito integration for production.
 */
import { UserContext } from 'dlms-server-docdb';
import { UserProfileService } from 'dlms-server-docdb';

interface SampleUser {
    id: string;
    name: string;
    email: string;
    department: string;
    title: string;
    employeeNumber: string;
    roles: string[];
    password: string; // plaintext only for this local-dev sample
}

const SAMPLE_USERS: SampleUser[] = [
    {
        id: 'alice', name: 'Alice Admin', email: 'alice@example.com',
        department: 'IT', title: 'IT Manager', employeeNumber: 'E001',
        roles: ['Admin', 'Manager', 'Employee'], password: 'alice123',
    },
    {
        id: 'bob', name: 'Bob Manager', email: 'bob@example.com',
        department: 'Engineering', title: 'Engineering Manager', employeeNumber: 'E002',
        roles: ['Manager', 'Employee'], password: 'bob123',
    },
    {
        id: 'carol', name: 'Carol Employee', email: 'carol@example.com',
        department: 'Engineering', title: 'Software Engineer', employeeNumber: 'E003',
        roles: ['Employee'], password: 'carol123',
    },
    {
        id: 'dave', name: 'Dave Employee', email: 'dave@example.com',
        department: 'Design', title: 'UX Designer', employeeNumber: 'E004',
        roles: ['Employee'], password: 'dave123',
    },
];

function toUserContext(u: SampleUser): UserContext {
    return {
        user: {
            id: u.id,
            name: u.name,
            email: u.email,
            department: u.department,
            title: u.title,
            employeeNumber: u.employeeNumber,
            roles: u.roles,
        },
    };
}

export class AppUserProfileService implements UserProfileService {
    async get(claimsOrUid: any): Promise<UserContext[]> {
        const uid = typeof claimsOrUid === 'string'
            ? claimsOrUid
            : (claimsOrUid?.email ?? claimsOrUid?.sub ?? String(claimsOrUid));

        const user = SAMPLE_USERS.find(
            u => u.id === uid || u.email === uid
        );
        if (!user) {
            throw new Error(`User '${uid}' not found`);
        }
        return [toUserContext(user)];
    }

    async verify(uid: string, pwd: string): Promise<UserContext> {
        const user = SAMPLE_USERS.find(
            u => (u.id === uid || u.email === uid) && u.password === pwd
        );
        if (!user) {
            throw new Error('Invalid username or password');
        }
        return toUserContext(user);
    }
}
