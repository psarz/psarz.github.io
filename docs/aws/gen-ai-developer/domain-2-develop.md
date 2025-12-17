# Domain 2: Develop Generative AI Solutions (38%)

## Overview

This is the **largest domain** in the exam, covering 38% of questions (approximately 28-29 questions). It focuses on the practical development of generative AI applications, including prompt engineering, RAG implementation, model customization, and agent development.

**Key Focus Areas**:
- Prompt engineering and optimization
- Retrieval Augmented Generation (RAG)
- Model fine-tuning and customization
- Agents and tool use
- Multi-agent systems
- Embeddings and semantic search
- Chain-of-thought reasoning
- Conversation management

## 1. Prompt Engineering

### Fundamentals

**What is Prompt Engineering?**
- The art and science of crafting effective inputs for LLMs
- Critical skill for maximizing model performance
- Often more cost-effective than fine-tuning

### Core Prompt Patterns

**1. Zero-Shot Prompting**:
```python
import boto3
import json

bedrock_runtime = boto3.client('bedrock-runtime', region_name='us-east-1')

def zero_shot_prompt(task):
    """
    Direct instruction without examples
    """
    prompt = f"Task: {task}\n\nPlease provide a detailed response."
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "messages": [{
                "role": "user",
                "content": prompt
            }]
        })
    )
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text']

# Example
response = zero_shot_prompt("Classify the sentiment of this review: 'The product is amazing!'")
print(response)
```

**2. Few-Shot Prompting**:
```python
def few_shot_prompt(examples, test_case):
    """
    Provide examples to guide the model
    """
    prompt = "Classify the sentiment of movie reviews as Positive, Negative, or Neutral.\n\n"
    
    # Add examples
    for example in examples:
        prompt += f"Review: {example['review']}\n"
        prompt += f"Sentiment: {example['sentiment']}\n\n"
    
    # Add test case
    prompt += f"Review: {test_case}\n"
    prompt += "Sentiment:"
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 50,
            "messages": [{
                "role": "user",
                "content": prompt
            }],
            "temperature": 0.1  # Low temperature for classification
        })
    )
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text'].strip()

# Example usage
examples = [
    {"review": "Best movie I've ever seen!", "sentiment": "Positive"},
    {"review": "Waste of time and money.", "sentiment": "Negative"},
    {"review": "It was okay, nothing special.", "sentiment": "Neutral"}
]

sentiment = few_shot_prompt(examples, "Absolutely loved every minute!")
print(sentiment)  # Output: Positive
```

**3. Chain-of-Thought (CoT) Prompting**:
```python
def chain_of_thought_prompt(problem):
    """
    Guide the model to show its reasoning step-by-step
    """
    prompt = f"""
Solve this problem step by step. Show your reasoning before providing the final answer.

Problem: {problem}

Let's approach this systematically:
1. First, identify what we know
2. Then, determine what we need to find
3. Break down the solution into steps
4. Calculate the answer
5. Verify the result makes sense

Solution:
"""
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 2048,
            "messages": [{
                "role": "user",
                "content": prompt
            }],
            "temperature": 0.3
        })
    )
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text']

# Example
problem = "If a train travels 120 miles in 2 hours, then 180 miles in 3 hours, what's its average speed?"
solution = chain_of_thought_prompt(problem)
print(solution)
```

**4. Role-Based Prompting**:
```python
def role_based_prompt(role, context, task):
    """
    Assign a specific role/persona to the model
    """
    system_prompt = f"""You are {role}. {context}

Your responsibilities:
- Provide expert-level insights
- Use appropriate technical terminology
- Be precise and professional
- Consider industry best practices
"""
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1500,
            "system": system_prompt,
            "messages": [{
                "role": "user",
                "content": task
            }]
        })
    )
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text']

# Example
response = role_based_prompt(
    role="a senior AWS Solutions Architect with 10 years of experience",
    context="You specialize in serverless architectures and cost optimization.",
    task="How should I architect a high-traffic API for a startup?"
)
print(response)
```

### Advanced Prompt Techniques

