# System Architecture — BurnCut by Meterline

# ARCHITECTURE.md

# LLM Cost Optimizer – System Architecture

## 1. Project Overview

LLM Cost Optimizer is a web-based application designed to help developers, startups, and businesses reduce their monthly spending on Large Language Model (LLM) APIs.

The application allows users to enter their existing LLM usage details manually or describe their workload in plain English. The system processes this information, compares different AI models, calculates potential savings, and generates an optimized cost report.

The main objective is to provide cost-saving recommendations using AI-assisted workload extraction and deterministic cost calculation.

## 2. System Architecture Diagram

The application follows a client-server architecture with separate frontend, backend, database, and AI processing components.

```mermaid
flowchart TD
    A[User] --> B[Frontend - Next.js]
    B --> C[Workload Input Form]
    C --> D[Backend API]

    D --> E{Input Method}

    E -->|Plain English| F[LLM API]
    E -->|Manual Input| G[Input Validation]

    F --> H[Structured JSON Output]
    H --> G

    G --> I[Validated Workload Data]
    I --> J[Cost Calculation Engine]

    J --> K[Model Comparison]
    J --> L[Cost Optimization]
    J --> M[Savings Calculation]

    K --> N[Final Report]
    L --> N
    M --> N

    N --> B
    B --> O[Results Dashboard]

    O --> P[Supabase Database]
    O --> Q[Email Service]
    O --> R[Shareable Report URL]
```

## 3. Technology Stack

The following technologies are proposed for the application:

| Technology | Purpose |
|---|---|
| Next.js | Frontend development and server-side API handling |
| TypeScript | Type safety and maintainable code |
| Tailwind CSS | Responsive user interface |
| Supabase | Database and report storage |
| LLM API | Converts plain-English descriptions into structured workload data |
| Resend | Sending report links through email |
| Vercel | Application deployment |
| GitHub | Version control and source code management |

### Why These Technologies Were Chosen

**Next.js:** Provides frontend development and server-side functionality in one framework.

**TypeScript:** Helps identify errors during development and improves code reliability.

**Tailwind CSS:** Makes it easier to create a responsive and consistent user interface.

**Supabase:** Provides database storage for user reports and lead information.

**LLM API:** Helps users describe their workload in natural language instead of manually entering token counts.

**Vercel:** Provides a convenient platform for deploying the application.

## 4. Application Data Flow

The application processes user information through the following steps:

### Step 1: User Input

The user enters workload information, including:

- Current AI provider and model.
- Monthly API requests.
- Average input tokens.
- Average output tokens.
- Task type.
- Quality requirements.
- Repeated prompt percentage.
- Batch-eligible request percentage.

Users can either fill in the manual form or describe their workload using plain English.

### Step 2: AI-Based Workload Extraction

When the user enters a natural-language description, the backend sends it to the LLM API.

The AI extracts relevant information and converts it into structured JSON data.

The extracted information is validated against a predefined schema.

Users can review and edit the extracted values before calculation.

If the AI service fails or returns invalid data, the application allows users to continue using the manual input form.

### Step 3: Input Validation

The backend checks whether the submitted workload data is valid.

It verifies:

- Required fields are present.
- Token counts and request volumes are valid.
- Percentages are within the allowed range.
- Selected models and providers are supported.

Invalid data is rejected with an appropriate error message.

### Step 4: Cost Calculation Engine

The validated workload information is passed to the cost calculation engine.

The engine calculates:

1. Current monthly API cost.
2. Cost using cheaper alternative models.
3. Prompt caching savings.
4. Batch processing savings.
5. Model routing savings.
6. Additional savings from committed capacity.

All calculations are performed using deterministic code instead of an LLM.

The calculation engine applies optimization methods in a defined order to avoid double-counting savings.

### Step 5: Results Generation

After calculations, the backend generates an optimized report containing:

- Current monthly spending.
- Optimized monthly spending.
- Total monthly savings.
- Annual savings.
- Recommended AI models.
- Comparison of the top three model options.
- Savings from each optimization method.

### Step 6: Report Storage and Sharing

The user can enter an email address to save the report.

The report information is stored in the database and a unique public URL is generated.

Personal information such as email address and company name is excluded from the public report.

The user receives the report link through email.

## 5. LLM Cost and Latency Management

The application uses an LLM only for converting plain-English descriptions into structured workload data.

The following methods help control API usage and response time:

- **Limited Input Length:** Restrict the maximum length of user descriptions.
- **Structured Output:** Request JSON output to simplify data extraction.
- **Schema Validation:** Validate the AI response before processing.
- **Request Timeout:** Stop requests that exceed the configured time limit.
- **Rate Limiting:** Limit the number of requests from an individual IP address.
- **Daily Spending Limit:** Set a maximum daily LLM API budget of $5.
- **Error Handling:** Use the manual input form when AI processing fails.
- **Server-Side API Calls:** Keep API keys on the server and never expose them in frontend code.

The cost calculation engine does not require additional LLM calls, reducing unnecessary API expenses.

## 6. Database Architecture

Supabase is used as the proposed database solution.

The database stores report information and lead details.

### Reports Table

| Field | Description |
|---|---|
| id | Unique report ID |
| report_url | Public report identifier |
| workload_data | Submitted workload information |
| current_cost | Existing monthly cost |
| optimized_cost | Optimized monthly cost |
| monthly_savings | Monthly savings |
| annual_savings | Annual savings |
| created_at | Report creation date |

### Leads Table

| Field | Description |
|---|---|
| id | Unique lead ID |
| email | User email address |
| company_name | Optional company name |
| role | User's professional role |
| spend_band | Monthly LLM spending range |
| report_id | Associated report ID |

Personal information is kept separate from publicly accessible report information.

## 7. Security and Error Handling

The application follows basic security practices:

- API keys are stored in environment variables.
- Sensitive information is never exposed in frontend code.
- Input validation is performed on the backend.
- Rate limiting protects API endpoints.
- Maximum input length prevents oversized requests.
- Daily API spending is restricted to $5.
- Public reports do not expose personal information.
- Errors are handled without interrupting the entire application.

## 8. Scalability – Handling 10,000 Reports Per Day

If the application grows to handle 10,000 reports per day, the following improvements can be introduced:

1. **Database Optimization:** Add indexes to frequently searched database columns.
2. **Caching:** Cache frequently used model pricing information to avoid repeated database or external requests.
3. **Background Processing:** Use a job queue for email delivery and other time-consuming tasks.
4. **Load Balancing:** Distribute incoming requests across multiple backend instances.
5. **Horizontal Scaling:** Run multiple backend instances to handle increased traffic.
6. **Monitoring:** Track API usage, response time, errors, and server performance.
7. **Database Connection Pooling:** Manage database connections efficiently.

These improvements would help maintain application performance, reliability, and availability as the number of users increases.

## 9. Conclusion

The LLM Cost Optimizer architecture separates user interaction, AI-based workload extraction, input validation, cost calculations, and report generation.

By using AI only where natural-language understanding is required and deterministic code for financial calculations, the application provides transparent, reliable, and cost-effective recommendations.

The modular architecture also makes it easier to maintain, test, and scale the application in the future.