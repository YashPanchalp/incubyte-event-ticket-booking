# Phase 3: Authentication, JWT & Role-Based Access Control Prompts

## 1. Auth Architecture Design

> Act as a senior Node.js backend architect.
> Design Phase 3 authentication using JavaScript ES Modules, Express, Mongoose, `bcryptjs`, JWT, Zod, Vitest, and Supertest.
> Requirements: Registration and login, secure password hashing, JWT authentication, `USER` and `ADMIN` roles, protected endpoints, role-based authorization, and separation of controllers, services, routes, and middleware.

## 2. TDD Registration & Login

> Implement registration and login using TDD:
> - Register with `name`, `email`, and `password`.
> - Validate using Zod and normalize email.
> - Hash passwords using `bcryptjs` and reject duplicate email addresses (`409`).
> - Authenticate using constant-time bcrypt comparison without exposing password hashes.
> - Generate JWT tokens with consistent JSON responses.

## 3. JWT Middleware & Authorization

> Act as a senior Express.js security engineer.
> Implement JWT authentication middleware:
> 1. Read the Bearer token from the `Authorization` header.
> 2. Verify token signature (`HS256`) and handle expired/invalid tokens.
> 3. Retrieve the user from MongoDB and attach to `req.user`.
> 4. Reject deleted, restricted, or invalidated users and never trust client-provided roles.
> 5. Implement reusable role authorization middleware and test missing tokens, invalid tokens, and insufficient permissions.

## 4. Application Security & Assessment Review

> Act as a senior application security engineer. Audit password hashing, JWT secret handling, token expiration, auth middleware, RBAC, user enumeration risks, duplicate registration, input validation, and environment configuration.
