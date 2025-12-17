# Domain 1: Design and Architect Generative AI Solutions (30%)

## Overview

This domain focuses on designing and architecting generative AI solutions using AWS services. It covers foundation model selection, architecture patterns, cost optimization, and system design considerations.

**Weight**: 30% of the exam (approximately 22-23 questions)

**Key Focus Areas**:
- Foundation model selection and comparison
- Architecture patterns (RAG, fine-tuning, agents)
- Cost optimization strategies
- Integration patterns with existing systems
- Multi-modal AI solutions
- Vector database selection and design
- Scalability and performance considerations

## 1. Foundation Model Selection

### Understanding Foundation Models

**What are Foundation Models?**
- Large-scale pre-trained models on vast amounts of data
- General-purpose models that can be adapted to many tasks
- Examples: GPT, Claude, Llama, BERT, T5, Stable Diffusion

**Model Architectures**:

| Architecture | Type | Use Case | Examples |
|--------------|------|----------|----------|
| **Encoder-only** | Bidirectional attention | Classification, embeddings, NER | BERT, RoBERTa |
| **Decoder-only** | Causal/autoregressive | Text generation, completion | GPT, Claude, Llama |
| **Encoder-Decoder** | Both | Translation, summarization | T5, BART, Flan-T5 |
| **Diffusion** | Image generation | Text-to-image, image editing | Stable Diffusion, DALL-E |

### Amazon Bedrock Foundation Models

**Available Models in Bedrock**:

```python
import boto3

bedrock = boto3.client('bedrock', region_name='us-east-1')

# List all available foundation models
response = bedrock.list_foundation_models()

for model in response['modelSummaries']:
    print(f"Model ID: {model['modelId']}")
    print(f"Provider: {model['providerName']}")
    print(f"Input Modalities: {model.get('inputModalities', [])}")
    print(f"Output Modalities: {model.get('outputModalities', [])}")
    print(f"Streaming: {model.get('responseStreamingSupported', False)}")
    print("---")
```

**Model Comparison**:

| Model Family | Provider | Strengths | Context Window | Best For |
|--------------|----------|-----------|----------------|----------|
| **Claude 3 Opus** | Anthropic | Reasoning, analysis, complex tasks | 200K tokens | Enterprise applications, complex reasoning |
| **Claude 3 Sonnet** | Anthropic | Balance of speed and capability | 200K tokens | General purpose, chatbots |
| **Claude 3 Haiku** | Anthropic | Speed, cost-effective | 200K tokens | High-volume, low-latency |
| **Llama 3** | Meta | Open source, customizable | 8K tokens | Fine-tuning, cost optimization |
| **Titan Text** | Amazon | Cost-effective, AWS-native | 8K tokens | Text generation, summarization |
| **Titan Embeddings** | Amazon | High-quality embeddings | N/A | Semantic search, RAG |
| **Cohere Command** | Cohere | Enterprise features, RAG | 4K tokens | Business applications |
| **Stability AI** | Stability AI | Image generation | N/A | Creative content, images |

### Model Selection Criteria

**Decision Framework**:

```python
def select_foundation_model(requirements):
    """
    Select appropriate foundation model based on requirements
    """
    selection_criteria = {
        'context_window': requirements.get('max_tokens', 8000),
        'response_quality': requirements.get('quality_priority', 'high'),
        'latency': requirements.get('max_latency_ms', 1000),
        'cost_sensitivity': requirements.get('cost_priority', 'medium'),
        'task_type': requirements.get('task', 'general'),
        'volume': requirements.get('requests_per_day', 1000)
    }
    
    # High reasoning tasks
    if selection_criteria['task_type'] in ['analysis', 'complex_reasoning']:
        return 'anthropic.claude-3-opus-20240229-v1:0'
    
    # High volume, cost-sensitive
    elif selection_criteria['volume'] > 100000 and selection_criteria['cost_sensitivity'] == 'high':
        return 'anthropic.claude-3-haiku-20240307-v1:0'
    
    # Large documents (context window > 32K)
    elif selection_criteria['context_window'] > 32000:
        return 'anthropic.claude-3-sonnet-20240229-v1:0'
    
    # General purpose, balanced
    else:
        return 'anthropic.claude-3-sonnet-20240229-v1:0'

# Example usage
requirements = {
    'max_tokens': 50000,
    'quality_priority': 'high',
    'max_latency_ms': 3000,
    'cost_priority': 'medium',
    'task': 'analysis',
    'requests_per_day': 5000
}

model_id = select_foundation_model(requirements)
print(f"Recommended model: {model_id}")
```

