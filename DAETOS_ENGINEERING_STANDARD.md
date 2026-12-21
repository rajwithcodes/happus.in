# DAETOS — Universal Engineering & User Experience Standard

**Version:** 1.0<br>
**Scope:** All Daetos websites, web applications, ERP systems, SaaS platforms, admin panels and mobile applications.

## 1. Core Engineering Philosophy

Every Daetos product must be designed and developed to deliver an exceptionally smooth, seamless, fast, reliable and intuitive user experience.

Do not consider a feature complete merely because it works. A feature is complete only when it works correctly, efficiently, securely, consistently and provides an excellent user experience.

Every engineering decision must prioritize:

- Functional correctness
- Exceptional user experience
- High performance
- Data integrity
- Security and privacy
- Reliability
- Maintainability
- Scalability
- Accessibility
- Visual consistency

Never sacrifice correctness, security or data integrity for perceived speed.

## 2. Seamless User Experience

- Minimize the number of clicks required to complete any task.
- Avoid unnecessary page reloads.
- Preserve application state during internal navigation.
- Keep navigation fast, predictable and responsive.
- Preserve filters, search queries, pagination and scroll positions when appropriate.
- Prevent unnecessary layout shifts.
- Avoid blank screens during loading.
- Display useful empty states when no data exists.
- Provide clear feedback for every meaningful user action.
- Ensure that all buttons, forms, menus, modals and interactive elements work consistently.
- Prevent duplicate submissions and accidental repeated actions.
- Maintain responsiveness during background operations.
- Never make users wait unnecessarily for unrelated operations to finish.
- Preserve unsaved form data where appropriate and safe.
- Provide confirmation before destructive or irreversible actions.
- Design for keyboard navigation, accessibility and responsive layouts.

The application must feel like a polished commercial product rather than a basic CRUD application.

## 3. Frontend Performance

For React-based applications:

- Use route-based lazy loading and code splitting.
- Use TanStack Query or an appropriate equivalent for server-state management.
- Cache frequently accessed data with suitable expiration and invalidation policies.
- Use background revalidation where appropriate.
- Prefetch likely next pages and frequently accessed data without wasting bandwidth.
- Prevent unnecessary component re-renders.
- Use memoization only where it provides measurable benefits.
- Implement debouncing for search inputs.
- Cancel obsolete network requests.
- Use server-side pagination for large datasets.
- Use virtualized tables and lists for large collections.
- Avoid fetching unnecessary data.
- Load independent dashboard sections progressively.
- Optimize JavaScript bundles and remove unused dependencies.
- Preserve existing project architecture and coding conventions.

Use separate component-specific CSS files in Daetos React projects unless explicitly instructed otherwise.

## 4. Loading and Interaction Standards

Every asynchronous operation must have appropriate loading, success and failure states.

Implement:

- Skeleton loaders instead of unnecessary full-page spinners.
- Inline loading indicators for buttons.
- Progressive content loading.
- Non-blocking background refreshes.
- Instant visual feedback for user interactions.
- Clear success and error notifications.
- Meaningful progress indicators for long-running operations.
- Safe retry mechanisms for recoverable failures.
- Optimistic updates only for operations where rollback is safe.
- Graceful handling of slow or unavailable internet connections.

Never display fake success messages before critical operations are confirmed by the server.

Financial transactions, inventory adjustments, medical records and other critical operations must maintain strict correctness.

## 5. Micro-interactions and Animations

Use subtle, purposeful animations to make interactions feel natural and premium.

Implement where appropriate:

- Button press and squeeze effects.
- Smooth modal opening and closing.
- Sliding tab indicators.
- Smooth dropdown transitions.
- Loading shimmer effects.
- Form submission success animations.
- Count-up animations for dashboard statistics.
- Smooth cart and basket interactions.
- Sticky action bars where useful.
- Smooth notification transitions.
- Favorite and selection animations.
- Progressive content reveal.

Prefer GPU-friendly CSS transforms and opacity animations.

Keep most interaction animations between 150 and 250 milliseconds.

Target smooth 60 FPS interactions on supported devices.

