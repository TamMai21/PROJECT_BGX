# API response and DTO contract

This is the target contract for the incremental API migration. Existing endpoints keep their current behavior until their module is migrated.

## Success

```json
{
  "data": {}
}
```

Collections may include metadata:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 0
  }
}
```

## Failure

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Thông tin đăng nhập không chính xác"
  }
}
```

`details` is optional and must never contain stack traces, credentials, tokens, or database objects.

## Status codes

| Status | Meaning |
| --- | --- |
| 200 | Successful read or update |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or expired |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Business conflict |
| 500 | Unexpected server failure |

## DTO rules

- DTOs are allowlists: only explicitly selected fields are returned.
- Passwords, password hashes, wallet PIN/password, security codes, tokens, and ORM metadata are never returned.
- Authentication cookies are not represented in response DTOs.
- Role values are compact strings; permission lists are loaded server-side when authorization is evaluated.
- Dates use ISO 8601 strings.
- IDs are strings at the HTTP boundary when database drivers may return large integers.

## Compatibility policy

- The existing whitelist/non-secure endpoint set remains unchanged during this refactor.
- Endpoints migrate one domain at a time together with their frontend consumers.
- `EM`, `EC`, and `DT` remain only on endpoints that have not migrated yet.
