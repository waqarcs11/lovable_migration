# Lovable → React + Laravel + MySQL Migration Plan

**Application:** Assess-Weave (Analytics Platform)  
**Source:** Lovable-exported app (React + Vite + Supabase + Edge Functions)  
**Target:** React frontend, Laravel backend API, MySQL database  
**Status:** Analysis complete — awaiting approval before implementation

---

## 1. Full Inventory

### 1.1 Pages

| Route | Component | Layout | Protected |
|-------|-----------|--------|-----------|
| `/` | Index | Full bleed | No (redirects to `/dashboard` if logged in) |
| `/auth` | Auth | Full bleed | No |
| `/signup` | Signup | Full bleed | No |
| `/reset-password` | ResetPassword | Full bleed | No |
| `/signup-success` | SignupSuccess | Full bleed | No |
| `/sso/callback` | SSOCallback | Full bleed | No |
| `/dashboard` | Dashboard | Sidebar + header | Yes |
| `/assessment` | Assessment | Sidebar + header | Yes |
| `/playbook` | Playbook | Sidebar + header | Yes |
| `/admin` | PlaybookAdmin | Sidebar + header | Yes |
| `/initiatives` | Initiatives | Sidebar + header | Yes |
| `/organization` | Organization | Sidebar + header | Yes |
| `/survey` | Survey | Sidebar + header | Yes |
| `/metrics` | Metrics (→ MetricsWorkspace) | Sidebar + header | Yes |
| `/metrics/:id` | MetricDetailPage | Sidebar only | Yes |
| `/present` | Present | Sidebar + header | Yes |
| `/settings` | Settings | Full (no sidebar) | Yes |
| `/callback` | JiraCallback (OAuth) | N/A | No |
| `/s/:publicId` | PublicSurvey | Full bleed | No |
| `*` | NotFound | N/A | No |

**Redirects:**
- `/metric-analyst/suggestions` → `/metrics`
- `/metrics/governance/overlaps` → `/metrics`

**Commented out:** `/team` (Team page)

---

### 1.2 Components

#### Feature Components (`src/components/`)

| Component | Purpose |
|-----------|---------|
| AppSidebar | Nav, nav groups, user menu, sign out |
| ProtectedRoute | Auth guard; redirects to `/auth` when unauthenticated |
| GlobalSearch | Search initiatives, modules, categories, LOBs, topics (Supabase) |
| ChatWidget | Contextual chat (placeholder; no backend) |
| MetricsWorkspace | Tabs: Metrics, Suggestions, Overlap Review |
| SuggestionsInbox | Metric suggestion review |
| OverlapReviewQueue | Overlap review |
| MetricDetail | Metric detail view |
| AssessmentDashboard | Assessment UI |
| UnifiedCategoryManager | Category management |
| PlaybookInstallWizard | Playbook install flow |
| PlaybookCloneDialog | Clone playbook |
| PlaybookDetailDialog | Playbook details |
| PlaybookEditor | Edit playbook |
| PlaybookPublishDialog | Publish playbook to GitHub |
| PlaybookRestoreDialog | Restore from GitHub |
| PlaybookPresentationManager | Presentation templates |
| InitiativeDetailSidebar | Initiative details + AI suggestions |
| GitHubIntegration | GitHub connection |
| JiraIntegration | Jira connection |
| WebToLeadForm | Lead capture form |
| LOBInitiativesReport | LOB initiatives report |
| RadarChart | Radar chart |
| PricingCards | Pricing display |
| UpgradeDialog | Upgrade modal |
| TaxonomyManager | Taxonomy management |

#### Survey (`src/components/survey/`)
- SurveyBuilder, SurveyCreateDialog, SurveyCloneDialog
- SurveyQuestionEditor
- SurveyResponsesDashboard, SurveySeriesComparison
- TextResponseCard, TextResponseAISummary

#### Presentation (`src/components/presentation/`)
- PlatformSlide, RoadmapSlide, AssessmentSlide, VisionSlide
- ArtifactPicker, PresentationControls

