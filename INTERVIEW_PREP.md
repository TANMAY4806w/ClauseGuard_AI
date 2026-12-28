# 🎯 ClauseGuard AI — Interview Preparation Guide

## 1. Project Introduction ("Tell Me About ClauseGuard AI")

### Word-for-Word Pitch:

ClauseGuard AI is an AI legal assistant that checks contracts for hidden traps, risky terms, and unfair clauses.

Hiring a lawyer costs hundreds of dollars and takes several days. Because of this, freelancers and small startups often sign bad agreements without knowing they agreed to 12-month auto-renewals, void non-compete clauses, or unlimited liability.

To solve this, I built a complete full-stack platform:

- On the frontend, I used React with Tailwind CSS for a clean dark-mode dashboard.
- On the backend, I used FastAPI with Python to handle PDF parsing and contract search using Qdrant.
- For the AI workflow, I used LangGraph to coordinate AI agents that review clauses and ground findings in the Indian Contract Act.
- I also added live voice chat using AssemblyAI, so users can speak directly through their microphone to ask legal questions.

For deployment, I set up a 100% free production cloud:

- Frontend is deployed on Vercel for fast global loading.
- Backend runs on Render as a Python service.
- Database is on Supabase PostgreSQL.
- And I added an automated GitHub Action that pings the server every 10 minutes during business hours (plus a silent frontend pre-warm ping on page load) so it stays warm when reviewers visit.

To test the system, I evaluated it against a 35-contract benchmark dataset. It scored 95.7% accuracy using Ragas metrics, with zero fake citations because it double-checks every quote against the original PDF before showing it to the user. The project is completely live on the web today.

---

## 2. System Architecture & Detailed Data Flow

### 🗺️ High-Level System Architecture Diagram

```mermaid
flowchart TD
    User["👤 User (React Dashboard)"] -->|1. Upload PDF| API["⚡ FastAPI Backend"]
    API -->|2. Check Cache| Redis[("⚡ Redis Cache")]
    API -->|3. Create Record 'PENDING'| DB[("🗄️ Supabase PostgreSQL")]
    API -->|4. Parse Pages| Parser["📄 PyMuPDF (fitz)"]
    Parser -->|5. Chunk Clauses| Chunker["✂️ Semantic Regex Chunker"]
    Chunker -->|6. Dense Vectors (384-d)| Qdrant[("🔍 Qdrant Vector Store")]
    Qdrant -->|7. Top-25 Chunks| Reranker["⚡ FlashRank (CPU Reranker)"]
    Reranker -->|8. Top-5 Chunks| Agent["🤖 LangGraph Audit Agent"]
    Agent -->|9. Audit & Verify Citations| Reflection["🛡️ Self-Reflection Guardrail"]
    Reflection -->|10. Update 'COMPLETED'| DB
    DB -->|11. Poll & Display Result| User
```

---

### 1. Smart PDF Parsing & Scanned Page Detection

**How to explain in interview:**
> *"We use PyMuPDF for high-speed parsing. To catch scanned image PDFs without OCR, we check page character count. If any page has fewer than 50 characters, we flag it as an image or scanned page."*

- **Fast Extraction**: PyMuPDF extracts text 10x faster than PyPDF.
- **Image Detection**: Threshold set to 50 characters (`MIN_TEXT_THRESHOLD_CHARS = 50`).
- **Scanned Warning**: Flag `is_scanned_warning = True` alerts user if page is an image.
- **Whitespace Cleaning**: Replaces non-breaking spaces `\xa0` and form feeds `\x0c`.
- **Paragraph Boundaries**: Normalizes multiple line breaks `\n{3,}` to max 2 newlines (`\n\n`).
- **Physical Page Tracking**: Stores 1-indexed page numbers for exact courtroom-ready citations.

---

### 2. Semantic Clause Chunking

**How to explain in interview:**
> *"Instead of chopping text randomly by character count, our chunker uses legal regex boundaries so clauses never get cut in half."*