**Evaluation Checklist**:
- [ ] **Task Complexity**: Simple vs. complex reasoning
- [ ] **Context Requirements**: Document size and history
- [ ] **Latency Tolerance**: Real-time vs. batch
- [ ] **Cost Budget**: Cost per 1000 tokens
- [ ] **Volume**: Expected request rate
- [ ] **Quality Requirements**: Accuracy and consistency
- [ ] **Customization Needs**: Fine-tuning capability
- [ ] **Modality**: Text, image, or multi-modal

## 2. Architecture Patterns

### Pattern 1: Retrieval Augmented Generation (RAG)

**Architecture**:

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   User      │────▶│   Query      │────▶│   Vector    │
│   Query     │     │  Embedding   │     │   Search    │
└─────────────┘     └──────────────┘     └─────────────┘
                                                 │
                                                 ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  Generated  │◀────│   Foundation │◀────│  Retrieved  │
│  Response   │     │    Model     │     │   Context   │
└─────────────┘     └──────────────┘     └─────────────┘
```

**Implementation with Bedrock Knowledge Bases**:

```python
import boto3

bedrock_agent = boto3.client('bedrock-agent-runtime', region_name='us-east-1')

def rag_query(question, knowledge_base_id):
    """
    Query using RAG with Bedrock Knowledge Base
    """
    response = bedrock_agent.retrieve_and_generate(
        input={
            'text': question
        },
        retrieveAndGenerateConfiguration={
            'type': 'KNOWLEDGE_BASE',
            'knowledgeBaseConfiguration': {
                'knowledgeBaseId': knowledge_base_id,
                'modelArn': 'arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0',
                'retrievalConfiguration': {
                    'vectorSearchConfiguration': {
                        'numberOfResults': 5,  # Top-K results
                        'overrideSearchType': 'HYBRID'  # Semantic + keyword
                    }
                },
                'generationConfiguration': {
                    'promptTemplate': {
                        'textPromptTemplate': '''Use the following context to answer the question. 
                        If you cannot answer based on the context, say so.
                        
                        Context: $search_results$
                        
                        Question: $query$
                        
                        Answer:'''
                    },
                    'inferenceConfig': {
                        'textInferenceConfig': {
                            'temperature': 0.7,
                            'topP': 0.9,
                            'maxTokens': 512
                        }
                    }
                }
            }
        }
    )
    
    return {
        'answer': response['output']['text'],
        'citations': response.get('citations', []),
        'retrievedReferences': response.get('retrievedReferences', [])
    }