**1. Structured Output Prompting**:
```python
def structured_output_prompt(text, schema):
    """
    Request output in a specific format (JSON, XML, etc.)
    """
    prompt = f"""
Extract information from the following text and return it in JSON format 
matching this schema:

{json.dumps(schema, indent=2)}

Text: {text}

Return ONLY the JSON object, no additional explanation.
"""
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "messages": [{
                "role": "user",
                "content": prompt
            }],
            "temperature": 0.1
        })
    )
    
    result = json.loads(response['body'].read())
    response_text = result['content'][0]['text']
    
    # Extract JSON from response
    import re
    json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
    if json_match:
        return json.loads(json_match.group())
    return None

# Example
schema = {
    "name": "string",
    "email": "string",
    "phone": "string",
    "company": "string"
}

text = "John Doe (john.doe@example.com, 555-1234) works at Acme Corp"
result = structured_output_prompt(text, schema)
print(json.dumps(result, indent=2))
```

**2. Self-Consistency Prompting**:
```python
def self_consistency_prompt(problem, num_samples=5):
    """
    Generate multiple reasoning paths and pick most consistent answer
    """
    responses = []
    
    for i in range(num_samples):
        response = chain_of_thought_prompt(problem)
        responses.append(response)
    
    # Aggregate responses (simplified - in practice, extract final answers)
    # Use LLM to determine most consistent answer
    aggregation_prompt = f"""
Given these {num_samples} different solutions to the same problem, 
what is the most consistent and likely correct answer?

Solutions:
{chr(10).join([f"{i+1}. {r}" for i, r in enumerate(responses)])}

Provide the final answer with justification.
"""
    
    final_response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-opus-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "messages": [{
                "role": "user",
                "content": aggregation_prompt
            }]
        })
    )
    
    result = json.loads(final_response['body'].read())
    return result['content'][0]['text']
```

**3. ReAct (Reasoning + Acting)**:
```python
def react_prompt(task, tools):
    """
    ReAct pattern: Thought -> Action -> Observation loop
    """
    tool_descriptions = "\n".join([
        f"- {tool['name']}: {tool['description']}" 
        for tool in tools
    ])
    
    prompt = f"""
You have access to the following tools:
{tool_descriptions}

Use this format:
Thought: [Your reasoning about what to do next]
Action: [The tool to use]
Action Input: [Input for the tool]
Observation: [Result from the tool]
... (repeat Thought/Action/Observation as needed)
Thought: I now know the final answer
Final Answer: [Your conclusion]

Task: {task}

Begin!
"""
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 2048,
            "messages": [{
                "role": "user",
                "content": prompt
            }]
        })
    )
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text']

# Example
tools = [
    {"name": "search", "description": "Search the web for information"},
    {"name": "calculator", "description": "Perform mathematical calculations"},
    {"name": "weather", "description": "Get current weather for a location"}
]

response = react_prompt(
    "What's the weather in Seattle and is it a good day for outdoor activities?",
    tools
)
print(response)
```

### Prompt Optimization Best Practices

**1. Be Specific and Clear**:
```python
# ❌ Poor prompt
bad_prompt = "Tell me about AWS"

# ✅ Good prompt
good_prompt = """
Explain Amazon Bedrock's pricing model, including:
1. On-demand pricing per 1000 tokens
2. Provisioned throughput pricing
3. Cost comparison between Claude models
4. When each pricing model is most cost-effective

Format as a table with examples.
"""
```

**2. Provide Context**:
```python
def context_aware_prompt(query, context):
    """
    Include relevant context for better responses
    """
    prompt = f"""
Context: {context}

Based on this context, please answer the following question:
{query}

Ensure your answer is:
- Consistent with the provided context
- Specific and actionable
- Supported by examples from the context
"""
    return invoke_bedrock(prompt)
```

**3. Control Output Format**:
```python
def controlled_format_prompt(task):
    """
    Explicitly specify output format and constraints
    """
    prompt = f"""
{task}

Requirements:
- Maximum 3 paragraphs
- Use bullet points for lists
- Include specific examples
- Conclude with a key takeaway
- Total length: approximately 200 words

Begin your response now:
"""
    return invoke_bedrock(prompt)
```