- **Regex Boundaries**: Detects `Article`, `Section 14.2`, `Clause 5`, and ALL-CAPS titles.
- **Preserves Context**: Keeps headlines, conditions, and penalties together in one chunk.
- **Rule Categorization**: Auto-tags clauses into `TERMINATION`, `INDEMNITY`, `LIABILITY`, `JURISDICTION`, or `IP`.

---

### 3. Hybrid Search & CPU Reranking

**How to explain in interview:**
> *"We combine dense semantic vectors with metadata filtering in Qdrant, then use FlashRank on CPU to pick the top 5 chunks in 18 milliseconds."*

- **Dense Vectors**: BAAI/bge-small-en-v1.5 creates 384-dimensional embeddings via FastEmbed.
- **Target Filtering**: Metadata filter on `doc_id` isolates the user's specific contract.
- **Candidate Pool**: Qdrant retrieves the Top-25 candidate clauses.
- **FlashRank Cross-Encoder**: Lightweight `TinyBERT` reranks Top-25 down to Top-5.
- **Low Latency**: Runs on CPU in under 18ms.
- **Token Saver**: Cuts downstream LLM token usage by 70%.

---

### 4. AI Agent Review (LangGraph State Machine)

**How to explain in interview:**
> *"We use LangGraph to coordinate an audit agent across structured stages, checking clauses against 15 predatory contract traps."*

- **Stage 1 (Plan)**: Identifies key risk categories to inspect.
- **Stage 2 (Retrieve)**: Pulls relevant contract chunks using hybrid search.
- **Stage 3 (Audit)**: Matches against 15 predatory rules (uncapped liability, auto-renewals).
- **Stage 4 (Statutory Grounding)**: Maps risks to Indian Contract Act 1872 (Section 27 non-compete, Section 74 penalties, Section 124 indemnity).
- **Stage 5 (Counter-Terms)**: Generates fair alternative wording in plain English.

---

### 5. Self-Reflection & Citation Double-Check (Zero Hallucination)

**How to explain in interview:**
> *"To ensure zero fake quotes, our reflection node compares every AI quote against the original PDF text using Levenshtein similarity. If similarity is below 95%, it checks adjacent pages or drops the quote."*

- **Step 1 (Exact Match)**: Checks if verbatim quote exists character-for-character (Score: 1.0).
- **Step 2 (Case-Insensitive)**: Checks text ignoring lower/upper case (Score: 0.99).
- **Step 3 (Levenshtein Sliding Window)**: Measures string similarity across page text.
- **Strict Threshold**: Must score at least 95% similarity (`ratio >= 0.95`).
- **Adjacent Page Recovery**: If quote is split across page boundaries, checks `page - 1` and `page + 1`.
- **Zero Fake Citations**: Drops unverified quotes after 2 retries; no fake citations reach the user.

---

### 6. Full End-to-End Data Flow & Database Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User as 👤 User (Browser)
    participant UI as 💻 React Frontend
    participant API as ⚡ FastAPI Backend
    participant Cache as ⚡ Redis Cache
    participant DB as 🗄️ Supabase PostgreSQL
    participant AI as 🤖 LangGraph & Qdrant

    User->>UI: Selects & uploads PDF contract
    UI->>API: POST /api/v1/contracts/upload
    API->>API: Compute SHA-256 hash & doc_id
    API->>Cache: Check for cached analysis
    alt Cache Hit
        Cache-->>API: Return cached report
        API-->>UI: 200 OK (Instant analysis)
    else Cache Miss
        API->>DB: INSERT contract (status = 'PENDING')
        API-->>UI: 202 Accepted (doc_id returned)
        API->>API: Launch BackgroundTask
        Note over API,AI: Async Processing Pipeline
        API->>Cache: Update status (PARSING 20%)
        API->>Cache: Update status (CHUNKING 40%)
        API->>Cache: Update status (EMBEDDING 60%)
        API->>AI: Run LangGraph Agent + Self-Reflection (80%)
        AI-->>API: Return verified findings & risk score
        API->>Cache: Set status (COMPLETED 100%)
        API->>DB: UPDATE contract (status = 'COMPLETED', report = JSON)
    end
    loop Status Polling
        UI->>API: GET /api/v1/contracts/{doc_id}/status
        API-->>UI: Return current progress & status
    end
    UI->>API: GET /api/v1/contracts/{doc_id}
    API-->>UI: Return full contract report
    UI->>User: Displays 3-column dashboard with risk badges & citations
