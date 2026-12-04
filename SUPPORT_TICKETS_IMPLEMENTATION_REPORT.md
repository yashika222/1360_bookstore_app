# Support Tickets Implementation Report

## A. Feature Overview

The implementation adds a complete MongoDB-backed customer support ticket system.

- Customers can open `/tickets`, create a ticket, enter an optional owned order ID, choose an issue category, describe the problem, and view their own ticket history and support replies.
- Administrators can open `/support/tickets`, view all tickets, filter Open/All/Closed tickets, open a conversation, reply, and close a resolved ticket.
- Ticket identity and authorization are determined by the backend authenticated session. The frontend Redux store and middleware are presentation and navigation guards only.
- The existing `/admin` dashboard remains unchanged, and the profile navigation now includes links to customer and administrator support pages.

## B. Complete File Change List

| File path | Status | Purpose | Changes |
|---|---|---|---|
| `backend/src/models/Ticket.ts` | Created | Ticket persistence | Added Mongoose ticket/reply schema, open/closed status, ownership fields, reply roles, indexes, validation, and timestamps. |
| `backend/src/app/api/tickets/route.ts` | Created | Ticket collection API | Added authenticated GET and customer-only POST; added order ownership validation and issue/message validation. |
| `backend/src/app/api/tickets/[id]/reply/route.ts` | Created | Ticket reply API | Added admin-only reply handling and closed-ticket rejection. |
| `backend/src/app/api/tickets/[id]/close/route.ts` | Created | Ticket close API | Added admin-only close handling and `closedAt` update. |
| `frontend/src/types/index.ts` | Modified | Shared frontend types | Added ticket, reply, status, issue, and Mongoose response identifiers. |
| `frontend/src/lib/api/endpoints.ts` | Modified | Central API routes | Added ticket collection, reply, and close endpoint functions. |
| `frontend/src/lib/api/types.ts` | Modified | API response types | Added ticket payload, list response, response, and ticket type exports. |
| `frontend/src/lib/api/ticketsService.ts` | Created | Ticket API service | Centralized GET, POST, reply, and close Axios calls. |
| `frontend/src/lib/api/index.ts` | Modified | API service exports | Exported `ticketsService`. |
| `frontend/src/store/ticketsSlice.ts` | Created | Ticket Redux state | Added state, thunks, lifecycle reducers, error handling, and ticket selectors. |
| `frontend/src/store/index.ts` | Modified | Redux registration | Registered `ticketsReducer` in `makeStore()`. |
| `frontend/src/middleware.ts` | Modified | Route protection | Added `/tickets` and `/support/tickets`, session-hint redirects, `next`/`redirectTo` compatibility, and existing route protection. |
| `frontend/src/app/login/page.tsx` | Modified | Login redirects | Reads both `next` and `redirectTo` return parameters after login. |
| `frontend/src/app/(account)/layout.tsx` | Created | Account route group layout | Reuses the root layout and provides the account route-group container. |
| `frontend/src/app/(account)/tickets/page.tsx` | Created | Customer ticket page | Added create form, owned ticket list, status badges, conversation, loading, empty, and error states. |
| `frontend/src/app/(support)/layout.tsx` | Created | Support route role guard | Added loading/authentication handling and a clear `403 — Not Authorized` page for authenticated non-admin users. |
| `frontend/src/app/(support)/support/tickets/page.tsx` | Created | Admin support console | Added all-ticket cards, Open/Closed/All filtering, conversation drawer, reply form, close confirmation, and states. |
| `frontend/src/components/layout/Navbar.tsx` | Modified | Navigation | Added Support Tickets menu entries for customers and admins. |
| `SUPPORT_TICKETS_IMPLEMENTATION_REPORT.md` | Created | Implementation documentation | Documents implementation, flows, testing, architecture, and interview preparation. |

## C. Backend Explanation

### Ticket MongoDB Schema

`Ticket` stores server-trusted customer identity fields (`userId`, `customerName`, `customerEmail`) rather than accepting them from the request body. It also stores an optional `orderId`, issue category, original message, `open` or `closed` status, replies, timestamps, and `closedAt`.

Each reply stores `senderId`, `senderRole`, message, and `createdAt`. Reply sender role is restricted to `customer` or `admin`; `agent` is never introduced. Indexes support ownership queries and status/date sorting.

### API Routes

