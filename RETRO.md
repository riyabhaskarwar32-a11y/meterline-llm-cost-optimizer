# Retrospective

> Answer all five questions honestly (150–400 words each) after completing local verification, deployment, and your 6-day iteration cycle.
RETRO.md

1. The hardest bug you hit, and how you found it

One of the hardest challenges I faced while developing BurnCut was handling workload information correctly during cost calculations. The application collects different details such as the selected model, number of requests, input tokens and output tokens. Even a small mistake in these values could affect the final monthly cost and savings.

Initially, I suspected that the problem was related to the calculation logic. I checked the input values and reviewed how the application processed workload information. I also tested different combinations of requests and token counts to understand where the issue was occurring.

I focused on checking each calculation separately instead of debugging the entire application at once. This helped me understand the importance of validating user inputs before performing calculations.

I also learned that cost calculations should use consistent pricing units and should not depend on incomplete or invalid data.

After reviewing the logic and testing different inputs, I improved the validation and calculation flow.

This experience taught me that debugging requires patience and a systematic approach. Instead of making random changes, it is better to identify the exact problem, test possible causes and verify the solution with different test cases.

2. A decision you reversed during the week, and what changed your mind

During the development of BurnCut, I initially focused more on building the user interface and making the application visually attractive. I thought that a clean landing page and a simple input form would be enough to make the application useful.

However, while reviewing the assignment requirements, I understood that the main purpose of the application was to help developers and companies reduce their LLM API expenses. A good-looking interface alone would not solve this problem.

I changed my approach and decided to give more importance to the actual functionality of the application. I started focusing on workload configuration, model selection, token usage, cost calculations and optimization recommendations.

Another important decision was to keep cost calculations based on deterministic logic instead of depending on AI. AI is useful for understanding natural-language workload descriptions, but the actual pricing calculations should be predictable and accurate.

This change helped me understand the difference between developing a normal website and building a useful product.

I learned that product development should always start with understanding the user's problem. Design is important, but functionality, accuracy and user trust are equally important.

3. How your intake prompt evolved

The plain-English workload intake was an important feature of BurnCut. Its purpose is to allow users to describe their LLM usage in normal language instead of manually entering every technical detail.

Initially, I considered using a simple prompt that asked the AI to identify the model name, requests per month, input tokens and output tokens from the user's description.

However, a simple description such as "We use GPT models for customer support and process thousands of requests every month" can be incomplete. It does not provide exact token counts or all the information needed for cost calculations.

To improve the intake process, I focused on making the prompt more structured. The AI should identify available information, organize it into workload fields and avoid guessing values that the user has not provided.

For example, the input "We use GPT models for 40,000 customer support chats every month" should help identify the task type and request volume, while missing information such as average input and output tokens should remain marked as unknown or inferred.

I also understood the importance of validating the AI response before using it in the application.

The extracted information should be displayed to users so they can review and edit it before calculating costs.

This helped me understand that a good AI prompt should produce structured and reliable output rather than simply generating a natural-language response.

4. How you used AI coding tools

AI coding tools were useful during the development of BurnCut. I used AI assistance to understand technical concepts, explore implementation approaches, improve code structure and identify possible errors.

I mainly used AI assistance while working on the frontend interface, workload input functionality and understanding the logic required for LLM cost optimization.

These tools helped me understand unfamiliar concepts and provided suggestions when I faced difficulties during development. They were also useful for improving the wording of user-facing content and organizing project documentation.

However, I did not consider every AI-generated suggestion to be correct. I understood that AI tools can sometimes suggest code that does not match the actual project requirements or may contain incorrect assumptions.

For example, pricing information and model recommendations need careful verification. I would not blindly trust AI-generated model prices or cost calculations because incorrect values could produce misleading savings results.

I reviewed the suggested code and compared the implementation with the assignment requirements. I also used manual reasoning to understand the functionality instead of copying code without understanding it.

This experience taught me that AI coding tools are helpful assistants, but developers are responsible for checking the correctness, security and reliability of their applications.

Tools used: Meta AI and ChatGPT - for understanding concepts, improving code structure, and organizing documentation.

5. Self-rating

Discipline – 7/10

I maintained progress throughout the development period and divided the project into smaller tasks. I tried to complete the important features within the available time and keep track of my work.

Code Quality – 7/10

I focused on writing understandable code and organizing the application functionality properly. I also understood the importance of input validation, reusable components and testing.

Design Sense – 8/10

I focused on creating a clean and simple interface for BurnCut. I wanted users to understand the purpose of the application and enter their workload details without confusion.

Problem-Solving – 7/10

I faced challenges while understanding workload inputs, model pricing and cost optimization. I tried to solve these problems by breaking them into smaller parts and checking possible solutions.

Product Thinking – 8/10

I understood that BurnCut should solve a real problem faced by developers and companies using LLM APIs. I focused on making the application useful by providing cost breakdowns, optimization recommendations and potential savings.

Overall, this project helped me improve my web development skills, understand AI integration and learn how to approach the development of a real-world product.
