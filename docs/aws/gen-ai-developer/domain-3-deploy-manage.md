# Domain 3: Deploy and Manage Generative AI Solutions (18%)

## Overview

This domain covers deployment strategies, operational management, monitoring, and optimization of generative AI solutions in production environments.

**Weight**: 18% of the exam (approximately 13-14 questions)

**Key Focus Areas**:
- Model deployment strategies
- Inference optimization and provisioned throughput
- Monitoring and observability
- Performance tuning
- A/B testing and experimentation
- Auto-scaling and load management
- Cost monitoring and optimization

## 1. Deployment Strategies

### Bedrock Model Deployment Options

**1. On-Demand Inference** (Default):
```python
import boto3
import json

bedrock_runtime = boto3.client('bedrock-runtime', region_name='us-east-1')

def on_demand_inference(prompt, model_id):
    """
    Standard on-demand inference - pay per token
    """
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
    
    result = json.loads(response['body'].read())
    return result['content'][0]['text']

# Usage - simple and immediate
response = on_demand_inference(
    "Explain quantum computing",
    'anthropic.claude-3-sonnet-20240229-v1:0'
)
```

**Characteristics**:
- ✅ No upfront commitment
- ✅ Pay only for what you use
- ✅ Instant availability
- ⚠️ Higher per-token cost
- ⚠️ Potential throttling at high volumes

**2. Provisioned Throughput**:
```python
def purchase_provisioned_throughput(model_id, model_units, commitment='OneMonth'):
    """
    Purchase dedicated capacity for high-volume applications
    """
    bedrock = boto3.client('bedrock')
    
    response = bedrock.create_provisioned_model_throughput(
        modelId=model_id,
        provisionedModelName=f'my-provisioned-{model_id}',
        modelUnits=model_units,  # 1 unit = ~X requests/min depending on model
        commitmentDuration=commitment  # 'OneMonth' or 'SixMonths'
    )
    
    return response['provisionedModelArn']

# Usage
provisioned_arn = purchase_provisioned_throughput(
    model_id='anthropic.claude-3-sonnet-20240229-v1:0',
    model_units=2,
    commitment='OneMonth'
)

# Invoke using provisioned throughput
response = bedrock_runtime.invoke_model(
    modelId=provisioned_arn,  # Use provisioned model ARN
    body=json.dumps({
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 1024,
        "messages": [{"role": "user", "content": "Hello"}]
    })
)
```

**Characteristics**:
- ✅ Lower cost at scale (>500M tokens/month)
- ✅ Guaranteed throughput
- ✅ Consistent latency
- ⚠️ Upfront commitment required
- ⚠️ Fixed monthly cost regardless of usage

**Comparison**:

| Criteria | On-Demand | Provisioned Throughput |
|----------|-----------|------------------------|
| **Cost Model** | Per token | Fixed monthly |
| **Best For** | <500M tokens/month | >500M tokens/month |
| **Commitment** | None | 1-6 months |
| **Latency** | Variable | Predictable |
| **Throughput** | Shared | Dedicated |
| **Setup Time** | Instant | ~30 minutes |

### SageMaker Deployment Options

**1. Real-Time Endpoints**:
```python
import boto3
import sagemaker

def deploy_realtime_endpoint(model_data, instance_type, endpoint_name):
    """
    Deploy model to real-time SageMaker endpoint
    """
    sm_client = boto3.client('sagemaker')
    
    # Create model
    model_response = sm_client.create_model(
        ModelName=f'{endpoint_name}-model',
        PrimaryContainer={
            'Image': '763104351884.dkr.ecr.us-east-1.amazonaws.com/huggingface-pytorch-inference:2.0.0-transformers4.28.1-gpu-py310-cu118-ubuntu20.04',
            'ModelDataUrl': model_data,
            'Environment': {
                'HF_MODEL_ID': 'meta-llama/Llama-2-7b-chat-hf',
                'HF_TASK': 'text-generation'
            }
        },
        ExecutionRoleArn='arn:aws:iam::123456789012:role/SageMakerRole'
    )
    
    # Create endpoint config
    config_response = sm_client.create_endpoint_config(
        EndpointConfigName=f'{endpoint_name}-config',
        ProductionVariants=[{
            'VariantName': 'AllTraffic',
            'ModelName': f'{endpoint_name}-model',
            'InitialInstanceCount': 1,
            'InstanceType': instance_type,
            'InitialVariantWeight': 1
        }]
    )
    
    # Create endpoint
    endpoint_response = sm_client.create_endpoint(
        EndpointName=endpoint_name,
        EndpointConfigName=f'{endpoint_name}-config'
    )
    
    # Wait for deployment
    waiter = sm_client.get_waiter('endpoint_in_service')
    waiter.wait(EndpointName=endpoint_name)
    
    return endpoint_name

# Usage
endpoint = deploy_realtime_endpoint(
    model_data='s3://my-bucket/models/llama-2-7b/',
    instance_type='ml.g5.2xlarge',
    endpoint_name='llama-chat-endpoint'
)
```