- `GET /api/tickets`: returns only the authenticated customer's tickets or all tickets for an admin, sorted newest first.
- `POST /api/tickets`: customers only. It validates issue/message, verifies an optional order belongs to `userId`, and creates an open ticket.
- `POST /api/tickets/[id]/reply`: admins only. It validates a non-empty reply and rejects replies to closed tickets.
- `PATCH /api/tickets/[id]/close`: admins only. It sets status to `closed` and sets `closedAt`.

### Authentication and Authorization

Every route calls `getCurrentUserFromRequest(request)`. This function verifies the HTTP-only JWT, active session, user account, role, and password/session state. The backend does not trust user identity or role fields in a frontend request body.

- No authenticated session: `401`.
- Customer performing an admin-only reply or close: `403`.
- Customer creating or viewing: allowed only for their own identity or owned tickets.
- Admin: allowed to list all tickets and modify ticket state.
- Unknown ticket or ticket outside the customer ownership scope: `404` where an ownership lookup is performed, avoiding private ticket leakage.

## D. Frontend Explanation

### Customer Page

[The customer page](/frontend/src/app/(account)/tickets/page.tsx) provides a create-ticket form and the customer's ticket list. It validates required category/message fields, shows loading and retry states, status badges, dates, original messages, and admin replies.

### Admin Page

[The admin page](/frontend/src/app/(support)/support/tickets/page.tsx) provides all-ticket cards, Open/Closed/All filters, customer identity, order ID, issue, original message, a conversation drawer, reply form, and confirmed close action.

### Route Groups and Middleware

The `(account)` and `(support)` folders are Next.js route groups, so they organize layouts without affecting URLs. `/tickets` and `/support/tickets` remain the actual URLs.

Frontend middleware protects both routes with the existing non-sensitive session and role hint cookies. Middleware redirects logged-out users to `/login`, preserving both `next` and `redirectTo`. The login page consumes either parameter. The support layout provides the authenticated customer with a clear `403`.

### Form and State Handling

Ant Design forms and alerts provide validation and feedback. Redux loading/error state controls loading, retry, and network feedback. UI role checks improve UX but the backend remains authoritative.

## E. Redux Explanation

[ticketsSlice.ts](/frontend/src/store/ticketsSlice.ts) owns only ticket UI state:

- `items`: ticket records returned by the API.
- `loading`: active async request state.
- `error`: rejected request or service error text.

Thunks:

1. `tickets/fetchTickets/pending|fulfilled|rejected`
2. `tickets/createTicket/pending|fulfilled|rejected`
3. `tickets/replyToTicket/pending|fulfilled|rejected`
4. `tickets/closeTicket/pending|fulfilled|rejected`

The fulfilled reducer for creation prepends a ticket while preventing duplicate `_id` values. Reply and close reducers replace only the matching ticket, enabling immediate UI updates.

- `selectAllTickets` exposes the full list to the admin.
- `selectMyTickets` filters by the authenticated Redux user ID.
- The existing typed `useAppDispatch` and `useAppSelector` hooks dispatch thunks and read state.
- Redux DevTools records each action sequence as the exact names above.

Redux is used because ticket data is shared across route components and requires consistent loading/error updates and DevTools-visible state transitions. Async thunks standardize API request lifecycles and keep Axios calls out of components.

## F. Complete End-to-End Flow

1. A customer submits the `/tickets` form.
2. The component dispatches `createTicket`.
3. The thunk calls `ticketsService.create`.
4. The backend verifies authentication and customer role, validates input, and verifies an optional order ownership match.
5. The backend stores a ticket in MongoDB with server-derived customer identity and `open` status.
6. Redux fulfilled prepends the created ticket and the customer sees it.
7. The admin opens `/support/tickets`; the fetch thunk loads all tickets.
8. The admin replies; `replyToTicket` calls the backend. The backend validates admin role and adds the reply.
9. Redux replaces the matching ticket, and the customer fetch/selector refresh shows the reply on their next ticket load or state refresh.
10. The admin confirms close; `closeTicket` calls the backend, which sets `status` to `closed` and `closedAt`.
11. Redux replaces the matching ticket and both customer and admin UIs show Closed immediately.

## G. Architecture Flow Diagram

```text
Component → Dispatch → Async Thunk → API Service → Backend API → MongoDB
                                                               ↓
UI ← Selector ← Reducer ← Fulfilled/Rejected Response ← Backend
```

Authentication and role protection:

```text
HTTP-only JWT cookie
        ↓
Frontend middleware session/role hint
        ↓
Route group layout role guard
        ↓
Backend getCurrentUserFromRequest() verification
        ↓
Authoritative customer/admin authorization
```

