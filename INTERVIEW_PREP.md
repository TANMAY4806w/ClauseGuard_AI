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
- And I added an automated GitHub Action that pings the server every 6 hours so it never goes to sleep.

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
