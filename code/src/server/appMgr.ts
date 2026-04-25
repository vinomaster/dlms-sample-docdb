/**
 * Copyright (c) 2024 Discover Financial Services
 * DocumentDB edition: appMgr.ts
 *
 * Defines the Team Outing Planner document type and registers it with DocMgr.
 * Identical to dlms-sample-pg/code/src/server/appMgr.ts except:
 *   - imports from 'dlms-server-docdb' instead of 'dlms-server-pg'
 *   - DocMgrCreateArgs.docdbUri instead of pgUrl
 *
 * The state machine, ACL callbacks, roles, and user groups are unchanged.
 */
import {
    DocMgr,
    DocMgrCreateArgs,
    StateCallbackContext,
    StateCallbackReturn,
    UserContext,
} from 'dlms-server-docdb';
import { AppUserProfileService } from './userProfileService';

// ── Roles ──────────────────────────────────────────────────────────────────────

const ROLES = ['Employee', 'Manager', 'Admin'];
const ADMIN_ROLE = 'Admin';
const MANAGER_ROLE = 'Manager';

// ── ACL helpers ────────────────────────────────────────────────────────────────

async function allEmployees(ctx: StateCallbackContext): Promise<StateCallbackReturn> {
    return { groups: ['Employee', 'Manager', 'Admin'] };
}

async function managersOnly(ctx: StateCallbackContext): Promise<StateCallbackReturn> {
    return { groups: ['Manager', 'Admin'] };
}

async function ownerOnly(ctx: StateCallbackContext): Promise<StateCallbackReturn> {
    const callerId = ctx.caller.id;
    const ownerId = ctx.document?.owner?.id;
    if (callerId !== ownerId) {
        ctx.accessDeniedError();
    }
    return { groups: [] };
}

async function ownerOrManager(ctx: StateCallbackContext): Promise<StateCallbackReturn> {
    const callerId = ctx.caller.id;
    const ownerId = ctx.document?.owner?.id;
    if (callerId === ownerId) { return { groups: [] }; }
    return { groups: ['Manager', 'Admin'] };
}

// ── Document type: Team Outing ─────────────────────────────────────────────────

const teamOutingDocType = {
    includeOwner: true,
    includeStateHistory: true,
    includeDateCreated: true,
    includeDateUpdated: true,
    includeComments: true,
    createdState: 'draft',

    states: {
        /**
         * draft — owner is editing; managers can view
         */
        draft: {
            label: 'Draft',
            description: 'Outing proposal is being prepared by the organiser',
            entry:  allEmployees,
            read:   ownerOrManager,
            write:  ownerOnly,
            delete: ownerOnly,
            nextStates: {
                submitted: {
                    label: 'Submit for approval',
                    description: 'Send the proposal to the manager for review',
                    groups: ['Employee', 'Manager', 'Admin'],
                },
                cancelled: {
                    label: 'Cancel',
                    description: 'Withdraw the proposal',
                    groups: ['Employee', 'Manager', 'Admin'],
                },
            },
        },

        /**
         * submitted — pending manager approval
         */
        submitted: {
            label: 'Submitted',
            description: 'Awaiting manager approval',
            entry:  allEmployees,
            read:   allEmployees,
            write:  managersOnly,
            nextStates: {
                approved: {
                    label: 'Approve',
                    description: 'Approve the outing proposal',
                    groups: ['Manager', 'Admin'],
                },
                rejected: {
                    label: 'Reject',
                    description: 'Reject the outing proposal',
                    groups: ['Manager', 'Admin'],
                },
                draft: {
                    label: 'Return to draft',
                    description: 'Send back for revisions',
                    groups: ['Manager', 'Admin'],
                },
            },
        },

        /**
         * approved — outing is confirmed; all employees can view
         */
        approved: {
            label: 'Approved',
            description: 'Outing has been approved',
            entry:  allEmployees,
            read:   allEmployees,
            write:  managersOnly,
            nextStates: {
                completed: {
                    label: 'Mark complete',
                    description: 'Outing has taken place',
                    groups: ['Manager', 'Admin'],
                },
                cancelled: {
                    label: 'Cancel',
                    description: 'Cancel the approved outing',
                    groups: ['Manager', 'Admin'],
                },
            },
        },

        /**
         * rejected — proposal was declined
         */
        rejected: {
            label: 'Rejected',
            description: 'Proposal was not approved',
            entry:  allEmployees,
            read:   allEmployees,
            write:  managersOnly,
            nextStates: {
                draft: {
                    label: 'Return to draft',
                    description: 'Allow the organiser to revise and resubmit',
                    groups: ['Manager', 'Admin'],
                },
            },
        },

        /**
         * completed — outing happened; read-only
         */
        completed: {
            label: 'Completed',
            description: 'Outing has been completed',
            entry:  allEmployees,
            read:   allEmployees,
            write:  managersOnly,
            nextStates: {},
        },

        /**
         * cancelled — outing was cancelled; read-only
         */
        cancelled: {
            label: 'Cancelled',
            description: 'Outing was cancelled',
            entry:  allEmployees,
            read:   allEmployees,
            write:  managersOnly,
            nextStates: {},
        },
    },
};

// ── AppMgr factory ─────────────────────────────────────────────────────────────

export function createAppMgr(): DocMgr {
    const args: DocMgrCreateArgs = {
        appName: 'teamOuting',
        documents: {
            teamOutings: teamOutingDocType as any,
        },
        userGroups: [
            { id: 'Employee', deletable: false },
            { id: 'Manager',  deletable: false },
        ],
        adminGroups: ['Admin'],
        adminRole: ADMIN_ROLE,
        managerRole: MANAGER_ROLE,
        roles: ROLES,
        email: process.env.FROM_EMAIL ?? 'dlms@example.com',
        docdbUri: process.env.DOCDB_URI,
        userProfileService: new AppUserProfileService(),
    };

    const mgr = new DocMgr(args);
    DocMgr.setInstance(mgr);
    return mgr;
}
