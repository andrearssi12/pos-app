# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# Modern POS — Web-Based Point of Sale System

| Metadata | Detail |
|---|---|
| Product name | Modern POS |
| Document type | Product Requirements Document |
| Version | 1.1 |
| Status | Initial specification |
| Platform | Responsive web application |
| Primary framework | Next.js App Router |
| Language | TypeScript |
| UI system | shadcn/ui + Tailwind CSS |
| Animation | Motion |
| Database | PostgreSQL |
| ORM | Prisma |

---

## 1. Product Overview

### 1.1 Description

Modern POS is a responsive, web-based Point of Sale application for retail stores, minimarkets, and small-to-medium businesses. It supports product sales, barcode scanning through a smartphone or laptop camera, USB barcode scanners, inventory management, transaction records, receipts, and sales reporting.

The application must provide a fast and clear cashier workflow on mobile devices while retaining a complete management experience on desktop.

### 1.2 Problem Statement

- Manual transaction recording is slow and error-prone.
- Finding products manually becomes inefficient as the catalog grows.
- Sales and stock records are often disconnected.
- Business owners need accessible sales and inventory reports.
- Dedicated barcode scanner hardware may not be available.
- Desktop-first cashier interfaces are often awkward to use on phones.

### 1.3 Product Goals

1. Make checkout fast and straightforward.
2. Allow barcode scanning using mobile and laptop cameras.
3. Support USB barcode scanners and manual barcode entry.
4. Keep inventory synchronized with completed sales.
5. Provide useful sales and product reporting.
6. Generate printable and digital receipts.
7. Maintain a clean, testable, and extensible codebase.

### 1.4 Target Users

| Role | Main responsibilities |
|---|---|
| Owner | View business performance and manage store settings |
| Admin | Manage products, categories, inventory, users, and reports |
| Cashier | Scan products and process sales |
| Supervisor | Monitor transactions and operational activity |

---

## 2. Product Scope

### 2.1 MVP

- Authentication and role-based access control
- Dashboard
- Product and category management
- Barcode management
- Camera barcode scanner
- USB barcode scanner support
- Point of Sale and cart
- Checkout and payment recording
- Transaction history and details
- Inventory movements and stock adjustments
- Sales reports
- Receipt preview and printing
- User management
- Store settings
- Audit log for important actions

### 2.2 Out of Scope for MVP

- Multi-branch stock synchronization
- Supplier and purchase-order management
- Loyalty points and membership
- Advanced promotion engine
- Automatic payment gateway integration
- Accounting integrations
- Full offline transaction synchronization
- Native Android or iOS applications

These may be considered for later releases after the core POS workflow is reliable.

---

## 3. Technology Stack

| Area | Technology | Responsibility |
|---|---|---|
| Framework | Next.js App Router | Routing, rendering, server capabilities |
| Language | TypeScript | Type safety |
| UI components | shadcn/ui | Consistent accessible interface |
| Styling | Tailwind CSS | Design tokens and responsive styling |
| Animation | Motion (`motion/react`) | Transitions and micro-interactions |
| Icons | Lucide React | Consistent iconography |
| Database | PostgreSQL | Persistent relational data |
| ORM | Prisma | Typed database access and migrations |
| Validation | Zod | Shared input and domain validation |
| Forms | React Hook Form | Form state and validation integration |
| Tables | TanStack Table | Advanced data tables |
| Charts | Recharts | Dashboard and reporting charts |
| Barcode scanning | `@zxing/browser` | Camera-based barcode decoding |
| Authentication | Auth.js | Authentication and session management |
| Date utilities | date-fns | Date formatting and calculations |
| Unit tests | Vitest | Unit and service tests |
| E2E tests | Playwright | Browser workflow tests |

### 3.1 Dependency Principles

- Prefer stable, compatible package versions and commit the lockfile.
- Use shadcn/ui as the default UI foundation rather than introducing a second component library.
- Use Motion only where animation improves feedback, hierarchy, or navigation.
- Avoid adding dependencies for functionality already provided by the selected stack.
- Keep browser-only dependencies out of Server Components.
- Do not expose server secrets or database access to client bundles.

---

## 4. Architecture and Engineering Principles

### 4.1 Architecture

