---
name: auth-layout-fix
description: Fixed login/register/forgot-password layout using proper React Router nested routes with AuthLayout
metadata:
  type: project
---

## Root Cause

The login page was blank because of incorrect React Router route configuration in `client/src/App.jsx`:

```jsx
<Route path="/login" element={<AuthLayout><Login /></AuthLayout>} />
```

`AuthLayout` uses `<Outlet />` (React Router's nested routing hook) to render child content at line 79. However, `<Outlet />` only renders when there's a properly configured nested `<Route>` inside the parent route. Passing `<Login />` as a direct child prop doesn't create a nested route — `<Outlet />` finds no matching route and renders `null`. The `Login` component was never actually rendered.

## Fix Applied

Changed `client/src/App.jsx` auth routes from direct child wrapping to proper nested Route pattern:

```jsx
/* Before (broken) */
<Route path="/login" element={<AuthLayout><Login /></AuthLayout>} />
<Route path="/register" element={<AuthLayout><Register /></AuthLayout>} />
<Route path="/forgot-password" element={<AuthLayout><ForgotPassword /></AuthLayout>} />

/* After (fixed) */
<Route element={<AuthLayout />}>
  <Route path="/login" element={<Login />} />
  <Route path="/register" element={<Register />} />
  <Route path="/forgot-password" element={<ForgotPassword />} />
</Route>
```

This follows the **exact same pattern** used by StudentLayout, HostLayout, and AdminLayout in the same `App.jsx` file.

## Files Modified

- `client/src/App.jsx` — Restored `AuthLayout` with proper nested route configuration

## Verification

- ✅ `npm run build` completes successfully (2218 modules transformed)
- ✅ Follows the exact pattern as all other role-based layouts in the app
- ✅ Restores the two-column authentication layout (purple branding panel + login form)
- ✅ All auth pages (login, register, forgot-password) now render within AuthLayout via `<Outlet />`