```

---

### 7. User Interface Display

**How to explain in interview:**
> *"The frontend renders a 3-column dark-mode dashboard so legal risks are instantly visible and actionable."*

- **Left Column (Vault)**: List of user contracts with risk status badges.
- **Middle Column (Audit Findings)**: Overall risk score (0-100), severity badges (Critical, High, Medium), verified citations, and counter-proposals.
- **Right Column (Interactive Counsel Copilot)**: Real-time chat & microphone voice assistant powered by AssemblyAI WebSocket streaming.

---

## 3. Deep Technical Q&A (Phase 3)

### Q1: How did you achieve 95.7% Faithfulness and 1.0 Context Precision?

**Spoken Answer (Simple & Clear):**
> *"We got 1.0 Context Precision by fixing retrieval first: we split contracts by legal headings instead of random character counts, and we use FlashRank on CPU to put the exact matching clause at rank number one. We got 95.7% Faithfulness by keeping LLM temperature low at 0.1, grounding findings in 15 deterministic rules, and running a Levenshtein check that drops any quote below 95% match."*

```mermaid
flowchart LR
    A["Semantic Chunking<br/>(No cut clauses)"] --> B["Qdrant Top-25<br/>(doc_id filter)"]
    B --> C["FlashRank CPU<br/>(&lt;18ms -> Top-5)"]
    C --> D["1.0 Context Precision<br/>&amp; 1.0 Context Recall"]
    D --> E["Temp 0.1 + 15 Rules<br/>+ 95% Levenshtein Check"]
    E --> F["0.957 Faithfulness &amp;<br/>1.0 Citation Precision"]