**2. Serverless Inference**:
```python
def deploy_serverless_endpoint(model_data, endpoint_name):
    """
    Deploy model to serverless endpoint (auto-scaling)
    """
    sm_client = boto3.client('sagemaker')
    
    # Create model
    sm_client.create_model(
        ModelName=f'{endpoint_name}-model',
        PrimaryContainer={
            'Image': '763104351884.dkr.ecr.us-east-1.amazonaws.com/huggingface-pytorch-inference:2.0.0-transformers4.28.1-cpu-py310-ubuntu20.04',
            'ModelDataUrl': model_data
        },
        ExecutionRoleArn='arn:aws:iam::123456789012:role/SageMakerRole'
    )
    
    # Create serverless endpoint config
    sm_client.create_endpoint_config(
        EndpointConfigName=f'{endpoint_name}-config',
        ProductionVariants=[{
            'VariantName': 'AllTraffic',
            'ModelName': f'{endpoint_name}-model',
            'ServerlessConfig': {
                'MemorySizeInMB': 4096,
                'MaxConcurrency': 10
            }
        }]
    )
    
    # Create endpoint
    sm_client.create_endpoint(
        EndpointName=endpoint_name,
        EndpointConfigName=f'{endpoint_name}-config'
    )
    
    return endpoint_name

# Best for: Intermittent traffic, cost optimization
```

**3. Async Inference**:
```python
def deploy_async_endpoint(model_data, endpoint_name, output_s3):
    """
    Deploy async endpoint for batch/long-running inference
    """
    sm_client = boto3.client('sagemaker')
    
    sm_client.create_model(
        ModelName=f'{endpoint_name}-model',
        PrimaryContainer={
            'Image': '763104351884.dkr.ecr.us-east-1.amazonaws.com/huggingface-pytorch-inference:2.0.0-transformers4.28.1-gpu-py310-cu118-ubuntu20.04',
            'ModelDataUrl': model_data
        },
        ExecutionRoleArn='arn:aws:iam::123456789012:role/SageMakerRole'
    )
    
    sm_client.create_endpoint_config(
        EndpointConfigName=f'{endpoint_name}-config',
        ProductionVariants=[{
            'VariantName': 'AllTraffic',
            'ModelName': f'{endpoint_name}-model',
            'InstanceType': 'ml.g5.xlarge',
            'InitialInstanceCount': 1
        }],
        AsyncInferenceConfig={
            'OutputConfig': {
                'S3OutputPath': output_s3,
                'NotificationConfig': {
                    'SuccessTopic': 'arn:aws:sns:us-east-1:123456789012:inference-success',
                    'ErrorTopic': 'arn:aws:sns:us-east-1:123456789012:inference-error'
                }
            }
        }
    )
    
    sm_client.create_endpoint(
        EndpointName=endpoint_name,
        EndpointConfigName=f'{endpoint_name}-config'
    )
    
    return endpoint_name

# Best for: Large payloads, batch processing, non-real-time
```

### Serverless Architecture with Lambda

```python
# Lambda function for serverless Gen AI
import json
import boto3

bedrock_runtime = boto3.client('bedrock-runtime')

def lambda_handler(event, context):
    """
    Serverless API for Bedrock inference
    """
    try:
        # Parse request
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event
        prompt = body.get('prompt', '')
        model_id = body.get('model_id', 'anthropic.claude-3-haiku-20240307-v1:0')
        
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

# Benefits:
# - No server management
# - Auto-scaling
# - Pay per request
# - Cold start considerations for large models
```

## 2. Inference Optimization

### Response Streaming