Avoid excessive animations, unnecessary visual effects and animations that delay user actions.

Respect reduced-motion accessibility preferences.

## 6. Backend Performance

Every backend must be designed to process requests efficiently and reliably.

- Use asynchronous, non-blocking operations.
- Avoid blocking the main application thread.
- Use appropriate database connection pooling.
- Execute independent operations concurrently when safe.
- Avoid redundant database queries.
- Return only required response fields.
- Implement pagination, filtering and sorting at the database level.
- Use response compression where beneficial.
- Use Redis caching where measurable performance improvements justify it.
- Implement cache invalidation and expiration correctly.
- Use background workers for computationally expensive or long-running tasks.
- Use streaming for large file transfers.
- Implement request timeouts and controlled retries.
- Use idempotency for operations that must not execute twice.
- Maintain consistent API response structures.
- Implement structured error handling and logging.
- Design application services to support future horizontal scaling.

Do not introduce unnecessary microservices or infrastructure complexity without a clear requirement.

## 7. Database Performance and Integrity

All MongoDB, PostgreSQL and MySQL implementations must follow appropriate database engineering practices.

- Create indexes based on actual query patterns.
- Use compound indexes where appropriate.
- Analyze query execution plans.
- Avoid unnecessary full-table and full-collection scans.
- Avoid N+1 query problems.
- Use efficient aggregations.
- Use cursor-based pagination where appropriate.
- Maintain appropriate schema constraints.
- Use transactions for related critical operations.
- Prevent duplicate records and race conditions.
- Maintain tenant-level data isolation in SaaS applications.
- Implement safe database migrations.
- Monitor slow queries.
- Avoid retrieving entire datasets when only a subset is required.

Database optimization must never compromise consistency, accuracy or durability.

## 8. Document, PDF and Media Performance

Documents, invoices, medical reports, images and other media must load efficiently.

- Use appropriate object storage for large files.
- Optimize image sizes before delivery.
- Use WebP or AVIF where supported.
- Use responsive image variants.
- Lazy-load non-critical images.
- Preserve image quality while reducing file size.
- Use CDN delivery for suitable public assets.
- Use private storage and authenticated access for sensitive documents.
- Use streaming and HTTP range requests where appropriate.
- Provide document previews without requiring unnecessary full downloads.
- Generate heavy reports and PDFs using background workers.
- Reuse previously generated documents when safe and valid.
- Provide progress feedback during document generation.
- Ensure print layouts are accurate and reliable.

Never expose private documents through public storage URLs or shared public caches.

## 9. Real-Time Experience

Use real-time communication when it provides meaningful business value.

Examples include:

- Restaurant kitchen orders.
- Order status updates.
- Hospital patient queues.
- Staff attendance.
- Inventory changes.
- Operational notifications.

Use WebSockets, Socket.IO or Server-Sent Events where appropriate.

Implement automatic reconnection, connection-state feedback, event deduplication and state synchronization after reconnection.

Avoid unnecessary polling and excessive real-time events.

## 10. Reliability and Fault Tolerance

Every Daetos application must handle failures gracefully.

- Implement centralized error handling.
- Provide meaningful user-friendly error messages.
- Prevent application-wide crashes caused by isolated component failures.
- Implement React error boundaries where appropriate.
- Use health-check endpoints.
- Configure automatic application restarts.
- Implement graceful shutdown.
- Use controlled retries with exponential backoff.
- Prevent duplicate processing during retries.
- Monitor application availability and resource utilization.
- Implement automated encrypted off-site backups.
- Regularly test backup restoration.
- Maintain documented disaster recovery procedures.

Never silently ignore errors or hide failed operations.

## 11. Security and Privacy

Security must be integrated throughout development.