**4. Use Delimiters and Structure**:
```python
def structured_prompt_with_delimiters(text, instruction):
    """
    Use delimiters to clearly separate different parts
    """
    prompt = f"""
Instruction: {instruction}

Text to analyze:
\"\"\"
{text}
\"\"\"

Analysis:
1. Main points:
2. Key insights:
3. Recommendations:

Provide your analysis following the structure above.
"""
    return invoke_bedrock(prompt)
```

## 2. Retrieval Augmented Generation (RAG)

### RAG Architecture Deep Dive

**Complete RAG Pipeline**:

```python
import boto3
import json
from typing import List, Dict

class RAGSystem:
    """
    Complete RAG implementation with Bedrock
    """
    def __init__(self, knowledge_base_id, model_id):
        self.knowledge_base_id = knowledge_base_id
        self.model_id = model_id
        self.bedrock_agent_runtime = boto3.client('bedrock-agent-runtime')
        self.bedrock_runtime = boto3.client('bedrock-runtime')
    
    def retrieve(self, query: str, top_k: int = 5) -> List[Dict]:
        """
        Retrieve relevant documents from knowledge base
        """
        response = self.bedrock_agent_runtime.retrieve(
            knowledgeBaseId=self.knowledge_base_id,
            retrievalQuery={'text': query},
            retrievalConfiguration={
                'vectorSearchConfiguration': {
                    'numberOfResults': top_k,
                    'overrideSearchType': 'HYBRID'  # Semantic + keyword
                }
            }
        )
        
        return response['retrievalResults']
    
    def rerank(self, query: str, documents: List[Dict]) -> List[Dict]:
        """
        Rerank retrieved documents for better relevance
        """
        # Use LLM to score relevance
        reranking_prompt = f"""
Score the relevance of each document to the query on a scale of 0-10.

Query: {query}

Documents:
{json.dumps([{
    'id': i,
    'text': doc['content']['text'][:500]  # First 500 chars
} for i, doc in enumerate(documents)], indent=2)}

Return JSON with format: {{"scores": [score1, score2, ...]}}
"""
        
        response = self.bedrock_runtime.invoke_model(
            modelId=self.model_id,
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 500,
                "messages": [{
                    "role": "user",
                    "content": reranking_prompt
                }],
                "temperature": 0.1
            })
        )
        
        result = json.loads(response['body'].read())
        scores_text = result['content'][0]['text']
        
        # Extract scores (simplified)
        import re
        scores_match = re.search(r'\{.*\}', scores_text, re.DOTALL)
        if scores_match:
            scores_data = json.loads(scores_match.group())
            scores = scores_data.get('scores', [])
            
            # Sort documents by score
            ranked_docs = sorted(
                zip(documents, scores),
                key=lambda x: x[1],
                reverse=True
            )
            return [doc for doc, score in ranked_docs]
        
        return documents
    
    def generate(self, query: str, context_docs: List[Dict]) -> Dict:
        """
        Generate response using retrieved context
        """
        # Build context from documents
        context = "\n\n".join([
            f"Document {i+1}:\n{doc['content']['text']}"
            for i, doc in enumerate(context_docs[:3])  # Top 3 docs
        ])
        
        prompt = f"""
Use the following context to answer the question. If the answer cannot be found 
in the context, say so clearly.

Context:
{context}

Question: {query}

Provide a comprehensive answer citing specific information from the context.
"""
        
        response = self.bedrock_runtime.invoke_model(
            modelId=self.model_id,
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 1024,
                "messages": [{
                    "role": "user",
                    "content": prompt
                }],
                "temperature": 0.7
            })
        )
        
        result = json.loads(response['body'].read())
        
        return {
            'answer': result['content'][0]['text'],
            'sources': context_docs[:3],
            'usage': result.get('usage', {})
        }
    
    def query(self, question: str, use_reranking: bool = True) -> Dict:
        """
        End-to-end RAG query
        """
        # Step 1: Retrieve
        documents = self.retrieve(question, top_k=10)
        
        # Step 2: Rerank (optional)
        if use_reranking:
            documents = self.rerank(question, documents)
        
        # Step 3: Generate
        result = self.generate(question, documents)
        
        return result

# Usage
rag = RAGSystem(
    knowledge_base_id='YOUR_KB_ID',
    model_id='anthropic.claude-3-sonnet-20240229-v1:0'
)

result = rag.query("What are the benefits of using Amazon Bedrock?")
print(f"Answer: {result['answer']}")
print(f"Sources: {len(result['sources'])}")
```