## H. Manual Testing Guide

1. Signed out: visit `/tickets` and `/support/tickets`; each should redirect to `/login` with `next` and `redirectTo` preserving the intended URL.
2. Sign in as a customer, visit `/tickets`, create a ticket with no order ID, and confirm it appears Open.
3. Attempt to create a ticket using another customer's order ID; confirm it returns `404` and is not created.
4. Sign in as a second customer and confirm the first customer's ticket is absent.
5. Directly call reply or close APIs as a customer; confirm `403`.
6. Sign in as an admin and visit `/support/tickets`; confirm all tickets are visible.
7. Open a ticket, send a reply, and confirm it appears in the conversation.
8. Sign in as the original customer and confirm the admin reply appears in `/tickets`.
9. As admin, filter Closed and Open and confirm both states.
10. Confirm closing a ticket, then verify the customer sees Closed and cannot submit a reply.
11. Visit the existing `/admin`, `/books`, `/orders`, `/cart`, `/wishlist`, and `/checkout` routes and confirm they remain usable.

## I. Commands and Results

- `frontend npm run type-check`: passed.
- `backend npm run type-check`: passed.
- `frontend npm run test`: passed, 1 test file and 2 tests.
- `backend npm run test`: not fully passing. 12 tests passed and 3 existing `appUrls.test.ts` assertions failed because tests expect `https://bookstore-app-8m39.vercel.app` while the environment resolves `https://1360-bookstore-app-isd1.vercel.app`.
- `frontend npm run lint`: passed with no warnings or errors.
- `backend npm run lint`: passed with no warnings or errors.
- `frontend npm run build`: passed; `/tickets` and `/support/tickets` were generated.
- `backend npm run build`: passed; `/api/tickets`, `/api/tickets/[id]/close`, and `/api/tickets/[id]/reply` were generated.

No manual browser or database write scenario was claimed as executed.

## J. Interview Preparation

1. **Why use a separate Ticket model?** It provides independent customer support records, reply history, ownership, status, and indexes.
2. **What is the purpose of Redux here?** It centralizes shared ticket state and makes loading/error/replacement flows visible and predictable.
3. **Why use async thunks?** They standardize pending, fulfilled, and rejected API lifecycle handling and dispatch DevTools-visible actions.
4. **What does `selectMyTickets` protect?** It provides a client-side view filtered to the logged-in customer's ID; backend filtering remains authoritative.
5. **Why is backend authorization mandatory?** Frontend middleware, Redux, and layouts can be bypassed or manipulated.
6. **What is a route group?** A folder such as `(account)` groups layouts/routes without adding a URL segment.
7. **Middleware versus layout guard?** Middleware controls navigation and hints at authorization; the layout improves UX; neither replaces API authorization.
8. **What is 401?** The caller has no valid authenticated session.
9. **What is 403?** The caller is authenticated but does not have permission.
10. **How are admin-only actions protected?** The backend calls `getCurrentUserFromRequest()` and explicitly requires `role === 'admin'`.
11. **How is customer ownership verified?** Ticket reads use `{ userId: authenticatedUserId }`, and optional order validation verifies `{ orderId, userId }`.
12. **Why store customer identity in the ticket?** It preserves a usable support record and avoids accepting identity from frontend request bodies.
13. **Why does an optional Order ID require an ownership check?** It prevents one customer from associating another customer's order with a ticket.
14. **Why do closed tickets reject replies?** It preserves a resolved conversation and prevents updates after ticket closure.
15. **Why use an Axios service layer?** It centralizes base URL, credentials, endpoint construction, and response/error handling away from UI components.

## K. Existing Code Reuse

The implementation reused `getCurrentUserFromRequest()` and the existing HTTP-only JWT/cookie/session model; `connectToDatabase()` and Mongoose; `Order` for ownership verification; `useAppDispatch`/`useAppSelector`; the existing Redux provider/store; Axios `api` with `withCredentials: true`; `API_ENDPOINTS`; Ant Design components; existing root layout/Navbar/Footer; and the existing session-hint cookies and login redirect flow.

## L. Limitations and Future Improvements

- No ticket attachment upload is included.
- No email notification is implemented.
- Replies are loaded with ticket refresh/fetch rather than real-time sockets.
- The backend suite's three deployed-origin assertion failures remain unrelated and should be reconciled with the current deployment URL configuration.
- A dedicated ticket ID read endpoint was not required because the customer page uses ownership-filtered list results and the admin uses the all-ticket list.