- Validate and sanitize all untrusted inputs.
- Implement secure authentication and authorization.
- Enforce permissions on the backend.
- Use role-based access control where appropriate.
- Implement tenant isolation.
- Use HTTPS.
- Protect credentials and secrets.
- Never expose database ports publicly.
- Implement appropriate rate limiting.
- Protect against XSS, CSRF, injection and unauthorized access.
- Use secure cookies and session management.
- Maintain audit logs for sensitive operations.
- Encrypt sensitive data where required.
- Never expose sensitive data in logs or error responses.
- Avoid caching authenticated or sensitive responses in shared public caches.
- Apply stronger controls to healthcare, financial and other sensitive applications.

## 12. Infrastructure Optimization

Use infrastructure appropriate to the project's scale and requirements.

Preferred technologies may include:

- Ubuntu Linux
- Docker and Docker Compose
- Nginx
- Cloudflare DNS and CDN
- Redis
- BullMQ
- Cloudflare R2
- GitHub Actions
- Prometheus and Grafana
- External uptime monitoring

Configure appropriate resource limits, health checks, private networking, compression, caching, connection management and monitoring.

Do not introduce additional services merely because they are available.

Infrastructure decisions must be justified by security, reliability, performance or operational requirements.

## 13. Performance Targets

Use the following as initial engineering targets under defined normal workloads:

| Metric | Target |
|---|---|
| Immediate interaction feedback | Under 100 ms |
| Cached internal navigation | Under 200 ms |
| Common API response | p95 under 200 ms |
| Authentication | p95 under 800 ms |
| Typical dashboard readiness | Under 1 second |
| Simple form submission | Under 500 ms |
| Small document preview | Under 2 seconds |
| Animation smoothness | Target 60 FPS |
| Largest Contentful Paint | 2.5 seconds or less |
| Interaction to Next Paint | 200 ms or less |
| Cumulative Layout Shift | 0.1 or less |

Measure Core Web Vitals at the 75th percentile of real user visits when sufficient data is available.

Performance targets are not guarantees. Adjust them according to device capability, network conditions, workload complexity, security requirements and measured infrastructure capacity.

Never weaken security or correctness to achieve a performance target.

## 14. Testing and Quality Assurance

Every feature must be tested for:

- Functional correctness.
- Loading behavior.
- Success and failure states.
- Invalid input.
- Slow internet connections.
- Network interruptions.
- Duplicate submissions.
- Concurrent requests.
- Large datasets.
- Mobile and desktop responsiveness.
- Accessibility.
- Security and authorization.
- Database integrity.
- Performance regressions.

Use appropriate tools such as Lighthouse, Chrome DevTools, React Profiler, Playwright, k6, database query analyzers and application monitoring.

Performance improvements must be verified through measurement rather than assumptions.

## 15. AI-Assisted Development Rules

Whenever developing or modifying a Daetos project:

1. Understand the existing architecture before proposing changes.
2. Preserve existing working functionality.
3. Follow established folder structures and coding conventions.
4. Identify potential performance, security and user-experience problems.
5. Implement the simplest effective solution.
6. Include loading, success, error and empty states.
7. Consider edge cases and concurrent operations.
8. Avoid unnecessary dependencies and premature optimization.
9. Explain important architectural decisions.
10. Provide small, reviewable implementation steps.
11. Test each change before proceeding.
12. Never claim that code has been tested unless testing was actually performed.
13. Disclose assumptions, limitations and unresolved issues.
14. Recommend measurable improvements when bottlenecks are identified.
15. Never rewrite unrelated working code without justification and approval.

## 16. Definition of Done

A feature must not be marked complete until:

- It works correctly.
- Its user experience is smooth and intuitive.
- Its loading behavior is appropriate.
- Errors are handled gracefully.
- Security and permissions are enforced.
- Data integrity is preserved.
- Performance is acceptable under expected workloads.
- Responsive behavior is verified.
- Relevant tests pass.
- Existing functionality remains unaffected.
- Code is maintainable and documented where necessary.

## Final Directive

Every Daetos product must feel exceptionally fast, polished, dependable and effortless to use.

The goal is not merely to build working software.

The goal is to build professional software that users can trust, enjoy using and depend on every day.

Always prioritize measurable performance, seamless interactions, functional correctness, security and long-term maintainability.

**Apply this standard to every new feature, component, API, database operation, document workflow and infrastructure decision.**