#### Metrics (`src/components/metrics/`)
- SmartImportDialog, CSVImportWizard, DataToolsProImportDialog
- MetricsWalkthrough

#### UI Primitives (`src/components/ui/`)
- accordion, button, card, chart, checkbox, collapsible, command, dialog
- dropdown-menu, form, input, label, pagination, popover, progress
- radio-group, scroll-area, select, separator, sheet, sidebar, skeleton
- slider, switch, table, tabs, textarea, theme-provider, theme-toggle
- toast, toaster, tooltip

---

### 1.3 Routes Summary

**Public:** `/`, `/auth`, `/signup`, `/reset-password`, `/signup-success`, `/sso/callback`, `/s/:publicId`, `/callback`  
**Protected:** `/dashboard`, `/assessment`, `/playbook`, `/admin`, `/initiatives`, `/organization`, `/survey`, `/metrics`, `/metrics/:id`, `/present`, `/settings`

---

### 1.4 Forms

| Form | Location | Handler | Backend |
|------|----------|---------|---------|
| Auth sign-in | Auth.tsx | `handleSignIn` | Supabase auth |
| Auth reset password | Auth.tsx | `handleResetPassword` | `password-reset` edge fn |
| Signup | Signup.tsx | `handleSignUp` | `secure-signup` edge fn |
| Reset password | ResetPassword.tsx | `handleResetPassword` | Supabase `updateUser` |
| Public survey submit | PublicSurvey.tsx | `handleSubmit` | `survey-submit` (fetch) |
| Survey create | SurveyCreateDialog | `handleSubmit` | useSurveys (Supabase) |
| Survey clone | SurveyCloneDialog | `handleSubmit` | useSurveys |
| WebToLeadForm | WebToLeadForm.tsx | Submit | (inline) |
| Metric form | MetricsWorkspace | `handleSave` | useMetrics |
| Variant form | MetricsWorkspace | `handleSave` | useMetrics |
| Initiative add/edit | Initiatives.tsx | `handleSaveInitiative` | Supabase |
| Organization LOB | Organization.tsx | Dialog handlers | Supabase |
| Playbook editor | PlaybookEditor | Various | usePlaybooks |

**Validation:**
- `formValidation.ts`: Zod schemas (Assessment, Chat, Search, UserPreferences, Export)
- `inputValidation.ts`: `validateTextInput`, `validateEmail`, `validateAssessmentScore`
- `emailDomainValidation.ts`: B2B email check

---

### 1.5 Data Flows

**Data sources:**
- **Supabase (PostgreSQL):** All primary data via `supabase.from(...)`
- **Supabase Auth:** JWT, `auth.users`
- **Edge functions:** Auth, AI, payments, integrations

**React Query hooks:**
- useSurveys, useMetrics, useAssessment, usePlaybooks, useInstalledPlaybooks
- usePresentations, useCategories, useInitiatives
- useGitHubConnections, useMetricSimilarity, useAssessmentVersions
- useMetricPermissions, useSubscription, usePlaybookPresentationTemplates

**Tenant/team context:**
- `profiles.tenant_id` and `get_current_user_tenant_id_safe()` for RLS
- Metrics use `team_id` (same as tenant_id)
- `organization_memberships` for multi-tenant

---

## 2. Mock Data, Hardcoded JSON, and Frontend-Only Logic

### 2.1 Marketing / Static Content

| Location | Data |
|----------|------|
| Index.tsx | `features`, `whatItIs`, `whatItIsNot`, `whoIsFor`, `outcomes` |
| lib/constants.ts | `INDUSTRIES` |
| Playbook.tsx | `FEATURED_PARTNERS`, `INDUSTRY_LABELS` |

### 2.2 Demo / Placeholder Data

