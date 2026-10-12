# Frontend application boundaries

This document fixes the ownership of routes before the API contract migration.

## Applications

| Application | Audience | Owned routes |
| --- | --- | --- |
| `UI/user` | Parking customers | `/`, `/login`, `/about`, `/user/*` |
| `UI/manager` | Parking employees | `/login`, `/about`, `/employee/*` |
| `UI/admin` | System administrators | `/admin/*` |

## Rules

- `UI/user` must not render employee or administrator workflows.
- `UI/manager` must not render customer wallet, membership, vehicle-registration, or customer-history workflows.
- `UI/admin` owns administration workflows only.
- All three applications may use the same Node.js API. Authorization remains a server responsibility.
- Shared visual components and API contracts may be extracted later; application-specific pages must not be copied between applications.

## Migration note

The source tree still contains unused copied files. Step 0 removes them from runtime imports and routes. Physical deletion is deferred until the response-contract migration proves that no shared dependency remains.