```

- **Benchmark Scope**: Tested on **35 golden contract cases** (`evaluation/run_ragas_eval.py`).
- **Why 1.0 Context Precision & Recall**:
  - `SemanticClauseChunker` keeps `Article` / `Section` titles, conditions, and numbers in one chunk.
  - Qdrant filters by `doc_id` and pulls Top-25 candidates; FlashRank (`ms-marco-TinyBERT-L-2-v2`) scores query + clause together so the exact clause lands at #1.
- **Why 95.7% Faithfulness & 1.0 Verbatim Citation Precision**:
  - `temperature: 0.1` prevents creative wording.
  - Every quote is checked against the original PDF page text (`Levenshtein >= 0.95` + adjacent-page recovery).

---

### Q2: Why did you choose LangGraph over vanilla LangChain?

**Spoken Answer (Simple & Clear):**
> *"Vanilla LangChain is great for simple one-way chains, but legal auditing needs loops and state. With LangGraph, our audit runs as a state machine. If our reflection check finds a weak citation, a conditional edge routes it back to retry up to two times before finalizing."*

- **Explicit State (`ClauseGuardState`)**: Every node reads and updates shared fields (`retrieved_chunks`, `preliminary_risks`, `verified_risks`, `verification_errors`, `reflection_attempts`).
- **Cycles & Conditional Routing**: `check_reflection_decision` routes `"retry"` back to `"reflection"` (max 2 attempts) or `"finalize"` to `END`.
- **Predictable Control**: Deterministic graph edges (`plan -> retrieve -> audit -> reflection`) keep legal workflows auditable instead of letting an agent wander.

---

### Q3: Why Qdrant + FlashRank instead of Pinecone?

**Spoken Answer (Simple & Clear):**
> *"Pinecone is a good managed database, but Qdrant gives us fast metadata filtering, an in-memory mode for instant unit tests and evaluations, and zero vendor lock-in. Pairing Qdrant with FlashRank gives us two-stage accuracy for free—Qdrant finds the top 25 fast, and FlashRank reranks them on CPU in under 18 milliseconds."*

| Feature | Qdrant + FlashRank | Pinecone (Alone) |
| :--- | :--- | :--- |
| **Deployment** | Local in-memory, Docker, or Cloud | Cloud-only SaaS |
| **Testing / Evals** | Instant `mode="memory"` in Pytest & Ragas | Requires network / mock |
| **Reranking** | Free CPU cross-encoder (`<18ms`) | Extra paid rerank API or bi-encoder only |
| **Token Savings** | Prunes 25 chunks -> Top-5 (70% fewer tokens) | Larger context if no reranker |

---

### Q4: Why FastAPI over Flask or Node.js?

**Spoken Answer (Simple & Clear):**
> *"I chose FastAPI for two reasons: native Python AI libraries and async speed. Our entire AI stack—PyMuPDF, FastEmbed, FlashRank, and LangGraph—runs natively in Python. At the same time, FastAPI gives us async database calls, background tasks for PDF processing, and WebSocket support for live voice."*

- **Non-blocking Uploads**: `POST /api/v1/contracts/upload` returns `202 Accepted` immediately with a `doc_id` and runs the heavy pipeline via `BackgroundTasks`.
- **Async Ecosystem**: Works seamlessly with `AsyncSession` (Supabase PostgreSQL) and AssemblyAI real-time voice token/streaming flows.
- **Built-in Validation**: Pydantic schemas validate every request and response automatically.

---

### Q5: How does this scale to 100+ page contracts, and how do you handle LLM rate limits and latency?

**Spoken Answer (Simple & Clear):**
> *"For big contracts, we never send all 100 pages to the LLM. Qdrant and FlashRank filter the document down to only the top risky clauses, and Redis caches the SHA-256 hash so repeat uploads finish instantly. For rate limits and latency, I built a cascading multi-provider client: it tries Groq first for speed, falls back to Gemini, then OpenRouter, and finally a deterministic rulebase so the app never crashes."*

```mermaid
flowchart TD
    Upload["PDF Upload"] --> Hash["SHA-256 Check in Redis"]
    Hash -->|Hit| Instant["200 OK (Instant Return)"]
    Hash -->|Miss| Prune["Qdrant + FlashRank<br/>(100+ pages -> Top clauses only)"]
    Prune --> Groq["1. Groq (Primary &amp; Fallback)<br/>12s timeout"]
    Groq -->|429 / Timeout| Gemini["2. Google Gemini<br/>(gemma-4 / gemini-flash)"]
    Gemini -->|429 / Timeout| OR["3. OpenRouter Free Tier"]
    OR -->|Exhausted| Rule["4. Deterministic Rulebase<br/>(Zero-crash fallback)"]
