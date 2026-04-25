/**
 * Copyright (c) 2024 Discover Financial Services
 * DocumentDB edition: Team Outing Planner sample app server entry point.
 *
 * Mirrors dlms-sample-pg/code/src/server/server.ts exactly.
 * Only the import source changes: 'dlms-server-pg' → 'dlms-server-docdb'.
 */
import 'dotenv/config';
import { Server } from 'dlms-server-docdb';
import { createAppMgr } from './appMgr';

async function main() {
    const mgr = createAppMgr();
    await mgr.init();
    await Server.run(mgr);
}

main().catch(err => {
    console.error('Fatal error starting DLMS DocumentDB sample server:', err);
    process.exit(1);
});
