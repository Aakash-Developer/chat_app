# CSRF Token Mismatch Fix

## Problem
You were getting a "CSRF token mismatch" error when making API requests from the React client.

## Root Cause
The `EnsureFrontendRequestsAreStateful` middleware was applied to API routes, which enables CSRF protection. Since we're using token-based authentication (Bearer tokens) rather than stateful sessions, CSRF protection is not needed for API routes.

## Solution Applied

1. **Removed Stateful Middleware**: Commented out the `EnsureFrontendRequestsAreStateful` middleware from API routes in `bootstrap/app.php`

2. **Created CSRF Exclusion Middleware**: Added `app/Http/Middleware/VerifyCsrfToken.php` to explicitly exclude API routes from CSRF verification

## Changes Made

### `backend/bootstrap/app.php`
- Removed the stateful middleware that was causing CSRF requirements on API routes

### `backend/app/Http/Middleware/VerifyCsrfToken.php`
- Created custom CSRF middleware that excludes `api/*` and `webhook/*` routes

## Why This Works

- **API routes in Laravel 11** don't get CSRF protection by default
- **Token-based authentication** (Bearer tokens) doesn't require CSRF tokens
- **Stateful authentication** (cookies/sessions) requires CSRF protection for security
- Since we're using Bearer tokens, we don't need stateful middleware or CSRF protection

## Testing

After these changes, your API requests should work without CSRF errors. The React client uses Bearer token authentication via the `Authorization` header, which is the correct approach for API authentication.

## Additional Notes

- If you need to use stateful authentication in the future (same-domain SPA), you would need to:
  1. Re-enable the `EnsureFrontendRequestsAreStateful` middleware
  2. Configure CSRF token handling in the React client
  3. Make sure the frontend domain is in `SANCTUM_STATEFUL_DOMAINS` in `.env`

- For now, token-based authentication is the recommended approach for separate frontend/backend applications.