Use a **modular monolith**: one Next.js application with clearly separated feature modules and server-side business logic. Avoid premature microservices.

```text
Browser
  |
  v
Next.js App Router
  |
  +--> Server Components / Client Components
  |
  +--> Server Actions / Route Handlers
          |
          v
     Application Services
          |
          v
     Domain Rules
          |
          v
     Repositories / Prisma
          |
          v
       PostgreSQL
```

### 4.2 Core Principles

- Separation of concerns
- Single responsibility
- DRY and KISS
- SOLID where appropriate
- Explicit types and domain contracts
- Server-side validation and authorization
- Reusable UI primitives
- Testable business logic
- Consistent error handling
- No business rules embedded in presentation components

### 4.3 Next.js Guidelines

- Use Server Components by default.
- Add `"use client"` only for browser APIs, local interactive state, or event handlers.
- Use Route Handlers for public or externally consumed HTTP endpoints.
- Use Server Actions for suitable application mutations.
- Treat every mutation as untrusted input and validate it on the server.
- Enforce authorization on the server, not only by hiding navigation items.
- Keep Prisma and other server-only modules in server-only boundaries.
- Use loading, error, and not-found route states where appropriate.

### 4.4 Suggested Project Structure

```text
src/
├── app/
│   ├── (auth)/
│   │   └── login/
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── dashboard/
│   │   ├── pos/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── inventory/
│   │   ├── transactions/
│   │   ├── reports/
│   │   ├── users/
│   │   └── settings/
│   ├── api/
│   │   └── ...
│   ├── layout.tsx
│   └── globals.css
│
├── components/
│   ├── ui/                 # shadcn/ui generated components
│   ├── layout/             # Sidebar, header, navigation
│   └── shared/             # Shared application components
│
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── pos/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── types/
│   ├── products/
│   ├── categories/
│   ├── inventory/
│   ├── transactions/
│   ├── reports/
│   └── users/
│
├── server/
│   ├── auth/
│   ├── db/
│   ├── repositories/
│   ├── services/
│   └── permissions/
│
├── lib/
│   ├── utils.ts
│   ├── formatters/
│   ├── validations/
│   └── constants/
│
├── hooks/
├── types/
└── styles/

prisma/
├── schema.prisma
└── migrations/

public/
├── images/
└── icons/

tests/
├── unit/
├── integration/
└── e2e/
```

Feature modules should own feature-specific components, schemas, hooks, and types. Shared components belong in `components/shared` only when genuinely reused.

---

## 5. Roles and Permissions

### 5.1 Roles

| Capability | Owner | Admin | Supervisor | Cashier |
|---|---:|---:|---:|---:|
| View dashboard | Yes | Yes | Yes | Limited |
| Manage products | Yes | Yes | View | No |
| Manage categories | Yes | Yes | View | No |
| Process sales | Yes | Yes | Optional | Yes |
| View all transactions | Yes | Yes | Yes | No |
| View own transactions | Yes | Yes | Yes | Yes |
| Adjust inventory | Yes | Yes | Optional | No |
| View reports | Yes | Yes | Yes | No |
| Manage users | Yes | Yes | No | No |
| Manage store settings | Yes | Optional | No | No |

The exact permission matrix must be enforced server-side. UI visibility is supplementary only.

---

## 6. Functional Requirements

### 6.1 Authentication and User Access

**Features**
- Login and logout
- Secure session handling
- Role-based authorization
- User profile
- Account activation/deactivation
- Password reset flow

**Acceptance criteria**
- Unauthenticated users cannot access protected application pages.
- Users cannot execute actions outside their permissions by calling endpoints directly.
- Passwords are stored using a secure password hashing mechanism.
- Session expiration and logout invalidate access as configured.

### 6.2 Dashboard

**Summary cards**
- Revenue today
- Completed transactions today
- Items sold today
- Active product count
- Low-stock product count

**Visualizations**
- Revenue over time
- Transaction volume
- Best-selling products
- Sales by category
- Payment method breakdown

**Additional content**
- Recent transactions
- Low-stock alerts
- Recent inventory activity

Filters should include date range and other relevant dimensions. Dashboard values must be calculated from persisted transaction data, not hardcoded examples.

### 6.3 Product Management

**Product fields**

