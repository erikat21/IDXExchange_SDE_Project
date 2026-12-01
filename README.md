# IDXExchange Property Search & Listings Platform

A full-stack real estate search and listing detail application built with React, Node.js/Express, and MySQL. The platform queries RETS real estate property and open house data (`rets_property` and `rets_openhouse`) to provide multi-criteria property filtering, server-side sorting and pagination, saved favorites, and detailed property views with scheduled open house timelines.

![Property Listings Page](./docs/screenshot-listings.png)

---

## Tech Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Frontend** | React (`react-scripts`), React Router DOM | Component-based SPA (`api/`, `components/`, `pages/`, `hooks/`, `utils/`) |
| **Frontend Quality** | PropTypes, ESLint | Runtime prop validation and static code linting (`npm run lint`) |
| **Frontend Testing** | Jest, React Testing Library | Component and API client unit tests with coverage reporting |
| **Backend** | Node.js, Express, CORS, `dotenv` | RESTful API with input validation, SQL sort whitelisting, and parameterized queries |
| **Backend Testing** | Jest, Supertest | Automated endpoint and error-handling test suite with mocked MySQL pool |
| **Database** | MySQL 8 (`mysql2`) | Relational storage for RETS property listings and open house events |

---

## Project Structure

```text
IDXExchange_SDE_Project/
├── .github/
│   └── pull_request_template.md
├── backend/
│   ├── db.js                     # MySQL connection pool configuration
│   ├── server.js                 # Express API routes, validation, and query builder
│   ├── tests/
│   │   └── properties.test.js    # Jest + Supertest API test suite
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/                  # API client wrapper and tests
│   │   ├── components/           # PropertyCard, PropertyFilters, Pagination, Galleries, Map
│   │   ├── hooks/                # Custom hooks (useFavorites)
│   │   ├── pages/                # ListingsPage, PropertyDetailPage
│   │   ├── utils/                # Address & bathroom formatting helpers
│   │   └── App.js                # Client-side route definitions
│   └── package.json
└── README.md
```

---

## Local Setup (From a Fresh Machine)

### 1. Clone the Repository
```bash
git clone [https://github.com/erikat21/IDXExchange_SDE_Project.git](https://github.com/erikat21/IDXExchange_SDE_Project.git)
cd IDXExchange_SDE_Project
```

### 2. Set Up MySQL 8 & Import the Dataset
1. Start a local MySQL 8 instance (or Docker container, e.g., `idx-mysql-local`).
2. Create the application database (for example, `idx_exchange`).
3. Import the RETS SQL dumps (`rets_property` and `rets_openhouse`) into that database:
```bash
mysql -u root -p idx_exchange < path/to/rets_property.sql
mysql -u root -p idx_exchange < path/to/rets_openhouse.sql
```

### 3. Configure & Start the Backend API
```bash
cd backend
npm install
```
Create a `backend/.env` file (excluded from Git via `.gitignore`):
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=idx_exchange
```
Start the Express server:
```bash
npm start
```
The API will run at `http://localhost:5000`. Verify connectivity at `http://localhost:5000/api/health`.

### 4. Configure & Start the Frontend
Open a second terminal from the repository root:
```bash
cd frontend
npm install
```
*(Optional)* Create `frontend/.env` if your backend runs on a custom host or port:
```env
REACT_APP_API_URL=http://localhost:5000
```
Start the React development server:
```bash
npm start
```
Open `http://localhost:3000` in your browser.

---

## Running Tests & Linter

### Backend Unit & Integration Tests
```bash
cd backend
npm test -- --coverage
```

### Frontend Component Tests & Linter
```bash
cd frontend
npm test -- --watchAll=false --coverage
npm run lint
```

---

## API Reference

### `GET /api/health`
Checks server availability and verifies MySQL database connectivity (`SELECT 1`).

* **Example Request:**
  ```http
  GET http://localhost:5000/api/health
  ```
* **Example Response (`200 OK`):**
  ```json
  {
    "status": "ok",
    "database": "connected"
  }
  ```
* **Error Response (`500 Internal Server Error`):**
  ```json
  {
    "status": "error",
    "database": "disconnected"
  }
  ```

---

### `GET /api/properties`
Returns paginated property listings filtered and sorted by query parameters.

* **Query Parameters:**

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `limit` | integer | `20` | Results per page (must be `1`–`100`) |
| `offset` | integer | `0` | Number of records to skip (`>= 0`) |
| `city` | string | — | Exact match on `L_City` (validated against database listings) |
| `zipcode` / `zip` | string | — | 5-digit ZIP code matched via prefix `LIKE` (`92612%`) |
| `minPrice` | number | — | Minimum `L_SystemPrice` (`>= 0`, cannot exceed `maxPrice`) |
| `maxPrice` | number | — | Maximum `L_SystemPrice` (`>= 0`) |
| `beds` | integer | — | Exact bedroom count (`L_Keyword2`, `>= 0`) |
| `baths` | number | — | Exact bathroom count (`LM_Dec_3`, `>= 0`) |
| `ids` | string | — | Comma-separated list of positive integer `id` or `L_ListingID` values |
| `sortBy` | string | `date` | Whitelisted sort key: `price`, `beds`, `sqft`, or `date` |
| `sortOrder` | string | `ASC` | Sort direction: `ASC` or `DESC` |

