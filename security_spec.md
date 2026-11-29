# CircuitCraft Firestore Security Specification (Phase 0)

## 1. Data Invariants & Master Source of Truth
1. **Owner-Only User Profile (`/users/{userId}`)**:
   - Only an authenticated, email-verified user whose `request.auth.uid == userId` may `get`, `create`, `update`, or `delete` their own `/users/{userId}` document.
   - Blanket collection listing (`allow list`) on `/users` is strictly denied (`false`).
   - `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
   - Zero PII (`email`, `phone`, `address`) is stored in Firestore documents.
2. **Master Gate on Saved Projects (`/users/{userId}/projects/{projectId}`)**:
   - A saved project cannot be read or written unless its parent `/users/{userId}` profile document exists (enforced via `exists()` on single-document operations) and `request.auth.uid == userId`.
   - `ownerId` and `id` must match path parameters `{userId}` and `{projectId}` and remain immutable after creation.
   - `allow list` strictly evaluates `resource.data.ownerId == request.auth.uid` without `get()`/`exists()` to prevent O(n) read amplification.
3. **Volumetric & Schema Bounds**:
   - Every string field enforces strict `.size()` bounds synchronized with `firebase-blueprint.json`.
   - Every list field enforces strict `.size() <= MAX` and validates element type for index 0 when non-empty.
   - Document IDs strictly match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Profile Read**: Unauthenticated client attempts `get /users/alice`.
2. **Cross-User Profile Hijack**: Authenticated `bob` attempts `get /users/alice`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /users/bob`.
4. **UID Spoofing on Create**: Authenticated `bob` attempts `create /users/bob` with `{ uid: "alice", ... }`.
5. **Shadow / Ghost Field Injection**: Authenticated `bob` sends `isAdmin: true` or `role: "admin"` inside `/users/bob` create or update payload.
6. **Immutable Timestamp Tampering**: Authenticated `bob` attempts to overwrite `createdAt` or send a forged client timestamp for `updatedAt != request.time`.
7. **Invalid Enum Injection**: Authenticated `bob` sets `preferredTheme: "neon-hack"` or `preferredLang: "invalid"`.
8. **Score Overflow / Type Poisoning**: Authenticated `bob` attempts `update /users/bob` with `bestArcadeScore: "999999999"` or `bestArcadeScore: -50` or `bestArcadeScore: 99999999`.
9. **ID Poisoning Attack**: Authenticated `bob` attempts `create /users/bob/projects/bad$id..with..1500chars`.
10. **Orphaned Project Creation**: Authenticated `bob` attempts `create /users/bob/projects/proj_1` when `/users/bob` parent document does not exist.
11. **Project Ownership Reassignment**: Authenticated `bob` attempts `update /users/bob/projects/proj_1` changing `ownerId` to `"alice"`.
12. **Array / Payload Exhaustion (Denial of Wallet)**: Authenticated `bob` submits a project with `codeSnippet` > 8000 chars or `components` list > 40 items or invalid element type (`components: ["not-a-map"]`).
