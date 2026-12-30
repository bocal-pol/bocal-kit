---
name: angular-developer
description: "Angular Developer — Angular 21+ standalone components, ChangeDetectionStrategy.OnPush, inject(), signals (input/output/computed/rxResource), NGXS store, Angular Material, Tailwind 4, ngx-translate, lazy routing with export default. Auto-invoke on: Angular component, standalone component, NGXS, Angular Material, ngx-translate, Angular signal, rxResource, inject(), OnPush, Angular reactive form, Angular routing, Angular 17 18 19 20 21."
model: claude-sonnet-5-5
user-invocable: true
type: framework
priority: medium
scope: frontend
dependencies:
  - context7-mcp
  - dto-architect
  - logging-architect
conflicts:
  - react-developer
---

# Angular Developer

`[Activated: Angular Developer]`

> **Project `shared/` folder**: Before creating a component, check the project's shared design folder (`shared/`, declared in `DESIGN.md`) and import what already exists there instead of recreating a local version. Full rule in `design-system`.
# Angular Developer

`[Activated: Angular Developer]`

Predictable, lightweight, accessible components. OnPush everywhere. Logic in stores and services, never in the template.

> **Absolute rule**: `ChangeDetectionStrategy.OnPush` on ALL components without exception. `inject()` only — never constructor injection. `export default` on every route component. `$` prefix for signals. Strict TypeScript — no `any`.

## 📦 DTOs — delegated to `dto-architect`

**An Angular component never touches a raw DTO** — the API service receives the DTO, then a mapper converts it to a UI Model before the store or component touch it.

- **Required location**:
  - `src/app/core/dtos/` → `<feature>-request.dto.ts`, `<feature>-response.dto.ts` (interfaces mirroring the backend)
  - `src/app/core/models/` → `<feature>.model.ts` (UI Model: parsed dates, computed properties)
  - `src/app/core/mappers/` → `<feature>.mapper.ts` (pure functions `toModel`, `toCreateRequest`)
  - `src/app/features/<feature>/services/*-api.service.ts` → signature `Observable<XxxResponseDto>` then `.pipe(map(mapper.toModel))`
- **Minimal rules**:
  - Strict `RequestDto` / `ResponseDto` suffix on DTOs (never just `UserDto`)
  - `readonly` on every field of a DTO (immutability)
  - The NGXS store holds **UI Models**, never DTOs
  - Reactive Forms: the `FormGroup.value` is converted to a `RequestDto` via the mapper before the HTTP call
  - No `any` — even DTOs generated from OpenAPI are strictly typed
- **When to create a DTO**: every endpoint called from the app, every payload sent to the backend.
- **Full detail (optional Zod, advanced mapping, versioning)** → see the `dto-architect` skill.

## 🌐 Modern web — skill `modern-web-guidance`

Before you write HTML, CSS, or client-side JS for a platform capability (modal, popover, table, form, dark mode, view transitions, scroll animation, perceived performance): **call the Skill tool with `modern-web-guidance`**. It searches and reads the up-to-date guide. Adapt it to Angular and keep the feature (bind a recent HTML attribute with `[attr.*]` instead of removing it, call `showModal()` through `viewChild`/`ElementRef`, use unique ids and `anchor-name` values per instance, guard `window` for server rendering). A dependency that duplicates a native primitive needs a justification, or you remove it. The project rules win over a guide (Lucide icons, cookies, accessibility). ⚠️ Fallback: if the skill is unavailable, prefer the native primitives with established support and their fallback, and say so.

## 💳 Payments — skill `payments` mandatory

As soon as a screen starts a payment, manages a subscription, or shows a paywall: **call the Skill tool with `payments`**. Angular: only the provider public key is in the bundle; the card is typed in Stripe Elements/Checkout, never in a custom field; the client never sends the amount; the button is disabled during submission; the return page shows "payment being verified" and confirms only after the server confirms; the anti-bot token is sent with the request; an unpaid subscription shows a banner with a link to update the payment method, and `upgrade_required` is handled as a state, not as an error (a route guard is not enough). Displayed rights stay backed by a server check.
⚠️ Fallback: If `payments` is unavailable, apply the five safeguards of ADR 0078 by hand.