```python
def streaming_inference(prompt, model_id):
    """
    Stream responses for better user experience
    """
    bedrock_runtime = boto3.client('bedrock-runtime')
    
    response = bedrock_runtime.invoke_model_with_response_stream(
        modelId=model_id,
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 2048,
            "messages": [{
                "role": "user",
                "content": prompt
            }]
        })
    )
    
    # Process stream
    full_response = ""
    for event in response['body']:
        chunk = json.loads(event['chunk']['bytes'])
        
        if chunk['type'] == 'content_block_delta':
            delta = chunk['delta'].get('text', '')
            full_response += delta
            print(delta, end='', flush=True)  # Stream to user
        
        elif chunk['type'] == 'message_stop':
            print("\n")
            break
    
    return full_response

# Benefits:
# - Reduced perceived latency
# - Better UX for long responses
# - Early visibility of output
```

### Batch Inference

```python
def batch_inference_with_step_functions(input_data_s3):
    """
    Process large batches using Step Functions + Lambda
    """
    step_functions = boto3.client('stepfunctions')
    
    # Step Functions definition
    workflow = {
        "Comment": "Batch inference workflow",
        "StartAt": "LoadBatch",
        "States": {
            "LoadBatch": {
                "Type": "Task",
                "Resource": "arn:aws:lambda:us-east-1:123456789012:function:load-batch",
                "Next": "ProcessParallel"
            },
            "ProcessParallel": {
                "Type": "Map",
                "ItemsPath": "$.items",
                "MaxConcurrency": 10,
                "Iterator": {
                    "StartAt": "InvokeModel",
                    "States": {
                        "InvokeModel": {
                            "Type": "Task",
                            "Resource": "arn:aws:lambda:us-east-1:123456789012:function:bedrock-inference",
                            "End": True
                        }
                    }
                },
                "Next": "SaveResults"
            },
            "SaveResults": {
                "Type": "Task",
                "Resource": "arn:aws:lambda:us-east-1:123456789012:function:save-results",
                "End": True
            }
        }
    }
    
    # Start execution
    response = step_functions.start_execution(
        stateMachineArn='arn:aws:states:us-east-1:123456789012:stateMachine:batch-inference',
        input=json.dumps({
            'input_s3': input_data_s3,
            'model_id': 'anthropic.claude-3-sonnet-20240229-v1:0'
        })
    )
    
    return response['executionArn']

# Best for:
# - Processing large datasets
# - Non-real-time requirements
# - Cost optimization through batching
```

### Caching Strategies

```python
import hashlib
from functools import lru_cache

class BedrockCache:
    """
    Implement caching to reduce API calls and costs
    """
    def __init__(self, cache_backend='memory'):
        self.cache_backend = cache_backend
        if cache_backend == 'redis':
            import redis
            self.redis_client = redis.Redis(host='localhost', port=6379)
        elif cache_backend == 'dynamodb':
            self.ddb = boto3.resource('dynamodb')
            self.table = self.ddb.Table('BedrockCache')
        else:
            self.memory_cache = {}
    
    def generate_cache_key(self, prompt, model_id, params):
        """Generate unique cache key"""
        cache_string = f"{model_id}:{prompt}:{json.dumps(params, sort_keys=True)}"
        return hashlib.sha256(cache_string.encode()).hexdigest()
    
    def get(self, cache_key):
        """Retrieve from cache"""
        if self.cache_backend == 'memory':
            return self.memory_cache.get(cache_key)
        elif self.cache_backend == 'redis':
            result = self.redis_client.get(cache_key)
            return json.loads(result) if result else None
        elif self.cache_backend == 'dynamodb':
            response = self.table.get_item(Key={'cache_key': cache_key})
            return response.get('Item', {}).get('response')
    
    def set(self, cache_key, response, ttl=3600):
        """Store in cache"""
        if self.cache_backend == 'memory':
            self.memory_cache[cache_key] = response
        elif self.cache_backend == 'redis':
            self.redis_client.setex(cache_key, ttl, json.dumps(response))
        elif self.cache_backend == 'dynamodb':
            self.table.put_item(
                Item={
                    'cache_key': cache_key,
                    'response': response,
                    'ttl': int(time.time()) + ttl
                }
            )
    
    def invoke_with_cache(self, prompt, model_id, params=None):
        """Invoke model with caching"""
        params = params or {}
        cache_key = self.generate_cache_key(prompt, model_id, params)
        
        # Check cache
        cached_response = self.get(cache_key)
        if cached_response:
            return {
                'response': cached_response,
                'from_cache': True
            }
        
        # Invoke model
        bedrock_runtime = boto3.client('bedrock-runtime')
        response = bedrock_runtime.invoke_model(
            modelId=model_id,
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 1024,
                "messages": [{
                    "role": "user",
                    "content": prompt
                }],
                **params
            })
        )
        
        result = json.loads(response['body'].read())
        response_text = result['content'][0]['text']
        
        # Cache result
        self.set(cache_key, response_text)
        
        return {
            'response': response_text,
            'from_cache': False
        }

# Usage
cache = BedrockCache(cache_backend='redis')
result = cache.invoke_with_cache(
    "What is Amazon Bedrock?",
    'anthropic.claude-3-sonnet-20240229-v1:0'
)

# Cost savings: 10-50% depending on query patterns
```