| Location | Data |
|----------|------|
| Team.tsx | `teamMembers` (6 hardcoded) |
| PlaybookEditor.tsx | `CATEGORIES` |
| PlaybookCloneDialog.tsx | `INDUSTRY_OPTIONS` |
| PlaybookDetailDialog.tsx | `STANDARD_INCLUSIONS` |
| MetricDetail.tsx | `GOVERNANCE_STATUSES`, `VARIANT_SOURCE_TYPES`, `ALIAS_TYPES` |
| MetricsWorkspace.tsx | `GOV_STATUS_COLORS` |
| OverlapReviewQueue.tsx | `STATUS_OPTIONS` |
| PlaybookPresentationManager.tsx | `ARTIFACT_TYPES` |
| PlaybookInstallWizard.tsx | `STEPS` |
| MetricsWalkthrough.tsx | `STEPS` |
| RoadmapSlide.tsx | `CATEGORY_ICONS`, `VALUE_ICONS` |
| PlatformSlide.tsx | `DOMAIN_ICONS` |
| VisionSlide.tsx | `icons` |
| ArtifactPicker.tsx | `artifactTypes` |
| PricingCards.tsx | `currentPlanOrder` |
| Dashboard.tsx | `categories` (assessment categories) |

### 2.3 Config / Validation

| Location | Data |
|----------|------|
| emailDomainValidation.ts | `BLOCKED_EMAIL_DOMAINS` |
| securityMonitoring.ts | `xssPatterns` |

### 2.4 Frontend-Only Business Logic (Candidates for Backend)

| Logic | Location | Recommendation |
|-------|----------|----------------|
| Metric similarity scoring | `metricSimilarity.ts` | Move to Laravel service/controller |
| Initiative CSV/PDF export | initiativeExports, LOBInitiativesReport | Move to API endpoints |
| Version tag generation (`YYYYMMDD-NN`) | useAssessmentVersions | Move to backend |
| Merge metrics, alias updates | useMetrics | Keep transactional in Laravel |
| Feature gating (plan checks) | useFeatureGating | Keep; driven by API subscription data |
| Email domain validation | emailDomainValidation | Keep on backend as well (defense in depth) |
| Security / XSS checks | securityMonitoring | Keep frontend; add server-side validation |

---

## 3. Proposed Laravel Domain Models and MySQL Tables

### 3.1 Core Models

| Laravel Model | MySQL Table | Notes |
|---------------|-------------|-------|
| User | users | Replaces `auth.users`; Laravel auth |
| Tenant | tenants | Same concept as Supabase tenants |
| Profile | profiles | `user_id`, `tenant_id`, `email`, `first_name`, `last_name` |
| OrganizationMembership | organization_memberships | `user_id`, `tenant_id`, `role`, `is_active` |

### 3.2 Assessment

| Model | Table | Notes |
|-------|-------|-------|
| AssessmentModule | assessment_modules | `id` (text), `name`, `category`, `description`, `sort_order` |
| AssessmentResult | assessment_results | `tenant_id`, `user_id`, `module_id`, `existence_score`, `execution_score`, `completed` |
| TenantAssessmentModule | tenant_assessment_modules | Tenant-customized modules |
| AssessmentVersion | assessment_versions | GitHub-published versions |

### 3.3 Surveys

| Model | Table | Notes |
|-------|-------|-------|
| Survey | surveys | `tenant_id`, `public_id`, `title`, `initiative_id`, `collect_*`, etc. |
| SurveyQuestion | survey_questions | `survey_id`, `question_text`, `question_type`, `options` (JSON) |
| SurveyResponse | survey_responses | `survey_id`, respondent metadata |
| SurveyAnswer | survey_answers | `response_id`, `question_id`, answer fields |
| SurveyAiSummary | survey_ai_summaries | AI-generated summaries |

### 3.4 Initiatives & Organization

| Model | Table | Notes |
|-------|-------|-------|
| Initiative | initiatives | `tenant_id`, `title`, `status`, `benefit_text`, etc. |
| InitiativeLineOfBusiness | initiative_lines_of_business | Pivot |
| InitiativeTopic | initiative_topics | Pivot |
| InitiativeCategory | initiative_categories | Pivot |
| LineOfBusiness | lines_of_business | `tenant_id`, `name` |
| Category | categories | `tenant_id`, `name`, `category_type` |
| Topic | topics | (if separate; or part of categories) |

