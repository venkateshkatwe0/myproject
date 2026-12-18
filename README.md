# Vehicle Parking Permit Register — Engine 2 (Frontend)

**Institution:** KLE Technological University  
**Project:** Vehicle Parking Permit Register (Parking Management System)  
**Scope:** **Engine 2 — Interface & Access (Frontend Development ONLY)**

> **Strict Engine Separation:**  
> - **Engine 1:** MySQL Database  
> - **Engine 2:** Frontend UI & Fetch API Integration Layer *(this folder)*  
> - **Engine 3:** Java Backend *(framework-agnostic REST API)*  
> - **Engine 4:** Testing & QA

---

## Technology Stack

- **HTML5**
- **CSS3** (`css/style.css`, `css/dashboard.css`, `css/responsive.css`)
- **Vanilla JavaScript (ES6+)**
- **Bootstrap 5 & Bootstrap Icons** (CDN)
- **Fetch API** (`js/api.js` configured via `js/config.js`)

No React, Angular, Vue, Node.js, or build tools are used.

---

## Folder Structure

```text
vehicle-parking-frontend/
├── index.html                  # Module 1: Landing page (Step 3)
├── login.html                  # Module 3: Role-based login (Step 4)
├── register.html               # Module 2: Driver registration (Step 4)
├── driver/                     # Modules 4–9 (Steps 5–8)
├── attendant/                  # Module 10 (Step 9)
├── admin/                      # Modules 11–12 (Steps 10–11)
├── css/
│   ├── style.css
│   ├── dashboard.css
│   └── responsive.css
├── js/
│   ├── config.js               # Centralized API base URL & domain constants
│   ├── mock-data.js            # Browser-session mock data (SRS 18.1 & 20.1)
│   ├── validation.js           # Client-side validation & normalization (FR 01, FR 04, 7.1)
│   ├── api.js                  # Fetch API service layer + mock fallback
│   ├── main.js                 # Shared sidebar/topbar shell, toasts, modals, formatters
│   └── pages/                  # Page-specific interaction scripts
├── docs/                       # API integration notes for Engine 3 (Step 13)
├── assets/images/              # Brand logo & static visual assets
├── ENGINE2_LOG.md              # Daily Engine 2 development log
└── README.md
```

---

## Switching from Mock Data to Engine 3 Java API

1. Open `js/config.js`.
2. Update `API_BASE_URL` to the running Engine 3 Java backend URL (for example, `http://127.0.0.1:8080/vehicleparking`).
3. Change `USE_MOCK_DATA` from `true` to `false`.

In mock mode (`USE_MOCK_DATA: true`), data mutations live only in browser `sessionStorage` for demonstration purposes and are not saved to a permanent database.