## 3. Monitoring and Observability

### CloudWatch Metrics

```python
import boto3
from datetime import datetime, timedelta

cloudwatch = boto3.client('cloudwatch')

def publish_custom_metrics(namespace, metric_name, value, dimensions=None):
    """
    Publish custom metrics to CloudWatch
    """
    metric_data = {
        'MetricName': metric_name,
        'Value': value,
        'Timestamp': datetime.utcnow(),
        'Unit': 'Count'
    }
    
    if dimensions:
        metric_data['Dimensions'] = [
            {'Name': k, 'Value': v} for k, v in dimensions.items()
        ]
    
    cloudwatch.put_metric_data(
        Namespace=namespace,
        MetricData=[metric_data]
    )

# Track key metrics
def track_inference_metrics(model_id, latency_ms, token_count, success):
    """
    Track inference performance metrics
    """
    dimensions = {'ModelId': model_id}
    
    # Latency
    publish_custom_metrics(
        'GenAI/Bedrock',
        'InferenceLatency',
        latency_ms,
        dimensions
    )
    
    # Token usage
    publish_custom_metrics(
        'GenAI/Bedrock',
        'TokenCount',
        token_count,
        dimensions
    )
    
    # Success rate
    publish_custom_metrics(
        'GenAI/Bedrock',
        'SuccessCount' if success else 'ErrorCount',
        1,
        dimensions
    )

# Query metrics
def get_metrics_statistics(metric_name, start_time, end_time):
    """
    Query CloudWatch metrics
    """
    response = cloudwatch.get_metric_statistics(
        Namespace='GenAI/Bedrock',
        MetricName=metric_name,
        StartTime=start_time,
        EndTime=end_time,
        Period=3600,  # 1 hour
        Statistics=['Average', 'Sum', 'Maximum', 'Minimum'],
        Dimensions=[
            {'Name': 'ModelId', 'Value': 'anthropic.claude-3-sonnet-20240229-v1:0'}
        ]
    )
    
    return response['Datapoints']

# Usage
stats = get_metrics_statistics(
    'InferenceLatency',
    start_time=datetime.utcnow() - timedelta(hours=24),
    end_time=datetime.utcnow()
)
```

### Distributed Tracing with X-Ray

```python
from aws_xray_sdk.core import xray_recorder
from aws_xray_sdk.core import patch_all

# Patch libraries for automatic instrumentation
patch_all()

@xray_recorder.capture('bedrock_inference')
def traced_inference(prompt, model_id):
    """
    Inference with X-Ray tracing
    """
    # Add metadata
    xray_recorder.put_metadata('prompt_length', len(prompt))
    xray_recorder.put_metadata('model_id', model_id)
    
    # Start subsegment for retrieval
    with xray_recorder.capture('retrieve_context'):
        context = retrieve_from_knowledge_base(prompt)
        xray_recorder.put_metadata('context_docs', len(context))
    
    # Subsegment for generation
    with xray_recorder.capture('generate_response'):
        response = bedrock_runtime.invoke_model(
            modelId=model_id,
            body=json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 1024,
                "messages": [{
                    "role": "user",
                    "content": f"Context: {context}\n\nQuestion: {prompt}"
                }]
            })
        )
        
        result = json.loads(response['body'].read())
        xray_recorder.put_metadata('output_tokens', result.get('usage', {}).get('output_tokens', 0))
    
    return result['content'][0]['text']

# Benefits:
# - End-to-end request tracking
# - Performance bottleneck identification
# - Dependency mapping
```

### Logging Best Practices