### Advanced RAG Techniques

**1. Hypothetical Document Embeddings (HyDE)**:
```python
def hyde_retrieval(query, knowledge_base_id):
    """
    Generate hypothetical answer, embed it, then retrieve similar docs
    """
    # Step 1: Generate hypothetical answer
    hypo_prompt = f"""
Generate a detailed, hypothetical answer to this question as if you were an expert.
Don't worry about accuracy - focus on the style and content a good answer would have.

Question: {query}

Hypothetical Answer:
"""
    
    hypo_response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 512,
            "messages": [{"role": "user", "content": hypo_prompt}]
        })
    )
    
    hypo_answer = json.loads(hypo_response['body'].read())['content'][0]['text']
    
    # Step 2: Use hypothetical answer for retrieval
    bedrock_agent_runtime = boto3.client('bedrock-agent-runtime')
    
    retrieval = bedrock_agent_runtime.retrieve(
        knowledgeBaseId=knowledge_base_id,
        retrievalQuery={'text': hypo_answer},  # Use hypothetical answer
        retrievalConfiguration={
            'vectorSearchConfiguration': {
                'numberOfResults': 5
            }
        }
    )
    
    return retrieval['retrievalResults']
```

**2. Multi-Query RAG**:
```python
def multi_query_rag(original_query, knowledge_base_id):
    """
    Generate multiple query variations for better recall
    """
    # Generate query variations
    variations_prompt = f"""
Generate 3 different variations of this query, each emphasizing different aspects:

Original query: {original_query}

Provide 3 variations, one per line:
"""
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 300,
            "messages": [{"role": "user", "content": variations_prompt}]
        })
    )
    
    variations_text = json.loads(response['body'].read())['content'][0]['text']
    queries = [original_query] + variations_text.strip().split('\n')
    
    # Retrieve for each query
    all_docs = []
    bedrock_agent_runtime = boto3.client('bedrock-agent-runtime')
    
    for query in queries:
        retrieval = bedrock_agent_runtime.retrieve(
            knowledgeBaseId=knowledge_base_id,
            retrievalQuery={'text': query},
            retrievalConfiguration={
                'vectorSearchConfiguration': {
                    'numberOfResults': 3
                }
            }
        )
        all_docs.extend(retrieval['retrievalResults'])
    
    # Deduplicate and rerank
    unique_docs = {doc['content']['text']: doc for doc in all_docs}.values()
    
    return list(unique_docs)
```

**3. Contextual Compression**:
```python
def compressed_rag(query, retrieved_docs):
    """
    Compress retrieved documents to only relevant portions
    """
    compressed_docs = []
    
    for doc in retrieved_docs:
        compression_prompt = f"""
Extract only the portions of this document that are relevant to the query.
Remove any irrelevant information. Maintain original wording.

Query: {query}

Document:
{doc['content']['text']}

Relevant excerpts:
"""
        
        response = bedrock_runtime.invoke_model(
            modelId='anthropic.claude-3-haiku-20240307-v1:0',  # Fast model
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 500,
                "messages": [{"role": "user", "content": compression_prompt}],
                "temperature": 0.1
            })
        )
        
        compressed = json.loads(response['body'].read())['content'][0]['text']
        compressed_docs.append({
            **doc,
            'compressed_content': compressed
        })
    
    return compressed_docs
```

### RAG Optimization Strategies

**Chunking Strategies**:

```python
def optimize_chunking(text, strategy='semantic'):
    """
    Different chunking strategies for better RAG performance
    """
    if strategy == 'fixed':
        # Fixed-size chunks with overlap
        chunk_size = 512
        overlap = 50
        words = text.split()
        chunks = []
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            chunks.append(chunk)
        return chunks
    
    elif strategy == 'semantic':
        # Semantic chunking using Claude
        prompt = f"""
Split this text into semantically coherent chunks. Each chunk should:
- Be self-contained and meaningful
- Be 200-500 words
- Start and end at natural boundaries (paragraphs, sections)

Text:
{text}

Return chunks separated by '---CHUNK---'
"""
        
        response = bedrock_runtime.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 4096,
                "messages": [{"role": "user", "content": prompt}]
            })
        )
        
        result = json.loads(response['body'].read())['content'][0]['text']
        chunks = result.split('---CHUNK---')
        return [c.strip() for c in chunks if c.strip()]
    
    elif strategy == 'hierarchical':
        # Parent-child chunking
        # Large parent chunks for context, small child chunks for precision
        parent_chunks = fixed_chunk(text, size=2000)
        all_children = []
        
        for parent in parent_chunks:
            children = fixed_chunk(parent, size=400)
            for child in children:
                all_children.append({
                    'child': child,
                    'parent': parent
                })
        
        return all_children

def fixed_chunk(text, size):
    """Helper for fixed-size chunking"""
    words = text.split()
    return [' '.join(words[i:i+size]) for i in range(0, len(words), size)]
```

**Metadata Filtering**:

```python
def filtered_retrieval(query, knowledge_base_id, filters):
    """
    Use metadata filters for more precise retrieval
    """
    bedrock_agent_runtime = boto3.client('bedrock-agent-runtime')
    
    response = bedrock_agent_runtime.retrieve(
        knowledgeBaseId=knowledge_base_id,
        retrievalQuery={'text': query},
        retrievalConfiguration={
            'vectorSearchConfiguration': {
                'numberOfResults': 10,
                'overrideSearchType': 'HYBRID',
                'filter': {
                    'andAll': [
                        {
                            'equals': {
                                'key': 'category',
                                'value': filters.get('category')
                            }
                        },
                        {
                            'greaterThan': {
                                'key': 'date',
                                'value': filters.get('min_date')
                            }
                        }
                    ]
                }
            }
        }
    )
    
    return response['retrievalResults']

# Usage
results = filtered_retrieval(
    query="What are the latest security features?",
    knowledge_base_id='YOUR_KB_ID',
    filters={
        'category': 'security',
        'min_date': '2024-01-01'
    }
)
```

## 3. Conversation Management

### Maintaining Context

**Session Management with DynamoDB**:

```python
import boto3
from datetime import datetime
import uuid

dynamodb = boto3.resource('dynamodb')
conversations_table = dynamodb.Table('ConversationHistory')

class ConversationManager:
    """
    Manage conversation history and context
    """
    def __init__(self, table_name='ConversationHistory'):
        self.table = dynamodb.Table(table_name)
    
    def create_session(self, user_id):
        """Create new conversation session"""
        session_id = str(uuid.uuid4())
        self.table.put_item(
            Item={
                'session_id': session_id,
                'user_id': user_id,
                'created_at': datetime.now().isoformat(),
                'messages': [],
                'metadata': {}
            }
        )
        return session_id
    
    def add_message(self, session_id, role, content):
        """Add message to conversation history"""
        message = {
            'role': role,
            'content': content,
            'timestamp': datetime.now().isoformat()
        }
        
        # Get current messages
        response = self.table.get_item(Key={'session_id': session_id})
        messages = response['Item'].get('messages', [])
        messages.append(message)
        
        # Update with size limit (keep last 20 messages)
        if len(messages) > 20:
            messages = messages[-20:]
        
        self.table.update_item(
            Key={'session_id': session_id},
            UpdateExpression='SET messages = :messages, updated_at = :updated',
            ExpressionAttributeValues={
                ':messages': messages,
                ':updated': datetime.now().isoformat()
            }
        )
    
    def get_history(self, session_id, max_messages=10):
        """Retrieve conversation history"""
        response = self.table.get_item(Key={'session_id': session_id})
        messages = response['Item'].get('messages', [])
        return messages[-max_messages:]
    
    def build_prompt_with_history(self, session_id, new_query):
        """Build prompt including conversation history"""
        history = self.get_history(session_id)
        
        messages = []
        for msg in history:
            messages.append({
                "role": msg['role'],
                "content": msg['content']
            })
        
        # Add new query
        messages.append({
            "role": "user",
            "content": new_query
        })
        
        return messages

# Usage
conv_manager = ConversationManager()
session_id = conv_manager.create_session(user_id='user123')

# First query
conv_manager.add_message(session_id, 'user', 'What is Amazon Bedrock?')
conv_manager.add_message(session_id, 'assistant', 'Amazon Bedrock is...')

# Second query with context
messages = conv_manager.build_prompt_with_history(session_id, 'What are its main features?')

response = bedrock_runtime.invoke_model(
    modelId='anthropic.claude-3-sonnet-20240229-v1:0',
    body=json.dumps({
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 1024,
        "messages": messages
    })
)
```