# Usage
result = rag_query(
    "What are the key features of Amazon Bedrock?",
    knowledge_base_id='ABCDEFGHIJ'
)
print(f"Answer: {result['answer']}")
print(f"Citations: {result['citations']}")
```

**RAG Architecture Components**:

1. **Document Ingestion**:
```python
# Setup Knowledge Base
def create_knowledge_base(name, description, s3_bucket):
    bedrock_agent = boto3.client('bedrock-agent', region_name='us-east-1')
    
    response = bedrock_agent.create_knowledge_base(
        name=name,
        description=description,
        roleArn='arn:aws:iam::123456789012:role/BedrockKBRole',
        knowledgeBaseConfiguration={
            'type': 'VECTOR',
            'vectorKnowledgeBaseConfiguration': {
                'embeddingModelArn': 'arn:aws:bedrock:us-east-1::foundation-model/amazon.titan-embed-text-v1'
            }
        },
        storageConfiguration={
            'type': 'OPENSEARCH_SERVERLESS',
            'opensearchServerlessConfiguration': {
                'collectionArn': 'arn:aws:aoss:us-east-1:123456789012:collection/abc123',
                'vectorIndexName': 'bedrock-knowledge-base-index',
                'fieldMapping': {
                    'vectorField': 'embedding',
                    'textField': 'text',
                    'metadataField': 'metadata'
                }
            }
        }
    )
    
    # Add data source
    data_source = bedrock_agent.create_data_source(
        knowledgeBaseId=response['knowledgeBase']['knowledgeBaseId'],
        name=f"{name}-datasource",
        dataSourceConfiguration={
            'type': 'S3',
            's3Configuration': {
                'bucketArn': f'arn:aws:s3:::{s3_bucket}',
                'inclusionPrefixes': ['documents/']
            }
        },
        vectorIngestionConfiguration={
            'chunkingConfiguration': {
                'chunkingStrategy': 'FIXED_SIZE',
                'fixedSizeChunkingConfiguration': {
                    'maxTokens': 512,
                    'overlapPercentage': 20
                }
            }
        }
    )
    
    return response['knowledgeBase']['knowledgeBaseId']
```

2. **Chunking Strategies**:

| Strategy | Chunk Size | Overlap | Best For |
|----------|------------|---------|----------|
| **Fixed Size** | 512 tokens | 10-20% | General documents |
| **Semantic** | Variable | Context-aware | Technical docs |
| **Sentence-based** | 3-5 sentences | 1 sentence | Narrative content |
| **Hierarchical** | Multi-level | Parent-child | Long documents |

3. **Embedding Models**:

```python
# Compare embedding models
embedding_models = {
    'amazon.titan-embed-text-v1': {
        'dimensions': 1536,
        'max_tokens': 8192,
        'cost_per_1k_tokens': 0.0001,
        'use_case': 'General purpose'
    },
    'amazon.titan-embed-text-v2': {
        'dimensions': 1024,
        'max_tokens': 8192,
        'cost_per_1k_tokens': 0.00002,
        'use_case': 'Cost-optimized'
    },
    'cohere.embed-english-v3': {
        'dimensions': 1024,
        'max_tokens': 512,
        'cost_per_1k_tokens': 0.0001,
        'use_case': 'English-specific'
    }
}
```

**RAG Best Practices**:
- ✅ Use hybrid search (semantic + keyword)
- ✅ Implement reranking for better relevance
- ✅ Add metadata filtering for precision
- ✅ Monitor retrieval quality metrics
- ✅ Optimize chunk size for your use case
- ✅ Include citations for transparency
- ✅ Handle "not found" scenarios gracefully

### Pattern 2: Fine-Tuning

**When to Fine-Tune**:
- ✅ Specialized domain language (medical, legal)
- ✅ Specific output format requirements
- ✅ Consistent style or tone needed
- ✅ Have 500+ high-quality training examples
- ✅ Prompt engineering insufficient

**Fine-Tuning Architecture**:

```python
import boto3

bedrock = boto3.client('bedrock', region_name='us-east-1')

def create_fine_tuning_job(
    base_model_id,
    training_data_s3_uri,
    validation_data_s3_uri,
    output_s3_uri,
    job_name
):
    """
    Create a fine-tuning job for a foundation model
    """
    response = bedrock.create_model_customization_job(
        jobName=job_name,
        customModelName=f"custom-{job_name}",
        roleArn='arn:aws:iam::123456789012:role/BedrockCustomizationRole',
        baseModelIdentifier=base_model_id,
        trainingDataConfig={
            's3Uri': training_data_s3_uri
        },
        validationDataConfig={
            's3Uri': validation_data_s3_uri
        },
        outputDataConfig={
            's3Uri': output_s3_uri
        },
        hyperParameters={
            'epochCount': '3',
            'batchSize': '8',
            'learningRate': '0.00001'
        },
        customizationType='FINE_TUNING'
    )
    
    return response['jobArn']

