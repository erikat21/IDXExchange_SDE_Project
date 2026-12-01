# IDXExchange_SDE_Project
Software Development Engineer Intern Project

Real estate listings web application supporting multi-field filtering, sorting, pagination, URL query persistence, cross-page favorites, and property detail views with open house dates and map directions.

## Folder Structure

```text
IDXExchange_SDE_Project/
├── .github/
│   └── pull_request_template.md
├── backend/
│   ├── scripts/
│   └── server.js
└── frontend/
    └── src/
        ├── api/
        ├── components/
        ├── hooks/
        ├── pages/
        └── utils/

### `frontend/src/` Responsibilities
* **`api/`**: Backend request helpers and query parameter handling.
* **`components/`**: Reusable UI components (`PropertyCard.jsx` with `PropTypes`, `PropertyFilters.jsx`, `Pagination.jsx`, `PropertyImageGallery.jsx`, `PropertyMap.jsx`).
* **`pages/`**: Route-level views (`ListingsPage.jsx`, `PropertyDetailPage.jsx`).
* **`hooks/`**: Custom React hooks for shared UI and favorites state.
* **`utils/`**: Formatting and display helpers (`propertyFormatters.js`).

## Linting and Testing

Run from `frontend/`:

```bash
npm run lint
npm test -- --watchAll=false

## Git Workflow

* Branch feature, test, documentation, and cleanup work off `develop`.
* Use conventional commit messages (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`).
* Merge completed branches into `develop` and follow `.github/pull_request_template.md`.