| Field | Description |
|---|---|
| ID | Unique internal identifier |
| SKU | Internal stock keeping code |
| Barcode | Product barcode value |
| Name | Product name |
| Description | Optional description |
| Category | Product category |
| Purchase price | Cost price |
| Selling price | Retail price |
| Stock | Current quantity |
| Minimum stock | Low-stock threshold |
| Unit | Unit of measure |
| Image | Optional product image |
| Status | Active or inactive |

**Features**
- Create, view, update, and archive products
- Search by name, SKU, or barcode
- Filter by category and stock status
- Pagination and sorting
- Image upload
- CSV import/export
- Barcode uniqueness validation

**Rules**
- A barcode identifies a product or sellable variant; it does not encode the selling price.
- Multiple physical units of the same sellable product normally share one barcode.
- Different sizes, variants, or packaging may require distinct product records and barcodes.
- Do not hard-delete products referenced by transaction history.
- Products with historical transactions should be archived instead.

### 6.4 Category Management

- Create, edit, view, and archive categories.
- Display product counts.
- Prevent unsafe deletion of categories that are still in use.
- Support category search and pagination.

### 6.5 Barcode Scanning

**Supported input methods**
1. Smartphone rear camera
2. Laptop webcam
3. Tablet camera
4. USB/Bluetooth HID barcode scanner
5. Manual barcode entry

**Camera implementation**
- Use `@zxing/browser` in a Client Component or dedicated client hook.
- Request camera permission only after the user starts scanning.
- Prefer the environment-facing camera on mobile devices.
- Allow camera selection when multiple devices are available.
- Show a live camera preview and a visible scanning target.
- Stop media tracks when scanning closes, the component unmounts, or the page is left.
- Handle permission denial, missing cameras, unsupported formats, and camera-in-use errors.
- Use HTTPS in production; localhost is suitable for local development.

**Supported barcode formats**
- EAN-13
- EAN-8
- UPC-A
- UPC-E
- Code 128
- Code 39

**Scanning workflow**
1. Cashier opens POS.
2. Cashier starts the scanner.
3. Browser requests camera permission if needed.
4. Camera preview appears.
5. Decoder reads a barcode.
6. Application looks up the barcode against active products.
7. Matching product is added to the cart.
8. Cashier receives clear success or error feedback.

**Rules**
- Prevent repeated additions from a single continuous camera detection.
- Provide a short scan lockout/debounce and allow a new scan after the lockout.
- Unknown barcodes must show a clear not-found state.
- Inactive products cannot be sold.
- Stock availability must be validated before checkout.
- Manual entry remains available as a fallback.
- Hardware scanners should feed a dedicated barcode input and reuse the same product lookup logic as camera scanning.

**Acceptance criteria**
- A supported EAN-13 barcode can be decoded on tested mobile devices under adequate lighting.
- A successfully matched product can be added to the cart.
- Unknown and inactive products produce understandable feedback.
- Camera resources are released when the scanner is closed.
- The POS remains usable without camera access.

### 6.6 Point of Sale (POS)

**Desktop layout**
- Product search and catalog on the main/left area.
- Cart and payment summary on the right.
- Scanner action prominently available.
- Cashier and store context in the header.

**Mobile layout**
- Compact header
- Prominent scan action
- Search and product list
- Cart accessible through a clear action or sheet
- Sticky cart/checkout summary
- Checkout controls reachable without awkward scrolling

**Product input methods**
- Camera scan
- Hardware scanner
- Search by product name
- Search by SKU or barcode
- Select from product catalog

**Cart features**
- Add and remove items
- Change quantity
- Show unit price and line subtotal
- Apply authorized discounts
- Show subtotal, tax, discount, and total
- Clear cart with confirmation when appropriate

**Calculation rules**

```text
Line subtotal = unit price × quantity
Subtotal      = sum of line subtotals
Total         = subtotal - discounts + tax
Change        = amount paid - total
```

- Use integer minor currency units for calculations in the application domain where practical (for IDR, rupiah is already an integer unit).
- Persist monetary values using an exact database type such as Prisma Decimal.
- Never use JavaScript floating-point arithmetic as the source of truth for money.
- Recalculate totals on the server during checkout.
- Client-side calculations are previews only.

### 6.7 Checkout and Payment