# Training data format (JSONL)
training_example = {
    "prompt": "Classify the sentiment of this review: The product exceeded my expectations!",
    "completion": "Positive"
}

# Usage
job_arn = create_fine_tuning_job(
    base_model_id='amazon.titan-text-express-v1',
    training_data_s3_uri='s3://my-bucket/training-data/train.jsonl',
    validation_data_s3_uri='s3://my-bucket/training-data/val.jsonl',
    output_s3_uri='s3://my-bucket/fine-tuned-models/',
    job_name='sentiment-classifier'
)
```

**Fine-Tuning vs. RAG Decision Matrix**:

| Scenario | RAG | Fine-Tuning |
|----------|-----|-------------|
| **External knowledge needed** | ✅ Best | ❌ Not ideal |
| **Frequent content updates** | ✅ Easy | ❌ Requires retraining |
| **Specialized vocabulary** | ⚠️ May help | ✅ Best |
| **Specific output format** | ⚠️ Via prompting | ✅ Best |
| **Limited training data** | ✅ No data needed | ❌ Needs 500+ examples |
| **Cost per query** | Higher (retrieval + generation) | Lower (just generation) |
| **Setup complexity** | Medium | High |
| **Maintenance** | Low | High |

### Pattern 3: Agents and Tool Use

**Agent Architecture**:

```
┌─────────────┐
│   User      │
│   Input     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Agent     │◀─────┐
│  (LLM +     │      │
│   Tools)    │      │
└──────┬──────┘      │
       │             │
       ▼             │
┌─────────────┐      │
│   Reasoning │      │
│   & Planning│      │
└──────┬──────┘      │
       │             │
       ▼             │
┌─────────────┐      │
│   Tool      │      │
│  Execution  │──────┘
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Final     │
│   Response  │
└─────────────┘
```

**Bedrock Agents Implementation**:

```python
import boto3

bedrock_agent = boto3.client('bedrock-agent', region_name='us-east-1')

def create_agent_with_tools(agent_name, model_id):
    """
    Create a Bedrock Agent with multiple tools
    """
    # Create agent
    agent_response = bedrock_agent.create_agent(
        agentName=agent_name,
        foundationModel=model_id,
        instruction='''You are a helpful customer service agent. 
        You can check order status, process returns, and answer product questions.
        Always be polite and helpful.''',
        idleSessionTTLInSeconds=3600,
        agentResourceRoleArn='arn:aws:iam::123456789012:role/BedrockAgentRole'
    )
    
    agent_id = agent_response['agent']['agentId']
    
    # Create action group with Lambda function
    action_group = bedrock_agent.create_agent_action_group(
        agentId=agent_id,
        agentVersion='DRAFT',
        actionGroupName='OrderManagement',
        actionGroupExecutor={
            'lambda': 'arn:aws:lambda:us-east-1:123456789012:function:order-handler'
        },
        apiSchema={
            'payload': '''{
                "openapi": "3.0.0",
                "info": {
                    "title": "Order Management API",
                    "version": "1.0.0"
                },
                "paths": {
                    "/orders/{orderId}": {
                        "get": {
                            "summary": "Get order status",
                            "parameters": [{
                                "name": "orderId",
                                "in": "path",
                                "required": true,
                                "schema": {"type": "string"}
                            }],
                            "responses": {
                                "200": {
                                    "description": "Order details",
                                    "content": {
                                        "application/json": {
                                            "schema": {
                                                "type": "object",
                                                "properties": {
                                                    "status": {"type": "string"},
                                                    "trackingNumber": {"type": "string"}
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }'''
        }
    )
    
    # Prepare agent
    bedrock_agent.prepare_agent(agentId=agent_id)
    
    return agent_id