* **Example Request:**
  ```http
  GET http://localhost:5000/api/properties?city=Irvine&minPrice=500000&maxPrice=1500000&beds=3&sortBy=price&sortOrder=ASC&limit=20&offset=0
  ```
* **Example Response (`200 OK`):**
  ```json
  {
    "total": 1,
    "limit": 20,
    "offset": 0,
    "results": [
      {
        "id": 101,
        "L_ListingID": 55501,
        "L_Address": "123 University Dr",
        "L_City": "Irvine",
        "L_State": "CA",
        "L_Zip": "92612",
        "L_SystemPrice": 925000,
        "L_Keyword2": 3,
        "LM_Dec_3": 2,
        "BathroomsHalf": 1,
        "LM_Int2_3": 1850,
        "L_Photos": "[\"[https://example.com/photo1.jpg](https://example.com/photo1.jpg)\"]"
      }
    ]
  }
  ```
* **Validation Error (`400 Bad Request`):**
  ```json
  {
    "error": "minPrice cannot exceed maxPrice."
  }
  ```

---

### `GET /api/properties/:id`
Fetches a single property record matching either internal primary key `id` or MLS `L_ListingID`.

* **Example Request:**
  ```http
  GET http://localhost:5000/api/properties/101
  ```
* **Example Response (`200 OK`):** Returns the matching property JSON object (`400` if `:id` is non-numeric, `404` if no matching property exists).

---

### `GET /api/properties/:id/openhouses`
Returns all scheduled open house events for a property, sorted chronologically by `OpenHouseDate ASC, OH_StartTime ASC`.

* **Example Request:**
  ```http
  GET http://localhost:5000/api/properties/101/openhouses
  ```
* **Example Response (`200 OK`):**
  ```json
  [
    {
      "id": 12,
      "L_ListingID": 55501,
      "OpenHouseDate": "2026-12-06",
      "OH_StartTime": "13:00:00",
      "OH_EndTime": "16:00:00"
    }
  ]
  ```

---

## Database Schema Summary

### `rets_property`
Stores core real estate listing details imported from RETS data feeds.

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INT` (PK) | Auto-increment internal record identifier |
| `L_ListingID` | `BIGINT` / `VARCHAR` | Unique MLS listing identifier (foreign key target for open houses) |
| `L_Address` | `VARCHAR` | Street address |
| `L_City` | `VARCHAR` | City name |
| `L_State` | `VARCHAR` | Two-letter state code |
| `L_Zip` | `VARCHAR` | 5-digit or 9-digit (`ZIP+4`) postal code |
| `L_SystemPrice` | `DECIMAL` / `INT` | Listing price in USD |
| `L_Keyword2` | `INT` | Number of bedrooms |
| `LM_Dec_3` | `DECIMAL` | Full/total bathrooms |
| `BathroomsHalf` | `INT` | Half bathrooms |
| `LM_Int2_3` | `INT` | Interior living area in square feet |
| `L_Photos` | `TEXT` / `JSON` | Serialized array or delimiter-separated list of listing image URLs |

### `rets_openhouse`
Stores scheduled open house sessions linked to property listings.

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INT` (PK) | Auto-increment open house record ID |
| `L_ListingID` | `BIGINT` / `VARCHAR` (FK) | References `rets_property.L_ListingID` |
| `OpenHouseDate` | `DATE` | Scheduled date of the open house |
| `OH_StartTime` | `TIME` | Scheduled start time |
| `OH_EndTime` | `TIME` | Scheduled end time |

---

## Known Issues & Future Improvements

* **React Router v7 Future Flag Warnings:** Running Jest tests logs deprecation notices for `v7_startTransition` and `v7_relativeSplatPath`; enabling these future flags on the router instance will eliminate test console noise.
* **Expanded Page-Level Test Coverage:** Core components (`PropertyCard`, `PropertyFilters`, `Pagination`) and backend routes exceed 85%–99% coverage; adding integration tests for `ListingsPage`, `PropertyDetailPage`, and `PropertyImageGallery` will raise overall repository coverage above 70%.
* **Interactive Map & Geospatial Search:** `PropertyMap.jsx` currently displays location context; integrating Leaflet or Mapbox pins with bounding-box filtering would enable map-driven discovery.
* **Database Indexing & Caching:** Adding composite indexes on `(L_City, L_SystemPrice)` and `L_Zip` in MySQL will further reduce query latency on large RETS imports.