**MVP payment methods**
- Cash
- Debit card (recorded manually)
- Credit card (recorded manually)
- QRIS (recorded manually)

Automatic card or QRIS processing requires a separate payment-provider integration and is outside the MVP.

**Checkout flow**
1. Cashier reviews the cart.
2. Cashier opens checkout.
3. Server validates product status, prices, discounts, and stock.
4. Cashier selects payment method.
5. Cashier enters amount paid where applicable.
6. Server recalculates the transaction.
7. Server creates transaction and line items.
8. Server updates stock and creates inventory movements.
9. Server commits all changes atomically.
10. Application displays success and receipt options.

**Rules**
- Payment must cover the payable total.
- Do not trust totals, prices, or permissions submitted by the browser.
- Use database transactions for checkout and stock changes.
- Use row-level locking or an equivalent concurrency-safe stock strategy.
- Use an idempotency key to prevent duplicate transactions on retries.
- Failed checkout must not leave partial transaction or stock changes.
- Record the cashier, payment method, payment amount, and change.

### 6.8 Receipt Management

Receipt content:
- Store name and contact details
- Transaction number
- Date and time
- Cashier
- Product names, quantities, and unit prices
- Line totals
- Subtotal, discount, tax, and grand total
- Payment method
- Amount paid and change
- Optional footer message

Features:
- Receipt preview
- Browser print
- Reprint from transaction details
- Print-friendly layouts for 58 mm and 80 mm paper
- Optional PDF generation

Direct ESC/POS hardware integration is a later enhancement. MVP printing uses browser print and print-specific CSS.

### 6.9 Transaction History

- Search by transaction number.
- Filter by date, cashier, payment method, and status.
- View transaction details.
- Reprint receipt.
- Export authorized records to CSV.

Statuses:
- Completed
- Cancelled
- Refunded

Transactions must not be silently deleted. Cancellation and refund actions require authorization, reason capture, and corresponding inventory/financial records.

### 6.10 Inventory Management

**Features**
- View current stock
- Stock-in and stock-out adjustments
- Stock opname
- Low-stock indicators
- Inventory movement history

**Movement types**
- Initial stock
- Stock in
- Sale
- Adjustment
- Return
- Cancellation reversal

Each movement records:
- Product
- Quantity delta
- Previous quantity
- Resulting quantity
- Movement type
- User
- Timestamp
- Reason or notes
- Related transaction/reference where applicable

All stock changes must go through a single validated inventory service. Avoid direct stock updates from unrelated UI modules.

### 6.11 Sales Reports

**Reports**
- Revenue and transaction summary
- Items sold
- Best-selling products
- Sales by category
- Payment method breakdown
- Estimated gross profit

**Filters**
- Today
- Yesterday
- Last 7 days
- Last 30 days
- This month
- Custom date range

**Export**
- CSV for MVP
- PDF as an optional follow-up

Gross profit must use the purchase-price snapshot stored on each transaction item, not the current product purchase price.

### 6.12 User Management

- Create and update users
- Assign roles
- Activate/deactivate accounts
- Reset credentials through a secure flow
- View relevant activity logs

### 6.13 Store Settings

- Store name
- Address
- Phone number
- Logo
- Currency
- Tax configuration
- Receipt footer
- Receipt paper width

Settings that affect historical transactions should not rewrite previously stored transaction values.

---

## 7. UI/UX and Design System

### 7.1 Design Direction

**Visual direction:** Modern minimalist SaaS dashboard combined with a purpose-built retail POS interface.

Design characteristics:
- Clean layout and strong information hierarchy
- Generous but efficient spacing
- Neutral surfaces with a restrained primary accent
- Clear typography
- Consistent border radius and shadows
- High-contrast interactive states
- Responsive layouts designed for touch
- Minimal visual noise during checkout

The cashier interface should prioritize speed and clarity over decorative elements.

### 7.2 shadcn/ui — Primary UI Foundation

shadcn/ui is the primary component system. Prefer its components and composition patterns before creating custom primitives.

Use components such as:
- Button
- Input
- Label
- Form
- Select
- Checkbox
- Radio Group
- Dialog
- Alert Dialog
- Sheet
- Drawer
- Dropdown Menu
- Command
- Popover
- Calendar
- Table
- Tabs
- Badge
- Card
- Separator
- Skeleton
- Sonner
- Tooltip
- Breadcrumb
- Sidebar
- Chart