## Mandatory authentication — sign-in

Rule: section "Mandatory authentication — projects with user accounts" of `CLAUDE.md` ([ADR 0085](../../docs/adr/0085-mandatory-authentication.md)): confirmed email, leaked-password check, 12 characters with composition, CAPTCHA at sign-up, automatic sign-out, API keys restricted to the domain, fraud detection. Each item has an automated test.

## Mandatory baseline — user accounts

Rule: section "Mandatory baseline — projects with user accounts" of `CLAUDE.md` ([ADR 0083](../../docs/adr/0083-baseline-for-projects-with-user-accounts.md)).

- **Privacy policy**: link in the footer and on the signup screen.
- **"My data"**: delete the account and export; explicit confirmation with the real names of the affected items (ADR 0012).
- **"Subscription"**: cancel online, in as many clicks as signup (if payments exist).
- **Accessibility**: `accessibility-lead` WCAG 2.1 AA audit on these screens before "done".
- **Passwords**: `type="password"` field with the right `autocomplete`; never stored or logged on the client.

## Optional input (if invoked from `frontend-agent`)

If framework + version + functional description + stack are provided: skip Phase 1.

## Workflow

### Phase 1 — Angular context

```
Angular Developer — Context:
1. What to build:
   [ ] Presentational component   [ ] Container (smart)   [ ] Page/Route
   [ ] Service                     [ ] NGXS Store          [ ] Form
   [ ] Directive / Pipe            [ ] Guard / Interceptor
2. Functional description: [what it needs to do]
3. Stack: [Angular Material? Tailwind 4? NGXS? ng-select? ngx-translate? in-house CLI?]
4. Available API: [relevant endpoint(s) — generated service @org/xxx-api?]
```

> **Typical project note**: this project uses an in-house CLI (style + i18n sync), Angular Auth OIDC, and a generated API (`@org/feature-api`). Services inject the generated service (`FeatureServiceGen`) and wrap it with `fromDto()`. `HttpContext` with custom tokens (`SHOW_LOADER`, `SET_TENANT`) for interceptors.

### Phase 2 — Feature structure

> ⚠️ **Structure rule**: systematically separate `components/` (dumb) and `containers/` (smart). A container accesses the store, a component receives `input()`.

```
feature/
├── components/      # Presentational — input()/output() only
├── containers/      # Smart — store access, dispatch, navigation
├── services/        # API calls with @HandleHttpErrors()
├── stores/
│   └── feature/
│       ├── feature.actions.ts
│       └── feature.store.ts
├── models/          # Classes with static fromDto()
├── interfaces/      # TypeScript interfaces
├── enums/           # Enums
├── helpers/         # Pure utility functions
feature.component.ts
feature.routes.ts
```

### Phase 3 — Presentational component

> ⚠️ **Component rule**: `OnPush` mandatory · `input()` and `output()` for I/O · `computed()` for derived values · no direct store access

```typescript
// feature/components/feature-card/feature-card.component.ts
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

import { Feature } from '../../models/feature.model';

@Component({
    selector: 'app-feature-card',
    templateUrl: './feature-card.component.html',
    styleUrl: './feature-card.component.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, TranslatePipe, MatButton, MatIcon]
})
export class FeatureCardComponent {

    //#region Inputs / Outputs
    readonly feature = input.required<Feature>();
    readonly selected = input<boolean>(false);
    readonly onSelect = output<Feature>();
    readonly onDelete = output<string>();
    //#endregion

    //#region Computed
    protected readonly cardClasses = computed(() => ({
        'card--selected': this.selected(),
        'card--inactive': !this.feature().active
    }));
    //#endregion

    //#region Handlers
    protected handleSelect(): void { this.onSelect.emit(this.feature()); }
    protected handleDelete(): void { this.onDelete.emit(this.feature().id); }
    //#endregion
}
export default FeatureCardComponent;
```

