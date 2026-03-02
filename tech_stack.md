Technical Stack for VidhikAI (AWS Backended):

Architecture Overview
Infrastructure: AWS Cloud (Serverless/Containerized).
Frontend/Backend Framework: Next.js 15 (App Router, Server Actions).
Deployment: Dockerized application running on AWS App Runner.
Core Components
AI Engine (Generative AI)
Service: AWS Bedrock.
Model: Anthropic Claude 3.5 Sonnet.
Integration: Direct SDK (@aws-sdk/client-bedrock-runtime) calls via Server Actions.
Features: Document Demystification, Risk Analysis, Comparison, Chat.
Database (Persistence)
Service: Amazon DynamoDB.
Pattern: Single Table Design (schema-less) for flexibility.
Data: User chat history, analysis results, document metadata.
Authentication & Identity
Service: Amazon Cognito (User Pools).
Library: AWS Amplify (@aws-amplify/auth, @aws-amplify/ui-react).
Features: Email/Password Sign-up, Sign-in, Verification.
Storage
Amazon S3 for large PDF/Image storage.

Bedrock knowledge bases for RAG