Use the shadcn/ui CLI to add only the components needed by the product. Customize through design tokens and variants rather than duplicating components.

### 7.3 Design Tokens

Use semantic CSS variables compatible with shadcn/ui.

Suggested direction:
- Background: soft neutral
- Foreground: near-black/slate
- Primary: restrained blue or indigo
- Card: white or theme surface
- Muted: subtle gray
- Destructive: accessible red
- Success and warning: semantic status colors

Define light and dark themes using CSS variables. Do not scatter raw color values throughout feature components.

### 7.4 Typography and Layout

- Use Geist or Inter.
- Maintain a consistent type scale.
- Use a desktop sidebar with a clear active state.
- Use a mobile navigation drawer or compact navigation.
- Use responsive tables or mobile-friendly card/list alternatives where dense tables do not work.
- Ensure touch targets are comfortable on phones.

### 7.5 Motion — Animation System

Use **Motion** (`motion/react`) for purposeful transitions and feedback.

Appropriate uses:
- Page content entrance and route transitions where supported by the chosen navigation pattern
- Sidebar and mobile drawer transitions
- Dialog and sheet entrance/exit
- Cart item addition/removal
- Toast and status feedback
- Subtle dashboard card/chart reveal
- Scanner state transitions
- Checkout success feedback
- Expand/collapse interactions

Guidelines:
- Keep most micro-interactions subtle and brief.
- Prefer opacity and transform animations.
- Avoid animating large lists or every table row.
- Avoid animation that delays scanning, cart updates, or checkout.
- Respect `prefers-reduced-motion`.
- Do not use motion as a substitute for clear loading and success states.
- Keep animation logic separate from business logic.
- Use shadcn/ui interaction patterns and accessible primitives for dialogs, menus, and drawers; Motion may enhance their presentation.

### 7.6 Page and Navigation Structure

| Route | Page |
|---|---|
| `/login` | Login |
| `/dashboard` | Dashboard |
| `/pos` | Cashier / POS |
| `/products` | Product list |
| `/products/new` | Create product |
| `/products/[id]` | Product detail/edit |
| `/categories` | Category management |
| `/inventory` | Inventory |
| `/transactions` | Transaction history |
| `/transactions/[id]` | Transaction detail |
| `/reports` | Sales reports |
| `/users` | User management |
| `/settings` | Store settings |
| `/profile` | User profile |

Navigation items must be filtered by permissions, while server-side checks remain authoritative.

---

## 8. Data Model

Use PostgreSQL and Prisma. The following is a logical starting point; finalize field types, indexes, deletion behavior, and constraints during schema design.

### 8.1 Core Entities

**User**
- id
- name
- email
- passwordHash or Auth.js account relationship
- roleId
- isActive
- createdAt
- updatedAt

**Role**
- id
- name
- description

**Category**
- id
- name
- description
- createdAt
- updatedAt

**Product**
- id
- sku
- barcode
- name
- description
- categoryId
- purchasePrice
- sellingPrice
- stock
- minimumStock
- unit
- imageUrl
- isActive
- createdAt
- updatedAt

**Transaction**
- id
- transactionNumber
- cashierId
- subtotal
- discountAmount
- taxAmount
- totalAmount
- amountPaid
- changeAmount
- paymentMethod
- status
- idempotencyKey
- createdAt

**TransactionItem**
- id
- transactionId
- productId
- productNameSnapshot
- barcodeSnapshot
- quantity
- purchasePriceSnapshot
- sellingPriceSnapshot
- discountAmount
- lineSubtotal

**InventoryMovement**
- id
- productId
- userId
- movementType
- quantityDelta
- previousStock
- resultingStock
- reason
- referenceType
- referenceId
- createdAt

**StoreSetting**
- id
- storeName
- storeAddress
- storePhone
- storeLogo
- currency
- taxEnabled
- taxRate
- receiptFooter
- receiptPaperWidth

**AuditLog**
- id
- userId
- action
- entityType
- entityId
- metadata
- createdAt

### 8.2 Data Integrity Requirements