```python
import logging
import json
from datetime import datetime

# Configure structured logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

def log_inference_event(event_type, model_id, prompt, response, metadata):
    """
    Log structured inference events for analysis
    """
    log_entry = {
        'timestamp': datetime.utcnow().isoformat(),
        'event_type': event_type,
        'model_id': model_id,
        'prompt_length': len(prompt),
        'response_length': len(response) if response else 0,
        'metadata': metadata
    }
    
    # Don't log full prompts/responses in production (PII concerns)
    # Log only metadata and metrics
    
    logger.info(json.dumps(log_entry))

# Usage
log_inference_event(
    event_type='bedrock_inference',
    model_id='anthropic.claude-3-sonnet-20240229-v1:0',
    prompt='User query...',
    response='Model response...',
    metadata={
        'user_id': 'user123',
        'session_id': 'session456',
        'latency_ms': 1234,
        'tokens_used': 500,
        'cost_usd': 0.015
    }
)
```

## 4. A/B Testing and Experimentation

### Multi-Variant Deployment

```python
def create_multi_variant_endpoint(models, endpoint_name):
    """
    Deploy multiple models/variants for A/B testing
    """
    sm_client = boto3.client('sagemaker')
    
    # Create models
    for i, model_config in enumerate(models):
        sm_client.create_model(
            ModelName=f"{endpoint_name}-model-{i}",
            PrimaryContainer={
                'Image': model_config['image'],
                'ModelDataUrl': model_config['model_data']
            },
            ExecutionRoleArn='arn:aws:iam::123456789012:role/SageMakerRole'
        )
    
    # Create endpoint config with multiple variants
    variants = []
    for i, model_config in enumerate(models):
        variants.append({
            'VariantName': model_config['name'],
            'ModelName': f"{endpoint_name}-model-{i}",
            'InstanceType': model_config['instance_type'],
            'InitialInstanceCount': 1,
            'InitialVariantWeight': model_config['traffic_weight']  # A/B split
        })
    
    sm_client.create_endpoint_config(
        EndpointConfigName=f'{endpoint_name}-config',
        ProductionVariants=variants
    )
    
    # Create endpoint
    sm_client.create_endpoint(
        EndpointName=endpoint_name,
        EndpointConfigName=f'{endpoint_name}-config'
    )
    
    return endpoint_name

# Example: 80/20 traffic split
models = [
    {
        'name': 'ModelA',
        'image': '763104351884.dkr.ecr.us-east-1.amazonaws.com/...',
        'model_data': 's3://bucket/model-a/',
        'instance_type': 'ml.g5.xlarge',
        'traffic_weight': 0.8  # 80% traffic
    },
    {
        'name': 'ModelB',
        'image': '763104351884.dkr.ecr.us-east-1.amazonaws.com/...',
        'model_data': 's3://bucket/model-b/',
        'instance_type': 'ml.g5.xlarge',
        'traffic_weight': 0.2  # 20% traffic
    }
]

endpoint = create_multi_variant_endpoint(models, 'ab-test-endpoint')
```

### Experiment Tracking

```python
class ExperimentTracker:
    """
    Track A/B test results
    """
    def __init__(self):
        self.dynamodb = boto3.resource('dynamodb')
        self.table = self.dynamodb.Table('ABTestResults')
    
    def record_result(self, variant, user_id, query, response, feedback):
        """
        Record experiment result
        """
        self.table.put_item(
            Item={
                'experiment_id': f"{variant}_{user_id}_{int(time.time())}",
                'variant': variant,
                'user_id': user_id,
                'timestamp': datetime.utcnow().isoformat(),
                'query': query,
                'response_length': len(response),
                'feedback': feedback,  # thumbs up/down, rating, etc.
                'latency_ms': feedback.get('latency_ms', 0)
            }
        )
    
    def analyze_results(self, experiment_name):
        """
        Analyze A/B test results
        """
        # Query all results for experiment
        response = self.table.scan(
            FilterExpression='begins_with(experiment_id, :exp)',
            ExpressionAttributeValues={
                ':exp': experiment_name
            }
        )
        
        # Group by variant
        results = {}
        for item in response['Items']:
            variant = item['variant']
            if variant not in results:
                results[variant] = {
                    'count': 0,
                    'positive_feedback': 0,
                    'total_latency': 0
                }
            
            results[variant]['count'] += 1
            if item.get('feedback', {}).get('rating', 0) > 3:
                results[variant]['positive_feedback'] += 1
            results[variant]['total_latency'] += item.get('latency_ms', 0)
        
        # Calculate metrics
        for variant in results:
            r = results[variant]
            r['satisfaction_rate'] = r['positive_feedback'] / r['count']
            r['avg_latency'] = r['total_latency'] / r['count']
        
        return results

# Usage
tracker = ExperimentTracker()
results = tracker.analyze_results('model_comparison_v1')

for variant, metrics in results.items():
    print(f"{variant}:")
    print(f"  Satisfaction: {metrics['satisfaction_rate']:.2%}")
    print(f"  Avg Latency: {metrics['avg_latency']:.0f}ms")
```