### 3.5 Metrics

| Model | Table | Notes |
|-------|-------|-------|
| Metric | metrics | `team_id`, `canonical_name`, `business_definition`, `governance_status` |
| MetricVariant | metric_variants | `metric_id`, `system_of_record`, `source_type` |
| Alias | aliases | `team_id`, `alias_name`, `alias_type` |
| MetricAlias | metric_aliases | Pivot metric/alias |
| MetricImportSession | metric_import_sessions | `team_id`, `tool_context`, `status` |
| MetricSuggestion | metric_suggestions | `session_id`, `suggested_*`, `recommended_action` |
| MetricOverlap | metric_overlaps | `metric_id_a`, `metric_id_b`, `similarity_score` |
| DecisionLog | decision_logs | Audit trail |
| MetricPermission | metric_permissions | Per-user permissions |
| MetricFeedback | metric_feedback | User feedback |

### 3.6 Playbooks

| Model | Table | Notes |
|-------|-------|-------|
| Playbook | playbooks | `owner_id`, `owner_tenant_id` |
| PlaybookModule | playbook_modules | `playbook_id` |
| InstalledPlaybook | installed_playbooks | `tenant_id` |
| PlaybookLobMapping | playbook_lob_mappings | |
| PlaybookTopicMapping | playbook_topic_mappings | |
| PlaybookPresentationTemplate | playbook_presentation_templates | |
| PlaybookPresentationTemplateArtifact | playbook_presentation_template_artifacts | |

### 3.7 Presentations

| Model | Table | Notes |
|-------|-------|-------|
| Presentation | presentations | `tenant_id`, `theme`, `primary_color`, `secondary_color` |
| PresentationArtifact | presentation_artifacts | `presentation_id`, `artifact_type`, `config` (JSON) |

### 3.8 Integrations

| Model | Table | Notes |
|-------|-------|-------|
| GitHubConnection | github_connections_safe | `tenant_id`, `connection_type`, `repository_owner`, `repository_name` |
| JiraConnection | jira_connections | OAuth tokens, tenant |
| Subscription | subscriptions | Stripe, `tenant_id`, plan |

### 3.9 Enums (PHP enums or string columns)

- `governance_status`, `variant_source_type`, `alias_type`, `suggestion_action`, `suggestion_status`
- `overlap_status`, `overlap_resolution`, `survey_question_type`

### 3.10 Schema Migration Notes

- PostgreSQL UUID → MySQL `CHAR(36)` or `uuid` (MySQL 8.0.13+)
- PostgreSQL JSONB → MySQL `JSON`
- PostgreSQL ENUMs → MySQL `ENUM` or `VARCHAR` with validation
- `auth.users` → Laravel `users` table
- RLS policies → Laravel policies / middleware
- `get_current_user_tenant_id_safe()` → Laravel `auth()->user()->tenant_id` or similar

---

## 4. Proposed API Routes Grouped by Module

### 4.1 Auth

| Method | Route | Action |
|--------|-------|--------|
| POST | /api/auth/register | secure-signup equivalent |
| POST | /api/auth/login | signInWithPassword |
| POST | /api/auth/logout | signOut |
| POST | /api/auth/forgot-password | password-reset |
| POST | /api/auth/reset-password | updateUser password |
| GET | /api/auth/user | Current user + profile |
| POST | /api/auth/sso/callback | Stytch SSO validation |

### 4.2 Tenants & Profiles

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/tenant | Current tenant |
| GET | /api/profile | Current profile |
| PATCH | /api/profile | Update profile |

### 4.3 Assessment

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/assessment/modules | List modules |
| GET | /api/assessment/results | List results |
| POST | /api/assessment/results | Upsert result |
| GET | /api/assessment/versions | List versions |
| POST | /api/assessment/versions | Create version |
| POST | /api/assessment/github-sync | GitHub sync |

