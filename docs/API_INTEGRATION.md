# Engine 2 <-> Engine 3 API Integration Documentation

**Project:** Vehicle Parking Permit Register (KLE Technological University)  
**Frontend Base Folder:** `vehicle-parking-frontend/`  
**Central Configuration:** [js/config.js](../js/config.js)  
**Fetch Service Layer:** [js/api.js](../js/api.js)

---

## 1. Configuration & Transport Rules

Open [js/config.js](../js/config.js):

```js
USE_MOCK_DATA: false,
API_BASE_URL: 'http://127.0.0.1:8080/vehicleparking',
```

- **Mock Mode (`USE_MOCK_DATA: true`):** Uses browser `sessionStorage` (`js/mock-data.js`) for standalone frontend demonstration.
- **Live Java Backend Mode (`USE_MOCK_DATA: false`):** Sends `fetch()` requests with `credentials: 'include'` (`HttpSession` `JSESSIONID` cookie) and `application/x-www-form-urlencoded` POST bodies matching `BaseServlet.java`.
- **CORS Origin (`CorsFilter.java`):** Backend permits `http://127.0.0.1:5500` with `Access-Control-Allow-Credentials: true` and `Content-Type` header. Always serve the frontend from `http://127.0.0.1:5500`.

### Standard Response Envelope (Java Servlets)

```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": { },
  "error": "Present when success is false"
}
```

---

## 2. Implemented Engine 3 Java Servlet Endpoints

| Module | Endpoint | Method | Request Params | Expected `data` Payload |
| :--- | :--- | :--- | :--- | :--- |
| Auth Login | `/login` | `POST` | `username`, `password` | `{ userId, username, fullName, email, role, active, createdAt }` |
| Session Check | `/login` | `GET` | — | `{ authenticated, user }` |
| Logout | `/logout` | `POST` | — | `null` |
| Applicants | `/applicants` | `GET` | Optional `id`, `keyword` | Applicant object or array `{ applicantId, fullName, email, phone, applicantType, identificationNumber, department, active }` |
| Applicant Actions | `/applicants` | `POST` | `action=register\|update\|deactivate`, `applicantId`, `fullName`, `email`, `phone`, `applicantType`, `identificationNumber`, `department` | Updated Applicant object |
| Vehicles List | `/vehicles` | `GET` | Optional `id`, `registrationNumber`, `applicantId`, `keyword` | Array of `{ vehicleId, applicantId, registrationNumber, vehicleType, brandModel, color, active }` |
| Vehicle Actions | `/vehicles` | `POST` | `action=register\|update\|deactivate`, `applicantId`/`vehicleId`, `registrationNumber`, `vehicleType`, `brandModel`, `color` | Vehicle object |
| Permits List | `/permits` | `GET` | Optional `id`, `permitNumber`, `applicantId`, `vehicleId`, `status`, `keyword` | Array of `{ permitId, permitNumber, applicantId, vehicleId, ruleId, startDate, endDate, status, decisionReason, createdAt }` |
| Apply Permit | `/permits/apply` | `POST` | `applicantId`, `vehicleId`, `startDate` (`yyyy-MM-dd`), `endDate` (`yyyy-MM-dd`) | Created Permit object |
| Approve / Reject | `/permits/decision` | `POST` | `permitId`, `action=approve\|reject`, `reason` | Updated Permit object |
| Revoke Permit | `/permits/revoke` | `POST` | `permitId`, `reason` | Revoked Permit object |
| Admin Lists | `/admin` | `GET` | `action=rules\|auditlogs\|users` | Array of Rules, AuditLogs, or Users |
| Admin Actions | `/admin` | `POST` | `action=toggleuser`, `userId`, `active` | Updated status |

---

## 3. Role, Vehicle Type & Status Mappings

| Frontend UI Value | Java Backend Value (`Engine 3`) |
| :--- | :--- |
| `Driver` | `APPLICANT` |
| `Parking Attendant` | `OPERATOR` |
| `Administrator` | `ADMIN` |
| `Two-wheeler` | `TWO_WHEELER` |
| `Car` | `FOUR_WHEELER` |
| `SUV` | `SUV` |
| `Electric Vehicle` | `ELECTRIC_VEHICLE` |
| `Pending` / `Confirmed` / `Cancelled` / `Expired` | `PENDING` / `APPROVED` / `REJECTED` or `REVOKED` / `EXPIRED` |

---

## 4. Pending Engine 3 Endpoints (Currently Mock-Supported in Engine 2)

To complete full live persistence for SRS Modules 7, 10, 11, and 12 when Engine 3 expands beyond `vehicleparking.zip`:

1. **Zones & Slots (`FR 05`–`FR 06`):** `GET/POST /zones`, `GET/POST /slots`, `PATCH /slots/{id}/status`
2. **Gate Sessions (`FR 10`–`FR 12`):** `GET /sessions`, `POST /sessions/entry`, `GET /sessions/{id}/exit-preview`, `POST /sessions/{id}/exit`
3. **Tariffs, Payments & Receipts (`FR 13`–`FR 16`):** `GET/PUT /tariffs`, `GET/POST /payments`, `GET /payments/receipt/{receiptNo}`
4. **Public Driver Registration & Password Recovery (`FR 01`, `6.1`):** `POST /register`, `POST /forgot-password`
5. **Reports (`FR 18`):** `GET /reports/occupancy|vehicle-activity|revenue|reservation|audit`