### Context Window Management

```python
def manage_context_window(messages, max_tokens=4000):
    """
    Manage context window to stay within token limits
    """
    # Estimate tokens (rough: 1 token ≈ 4 characters)
    def estimate_tokens(text):
        return len(text) // 4
    
    total_tokens = sum(estimate_tokens(msg['content']) for msg in messages)
    
    if total_tokens <= max_tokens:
        return messages
    
    # Strategy 1: Keep system message + recent messages
    if messages[0]['role'] == 'system':
        system_msg = messages[0]
        user_msgs = messages[1:]
        
        # Keep most recent messages that fit
        kept_messages = [system_msg]
        current_tokens = estimate_tokens(system_msg['content'])
        
        for msg in reversed(user_msgs):
            msg_tokens = estimate_tokens(msg['content'])
            if current_tokens + msg_tokens <= max_tokens:
                kept_messages.insert(1, msg)
                current_tokens += msg_tokens
            else:
                break
        
        return kept_messages
    
    # Strategy 2: Summarize old messages
    return summarize_old_context(messages, max_tokens)

def summarize_old_context(messages, max_tokens):
    """
    Summarize older messages to reduce token count
    """
    # Keep recent messages (last 5)
    recent_messages = messages[-5:]
    old_messages = messages[:-5]
    
    # Summarize old messages
    old_context = "\n".join([
        f"{msg['role']}: {msg['content']}" 
        for msg in old_messages
    ])
    
    summary_prompt = f"""
Summarize this conversation history concisely, preserving key information:

{old_context}

Summary (max 200 words):
"""
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-haiku-20240307-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 400,
            "messages": [{"role": "user", "content": summary_prompt}]
        })
    )
    
    summary = json.loads(response['body'].read())['content'][0]['text']
    
    # Build new message list
    return [
        {"role": "system", "content": f"Previous conversation summary: {summary}"},
        *recent_messages
    ]
```

## 4. Model Customization and Fine-Tuning

### When to Fine-Tune

**Decision Matrix**:

| Requirement | Prompt Engineering | RAG | Fine-Tuning |
|-------------|-------------------|-----|-------------|
| **Specific output format** | ⚠️ Sometimes works | ❌ Not applicable | ✅ Best solution |
| **Domain vocabulary** | ⚠️ Can help | ✅ Good with glossary | ✅ Best for consistency |
| **Factual accuracy** | ❌ Unreliable | ✅ Best solution | ⚠️ Can help |
| **Style/tone consistency** | ⚠️ Moderate | ❌ Not applicable | ✅ Best solution |
| **Cost per query** | ✅ Lowest | ⚠️ Moderate (retrieval cost) | ✅ Low (no retrieval) |
| **Setup complexity** | ✅ Easy | ⚠️ Moderate | ❌ Complex |
| **Data requirements** | ✅ None | ⚠️ Documents needed | ❌ 500-1000+ examples |
| **Update frequency** | ✅ Instant | ✅ Easy to update | ❌ Requires retraining |

### Preparing Training Data

