# Gateway Docs — API Documentation

Base URL: `{API_BASE_PATH}` (default `http://localhost:4000/api/v1`)

All authenticated endpoints require an `Authorization: Bearer <accessToken>` header.
All responses use the envelope:

```json
{ "success": true, "data": { }, "pagination": { } }
```

Errors:

```json
{ "success": false, "message": "Human readable error", "details": { } }
```

---

## Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/login` | Login with email + password. Returns access & refresh tokens. | Public |
| POST | `/auth/refresh` | Exchange a refresh token for a new access token. | Public |
| POST | `/auth/logout` | Revoke a refresh token. | Public |
| GET | `/auth/me` | Get the current authenticated user's profile. | Authenticated |
| POST | `/auth/change-password` | Change your own password. | Authenticated |

**Login request body:**
```json
{ "email": "admin@gatewaygroup.edu.in", "password": "ChangeMe@123" }
```

---

## Documents

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/documents` | Search/list documents with filters (`q`, `categoryId`, `departmentId`, `status`, `tag`, `page`, `limit`, `sortBy`, `sortOrder`). | Authenticated |
| GET | `/documents/:id` | Get a document by ID or public slug. Increments view count. | Public (optional auth for confidential docs) |
| POST | `/documents` | Create a document. Multipart form: `file` + metadata fields. | Faculty, Dept Admin, Super Admin |
| PATCH | `/documents/:id` | Update document metadata. | Faculty, Dept Admin, Super Admin |
| POST | `/documents/:id/publish` | Publish a document (triggers notifications). | Dept Admin, Super Admin |
| POST | `/documents/:id/archive` | Archive a document. | Dept Admin, Super Admin |
| POST | `/documents/:id/restore` | Restore an archived document to draft. | Dept Admin, Super Admin |
| DELETE | `/documents/:id` | Permanently delete a document and its versions. | Super Admin |
| POST | `/documents/:id/versions` | Upload a new version. Multipart form: `file`, `changeNotes`. | Faculty, Dept Admin, Super Admin |
| GET | `/documents/:id/versions` | List all versions of a document. | Authenticated |
| POST | `/documents/:id/versions/:versionId/rollback` | Set a prior version as current. | Dept Admin, Super Admin |
| POST | `/documents/:id/download` | Track a download and return the current file URL. | Authenticated |

**Create document (multipart/form-data) fields:**
`file` (required), `title`, `description`, `keywords`, `categoryId`, `departmentId`, `tags[]`, `isConfidential`, `allowedRoles[]`

On upload, the server automatically extracts the PDF's text layer (if present) into a searchable
`searchVector` field used by `GET /documents?q=`. If no usable text is found (typically a scanned or
image-only PDF), the document is flagged `needsOcr: true` — visible via `GET /dashboard/stats` and on
the document detail page — as a hook for wiring in an OCR pipeline later without any API changes.

---

## Users

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/users` | List users with filters (`role`, `departmentId`, `search`, `page`, `limit`). | Dept Admin, Super Admin |
| POST | `/users` | Create a new user. | Super Admin |
| PATCH | `/users/:id` | Update role, department, active status. | Super Admin |
| DELETE | `/users/:id` | Deactivate (soft-delete) a user. | Super Admin |

---

## Departments & Categories

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/departments` | List all departments. | Authenticated |
| POST | `/departments` | Create a department. | Super Admin |
| PATCH | `/departments/:id` | Update a department. | Super Admin |
| DELETE | `/departments/:id` | Delete a department. | Super Admin |
| GET | `/categories` | List all categories (with children). | Authenticated |
| POST | `/categories` | Create a category (supports `parentId` for hierarchy). | Dept Admin, Super Admin |
| PATCH | `/categories/:id` | Update a category. | Dept Admin, Super Admin |
| DELETE | `/categories/:id` | Delete a category. | Super Admin |

---

## Notifications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | List the current user's notifications (last 50) + unread count. |
| POST | `/notifications/:id/read` | Mark one notification as read. |
| POST | `/notifications/read-all` | Mark all notifications as read. |

---

## Dashboard & Audit

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/dashboard/stats` | Aggregate counts, charts data, recent activity, respecting the caller's document visibility. | Authenticated |
| GET | `/audit-logs` | Paginated audit trail (`action`, `userId`, `entityType`, `page`, `limit`). | Dept Admin, Super Admin |

---

## Roles & Permissions Summary

| Role | Documents | Publish/Archive | Users | Departments | Audit Logs |
|---|---|---|---|---|---|
| SUPER_ADMIN | Full access, all departments | Yes | Full CRUD | Full CRUD | Yes |
| DEPARTMENT_ADMIN | Create/edit within own department | Yes | View only | View only | Yes |
| FACULTY | Create/edit own uploads | No | — | — | — |
| STUDENT | View published documents per `allowedRoles` | No | — | — | — |

---

## Health check

`GET /health` → `{ "success": true, "message": "Gateway Docs API is healthy" }`