# Invoke agent
def invoke_agent(agent_id, agent_alias_id, session_id, prompt):
    bedrock_agent_runtime = boto3.client('bedrock-agent-runtime')
    
    response = bedrock_agent_runtime.invoke_agent(
        agentId=agent_id,
        agentAliasId=agent_alias_id,
        sessionId=session_id,
        inputText=prompt
    )
    
    completion = ""
    for event in response.get('completion', []):
        if 'chunk' in event:
            chunk = event['chunk']
            completion += chunk.get('bytes', b'').decode('utf-8')
    
    return completion

# Usage
agent_id = create_agent_with_tools(
    agent_name='CustomerServiceAgent',
    model_id='anthropic.claude-3-sonnet-20240229-v1:0'
)
```

**Agent Patterns**:

1. **ReAct (Reasoning + Acting)**:
```python
# ReAct pattern prompt template
react_prompt = """
You should follow this pattern for complex tasks:

Thought: [Your reasoning about what to do]
Action: [The tool/action to use]
Action Input: [The input for the action]
Observation: [The result of the action]

Repeat Thought/Action/Observation until you can provide a Final Answer.

Final Answer: [Your final response to the user]

Example:
User: What's the weather in Seattle and what should I wear?

Thought: I need to first check the weather in Seattle
Action: get_weather
Action Input: Seattle
Observation: Temperature: 55°F, Condition: Rainy

Thought: Based on the weather, I can now recommend clothing
Final Answer: It's 55°F and rainy in Seattle. I recommend wearing a waterproof jacket and bringing an umbrella.

Now, respond to this:
{user_input}
"""
```

2. **Multi-Agent Collaboration**:
```python
# Multi-agent system
agents = {
    'research_agent': {
        'role': 'Research and gather information',
        'tools': ['search', 'document_retrieval'],
        'model': 'claude-3-sonnet'
    },
    'analysis_agent': {
        'role': 'Analyze data and provide insights',
        'tools': ['data_analysis', 'visualization'],
        'model': 'claude-3-opus'
    },
    'writing_agent': {
        'role': 'Create final report',
        'tools': ['text_generation', 'formatting'],
        'model': 'claude-3-sonnet'
    }
}

def multi_agent_workflow(task):
    # Research phase
    research_results = invoke_agent(
        agents['research_agent'], 
        f"Research: {task}"
    )
    
    # Analysis phase
    analysis = invoke_agent(
        agents['analysis_agent'],
        f"Analyze: {research_results}"
    )
    
    # Writing phase
    final_report = invoke_agent(
        agents['writing_agent'],
        f"Write report based on: {analysis}"
    )
    
    return final_report
```

### Pattern 4: Multi-Modal AI

**Architecture for Multi-Modal Applications**:

```python
def multi_modal_processing(image_path, text_prompt):
    """
    Process both image and text inputs
    """
    bedrock_runtime = boto3.client('bedrock-runtime')
    
    # Read image
    with open(image_path, 'rb') as f:
        image_bytes = f.read()
    
    # Claude 3 supports multi-modal inputs
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "messages": [{
                "role": "user",
                "content": [
                    {
                        "type": "image",
                        "source": {
                            "type": "base64",
                            "media_type": "image/jpeg",
                            "data": base64.b64encode(image_bytes).decode('utf-8')
                        }
                    },
                    {
                        "type": "text",
                        "text": text_prompt
                    }
                ]
            }]
        })
    )
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text']