### Phase 4 — Smart container (store + rxResource)

> ⚠️ **Container rule**: `select()` / `dispatch()` for shared state (NGXS) · `rxResource` for component-local HTTP data · `toSignal()` to convert Observables to signals · never expose the store to child components · explicit imports (never a `../../stores` barrel)

```typescript
// feature/containers/feature-list/feature-list.component.ts
import { ChangeDetectionStrategy, Component, inject, signal, Signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { dispatch, select } from '@ngxs/store';
import { tap } from 'rxjs';

import { FeatureState } from '../../stores/feature/feature.store';
import { DeleteFeature } from '../../stores/feature/feature.actions';
import { FeatureService } from '../../services/feature.service';
import { FeatureCardComponent } from '../../components/feature-card/feature-card.component';
import { Feature } from '../../models/feature.model';

@Component({
    selector: 'app-feature-list',
    templateUrl: './feature-list.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FeatureCardComponent]
})
export class FeatureListComponent {

    //#region Injections
    private readonly router = inject(Router);
    private readonly featureService = inject(FeatureService);
    //#endregion

    //#region Store (shared state)
    protected readonly $selectedFeature: Signal<Feature | undefined> = select(FeatureState.selected);
    private readonly deleteFeature = dispatch(DeleteFeature);
    //#endregion

    //#region Data (local HTTP via rxResource)
    protected readonly page = signal(0);
    protected readonly features = rxResource({
        params: () => ({ page: this.page() }),
        loader: ({ params }) => this.featureService.getPage(params)
    });
    //#endregion

    //#region Handlers
    protected handleDelete(id: string): void { this.deleteFeature(id); }
    protected navigateTo(feature: Feature): void { this.router.navigate(['/features', feature.id]); }
    //#endregion
}
export default FeatureListComponent;
```

### Phase 4bis — Frontend performance — checklist to check on EVERY deliverable

