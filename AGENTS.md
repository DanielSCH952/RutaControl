# AGENTS.md

# RutaControl — Instrucciones para agentes de código

## 1. Contexto del proyecto

RutaControl es una aplicación móvil para administrar viajes compartidos en una combi.

La aplicación está diseñada para una sola administradora y funcionará de manera offline-first.

Antes de realizar cualquier modificación, consultar los siguientes documentos:

1. `docs/PROJECT_SPEC.md`
2. `docs/BUSINESS_RULES.md`
3. `docs/DATABASE_SCHEMA.md`
4. `docs/ARCHITECTURE.md`

Estos documentos constituyen la especificación funcional y técnica del proyecto.

**No inventar funcionalidades, modificar reglas de negocio ni alterar el esquema de base de datos sin autorización.**

## 2. Reglas generales de Expo

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

### Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed.

Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch `https://docs.expo.dev/llms.txt` — an index of all Expo docs with corrections to common LLM misconceptions.
4. Follow the documentation links to the specific API being used. Never rely exclusively on memory.

### Commands

Use `bunx` instead of `npx` if the project uses Bun (`bun.lock` or `bun.lockb` present).

```bash
npx expo install <package>
npx expo start
npx expo lint
npx tsc --noEmit
npx expo-doctor
npx expo install --fix
```

Rules:

- Always use `npx expo install` for Expo-compatible dependencies.
- Do not install packages without checking compatibility.
- Do not use `npm install` for packages when Expo's installer is appropriate.
- Run lint and TypeScript checks before declaring a task complete.
- Do not run dependency repair commands automatically without inspecting the problem first.

### Navigation and routing

Use Expo Router for all navigation.

- All routes and screens must live inside `src/app/`.
- Every `_layout.tsx` defines a navigation layout.
- Keep non-route code outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Do not create a separate React Navigation configuration unless explicitly required.

Documentation: `https://docs.expo.dev/router/introduction.md`

### Building with EAS

Use EAS to build, sign, and submit the app in the cloud.

Use:

```bash
npx eas-cli@latest build
npx eas-cli@latest submit
npx eas-cli@latest update
```

In Bun projects, use:

```bash
bunx eas-cli build
bunx eas-cli submit
bunx eas-cli update
```

Documentation: `https://docs.expo.dev/eas/index.md`

### Native projects

- If `ios/` and `android/` directories do not exist, they are generated through Continuous Native Generation.
- Never create or edit these directories manually.
- Configure native behavior through `app.json` and config plugins.
- Expo Go only includes its bundled native modules.
- After adding a library with native code, use a development build when required.

Prefer recommended Expo modules over third-party libraries.

## 3. Arquitectura obligatoria de RutaControl

Follow `docs/ARCHITECTURE.md`.

The application uses the following layers:

- Presentation: `src/app/`, `src/components/`, `src/features/`.
- Application: `src/application/`.
- Domain: `src/domain/`.
- Infrastructure: `src/infrastructure/`.

Rules:

1. Do not put SQL queries in screens or components.
2. Do not put business rules in UI components.
3. Do not access SQLite directly from screens.
4. Use cases coordinate business operations.
5. Repositories manage data access.
6. Domain logic must remain independent of Expo and React Native.
7. Keep route files small and focused on presentation and navigation.
8. Avoid unnecessary abstractions, dependencies, and duplicated code.

## 4. Reglas de negocio

Follow `docs/BUSINESS_RULES.md` exactly.

Important rules:

- A reservation is confirmed immediately when successfully created.
- Confirmed reservations consume seats.
- Cancelled reservations release seats.
- Never allow reservations to exceed trip capacity.
- Capacity validation must be enforced in business logic and protected by SQLite transactions where appropriate.
- Availability must be calculated, not stored as an independent database value.
- Each reservation keeps its own agreed price per person.
- The trip price is the default price for new reservations.
- Passenger phone numbers are optional.
- There are no numbered seat assignments.
- Custom boarding and drop-off locations must be manually validated by the administrator.
- Custom locations must not automatically modify the official route.
- Do not add passenger accounts or passenger-facing functionality.

### Trip editing

Respect the editing restrictions defined in `BUSINESS_RULES.md`.

Do not bypass restrictions when a trip has confirmed reservations.