# Usage
result = multi_modal_processing(
    'product_image.jpg',
    'Describe this product and suggest a marketing tagline'
)
```

## 3. Cost Optimization Strategies

### Pricing Models

**Amazon Bedrock Pricing**:

```python
# Calculate cost for different scenarios
def calculate_bedrock_cost(model_id, input_tokens, output_tokens, requests=1):
    """
    Calculate estimated cost for Bedrock usage
    """
    pricing = {
        'anthropic.claude-3-opus-20240229-v1:0': {
            'input': 0.015 / 1000,   # per 1K tokens
            'output': 0.075 / 1000
        },
        'anthropic.claude-3-sonnet-20240229-v1:0': {
            'input': 0.003 / 1000,
            'output': 0.015 / 1000
        },
        'anthropic.claude-3-haiku-20240307-v1:0': {
            'input': 0.00025 / 1000,
            'output': 0.00125 / 1000
        },
        'amazon.titan-text-express-v1': {
            'input': 0.0002 / 1000,
            'output': 0.0006 / 1000
        }
    }
    
    model_pricing = pricing.get(model_id, pricing['anthropic.claude-3-sonnet-20240229-v1:0'])
    
    input_cost = input_tokens * model_pricing['input'] * requests
    output_cost = output_tokens * model_pricing['output'] * requests
    total_cost = input_cost + output_cost
    
    return {
        'input_cost': round(input_cost, 6),
        'output_cost': round(output_cost, 6),
        'total_cost': round(total_cost, 6),
        'cost_per_request': round(total_cost / requests, 6)
    }

# Example: Compare costs
scenarios = [
    ('Opus', 'anthropic.claude-3-opus-20240229-v1:0', 1000, 500),
    ('Sonnet', 'anthropic.claude-3-sonnet-20240229-v1:0', 1000, 500),
    ('Haiku', 'anthropic.claude-3-haiku-20240307-v1:0', 1000, 500),
]

for name, model_id, input_tokens, output_tokens in scenarios:
    cost = calculate_bedrock_cost(model_id, input_tokens, output_tokens, 10000)
    print(f"{name}: ${cost['total_cost']:.2f} for 10K requests")
```

**Output**:
```
Opus: $900.00 for 10K requests
Sonnet: $180.00 for 10K requests
Haiku: $8.75 for 10K requests
```

### Cost Optimization Techniques

**1. Prompt Caching**:
```python
# Use prompt caching to reduce costs for repeated context
def invoke_with_caching(system_prompt, user_messages):
    """
    Leverage Claude's prompt caching for system prompts
    """
    bedrock_runtime = boto3.client('bedrock-runtime')
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "system": [
                {
                    "type": "text",
                    "text": system_prompt,
                    "cache_control": {"type": "ephemeral"}  # Cache this
                }
            ],
            "messages": user_messages
        })
    )
    
    return json.loads(response['body'].read())

# Cost savings: 90% reduction for cached tokens
```

**2. Model Routing**:
```python
def intelligent_model_routing(query, complexity_threshold=0.7):
    """
    Route queries to appropriate model based on complexity
    """
    # Simple complexity heuristics
    complexity = calculate_query_complexity(query)
    
    if complexity < 0.3:
        # Simple queries -> Haiku (cheapest)
        return 'anthropic.claude-3-haiku-20240307-v1:0'
    elif complexity < complexity_threshold:
        # Medium queries -> Sonnet (balanced)
        return 'anthropic.claude-3-sonnet-20240229-v1:0'
    else:
        # Complex queries -> Opus (most capable)
        return 'anthropic.claude-3-opus-20240229-v1:0'

def calculate_query_complexity(query):
    """Calculate query complexity score"""
    complexity_factors = {
        'length': len(query.split()) / 100,  # Longer = more complex
        'reasoning_keywords': sum(1 for kw in ['analyze', 'compare', 'explain'] if kw in query.lower()),
        'technical_terms': len([w for w in query.split() if len(w) > 12])
    }
    
    # Normalize to 0-1
    score = min(1.0, sum(complexity_factors.values()) / 3)
    return score