### 4.4 Surveys

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/surveys | List surveys |
| POST | /api/surveys | Create survey |
| GET | /api/surveys/{id} | Get survey |
| PATCH | /api/surveys/{id} | Update survey |
| DELETE | /api/surveys/{id} | Delete survey |
| GET | /api/surveys/public/{publicId} | Public survey (no auth) |
| POST | /api/surveys/public/{publicId}/submit | Submit response (no auth) |
| GET | /api/surveys/{id}/questions | Questions |
| POST | /api/surveys/{id}/questions | Create/update questions |
| GET | /api/surveys/{id}/responses | Responses |
| POST | /api/surveys/{id}/ai-generate | AI generate questions |
| POST | /api/surveys/ai-content | AI content |
| POST | /api/surveys/ai-summarize | AI summarize text responses |

### 4.5 Initiatives

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/initiatives | List |
| POST | /api/initiatives | Create |
| GET | /api/initiatives/{id} | Get |
| PATCH | /api/initiatives/{id} | Update |
| DELETE | /api/initiatives/{id} | Delete |
| POST | /api/initiatives/{id}/ai-suggest | AI suggestions |

### 4.6 Organization (LOB, Categories)

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/lines-of-business | List |
| POST | /api/lines-of-business | Create |
| PATCH | /api/lines-of-business/{id} | Update |
| DELETE | /api/lines-of-business/{id} | Delete |
| GET | /api/categories | List |
| POST | /api/categories | Create |
| PATCH | /api/categories/{id} | Update |
| DELETE | /api/categories/{id} | Delete |

### 4.7 Metrics

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/metrics | List metrics, variants, aliases |
| POST | /api/metrics | Create metric |
| GET | /api/metrics/{id} | Get metric detail |
| PATCH | /api/metrics/{id} | Update metric |
| DELETE | /api/metrics/{id} | Delete metric |
| POST | /api/metrics/merge | Merge metrics |
| GET | /api/metric-suggestions | List suggestions |
| PATCH | /api/metric-suggestions/{id} | Update suggestion |
| GET | /api/metric-overlaps | List overlaps |
| PATCH | /api/metric-overlaps/{id} | Resolve overlap |
| GET | /api/metric-permissions | User permissions |
| POST | /api/metrics/ai-parse | AI parse metric text |
| POST | /api/metrics/import | CSV import (create session + suggestions) |

### 4.8 Playbooks

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/playbooks | List (public + tenant) |
| POST | /api/playbooks | Create |
| GET | /api/playbooks/{id} | Get |
| PATCH | /api/playbooks/{id} | Update |
| DELETE | /api/playbooks/{id} | Delete |
| GET | /api/installed-playbooks | List installed |
| POST | /api/installed-playbooks | Install |
| POST | /api/playbooks/{id}/publish | Publish to GitHub |
| POST | /api/playbooks/restore | Restore from GitHub |
| GET | /api/playbook-presentation-templates | List |
| POST | /api/playbook-presentation-templates | Create |
| PATCH | /api/playbook-presentation-templates/{id} | Update |

### 4.9 Presentations

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/presentations | List |
| POST | /api/presentations | Create |
| GET | /api/presentations/{id} | Get |
| PATCH | /api/presentations/{id} | Update |
| DELETE | /api/presentations/{id} | Delete |
| GET | /api/presentations/{id}/artifacts | List artifacts |
| POST | /api/presentations/{id}/artifacts | Create artifact |
| PATCH | /api/presentations/{id}/artifacts/{aid} | Update artifact |

### 4.10 Integrations

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/github/connections | List |
| POST | /api/github/connect | Connect |
| POST | /api/github/sync | Sync |
| GET | /api/jira/connections | List |
| POST | /api/jira/oauth/initiate | Start OAuth |
| GET | /api/jira/callback | OAuth callback |
| POST | /api/jira/refresh-token | Refresh token |
| POST | /api/jira/sync/projects | Sync projects |
| POST | /api/jira/sync/epics | Sync epics |