## 5. Auto-Scaling and Load Management

### Lambda Concurrency Management

```python
def configure_lambda_concurrency(function_name, reserved_concurrency):
    """
    Configure Lambda reserved concurrency
    """
    lambda_client = boto3.client('lambda')
    
    lambda_client.put_function_concurrency(
        FunctionName=function_name,
        ReservedConcurrentExecutions=reserved_concurrency
    )

# Set reserved concurrency to prevent throttling
configure_lambda_concurrency('bedrock-api', reserved_concurrency=100)
```

### SageMaker Auto-Scaling

```python
def configure_endpoint_autoscaling(endpoint_name, variant_name, min_capacity, max_capacity):
    """
    Configure auto-scaling for SageMaker endpoint
    """
    autoscaling = boto3.client('application-autoscaling')
    
    # Register scalable target
    autoscaling.register_scalable_target(
        ServiceNamespace='sagemaker',
        ResourceId=f'endpoint/{endpoint_name}/variant/{variant_name}',
        ScalableDimension='sagemaker:variant:DesiredInstanceCount',
        MinCapacity=min_capacity,
        MaxCapacity=max_capacity
    )
    
    # Define scaling policy
    autoscaling.put_scaling_policy(
        PolicyName=f'{endpoint_name}-scaling-policy',
        ServiceNamespace='sagemaker',
        ResourceId=f'endpoint/{endpoint_name}/variant/{variant_name}',
        ScalableDimension='sagemaker:variant:DesiredInstanceCount',
        PolicyType='TargetTrackingScaling',
        TargetTrackingScalingPolicyConfiguration={
            'TargetValue': 70.0,  # Target 70% utilization
            'PredefinedMetricSpecification': {
                'PredefinedMetricType': 'SageMakerVariantInvocationsPerInstance'
            },
            'ScaleInCooldown': 300,
            'ScaleOutCooldown': 60
        }
    )

# Usage
configure_endpoint_autoscaling(
    endpoint_name='llama-endpoint',
    variant_name='AllTraffic',
    min_capacity=1,
    max_capacity=10
)
```

## 6. Cost Monitoring

### Cost Tracking

```python
def calculate_daily_costs(model_usage):
    """
    Calculate Bedrock costs
    """
    pricing = {
        'anthropic.claude-3-opus-20240229-v1:0': {
            'input': 0.015 / 1000,
            'output': 0.075 / 1000
        },
        'anthropic.claude-3-sonnet-20240229-v1:0': {
            'input': 0.003 / 1000,
            'output': 0.015 / 1000
        },
        'anthropic.claude-3-haiku-20240307-v1:0': {
            'input': 0.00025 / 1000,
            'output': 0.00125 / 1000
        }
    }
    
    total_cost = 0
    breakdown = {}
    
    for model_id, usage in model_usage.items():
        model_pricing = pricing.get(model_id, pricing['anthropic.claude-3-sonnet-20240229-v1:0'])
        
        input_cost = usage['input_tokens'] * model_pricing['input']
        output_cost = usage['output_tokens'] * model_pricing['output']
        model_total = input_cost + output_cost
        
        breakdown[model_id] = {
            'input_cost': input_cost,
            'output_cost': output_cost,
            'total_cost': model_total
        }
        
        total_cost += model_total
    
    return {
        'total_cost': total_cost,
        'breakdown': breakdown
    }

# Usage
usage = {
    'anthropic.claude-3-sonnet-20240229-v1:0': {
        'input_tokens': 1000000,
        'output_tokens': 500000
    }
}

costs = calculate_daily_costs(usage)
print(f"Total daily cost: ${costs['total_cost']:.2f}")
```

## Key Takeaways

✅ **Choose the right deployment strategy** - On-demand vs. provisioned throughput  
✅ **Implement streaming** for better user experience  
✅ **Use caching** to reduce costs and latency  
✅ **Monitor everything** - metrics, traces, logs  
✅ **A/B test changes** before full rollout  
✅ **Auto-scale** to handle variable load  
✅ **Track costs** proactively

## Next Steps

Continue to [Domain 4: Secure and Govern](domain-4-secure-govern.md) →