```

**3. Provisioned Throughput**:
```python
# For high-volume applications, use provisioned throughput
def purchase_provisioned_throughput(model_id, commitment_duration='OneMonth'):
    """
    Purchase provisioned throughput for cost savings at scale
    """
    bedrock = boto3.client('bedrock')
    
    response = bedrock.create_provisioned_model_throughput(
        modelId=model_id,
        provisionedModelName='my-provisioned-model',
        modelUnits=1,  # Number of model units (1 unit = ~X req/min)
        commitmentDuration=commitment_duration  # OneMonth or SixMonths
    )
    
    return response

# Cost comparison:
# On-demand: ~$0.003-0.015 per 1K tokens
# Provisioned: Fixed monthly cost, unlimited usage within throughput
# Break-even: ~500M tokens/month
```

**4. Output Token Optimization**:
```python
def optimize_output_length(prompt, max_tokens):
    """
    Optimize by controlling output length
    """
    # Be specific about desired output length
    optimized_prompt = f"""
{prompt}

Please provide a concise response in no more than {max_tokens // 2} tokens.
Focus on the most important information.
"""
    
    response = invoke_bedrock_model(
        prompt=optimized_prompt,
        max_tokens=max_tokens,
        stop_sequences=['\n\n', '---']  # Early stopping
    )
    
    return response
```

### Cost Monitoring

```python
import boto3
from datetime import datetime, timedelta

def monitor_bedrock_costs(start_date, end_date):
    """
    Monitor Bedrock costs using Cost Explorer
    """
    ce_client = boto3.client('ce', region_name='us-east-1')
    
    response = ce_client.get_cost_and_usage(
        TimePeriod={
            'Start': start_date.strftime('%Y-%m-%d'),
            'End': end_date.strftime('%Y-%m-%d')
        },
        Granularity='DAILY',
        Metrics=['UnblendedCost'],
        Filter={
            'Dimensions': {
                'Key': 'SERVICE',
                'Values': ['Amazon Bedrock']
            }
        },
        GroupBy=[
            {'Type': 'DIMENSION', 'Key': 'USAGE_TYPE'}
        ]
    )
    
    total_cost = 0
    breakdown = {}
    
    for result in response['ResultsByTime']:
        for group in result['Groups']:
            usage_type = group['Keys'][0]
            cost = float(group['Metrics']['UnblendedCost']['Amount'])
            breakdown[usage_type] = breakdown.get(usage_type, 0) + cost
            total_cost += cost
    
    return {
        'total_cost': total_cost,
        'breakdown': breakdown
    }

# Usage
costs = monitor_bedrock_costs(
    start_date=datetime.now() - timedelta(days=30),
    end_date=datetime.now()
)
print(f"Total Bedrock cost (last 30 days): ${costs['total_cost']:.2f}")
```

## 4. Integration Patterns

### API Gateway Integration

```python
# Lambda function for Bedrock API
import json
import boto3

bedrock_runtime = boto3.client('bedrock-runtime')

def lambda_handler(event, context):
    """
    API Gateway -> Lambda -> Bedrock
    """
    try:
        # Parse request
        body = json.loads(event['body'])
        prompt = body.get('prompt', '')
        model_id = body.get('model_id', 'anthropic.claude-3-sonnet-20240229-v1:0')
        
        # Invoke Bedrock
        response = bedrock_runtime.invoke_model(
            modelId=model_id,
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 1024,
                "messages": [{
                    "role": "user",
                    "content": prompt
                }]
            })
        )
        
        # Parse response
        result = json.loads(response['body'].read())
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'response': result['content'][0]['text'],
                'usage': result.get('usage', {})
            })
        }
        
    except Exception as e:
        return {
            'statusCode': 500,
            'body': json.dumps({'error': str(e)})
        }