### 4.11 Subscription

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/subscription | Check subscription |
| POST | /api/subscription/checkout | Create Stripe checkout |
| POST | /api/subscription/portal | Customer portal |

### 4.12 Search

| Method | Route | Action |
|--------|-------|--------|
| GET | /api/search?q= | Global search (initiatives, modules, categories, LOBs, topics) |

---

## 5. Auth Migration Plan

### 5.1 Current Auth Stack

- **Supabase Auth:** `signInWithPassword`, `signOut`, JWT
- **Signup:** `secure-signup` edge function (email enumeration protection)
- **Password reset:** `password-reset` edge function
- **SSO:** Stytch → `stytch-auth` edge function → Supabase session
- **Session storage:** Supabase uses `localStorage`; Stytch uses `sessionStorage`
- **Protected routes:** `ProtectedRoute` + `useAuth`

### 5.2 Target Auth Stack (Laravel)

- **Laravel Sanctum** (SPA authentication) or **Laravel Fortify** + **Sanctum**
- **Email/password:** Laravel `Auth` + `Hash`
- **Password reset:** Laravel `Password::sendResetLink` + `reset` route
- **SSO:** Keep Stytch; add Laravel route that validates Stytch token and creates/updates Laravel user + issues Sanctum token
- **Signup:** Laravel controller with email enumeration protection (rate limit, generic messages)
- **Tenant context:** Store `tenant_id` on `users` or `profiles`; include in token/session

### 5.3 Migration Steps

1. **Create Laravel auth scaffolding**
   - `users` table (email, password, etc.)
   - `profiles` and `tenants` with `user_id`/`tenant_id`
   - Sanctum for API tokens

2. **Implement auth endpoints**
   - POST `/api/auth/register` (secure-signup equivalent)
   - POST `/api/auth/login`
   - POST `/api/auth/logout`
   - POST `/api/auth/forgot-password`
   - POST `/api/auth/reset-password`
   - GET `/api/auth/user`

3. **Stytch SSO integration**
   - POST `/api/auth/sso/callback` receives Stytch tokens
   - Validates with Stytch API (or reuse `stytch-auth` logic in Laravel)
   - Create/update user, link to tenant, issue Sanctum token

4. **Frontend changes**
   - Replace `supabase.auth` with `axios`/`fetch` calls to Laravel API
   - Store token (e.g. in `localStorage` or httpOnly cookie)
   - Update `useAuth` to use new API
   - `ProtectedRoute` checks token validity via API or decode

5. **Data migration**
   - Export `auth.users` and `profiles` from Supabase
   - Import into Laravel `users` and `profiles` (hash passwords or force reset)
   - Map Supabase `user_id` to new Laravel `user_id` where needed

### 5.4 Risks

- **Password hashing:** Supabase uses different hashing; users will need to reset or use custom password verification during migration
- **SSO users:** Ensure Stytch user IDs are mapped; avoid duplicate accounts
- **Session overlap:** During cutover, Supabase and Laravel sessions will differ; plan for downtime or dual-write

---

## 6. Risks, Blockers, and Dependencies

### 6.1 High Risk

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Supabase RLS → Laravel policy parity** | Data leakage or over-restriction | Audit all RLS policies; implement equivalent Laravel policies/middleware |
| **Multi-tenant complexity** | Wrong tenant data exposed | Centralize tenant resolution; test `get_active_tenant_id` equivalent |
| **PostgreSQL → MySQL differences** | Data loss, type mismatches | Use Laravel migrations; test JSON, UUID, ENUM handling |
| **Auth session cutover** | Users logged out, confusion | Communicate; optionally support both Supabase and Laravel auth during transition |
| **Edge function logic** | Missing behavior | Reimplement each edge function as Laravel controller/job |

### 6.2 Blockers