- Use UUIDs or another consistent opaque identifier strategy.
- Add unique constraints for SKU and barcode where the business rule requires uniqueness.
- If multiple barcodes per product are needed, introduce a separate `ProductBarcode` entity rather than allowing ambiguous duplicate values.
- Use exact decimal types for persisted monetary values.
- Index common search and filtering fields.
- Preserve product and transaction snapshots for historical accuracy.
- Use explicit foreign-key deletion behavior.
- Keep stock changes auditable through inventory movements.
- Use database constraints in addition to application validation.

### 8.3 Relationship Overview

```text
Role 1 --- N User
User 1 --- N Transaction
Transaction 1 --- N TransactionItem
Product 1 --- N TransactionItem
Category 1 --- N Product
Product 1 --- N InventoryMovement
User 1 --- N InventoryMovement
User 1 --- N AuditLog
```

---

## 9. Security Requirements

- Hash passwords with a modern password hashing algorithm.
- Enforce authorization on every protected server operation.
- Validate all incoming data using Zod or equivalent schemas.
- Keep database credentials and secrets server-side.
- Apply rate limits to authentication and sensitive endpoints.
- Use secure session and cookie settings.
- Prevent injection through parameterized ORM access and safe query construction.
- Apply appropriate CSRF protections for the selected authentication approach.
- Avoid rendering untrusted content as HTML.
- Log sensitive administrative actions without recording passwords, tokens, or payment secrets.
- Restrict image upload types and sizes; validate content server-side.
- Recalculate all transaction amounts on the server.
- Prevent duplicate checkout using idempotency.
- Protect against concurrent overselling with database-level concurrency control.

---

## 10. Non-Functional Requirements

### 10.1 Performance

- Keep pages responsive on mid-range mobile devices.
- Paginate large product, transaction, and inventory datasets.
- Lazy-load non-critical visualizations and heavy modules.
- Avoid unnecessary client-side JavaScript.
- Optimize images and fonts.
- Avoid repeated product lookup requests while scanning.
- Define and measure performance budgets during implementation.

### 10.2 Responsiveness

Target viewport support:
- Small mobile: 360px and above
- Tablet: 768px and above
- Desktop: 1024px and above
- Large desktop: 1440px and above

The POS scanner, cart, and checkout are mobile-first priorities.

### 10.3 Reliability

- Checkout and stock deduction must be atomic.
- Failed transactions must not leave partial records.
- Repeated requests must not create duplicate sales.
- Historical transactions must remain stable after product edits.
- Errors must be actionable and understandable.

### 10.4 Accessibility

- Keyboard-accessible navigation and controls
- Visible focus indicators
- Proper labels and descriptions
- Sufficient color contrast
- Accessible dialog and sheet behavior
- Reduced-motion support
- Do not communicate status using color alone

### 10.5 Connectivity

MVP requires an active network connection to access server data and process transactions. Full offline checkout and synchronization are explicitly deferred until conflict resolution, idempotency, and stock reconciliation are designed.

---

## 11. Testing Strategy

### 11.1 Unit Tests — Vitest

Test:
- Money calculations
- Cart calculations
- Discount and tax rules
- Barcode normalization and validation
- Permission rules
- Stock movement rules
- Transaction domain logic

### 11.2 Integration Tests

Test:
- Product lookup
- Product and category persistence
- Checkout service
- Atomic stock deduction
- Inventory movement creation
- Authorization boundaries
- Idempotent checkout behavior

### 11.3 End-to-End Tests — Playwright

Core scenario:
1. Login as cashier.
2. Open POS.
3. Find or scan a product.
4. Add products to cart.
5. Change quantity.
6. Open checkout.
7. Select payment method.
8. Complete transaction.
9. Verify receipt details.
10. Verify transaction history.
11. Verify inventory deduction.

Test camera scanning on real devices in addition to browser automation. Simulated camera input does not fully represent autofocus, lighting, permissions, and device behavior.

---

## 12. Delivery Roadmap

### Phase 1 — Foundation
- Initialize Next.js and TypeScript
- Configure Tailwind CSS and shadcn/ui
- Configure Motion
- Configure PostgreSQL and Prisma
- Implement authentication and permissions
- Build application shell and design tokens

**Deliverable:** Secure application foundation and responsive layout.