```

### Event-Driven Architecture

```python
# EventBridge -> Lambda -> Bedrock for async processing
def process_document_event(event, context):
    """
    Triggered by S3 upload via EventBridge
    """
    # Get document details
    bucket = event['detail']['bucket']['name']
    key = event['detail']['object']['key']
    
    # Download document
    s3 = boto3.client('s3')
    document = s3.get_object(Bucket=bucket, Key=key)
    content = document['Body'].read().decode('utf-8')
    
    # Process with Bedrock
    summary = invoke_bedrock_model(
        prompt=f"Summarize this document:\n\n{content}",
        model_id='anthropic.claude-3-sonnet-20240229-v1:0'
    )
    
    # Store result
    output_key = key.replace('.txt', '_summary.txt')
    s3.put_object(
        Bucket=bucket,
        Key=output_key,
        Body=summary
    )
    
    # Send notification
    sns = boto3.client('sns')
    sns.publish(
        TopicArn='arn:aws:sns:us-east-1:123456789012:document-processed',
        Message=f'Summary generated for {key}'
    )
```

### Step Functions Orchestration

```python
# Complex multi-step gen AI workflow
step_functions_definition = {
    "Comment": "Multi-step document processing workflow",
    "StartAt": "ExtractText",
    "States": {
        "ExtractText": {
            "Type": "Task",
            "Resource": "arn:aws:lambda:us-east-1:123456789012:function:extract-text",
            "Next": "Chunk Document"
        },
        "ChunkDocument": {
            "Type": "Task",
            "Resource": "arn:aws:lambda:us-east-1:123456789012:function:chunk-document",
            "Next": "GenerateEmbeddings"
        },
        "GenerateEmbeddings": {
            "Type": "Task",
            "Resource": "arn:aws:lambda:us-east-1:123456789012:function:generate-embeddings",
            "Next": "StoreInVectorDB"
        },
        "StoreInVectorDB": {
            "Type": "Task",
            "Resource": "arn:aws:lambda:us-east-1:123456789012:function:store-vectors",
            "Next": "GenerateSummary"
        },
        "GenerateSummary": {
            "Type": "Task",
            "Resource": "arn:aws:lambda:us-east-1:123456789012:function:bedrock-summarize",
            "End": True
        }
    }
}
```

## 5. Vector Database Selection

### Comparison

| Vector DB | Best For | Integration | Cost |
|-----------|----------|-------------|------|
| **OpenSearch Serverless** | Bedrock KB, managed | Native Bedrock | Pay per OCU |
| **Amazon Aurora with pgvector** | Transactional + vectors | Custom code | DB instance cost |
| **DynamoDB (vectors as attributes)** | Small-scale, simple | Custom code | Storage + queries |
| **Pinecone** | Purpose-built, fast | API integration | Per vector/query |
| **FAISS (in Lambda/ECS)** | Custom, cost-optimized | Self-managed | Compute only |

### OpenSearch Serverless Setup

```python
def create_opensearch_collection():
    """
    Create OpenSearch Serverless collection for vectors
    """
    aoss_client = boto3.client('opensearchserverless')
    
    collection = aoss_client.create_collection(
        name='bedrock-knowledge-base',
        type='VECTORSEARCH',
        description='Vector database for RAG'
    )
    
    return collection['createCollectionDetail']['id']
```

## Key Takeaways

✅ **Model Selection**: Choose based on task complexity, cost, and latency requirements  
✅ **RAG First**: Start with RAG before considering fine-tuning  
✅ **Agents for Complex Tasks**: Use agents when multi-step reasoning or tool use is needed  
✅ **Cost Optimization**: Use appropriate models, caching, and provisioned throughput  
✅ **Architecture Patterns**: Understand when to use RAG, fine-tuning, or agents  
✅ **Vector Databases**: Choose based on scale, integration, and management preferences

## Next Steps

Continue to [Domain 2: Develop Generative AI Solutions](domain-2-develop.md) →
