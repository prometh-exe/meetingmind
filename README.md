# AI Meeting Intelligence Platform

An AI-powered platform that transforms raw meeting transcripts into structured, actionable intelligence reports through an 8-agent sequential pipeline.

![MeetingMind App Demo](demo.webp)

## Table of Contents

- [Quick Start](#quick-start)
- [Project Overview](#project-overview)
- [System Architecture](#system-architecture)
- [Agent Pipeline — Deep Dive](#agent-pipeline--deep-dive)
- [Data Schema](#data-schema)
- [Backend Architecture](#backend-architecture)
- [Frontend Architecture](#frontend-architecture)
- [API Reference](#api-reference)
- [Error Handling Strategy](#error-handling-strategy)
- [User Workflow](#user-workflow)
- [File Structure](#file-structure)
- [Configuration](#configuration)
- [Technology Stack](#technology-stack)

---

## Quick Start

### Prerequisites

- **Node.js 18+**
- **npm 9+**

### Setup

```bash
# Clone & enter project
cd meeting-notes

# Backend
cd backend
cp .env.example .env    # Demo mode is ON by default
npm install
npm start               # → http://localhost:3001

# Frontend (new terminal)
cd frontend
npm install
npm run dev             # → http://localhost:5173
```

Open http://localhost:5173, click **Load Sample**, then **Analyze Transcript**.

### curl Example

```bash
curl -X POST http://localhost:3001/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"transcript": "Sarah: Let us discuss the Q2 roadmap. We need to prioritize the mobile launch. James: I agree, the mobile app should be our top priority this quarter. We should target a June release. Sarah: Agreed. James, can you draft a project plan by Friday? James: Sure, I will have the plan ready by end of week. Sarah: We also need to address the backend performance issues. Marcus, can you look into the database optimization? Marcus: I have been investigating this already. The main bottleneck is the query layer. I will implement connection pooling and query caching this sprint. Sarah: Good. Let us also discuss the hiring plan. We need two more frontend developers. James: I will coordinate with HR to post the job listings. Lisa: I can help with the technical screening process. Sarah: Perfect. So to summarize - James owns the project plan, Marcus handles performance optimization, and we are moving forward with hiring two frontend engineers. Let us reconvene next Tuesday."}'
```

---

## Project Overview

### Problem Statement

Professionals attending meetings face three critical problems:
1. **Missed takeaways** — Important decisions and context are lost
2. **Inconsistent notes** — Each person captures different (often incomplete) information
3. **Forgotten action items** — Tasks discussed are never tracked or assigned accountability

### Solution

An AI-powered platform where a user pastes a raw meeting transcript, and **8 specialized AI agents** process it through a sequential pipeline to produce a **fully structured, actionable report** — including decisions, action items with owners and deadlines, risks, speaker insights, and an executive summary.

### Success Metric

> A user pastes a transcript and within 30 seconds has a shareable, actionable report they trust completely.

### Core Capabilities

```mermaid
mindmap
  root((Meeting Intelligence))
    Speaker Analysis
      Identity Resolution
      Alias Detection
      Role Inference
      Speaking Weight
    Structure Analysis
      Phase Segmentation
      Sentiment Detection
      Discussion Arc
    Decision Extraction
      Finalized Decisions Only
      Impact Rating
      Source Quotes
    Action Items
      Explicit & Implicit
      Verb-First Rewriting
      Owner Assignment
      Priority Scoring
      Deadline Extraction
    Risk Assessment
      Blockers
      Dependency Analysis
      Mitigation Suggestions
    Executive Summary
      C-Suite Ready
      Speaker Insights
      Follow-up Topics
    Quality Gate
      Validation
      Deduplication
      Normalization
    Export
      JSON
      Markdown
      CSV
```

---

## System Architecture

### High-Level Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend — React 18 + Vite + Tailwind"]
        UI[TranscriptInput] -->|paste transcript| CTX[MeetingContext]
        CTX -->|dispatch| HOOK[useAnalyze Hook]
        HOOK -->|fetch + SSE| API
        HOOK -->|trace events| PV[ProcessingView]
        HOOK -->|final report| RD[ReportDashboard]
        RD --> SC[SummaryCard]
        RD --> AIT[ActionItemsTable]
        RD --> DP[DecisionsPanel]
        RD --> SI[SpeakerInsights]
        RD --> RP[RisksPanel]
        RD --> EM[ExportMenu]
    end

    subgraph Server["Backend — Node.js + Express"]
        API[REST API + SSE] -->|POST /api/analyze| PIPE[Pipeline Orchestrator]
        PIPE -->|sequential| A1[Agent 1: Speaker ID]
        A1 --> A2[Agent 2: Context]
        A2 --> A3[Agent 3: Decisions]
        A3 --> A4[Agent 4: Actions]
        A4 --> A5[Agent 5: Ownership]
        A4 --> A6[Agent 6: Priority]
        A5 --> MERGE[Merge]
        A6 --> MERGE
        MERGE --> A7[Agent 7: Summary]
        A7 --> A8[Agent 8: Validation]
        A8 -->|report| DB[(SQLite)]
        A8 -->|report| API
    end

    subgraph LLM["LLM Provider"]
        OAI[OpenAI API / Demo Mode]
    end

    A1 & A2 & A3 & A4 & A5 & A6 & A7 -.->|LLM calls| OAI

    style Client fill:#1e1b4b,stroke:#8b5cf6,color:#e2e8f0
    style Server fill:#0f172a,stroke:#34d399,color:#e2e8f0
    style LLM fill:#172033,stroke:#fbbf24,color:#e2e8f0
```

### Request-Response Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API as Express API
    participant Pipeline
    participant Agents as 8 AI Agents
    participant LLM as OpenAI / Demo
    participant DB as SQLite

    User->>Frontend: Paste transcript & click Analyze
    Frontend->>API: POST /api/analyze (SSE)
    API->>Pipeline: runPipeline(transcript, onTrace)

    loop For each Agent (1→8)
        Pipeline->>Agents: agent(transcript, accumulatedState)
        Agents->>LLM: LLM call with system prompt
        LLM-->>Agents: JSON response
        Agents-->>Pipeline: partial state + trace entry
        Pipeline-->>API: onTrace(traceEntry)
        API-->>Frontend: SSE event: { type: "trace" }
        Frontend-->>User: Update ProcessingView
    end

    Pipeline-->>API: Complete report
    API->>DB: saveMeeting(title, report)
    API-->>Frontend: SSE event: { type: "complete" }
    Frontend-->>User: Render ReportDashboard
```

---

## Agent Pipeline — Deep Dive

### Pipeline Flow

```mermaid
flowchart TD
    T["📄 Raw Transcript"] --> A1

    A1["👥 Agent 1 — Speaker Identification<br/><i>extracts participants[], aliases, roles, weights</i>"]
    A1 --> A2

    A2["🧩 Agent 2 — Context & Structure<br/><i>segment_map, sentiment, discussion arc</i>"]
    A2 --> A3

    A3["⚖️ Agent 3 — Decision Extraction<br/><i>key_decisions[], source quotes, impact</i>"]
    A3 --> A4

    A4["📋 Agent 4 — Action Extraction<br/><i>action_items[] (no owner/priority yet)</i>"]
    A4 --> FORK{{"Parallel Fork"}}

    FORK --> A5["🎯 Agent 5 — Ownership<br/><i>owner_id, collaborators[]</i>"]
    FORK --> A6["🔥 Agent 6 — Priority & Deadline<br/><i>priority, deadline, risks[]</i>"]

    A5 --> JOIN{{"Merge Results"}}
    A6 --> JOIN

    JOIN --> A7["📝 Agent 7 — Summarization<br/><i>executive summary, speaker_insights[]</i>"]
    A7 --> A8

    A8["✅ Agent 8 — Validation & Quality Gate<br/><i>corrections, removals, normalization</i>"]
    A8 --> R["📊 Final Report"]

    style A1 fill:#4c1d95,stroke:#8b5cf6,color:#fff
    style A2 fill:#1e3a5f,stroke:#38bdf8,color:#fff
    style A3 fill:#78350f,stroke:#fbbf24,color:#fff
    style A4 fill:#064e3b,stroke:#34d399,color:#fff
    style A5 fill:#831843,stroke:#fb7185,color:#fff
    style A6 fill:#7c2d12,stroke:#fb923c,color:#fff
    style A7 fill:#0c4a6e,stroke:#38bdf8,color:#fff
    style A8 fill:#14532d,stroke:#4ade80,color:#fff
    style T fill:#334155,stroke:#94a3b8,color:#fff
    style R fill:#334155,stroke:#94a3b8,color:#fff
    style FORK fill:#1e293b,stroke:#64748b,color:#cbd5e1
    style JOIN fill:#1e293b,stroke:#64748b,color:#cbd5e1
```

### State Accumulation

Each agent receives the **full accumulated state** from all prior agents and writes only its designated fields. No agent overwrites another's data (except Agent 8, the Validation gate).

```mermaid
flowchart LR
    subgraph State["Accumulated State Object"]
        direction TB
        S1["A1 writes: participants[]"]
        S2["A2 writes: metadata, summary.arc, sentiment, segment_map"]
        S3["A3 writes: key_decisions[]"]
        S4["A4 writes: action_items[] (partial)"]
        S56["A5+A6 write: owners, priority, deadlines, risks[]"]
        S7["A7 writes: summary.executive, speaker_insights[], follow_up_topics[]"]
        S8["A8 writes: corrections to any field + agent_trace[]"]
    end

    S1 --> S2 --> S3 --> S4 --> S56 --> S7 --> S8

    style State fill:#0f172a,stroke:#475569,color:#e2e8f0
```

### Agent Details

#### Agent 1 — Speaker Identification

| Property | Value |
|----------|-------|
| **Writes** | `participants[]` |
| **Reads** | Raw transcript only |
| **Key logic** | Regex-based speaker detection, alias resolution, word-count-based `speaking_weight` (must sum to 100) |
| **Merge rule** | Conservative — never merge two people unless certain |

#### Agent 2 — Context & Structure

| Property | Value |
|----------|-------|
| **Writes** | `metadata` (partial), `summary.discussion_arc`, `summary.sentiment`, `segment_map` (internal) |
| **Reads** | Transcript + `participants[]` |
| **Phase types** | `decision_point`, `discussion`, `presentation`, `conflict`, `agreement`, `administrative` |
| **Sentiment options** | `positive`, `neutral`, `tense`, `mixed` |

#### Agent 3 — Decision Extraction

| Property | Value |
|----------|-------|
| **Writes** | `key_decisions[]` |
| **Reads** | Transcript + `participants[]` + `segment_map` |
| **Decision rule** | Only explicitly agreed-upon decisions — not suggestions, options, or deferred items |
| **Required fields** | `decision` (active voice), `made_by[]`, `rationale`, `impact`, `timestamp_hint` |

#### Agent 4 — Action Extraction

| Property | Value |
|----------|-------|
| **Writes** | `action_items[]` (partial: task, source_quote, tags only) |
| **Reads** | Transcript + `participants[]` + `segment_map` + `key_decisions[]` |
| **Categories** | Explicit ("I'll do X") + Implicit ("Someone needs to…") |
| **Rewrite rule** | Every task must be verb-first, specific, ≥10 words |

#### Agent 5 — Ownership Assignment *(parallel with A6)*

| Property | Value |
|----------|-------|
| **Writes** | `action_items[].owner_id`, `.owner_display`, `.collaborators[]` |
| **Reads** | Transcript + `participants[]` + `action_items[]` |
| **Priority rules** | 1. Explicit verbal commitment → 2. Direct assignment + acceptance → 3. Role-based inference → 4. Issue raiser → 5. "unassigned" |

#### Agent 6 — Priority & Deadline *(parallel with A5)*

| Property | Value |
|----------|-------|
| **Writes** | `action_items[].priority`, `.deadline`, `.deadline_confidence`, `risks_and_blockers[]` |
| **Reads** | Transcript + `action_items[]` + `key_decisions[]` |
| **Priority levels** | `critical` (blocks others), `high` (near-term deadline), `medium` (important), `low` (nice-to-have) |
| **Deadline confidence** | `explicit` ("by Friday"), `inferred` ("this sprint"), `none` (no signal → "TBD") |

#### Agent 7 — Summarization & Insights

| Property | Value |
|----------|-------|
| **Writes** | `summary.executive`, `speaker_insights[]`, `follow_up_topics[]`, `metadata.title` |
| **Reads** | Full assembled state from A1–A6 |
| **Summary rules** | 3–5 sentences, active voice, no jargon, covers decisions + next steps + risks |

#### Agent 8 — Validation & Quality Gate

| Property | Value |
|----------|-------|
| **Writes** | Final `agent_trace[]`, may correct any prior field |
| **Reads** | Complete assembled report |
| **Removals** | Tasks < 10 words, duplicates, decisions without quotes, null owners/priorities |
| **Corrections** | Capitalize tasks, normalize IDs, deduplicate topics, verify speaking_weight sum |

---

## Data Schema

### MeetingIntelligenceReport — Complete Schema

```mermaid
erDiagram
    REPORT ||--o{ PARTICIPANT : has
    REPORT ||--|| SUMMARY : has
    REPORT ||--|| METADATA : has
    REPORT ||--o{ DECISION : has
    REPORT ||--o{ ACTION_ITEM : has
    REPORT ||--o{ SPEAKER_INSIGHT : has
    REPORT ||--o{ RISK : has
    REPORT ||--o{ AGENT_TRACE : has

    METADATA {
        string title
        string date
        string estimated_duration
        int word_count
        string processed_at
    }

    PARTICIPANT {
        string id PK "slug: sarah_chen"
        string display_name
        array aliases
        string role
        int speaking_weight "0-100, sum=100"
    }

    SUMMARY {
        string executive "3-5 sentences"
        string discussion_arc
        enum sentiment "positive|neutral|tense|mixed"
    }

    DECISION {
        string id PK "dec_001"
        string decision "active voice"
        array made_by "participant IDs"
        string rationale
        enum impact "high|medium|low"
        string timestamp_hint "verbatim quote"
    }

    ACTION_ITEM {
        string id PK "ai_001"
        string task "verb-first, 10+ words"
        string owner_id FK "participant ID"
        string owner_display
        array collaborators
        enum priority "critical|high|medium|low"
        string deadline
        enum deadline_confidence "explicit|inferred|none"
        string source_quote "verbatim"
        string status "open"
        array tags
    }

    SPEAKER_INSIGHT {
        string participant_id FK
        array concerns_raised
        array commitments_made
        array questions_unresolved
        enum engagement_level "high|medium|low"
    }

    RISK {
        string id PK "risk_001"
        string description
        enum severity "critical|high|medium|low"
        string owner_id FK "nullable"
        string mitigation_suggested
    }

    AGENT_TRACE {
        string agent
        enum status "success|warning|error"
        int duration_ms
        string notes
    }
```

### State Flow Through Pipeline

```mermaid
flowchart LR
    subgraph "Empty State {}"
        E[" "]
    end

    subgraph "After A1"
        P["participants[]"]
    end

    subgraph "After A2"
        P2["participants[]"]
        M["metadata (partial)"]
        SM["segment_map (internal)"]
        SA["summary.arc + sentiment"]
    end

    subgraph "After A3"
        D["+ key_decisions[]"]
    end

    subgraph "After A4"
        AI["+ action_items[] (partial)"]
    end

    subgraph "After A5+A6 Merge"
        AIF["action_items[] (complete)"]
        R["+ risks_and_blockers[]"]
    end

    subgraph "After A7"
        SE["+ summary.executive"]
        SIN["+ speaker_insights[]"]
        FU["+ follow_up_topics[]"]
    end

    subgraph "After A8 — Final"
        VAL["All fields validated & cleaned"]
    end

    E --> P --> P2 --> D --> AI --> AIF --> SE --> VAL
```

---

## Backend Architecture

### Directory Structure

```
backend/
├── agents/                    # 8 pure async agent functions
│   ├── speakerAgent.js        # A1: Speaker identification
│   ├── contextAgent.js        # A2: Structure & sentiment
│   ├── decisionAgent.js       # A3: Decision extraction
│   ├── actionAgent.js         # A4: Action item extraction
│   ├── ownershipAgent.js      # A5: Owner assignment (parallel)
│   ├── priorityAgent.js       # A6: Priority & deadline (parallel)
│   ├── summaryAgent.js        # A7: Executive summary
│   └── validationAgent.js     # A8: Quality gate
├── middleware/
│   └── errorHandler.js        # Centralized { error, code, agent } responses
├── routes/
│   └── meetings.js            # REST + SSE endpoints
├── services/
│   ├── db.js                  # SQLite via better-sqlite3
│   ├── llm.js                 # OpenAI wrapper + retry + demo mode
│   └── pipeline.js            # Sequential orchestrator with A5∥A6
├── data/
│   └── meetings.db            # Auto-created SQLite database
├── .env
├── .env.example
├── package.json
└── server.js                  # Express entry point
```

### Agent Function Contract

Every agent follows the same interface:

```javascript
/**
 * @param {string}  transcript  — raw meeting text
 * @param {object}  state       — accumulated state from prior agents
 * @returns {Promise<{
 *   ...designatedFields,       — only this agent's output fields
 *   agent_trace_entry: AgentTrace
 * }>}
 */
async function agentName(transcript, state) { }
```

### LLM Call Flow

```mermaid
flowchart TD
    A[Agent calls callLLM] --> DM{Demo Mode?}
    DM -->|Yes| MOCK[Return mock data<br/>with 400-800ms delay]
    DM -->|No| API[Call OpenAI API]
    API --> PARSE{Parse JSON}
    PARSE -->|Success| RET[Return parsed data]
    PARSE -->|Fail| RETRY{Retry count?}
    RETRY -->|Has retries| REPAIR[Send repair prompt<br/>to fix JSON]
    REPAIR --> PARSE2{Parse repaired}
    PARSE2 -->|Success| RET
    PARSE2 -->|Fail| ERR[Throw error]
    RETRY -->|No retries left| ERR

    style DM fill:#1e293b,stroke:#fbbf24,color:#e2e8f0
    style MOCK fill:#064e3b,stroke:#34d399,color:#fff
    style ERR fill:#7f1d1d,stroke:#fb7185,color:#fff
```

### Database Schema

```mermaid
erDiagram
    MEETINGS {
        TEXT id PK "UUID"
        TEXT title "Auto-generated or from report"
        TEXT created_at "ISO 8601"
        TEXT report "Full JSON report blob"
    }
```

Operations: `saveMeeting()`, `listMeetings()`, `getMeeting(id)`, `patchMeeting(id, patch)`

---

## Frontend Architecture

### Directory Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── TranscriptInput.jsx      # Paste area + sample loader + history
│   │   ├── ProcessingView.jsx       # Live agent pipeline visualization
│   │   ├── SummaryCard.jsx          # Executive summary + metadata
│   │   ├── ActionItemsTable.jsx     # Sortable table with inline editing
│   │   ├── DecisionsPanel.jsx       # Decision cards with impact badges
│   │   ├── SpeakerInsights.jsx      # Per-speaker analysis cards
│   │   ├── RisksPanel.jsx           # Risk cards + follow-up topics
│   │   ├── ExportMenu.jsx           # JSON / Markdown / CSV export
│   │   └── ReportDashboard.jsx      # Layout assembler for all panels
│   ├── context/
│   │   └── MeetingContext.jsx       # useReducer-based state (no Redux)
│   ├── hooks/
│   │   └── useAnalyze.js            # SSE streaming + CRUD operations
│   ├── App.jsx                      # Root with view-based routing
│   ├── main.jsx                     # React entry point
│   └── index.css                    # Tailwind + glassmorphism components
├── index.html                       # HTML shell with Google Fonts
├── package.json
├── vite.config.js                   # Vite + API proxy to backend
├── tailwind.config.js               # Custom dark palette + animations
└── postcss.config.js                # Tailwind + Autoprefixer
```

### Component Hierarchy

```mermaid
flowchart TD
    APP[App.jsx]
    APP -->|view = input| TI[TranscriptInput]
    APP -->|view = processing| PV[ProcessingView]
    APP -->|view = report| RD[ReportDashboard]

    RD --> SC[SummaryCard]
    RD --> DP[DecisionsPanel]
    RD --> RP[RisksPanel]
    RD --> AIT[ActionItemsTable]
    RD --> SI[SpeakerInsights]
    RD --> EM[ExportMenu]

    subgraph State["MeetingContext (useReducer)"]
        direction LR
        VIEW["view: input|processing|report"]
        TRANS["transcript: string"]
        REP["report: object | null"]
        TRACE["agentTrace: AgentTrace[]"]
        ERR["error: {message, code} | null"]
        HIST["meetings: array"]
    end

    APP -.->|reads| State
    TI -.->|dispatches| State
    PV -.->|reads trace| State

    style State fill:#1e1b4b,stroke:#8b5cf6,color:#e2e8f0
```

### View State Machine

```mermaid
stateDiagram-v2
    [*] --> input
    input --> processing: START_PROCESSING
    processing --> report: SET_REPORT
    processing --> input: SET_ERROR
    report --> input: RESET
    input --> report: LOAD_REPORT (from history)

    state input {
        [*] --> idle
        idle --> typing: SET_TRANSCRIPT
        typing --> idle: clear
    }

    state processing {
        [*] --> agent1
        agent1 --> agent2: ADD_TRACE
        agent2 --> agent3: ADD_TRACE
        agent3 --> agent4: ADD_TRACE
        agent4 --> agent5_6: ADD_TRACE
        agent5_6 --> agent7: ADD_TRACE
        agent7 --> agent8: ADD_TRACE
    }
```

### Design System

| Token | Value | Usage |
|-------|-------|-------|
| **Background** | `surface-950` (#020617) | App background |
| **Card** | `surface-900/60` + backdrop-blur | Glassmorphism cards |
| **Accent Violet** | `#8b5cf6` | Primary actions, links |
| **Accent Emerald** | `#34d399` | Success, confirmations |
| **Accent Amber** | `#fbbf24` | Warnings, medium priority |
| **Accent Rose** | `#fb7185` | Errors, critical items |
| **Font** | Inter (300–800) | All UI text |
| **Mono Font** | JetBrains Mono | Code, timestamps, metrics |

---

## API Reference

### Endpoints

#### `POST /api/analyze`

Accepts a raw transcript and streams the analysis pipeline via SSE.

**Request:**
```json
{
  "transcript": "Sarah: Let's discuss the Q2 roadmap..."
}
```

**Response (SSE stream):**
```
data: {"type":"trace","payload":{"agent":"SpeakerAgent","status":"running",...}}

data: {"type":"trace","payload":{"agent":"SpeakerAgent","status":"success","duration_ms":1243,...}}

... (more trace events for each agent) ...

data: {"type":"complete","payload":{"id":"uuid","metadata":{...},"participants":[...],...}}
```

**Error codes:**
- `TRANSCRIPT_TOO_SHORT` (400) — fewer than 50 words
- `INVALID_INPUT` (400) — missing or non-string transcript
- `PIPELINE_ERROR` (500) — unrecoverable pipeline failure

#### `GET /api/meetings`

```json
{
  "meetings": [
    { "id": "uuid", "title": "Q2 Planning Review", "created_at": "2026-04-09T..." }
  ]
}
```

#### `GET /api/meetings/:id`

Returns full meeting with report JSON.

#### `PATCH /api/meetings/:id`

Shallow merge into the report JSON. Use for inline editing of action items.

#### `GET /api/health`

```json
{ "status": "ok", "timestamp": "2026-04-09T..." }
```

---

## Error Handling Strategy

```mermaid
flowchart TD
    ERR[Error Occurs] --> TYPE{Error Type?}

    TYPE -->|Single agent LLM fail| FALLBACK["Log to agent_trace<br/>Use demo fallback data<br/>Continue pipeline ✓"]
    TYPE -->|Malformed JSON| RETRY["Retry with repair prompt<br/>(1 attempt)"]
    RETRY -->|Repair fails| FALLBACK
    RETRY -->|Repair succeeds| CONTINUE[Continue pipeline ✓]
    TYPE -->|Transcript < 50 words| REJECT["Reject: 400<br/>TRANSCRIPT_TOO_SHORT"]
    TYPE -->|Pipeline > 90s| PARTIAL["Return partial report<br/>with completed agents' output"]
    TYPE -->|Missing critical field| PARTIAL2["Return partial report<br/>with agent_trace explaining gap"]

    style FALLBACK fill:#064e3b,stroke:#34d399,color:#fff
    style CONTINUE fill:#064e3b,stroke:#34d399,color:#fff
    style REJECT fill:#7f1d1d,stroke:#fb7185,color:#fff
    style PARTIAL fill:#78350f,stroke:#fbbf24,color:#fff
    style PARTIAL2 fill:#78350f,stroke:#fbbf24,color:#fff
```

### Error Response Format

All API errors return:
```json
{
  "error": "Human-readable message",
  "code": "MACHINE_READABLE_CODE",
  "agent": "AgentName or null"
}
```

---

## User Workflow

### End-to-End Journey

```mermaid
journey
    title User Journey: Transcript to Report
    section Input
      Open app: 5: User
      Paste transcript: 5: User
      Or load sample: 4: User
      Click Analyze: 5: User
    section Processing
      Watch agent pipeline: 4: User
      See real-time progress: 4: User
      Wait ~5-30 seconds: 3: User
    section Report
      Read executive summary: 5: User
      Review decisions: 5: User
      Check action items: 5: User
      Edit owners/status inline: 4: User
      View speaker insights: 4: User
      Review risks: 5: User
      Export report: 5: User
    section History
      Browse past meetings: 4: User
      Reload a previous report: 4: User
```

### Feature Map

```mermaid
flowchart LR
    subgraph Input["TranscriptInput View"]
        PASTE[Paste Transcript]
        SAMPLE[Load Sample]
        HISTORY[Browse History]
        VALIDATE[Word Count ≥ 50]
        SUBMIT[Analyze Transcript]
    end

    subgraph Processing["ProcessingView"]
        PIPE[8-Agent Pipeline]
        PROGRESS[Progress Bar]
        STATUS[Per-Agent Status]
        TIMING[Duration per Agent]
    end

    subgraph Report["ReportDashboard"]
        SUMMARY[Executive Summary]
        SENTIMENT[Sentiment Badge]
        DECISIONS[Key Decisions + Impact]
        ACTIONS[Action Items Table]
        EDIT[Inline Editing]
        SORT[Sort & Filter]
        RISKS[Risks + Mitigations]
        INSIGHTS[Speaker Insights]
        FOLLOWUP[Follow-up Topics]
        EXPORT[Export JSON/MD/CSV]
    end

    Input --> Processing --> Report
```

---

## File Structure

### Complete Project Tree

```
meeting-notes/
├── backend/
│   ├── agents/
│   │   ├── speakerAgent.js          # A1: ~115 lines
│   │   ├── contextAgent.js          # A2: ~125 lines
│   │   ├── decisionAgent.js         # A3: ~105 lines
│   │   ├── actionAgent.js           # A4: ~145 lines
│   │   ├── ownershipAgent.js        # A5: ~100 lines
│   │   ├── priorityAgent.js         # A6: ~125 lines
│   │   ├── summaryAgent.js          # A7: ~115 lines
│   │   └── validationAgent.js       # A8: ~220 lines
│   ├── middleware/
│   │   └── errorHandler.js          # PipelineError + handler
│   ├── routes/
│   │   └── meetings.js              # 4 endpoints
│   ├── services/
│   │   ├── db.js                    # SQLite CRUD
│   │   ├── llm.js                   # OpenAI wrapper
│   │   └── pipeline.js              # Orchestrator
│   ├── data/                        # Auto-created
│   │   └── meetings.db
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TranscriptInput.jsx
│   │   │   ├── ProcessingView.jsx
│   │   │   ├── SummaryCard.jsx
│   │   │   ├── ActionItemsTable.jsx
│   │   │   ├── DecisionsPanel.jsx
│   │   │   ├── SpeakerInsights.jsx
│   │   │   ├── RisksPanel.jsx
│   │   │   ├── ExportMenu.jsx
│   │   │   └── ReportDashboard.jsx
│   │   ├── context/
│   │   │   └── MeetingContext.jsx
│   │   ├── hooks/
│   │   │   └── useAnalyze.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── .vscode/
│   └── settings.json
├── README.md                        ← This file
├── sample_input.txt
└── sample_output.json
```

---

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | — | Your OpenAI API key (not needed in demo mode) |
| `OPENAI_MODEL` | `gpt-4o` | Which model to use for agent LLM calls |
| `PORT` | `3001` | Backend server port |
| `DEMO_MODE` | `true` | Return realistic mock data instead of calling OpenAI |

### Switching from Demo to Live Mode

```bash
# In backend/.env:
DEMO_MODE=false
OPENAI_API_KEY=sk-your-real-key-here
OPENAI_MODEL=gpt-4o
```

---

## Technology Stack

```mermaid
flowchart LR
    subgraph Backend
        NODE[Node.js 20]
        EXPRESS[Express 4]
        SQLITE[better-sqlite3]
        OPENAI[openai npm]
        UUID[uuid]
        DOTENV[dotenv]
        CORS[cors]
    end

    subgraph Frontend
        REACT[React 18]
        VITE[Vite 6]
        TAILWIND[Tailwind CSS 3]
        POSTCSS[PostCSS]
    end

    subgraph DevTools
        NODEMON[nodemon]
        AUTOPREFIXER[autoprefixer]
    end

    style Backend fill:#0f172a,stroke:#34d399,color:#e2e8f0
    style Frontend fill:#1e1b4b,stroke:#8b5cf6,color:#e2e8f0
    style DevTools fill:#172033,stroke:#fbbf24,color:#e2e8f0
```

| Layer | Technology | Why |
|-------|-----------|-----|
| **Runtime** | Node.js 20 | Async-first, excellent for pipeline orchestration |
| **Web Framework** | Express 4 | Minimal, battle-tested, SSE support |
| **Database** | better-sqlite3 | Zero-config, file-based, fast reads, WAL mode |
| **LLM Client** | openai npm | Official SDK, structured outputs, retry support |
| **Frontend** | React 18 | Component model, hooks, context API |
| **Build Tool** | Vite 6 | Fast HMR, ESM-native, proxy support |
| **Styling** | Tailwind CSS 3 | Utility-first, rapid UI development, custom theme |
| **State** | useReducer | Predictable state transitions, no external deps |
| **Streaming** | SSE (Server-Sent Events) | Native browser support, unidirectional, simple |

---

## License

MIT