### Phase 2 — Master Data
- Product management
- Category management
- Barcode management
- Search, filtering, and pagination
- User management

**Deliverable:** Usable product catalog.

### Phase 3 — POS and Scanner
- Camera scanner
- USB scanner input
- Manual barcode entry
- Product lookup
- Cart
- Checkout and payment recording
- Receipt preview and printing

**Deliverable:** End-to-end cashier workflow.

### Phase 4 — Inventory
- Stock adjustment
- Inventory movement history
- Low-stock alerts
- Stock consistency checks

**Deliverable:** Auditable inventory management.

### Phase 5 — Dashboard and Reports
- Sales summary
- Revenue charts
- Product performance
- Payment breakdown
- CSV export

**Deliverable:** Operational reporting.

### Phase 6 — Quality and Release
- Unit and integration tests
- E2E tests
- Security review
- Performance optimization
- Real-device camera testing
- Production deployment

**Deliverable:** MVP release candidate.

---

## 13. MVP Acceptance Criteria

- [ ] Users can log in and log out securely.
- [ ] Role permissions are enforced server-side.
- [ ] Admins can manage products and categories.
- [ ] Products can be found by name, SKU, or barcode.
- [ ] Mobile camera scanning works on supported, tested devices.
- [ ] Laptop webcam scanning works on supported browsers.
- [ ] USB barcode scanners can enter barcode values.
- [ ] Unknown barcodes show clear feedback.
- [ ] Scanned products can be added to the cart.
- [ ] Cart quantities and totals update correctly.
- [ ] Server recalculates totals during checkout.
- [ ] Successful checkout creates transaction records.
- [ ] Stock deduction and transaction creation are atomic.
- [ ] Duplicate checkout requests do not create duplicate transactions.
- [ ] Receipt preview and printing work.
- [ ] Transaction history and details are available.
- [ ] Inventory movements are recorded.
- [ ] Dashboard and sales reports use persisted data.
- [ ] Core cashier workflows work on mobile, tablet, and desktop.
- [ ] UI components follow the shadcn/ui design system.
- [ ] Motion respects reduced-motion preferences and does not block workflows.

---

## 14. Success Metrics

Initial targets to validate through testing:

| Metric | Initial target |
|---|---:|
| Successful scan rate | At least 95% in defined controlled test conditions |
| Checkout success rate | At least 99% under normal operating conditions |
| Duplicate completed transactions | 0 in idempotency test suite |
| Inventory consistency | 100% in defined transaction test suite |
| Mobile POS usability | All core cashier tasks usable on supported mobile devices |
| Server checkout processing | Target under 2 seconds under defined normal test conditions, excluding external payment processing |

These are engineering targets, not guarantees. Define test devices, network conditions, dataset size, and measurement method before evaluating them.

---

## 15. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Poor camera focus or lighting | Provide scan guidance, torch support where available, and manual/hardware fallback |
| Browser camera permission denied | Explain how to grant permission and allow alternate input |
| Duplicate camera detections | Debounce/lockout and explicit scan state |
| Concurrent sales oversell stock | Database concurrency control and atomic checkout |
| Duplicate checkout on retry | Idempotency key |
| Historical totals change after product edits | Store price and product snapshots |
| Slow product search | Index barcode/SKU and optimize queries |
| UI becomes inconsistent | Use shadcn/ui primitives, design tokens, and shared patterns |
| Excessive animation affects speed | Restrained Motion usage and reduced-motion support |
| Network loss during checkout | Clear failure state; do not claim success until server confirms |

---

## 16. Final Product Vision

Modern POS should be a dependable, modern, and responsive retail checkout system that makes smartphone-based barcode scanning practical without requiring dedicated scanner hardware.

The product should balance a polished interface with operational reliability. shadcn/ui is the primary foundation for consistent and accessible UI, while Motion enhances interactions without distracting from cashier tasks. Clean architecture, strict typing, server-side validation, and transactional data integrity are core requirements—not optional refinements.

**Product principles**
1. Fast — minimize steps in the checkout workflow.
2. Clear — make cashier actions and transaction status obvious.
3. Responsive — support phones, tablets, and desktops.
4. Reliable — preserve transaction and inventory consistency.
5. Maintainable — keep code modular, typed, and testable.
6. Extensible — support future retail features without premature complexity.