Any change that could invalidate existing reservations must be validated before being persisted.

### Trip cancellation

Follow the documented cancellation conditions.

Do not implement alternative cancellation behavior without approval.

## 5. Database rules

Follow `docs/DATABASE_SCHEMA.md`.

The database is local SQLite using `expo-sqlite`.

Mandatory rules:

- SQLite is the source of truth.
- Enable foreign keys.
- Use database migrations.
- Track schema version with `PRAGMA user_version`.
- Use transactions for critical operations.
- Do not duplicate calculated information.
- Preserve historical trip summaries.
- Do not modify table structures without approval.
- Do not rename columns or change data types without approval.
- Do not add tables or fields without updating the database documentation and obtaining approval.

Use integer cents for monetary values.

Use the documented date, time, and timestamp formats.

## 6. Data retention

Follow the retention policy documented in `BUSINESS_RULES.md`.

- Execute maintenance when the application starts.
- Remove old reservation personal information according to the documented retention period.
- Preserve historical trip summaries.
- Do not delete historical trips automatically.
- Perform summary updates and reservation cleanup transactionally.
- Make maintenance safe to execute more than once.

Never implement a cleanup operation that could destroy historical information.

## 7. Functional scope

The MVP includes:

- Trip creation, consultation, editing, completion, and cancellation.
- Route point management.
- Reservation creation, consultation, editing, cancellation, and deletion of cancelled reservations.
- Capacity and availability management.
- Sharing individual reservations.
- Sharing the active reservation list.
- Historical trip summaries.
- Application settings.

The following are explicitly outside the MVP:

- Backend or remote API.
- Firebase.
- Cloud synchronization.
- User authentication.
- Passenger accounts.
- Payments.
- Numbered seat assignment.
- WhatsApp Business API.
- Direct BlaBlaCar integration.
- AI promotion tools.
- AI image generation.

Do not implement excluded functionality unless the project owner explicitly approves it.

## 8. Sharing

Use the native React Native Share API.

The application must generate the appropriate text and invoke the native sharing menu.

Do not introduce external messaging APIs or require WhatsApp to be installed.

## 9. Code quality

- Use TypeScript.
- Avoid `any` unless strictly necessary and justified.
- Prefer clear, descriptive names.
- Keep functions small and focused.
- Handle errors explicitly.
- Avoid duplicated logic.
- Reuse existing components and utilities.
- Follow the existing project conventions.
- Do not add comments that simply repeat what the code already expresses.
- Do not introduce unnecessary dependencies.

## 10. Development workflow

For every task:

### Before implementation

1. Read the relevant project documentation.
2. Inspect the existing files and implementation.
3. Check the installed Expo SDK version.
4. Consult the corresponding official documentation for Expo APIs.
5. Identify which layers and files need changes.
6. Explain any important ambiguity before making architectural or business-rule decisions.

### During implementation

1. Work in small, focused steps.
2. Preserve existing working functionality.
3. Avoid unrelated refactoring.
4. Do not overwrite configuration without inspecting it.
5. Do not change documented business rules.
6. Do not add dependencies unless necessary.
7. Update documentation when an approved change affects it.

### After implementation

Run:

```bash
npx expo lint
npx tsc --noEmit
```

Also run relevant tests and `npx expo-doctor` when appropriate.

Do not declare a task complete if required checks fail.

Report:

- What was implemented.
- Which files were created or modified.
- Dependencies added or changed.
- Commands and tests executed.
- Any remaining issues.

## 11. Handling contradictions

If there is a contradiction between:

- Project specifications.
- Business rules.
- Database schema.
- Architecture.
- Existing code.

Do not make assumptions.

Stop the affected implementation and explain:

1. Where the contradiction exists.
2. Why it matters.
3. What alternatives are available.

Wait for approval before changing documented behavior.

## 12. Priority order

When deciding implementation order, prioritize:

1. Project configuration and technical foundation.
2. SQLite initialization and migrations.
3. Trip management.
4. Route point management.
5. Reservation management.
6. Capacity and availability validation.
7. Sharing functionality.
8. Historical summaries and data retention.
9. Settings.
10. Interface refinement and testing.

The objective is to deliver a stable, functional MVP without unnecessary complexity.