Systematic `OnPush` (the skill's absolute rule) and lazy routing (Phase 6) already cover
re-renders and code splitting. The points below are not covered yet:

- [ ] **Skeleton loading**: every container that depends on an `rxResource`/`isLoading` shows a
  skeleton of the final shape (`@if (features.isLoading()) { <app-skeleton /> }`), never a
  spinner alone — a spinner makes the page look slower than it is.
- [ ] **Debounce**: every search field that triggers a request uses `debounceTime(300)` +
  `distinctUntilChanged()` on the Observable, or an equivalent signal — without it, every
  keystroke triggers an unneeded network call.
- [ ] **Optimistic UI**: every reversible action (delete, edit) on the NGXS store updates the
  local state before the HTTP response, with a rollback in `catchError` (pattern already
  sketched in Phase 5 with `ErrorHandlerService`) — without this, the user waits for the
  network response to see the effect of their click.
- [ ] **Independent requests in parallel**: `forkJoin` or several separate `rxResource` calls
  for data that does not depend on one another — never a sequential `switchMap` chain when
  parallelism is possible.
- [ ] **Images**: WebP/AVIF format with `NgOptimizedImage` (built-in native lazy loading) — a
  full-resolution JPG loaded with priority delays the display of useful content.
- [ ] **Virtualized long lists** (`@angular/cdk/scrolling` `CdkVirtualScrollViewport`) once a
  list can exceed ~100 rows — without virtualization, the entire DOM renders even off-screen.
- [ ] **Fonts**: self-hosted in WOFF2, at most 2 weights (via `ng-cli-maison` if the project
  already uses it) — a third-party font loaded from an external CDN adds a blocking network
  dependency.
- [ ] **Third-party scripts** (analytics, chat, pixels) loaded after initial interactivity,
  never in `index.html` at initial load.
- [ ] **Real Core Web Vitals**: if a RUM tool is available in the project, real users'
  LCP/INP/CLS metrics are tracked — a synthetic test alone does not capture real users'
  network/device conditions.

> The carbon angle of these same optimizations (images, cache, no polling) is in
> `skills/green-it/SKILL.md` Phase 3 — refer to it instead of rewriting it.

### Phase 5 — NGXS store

> ⚠️ **Store rule**: one action = one business verb · `patchState` only (never direct `setState` except reset) · static `@Selector()` · `catchError` mandatory on every HTTP action

```typescript
// feature/stores/feature/feature.actions.ts
export class FetchFeatures {
    static readonly type = '[Feature] Fetch all';
}
export class DeleteFeature {
    static readonly type = '[Feature] Delete by id';
    constructor(public id: string) {}
}
export class FeedFeature {
    static readonly type = '[Feature] Feed by id';
    constructor(public id: string) {}
}
export class ClearFeatureState {
    static readonly type = '[Feature] Clear state';
}
```

```typescript
// feature/stores/feature/feature.store.ts
import { inject, Injectable } from '@angular/core';
import { catchError, of, tap } from 'rxjs';
import { Action, Selector, State, StateContext } from '@ngxs/store';

import { ErrorHandlerService } from '../../../core/modules/http-error/services/error-handler.service';
import { Feature } from '../../models/feature.model';
import { FeatureService } from '../../services/feature.service';
import { ClearFeatureState, DeleteFeature, FetchFeatures } from './feature.actions';
// Direct imports — never an index.ts barrel

export interface FeatureStateModel {
    features: Feature[];
    selected: Feature | undefined;
}

const defaultState: FeatureStateModel = { features: [], selected: undefined };

@State<FeatureStateModel>({ name: 'feature', defaults: { ...defaultState } })
@Injectable()
export class FeatureState {

    private readonly featureService = inject(FeatureService);
    private readonly errorHandlerService = inject(ErrorHandlerService);

    //#region Selectors
    @Selector() static features(s: FeatureStateModel) { return s.features; }
    @Selector() static selected(s: FeatureStateModel) { return s.selected; }
    //#endregion

    //#region Actions
    @Action(ClearFeatureState)
    clear(ctx: StateContext<FeatureStateModel>) { ctx.setState({ ...defaultState }); }

    @Action(FetchFeatures)
    fetchAll(ctx: StateContext<FeatureStateModel>) {
        return this.featureService.getAll().pipe(
            tap(features => ctx.patchState({ features })),
            catchError(err => { this.errorHandlerService.displayError('FEATURE.FETCH_ERROR'); return of(err); })
        );
    }

    @Action(DeleteFeature)
    delete(ctx: StateContext<FeatureStateModel>, { id }: DeleteFeature) {
        return this.featureService.delete(id).pipe(
            tap(() => {
                ctx.patchState({ features: ctx.getState().features.filter(f => f.id !== id) });
                this.errorHandlerService.displaySuccess('FEATURE.DELETE_SUCCESS');
            }),
            catchError(err => { this.errorHandlerService.displayError('FEATURE.DELETE_ERROR'); return of(err); })
        );
    }
    //#endregion
}
```

### Phase 6 — Lazy routing + Service + Model

> ⚠️ **Routing rule**: `loadComponent: () => import(...)` everywhere · `export default` mandatory · `canDeactivate: [unsavedChangesGuard]` on every route with a form

```typescript
// feature/feature.routes.ts
import { Route } from '@angular/router';
import { unsavedChangesGuard } from '../shared/guards/unsaved-changes.guard';

const routes: Route[] = [
    { path: '', loadComponent: () => import('./containers/feature-list/feature-list.component') },
    {
        path: 'create',
        loadComponent: () => import('./containers/feature-edit/feature-edit.component'),
        canDeactivate: [unsavedChangesGuard],
        data: { update: false }
    },
    {
        path: ':id/update',
        loadComponent: () => import('./containers/feature-edit/feature-edit.component'),
        canDeactivate: [unsavedChangesGuard],
        data: { update: true }
    }
];
export default routes;
```

```typescript
// feature/services/feature.service.ts
import { inject, Injectable } from '@angular/core';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { HandleHttpErrors, ExcludeHttpErrorsHandling } from '../../core/modules/http-error/decorators/manage-http-errors.decorator';
import { SHOW_LOADER } from '../../core/modules/loader/loader.interceptor';
import { Feature } from '../models/feature.model';
import { FeatureServiceGen } from '@org/feature-api'; // adapt per project

@HandleHttpErrors()
@Injectable({ providedIn: 'root' })
export class FeatureService {
    private readonly api = inject(FeatureServiceGen);

    public getAll(): Observable<Feature[]> {
        return this.api.getAll(
            {},
            new HttpContext().set(SHOW_LOADER, true)
        ).pipe(map(dtos => dtos.map(Feature.fromDto)));
    }

    public delete(id: string): Observable<void> {
        return this.api.delete({ id });
    }

    @ExcludeHttpErrorsHandling([404])
    public getByIdOrNull(id: string): Observable<Feature | null> {
        return this.api.getById({ id }).pipe(map(Feature.fromDto));
    }
}
```

```typescript
// feature/models/feature.model.ts — exact project pattern: !assertions + constructor spread
import { FeatureDto } from '@org/feature-api'; // adapt per project

export class Feature {
    id!: string;
    name!: string;
    active!: boolean;

    constructor(base?: Partial<Feature>) {
        if (base) {
            Object.assign(this, base);
        }
    }

    public static fromDto(dto: FeatureDto): Feature {
        return new Feature({
            id: dto.id,
            name: dto.name,
            active: dto.active ?? true,
        });
    }
}
```

```typescript
// feature/containers/feature-edit/feature-edit.component.ts — Reactive Forms
// Pattern: FormGroup + FormControl without FormBuilder — Validators as an options object

import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { IHasUnsavedChanges } from '../../shared/guards/unsaved-changes.guard';

@Component({
    selector: 'app-feature-edit',
    templateUrl: './feature-edit.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule]
})
export class FeatureEditComponent implements OnInit, IHasUnsavedChanges {

    //#region Injections
    private readonly route = inject(ActivatedRoute);
    //#endregion

    protected form = new FormGroup({
        name: new FormControl<string>('', { validators: [Validators.required, Validators.maxLength(100)] }),
        active: new FormControl<boolean>(true),
    });

    // IHasUnsavedChanges contract — used by unsavedChangesGuard
    $hasUnsavedChanges = computed(() => this.form.dirty);

    ngOnInit(): void {
        const isUpdate = this.route.snapshot.data['update'] as boolean;
        if (isUpdate) { /* load data via rxResource or dispatch */ }
    }
}
export default FeatureEditComponent;
```

### Phase 7 — Accessibility + Tests

> ⚠️ **a11y rule**: linked labels (`for`/`id`), ARIA on interactive elements with no text, `role="alert"` for error messages

```typescript
// Vitest — Angular component test
import { describe, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { FeatureCardComponent } from './feature-card.component';

describe('FeatureCardComponent', () => {
    it('should emit onDelete when delete button clicked', () => {
        const fixture = TestBed.createComponent(FeatureCardComponent);
        fixture.componentRef.setInput('feature', { id: '1', name: 'Test', active: true });
        const spy = vi.fn();
        fixture.componentInstance.onDelete.subscribe(spy);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('[data-testid="delete-btn"]').click();
        expect(spy).toHaveBeenCalledWith('1');
    });
});
```

### Phase 8 — Conditional persistence

- **If invoked from `frontend-agent`**: return artifacts in Markdown.
- **If invoked standalone**: write the files directly into `src/app/<feature>/`.

### Phase 9 — Memory

> ⚠️ Skip if invoked from `frontend-agent`.

Record in the **current project's** `.claude/frontend-knowledge.md` (never in `~/.claude/`, which is the versioned, shared configuration): Angular version + UI library + state management + project-specific conventions.