```python
def prepare_fine_tuning_data(examples):
    """
    Format training data for fine-tuning
    """
    training_data = []
    
    for example in examples:
        # JSONL format required by Bedrock
        training_example = {
            "prompt": example['input'],
            "completion": example['output']
        }
        training_data.append(json.dumps(training_example))
    
    # Save to JSONL file
    with open('training_data.jsonl', 'w') as f:
        f.write('\n'.join(training_data))
    
    return 'training_data.jsonl'

# Example training data
examples = [
    {
        "input": "Classify: The product is amazing!",
        "completion": "Positive"
    },
    {
        "input": "Classify: Terrible experience, very disappointed.",
        "completion": "Negative"
    },
    # ... 500+ more examples
]

training_file = prepare_fine_tuning_data(examples)

# Upload to S3
s3 = boto3.client('s3')
s3.upload_file(
    training_file,
    'my-training-bucket',
    'fine-tuning/training_data.jsonl'
)
```

### Fine-Tuning Job

```python
def create_fine_tuning_job(base_model, training_s3_uri, job_name):
    """
    Create and monitor fine-tuning job
    """
    bedrock = boto3.client('bedrock')
    
    # Create customization job
    response = bedrock.create_model_customization_job(
        jobName=job_name,
        customModelName=f"custom-{job_name}",
        roleArn='arn:aws:iam::123456789012:role/BedrockCustomizationRole',
        baseModelIdentifier=base_model,
        trainingDataConfig={
            's3Uri': training_s3_uri
        },
        outputDataConfig={
            's3Uri': f's3://my-bucket/fine-tuned-models/{job_name}/'
        },
        hyperParameters={
            'epochCount': '3',
            'batchSize': '8',
            'learningRate': '0.00001',
            'learningRateWarmupSteps': '100'
        },
        customizationType='FINE_TUNING'
    )
    
    job_arn = response['jobArn']
    print(f"Fine-tuning job created: {job_arn}")
    
    # Monitor progress
    while True:
        status_response = bedrock.get_model_customization_job(
            jobIdentifier=job_arn
        )
        
        status = status_response['status']
        print(f"Status: {status}")
        
        if status in ['Completed', 'Failed', 'Stopped']:
            break
        
        time.sleep(60)  # Check every minute
    
    if status == 'Completed':
        custom_model_arn = status_response['outputModelArn']
        return custom_model_arn
    else:
        raise Exception(f"Fine-tuning failed: {status_response.get('failureMessage')}")

# Usage
custom_model = create_fine_tuning_job(
    base_model='amazon.titan-text-express-v1',
    training_s3_uri='s3://my-bucket/fine-tuning/training_data.jsonl',
    job_name='sentiment-classifier-v1'
)
```

### Evaluating Fine-Tuned Models

```python
def evaluate_model(model_id, test_cases):
    """
    Evaluate model performance on test set
    """
    results = []
    
    for test_case in test_cases:
        response = bedrock_runtime.invoke_model(
            modelId=model_id,
            body=json.dumps({
                "inputText": test_case['input'],
                "textGenerationConfig": {
                    "maxTokenCount": 50,
                    "temperature": 0.1
                }
            })
        )
        
        result = json.loads(response['body'].read())
        prediction = result['results'][0]['outputText'].strip()
        
        results.append({
            'input': test_case['input'],
            'expected': test_case['expected'],
            'predicted': prediction,
            'correct': prediction.lower() == test_case['expected'].lower()
        })
    
    accuracy = sum(r['correct'] for r in results) / len(results)
    
    return {
        'accuracy': accuracy,
        'results': results
    }

# Test cases
test_cases = [
    {"input": "Classify: Best purchase ever!", "expected": "Positive"},
    {"input": "Classify: Complete waste of money", "expected": "Negative"},
    # ... more test cases
]

eval_results = evaluate_model(custom_model, test_cases)
print(f"Accuracy: {eval_results['accuracy']:.2%}")
```

## Key Takeaways

✅ **Prompt Engineering** is critical - master zero-shot, few-shot, and CoT patterns  
✅ **RAG is the most common pattern** - understand retrieval, ranking, and generation  
✅ **Context management** - Handle conversation history and token limits  
✅ **Fine-tuning is specialized** - Use only when prompting/RAG insufficient  
✅ **Structured outputs** - Learn to control format and consistency  
✅ **Multi-step reasoning** - Implement ReAct and chain-of-thought patterns  
✅ **Optimization matters** - Cache, compress, and route intelligently

## Next Steps

Continue to [Domain 3: Deploy and Manage](domain-3-deploy-manage.md) →