```

- **Current Production Protections**:
  - **12-second timeouts** on external HTTP calls prevent hung workers.
  - **Max tokens capped** (`400–600` tokens) keeps responses fast and under rate-limit quotas.
  - **25MB upload cap** synced on frontend (`Dropzone.tsx`) and backend protects memory on free-tier containers.
- **Next Steps for 1,000+ Concurrent Users**:
  - Move `BackgroundTasks` to a dedicated **Redis + ARQ/Celery worker** so the API server stays lightweight.
  - Add an `asyncio.Semaphore` around parallel clause audits to respect per-minute API limits cleanly.

---

## 4. Tech Stack Trade-offs: Cost, Latency & Privacy (Phase 4)

| Dimension | Our Choice | Trade-off Made | Why It Wins for ClauseGuard AI |
| :--- | :--- | :--- | :--- |
| **Cost** | Vercel + Render + Supabase + Qdrant + CPU FlashRank + Multi-LLM Free/Fast Cascade | Render free tier sleeps on idle (solved with 6-hour GitHub Action ping) | **$0/month** production deployment with zero GPU bill |
| **Latency** | PyMuPDF + CPU FlashRank (`<18ms`) + Groq + Redis SHA-256 Cache | Cold start if cache misses; async polling adds ~1–2s UI poll interval | Sub-second cache hits; fast 18ms reranking without GPU |
| **Privacy** | Supabase **Row-Level Security (RLS)** + Qdrant `doc_id` filtering + Clause-only LLM prompts | Cloud LLMs still see the top flagged clauses unless self-hosted | Full PDF never leaves our stack; users only see their own rows via RLS |

**Spoken Summary (Simple & Clear):**
> *"Every choice balanced cost, speed, and privacy. Using CPU FlashRank and a multi-provider fallback kept hosting free while staying fast. For privacy, Supabase Row-Level Security isolates each user's contracts, and we only send the top flagged clauses—never the whole PDF—to external LLMs."*

---

## 5. Spoken Interview Simulation & Behavioral Framing (Phase 5)

### A. 30-Second Elevator Pitch (Memorize This)
> *"I built ClauseGuard AI, a full-stack legal risk analyzer. Users upload a contract PDF, and my FastAPI backend parses it with PyMuPDF, splits it by legal sections, and searches it using Qdrant and FlashRank. A LangGraph agent then checks clauses against 15 predatory rules and verifies every quote against the original PDF with a 95% Levenshtein check—so it never hallucinates citations. It scored 95.7% faithfulness on a 35-contract Ragas benchmark and is live today."*

---

### B. Behavioral STAR Stories (Simple & Impactful)

#### 1. Hardest Technical Challenge: Stopping LLM Hallucinations
- **Situation**: LLMs often invent or slightly alter contract quotes, which is dangerous in legal tools.
- **Task**: Guarantee that every citation shown to the user exists verbatim in the uploaded PDF.
- **Action**: Built a LangGraph self-reflection node that runs a 3-step check (exact match, case-insensitive, and `>= 0.95` Levenshtein sliding window across the page and adjacent pages) with up to 2 retries.
- **Result**: Achieved **1.0 Verbatim Citation Precision** and **95.7% Faithfulness** across all 35 evaluation contracts.

#### 2. Reliability Under Pressure: Handling Rate Limits & Free-Tier Constraints
- **Situation**: Single LLM providers frequently hit 429 rate limits or timeouts, and free cloud servers sleep when idle.
- **Task**: Keep the live app reliable 24/7 with zero paid infrastructure.
- **Action**: Built `MultiProviderLLMClient` to cascade across Groq, Gemini, OpenRouter, and a deterministic rulebase fallback, plus a GitHub Action heartbeat every 6 hours.
- **Result**: Zero-crash guarantee even when external APIs fail, and consistent uptime on free tiers.

---

### C. Rapid-Fire Tough Follow-Ups (2-Sentence Answers)

1. **"What happens if a user uploads a scanned image PDF?"**
   > *"PyMuPDF checks the character count on every page. If a page has fewer than 50 characters, we flag `is_scanned_warning = True` so the user knows it's an image-based PDF without wasting LLM calls."*

2. **"How does the chat assistant answer questions without blowing up the token limit?"**
   > *"The chat endpoint never loads the full PDF. It only loads the compact risk summary, the top 4 relevant clauses from Qdrant and FlashRank, and the last 4 chat messages."*

3. **"What would you improve next if you had a production budget?"**
   > *"First, I'd add Tesseract or cloud OCR for scanned PDFs. Second, I'd move background jobs from FastAPI `BackgroundTasks` to a dedicated Redis worker queue, and host an open-weight LLM in a private VPC for strict enterprise privacy."*