| Blocker | Dependency |
|---------|------------|
| Stytch API keys | Required for SSO |
| Stripe keys | Required for subscription |
| GitHub OAuth / tokens | Required for playbook publish/restore |
| Jira OAuth | Required for Jira integration |
| OpenAI/LLM API | Required for survey-ai-*, metrics-ai-parse, initiative-ai-suggest |
| Customer.io (if used) | Required for send-customerio-email |

### 6.3 Technical Dependencies

| Dependency | Notes |
|------------|-------|
| PostHog | Keep; update event payloads if needed |
| Turnstile/Captcha | Keep for signup/reset |
| Supabase URL hardcoded in PublicSurvey, useSurveys | Replace with Laravel API URL |

### 6.4 Data Migration Order

1. Tenants, users, profiles, organization_memberships
2. Categories, lines_of_business, topics
3. Initiatives + pivots
4. Assessment modules, results, versions
5. Surveys, questions, responses, answers, ai_summaries
6. Metrics, variants, aliases, suggestions, overlaps, decision_logs
7. Playbooks, modules, installed_playbooks, mappings
8. Presentations, artifacts
9. GitHub connections, Jira connections, subscriptions

---

## 7. Phased Migration Plan (Safest to Riskiest)

### Phase 1: Foundation (Low Risk)
- Set up Laravel project + MySQL
- Create migrations for all tables (no data)
- Implement auth: register, login, logout, forgot/reset password
- Frontend: swap Supabase auth for Laravel auth
- **Deliverable:** Users can sign up, log in, and use protected routes

### Phase 2: Read-Only Core (Low–Medium Risk)
- Implement read-only API for: tenants, profiles, categories, LOBs
- Implement read-only API for: initiatives, assessment modules/results
- Frontend: point hooks to Laravel API for reads only
- Keep Supabase for writes during this phase (dual-read)
- **Deliverable:** Dashboard, Assessment, Initiatives, Organization (read-only) work via Laravel

### Phase 3: Writes for Core (Medium Risk)
- Implement write API for: initiatives, assessment results, categories, LOBs
- Migrate data: tenants, users, profiles, initiatives, assessment, categories, LOBs
- Frontend: full CRUD via Laravel
- **Deliverable:** Core modules fully on Laravel; Supabase can be retired for these

### Phase 4: Surveys (Medium Risk)
- Implement survey API (CRUD, public survey, submit)
- Implement survey-ai-generate, survey-ai-content, survey-ai-summarize
- Migrate survey data
- Frontend: use Laravel for surveys
- **Deliverable:** Surveys fully on Laravel

### Phase 5: Metrics (Medium–High Risk)
- Implement metrics API (metrics, variants, aliases, suggestions, overlaps)
- Implement metrics-ai-parse
- Port metricSimilarity logic to Laravel
- Migrate metrics data
- **Deliverable:** Metrics module fully on Laravel

### Phase 6: Playbooks & Presentations (Medium Risk)
- Implement playbook API
- Implement presentation API
- Implement github-sync
- Migrate playbook/presentation data
- **Deliverable:** Playbook and Present modules on Laravel

### Phase 7: Integrations & Payments (High Risk)
- Implement GitHub, Jira integration API
- Implement subscription API (Stripe)
- Implement Stytch SSO callback
- **Deliverable:** All integrations on Laravel

### Phase 8: Decommission Supabase (High Risk)
- Remove Supabase client from frontend
- Remove all Supabase env vars
- Retire Supabase project
- **Deliverable:** Full cutover complete

---

## Summary

- **Pages:** 20 routes (18 active, 2 redirects)
- **Components:** 40+ feature components + 35+ UI primitives
- **Forms:** 15+ forms across auth, survey, metrics, initiatives, etc.
- **Supabase tables:** 40+ tables
- **Edge functions to reimplement:** 14 (auth, AI, GitHub, Jira, Stripe, etc.)
- **Proposed API routes:** 80+ endpoints
- **Migration:** 8 phases from foundation to full cutover

No code changes have been made. Awaiting your approval before implementation.
