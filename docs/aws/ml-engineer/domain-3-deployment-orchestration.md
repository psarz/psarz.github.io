# Domain 3: Deployment and Orchestration of ML Workflows

## Overview
This domain covers deploying ML models to production, infrastructure management, and building automated ML pipelines with CI/CD practices.

---

## Task Statement 3.1: Select Deployment Infrastructure

### Knowledge Areas

#### 1. Deployment Best Practices

**Versioning:**
- Semantic versioning (v1.0.0, v1.1.0, v2.0.0)
- Model Registry for tracking
- Immutable artifacts
- Tag all deployments

**Rollback Strategies:**

| Strategy | Description | Use Case | Rollback Time |
|----------|-------------|----------|---------------|
| **Blue/Green** | Two identical environments | Zero downtime | Instant |
| **Canary** | Gradual traffic shift | Risk mitigation | Gradual |
| **Linear** | Fixed % increments | Controlled rollout | Controlled |
| **All-at-once** | Immediate switch | Dev/test | Instant |

**Blue/Green Deployment:**
```python
# Deploy new version (green)
predictor.update_endpoint(
    endpoint_name='my-endpoint',
    variant_name='green-variant',
    model_name='model-v2',
    initial_weight=0  # No traffic initially
)

# Shift traffic gradually
predictor.update_endpoint_weights_and_capacities(
    endpoint_name='my-endpoint',
    desired_weights_and_capacities=[
        {'VariantName': 'blue-variant', 'DesiredWeight': 50},
        {'VariantName': 'green-variant', 'DesiredWeight': 50}
    ]
)

# Full cutover
predictor.update_endpoint_weights_and_capacities(
    endpoint_name='my-endpoint',
    desired_weights_and_capacities=[
        {'VariantName': 'green-variant', 'DesiredWeight': 100}
    ]
)
```

#### 2. AWS Deployment Services

**Amazon SageMaker:**
- **Endpoints**: Real-time, serverless, asynchronous, batch transform
- **Model Registry**: Version control
- **Pipelines**: MLOps automation
- **Edge Manager**: Edge deployments

**Amazon ECS/EKS:**
- Container orchestration
- Custom ML serving
- Microservices architecture

**AWS Lambda:**
- Serverless inference
- Event-driven predictions
- Low-traffic models

**Amazon EC2:**
- Full control
- Custom requirements
- GPU instances

#### 3. Model Serving Methods

**Real-Time Inference:**
- **Use Case**: Interactive applications, low latency required
- **Latency**: < 100ms
- **Examples**: Fraud detection, chatbots, recommendation engines

```python
from sagemaker.predictor import Predictor

predictor = Predictor(endpoint_name='my-endpoint')
result = predictor.predict(data)
```

**Batch Inference:**
- **Use Case**: Process large datasets, no real-time requirement
- **Latency**: Minutes to hours
- **Examples**: Daily scoring, bulk processing

```python
from sagemaker.transformer import Transformer

transformer = Transformer(
    model_name='my-model',
    instance_count=1,
    instance_type='ml.m5.xlarge',
    output_path='s3://bucket/output/'
)

transformer.transform(
    data='s3://bucket/input/',
    content_type='text/csv',
    split_type='Line'
)
```

**Asynchronous Inference:**
- **Use Case**: Large payloads, longer processing time (up to 15 min)
- **Examples**: Document processing, video analysis

```python
from sagemaker.async_inference import AsyncInferenceConfig

async_config = AsyncInferenceConfig(
    output_path='s3://bucket/output/',
    max_concurrent_invocations_per_instance=4
)

predictor = model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    async_inference_config=async_config
)
```

**Serverless Inference:**
- **Use Case**: Intermittent traffic, cost optimization
- **Auto-scaling**: Automatic (0-200 concurrent requests)
- **Cold start**: 10-30 seconds

```python
from sagemaker.serverless import ServerlessInferenceConfig

serverless_config = ServerlessInferenceConfig(
    memory_size_in_mb=4096,
    max_concurrency=20
)

predictor = model.deploy(
    serverless_inference_config=serverless_config
)
```

#### 4. Endpoint Types Comparison

| Type | Latency | Cost Model | Scale | Best For |
|------|---------|------------|-------|----------|
| **Real-time** | <100ms | Always running | Manual/Auto | Production apps |
| **Serverless** | 10-30s cold start | Pay per request | Automatic | Variable traffic |
| **Asynchronous** | Minutes | Running time | Manual/Auto | Large payloads |
| **Batch Transform** | Hours | Job duration | Per job | Bulk processing |

**Decision Matrix:**

```
High Traffic + Low Latency → Real-time Endpoint
Intermittent Traffic → Serverless Endpoint
Large Payloads (>1MB) → Asynchronous Endpoint
Scheduled Bulk Processing → Batch Transform
```

#### 5. Container Selection

**Pre-built Containers:**
- SageMaker built-in algorithms
- AWS Deep Learning Containers
- Maintained by AWS
- Optimized for performance

```python
from sagemaker import image_uris

container = image_uris.retrieve(
    framework='xgboost',
    region='us-east-1',
    version='latest'
)
```

**Custom Containers (BYOC):**
- Custom frameworks
- Specialized libraries
- Full control

**Requirements:**
- Must respond to `/ping` (health check)
- Must respond to `/invocations` (predictions)
- Must write model to `/opt/ml/model/`

**Dockerfile Example:**
```dockerfile
FROM python:3.9

RUN pip install flask scikit-learn

COPY model.pkl /opt/ml/model/
COPY serve.py /opt/program/

ENV PATH="/opt/program:${PATH}"

WORKDIR /opt/program
ENTRYPOINT ["python", "serve.py"]
```

**serve.py:**
```python
from flask import Flask, request, jsonify
import pickle

app = Flask(__name__)

with open('/opt/ml/model/model.pkl', 'rb') as f:
    model = pickle.load(f)

@app.route('/ping', methods=['GET'])
def ping():
    return '', 200

@app.route('/invocations', methods=['POST'])
def predict():
    data = request.json
    predictions = model.predict(data)
    return jsonify(predictions.tolist())

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080)
```

#### 6. Edge Optimization

**Amazon SageMaker Neo:**
- Compiles models for edge devices
- Optimizes for target hardware
- Reduces model size
- Improves inference speed (up to 2x)

**Supported Frameworks:**
- TensorFlow, PyTorch, MXNet, ONNX, XGBoost

**Supported Devices:**
- Nvidia Jetson
- Raspberry Pi
- AWS Panorama
- AWS DeepLens

```python
from sagemaker.neo import Neo

compiled_model = estimator.compile_model(
    target_instance_family='ml_c5',
    input_shape={'data': [1, 3, 224, 224]},
    output_path='s3://bucket/compiled/',
    framework='pytorch',
    framework_version='1.9',
    compiler_options={'tflite': {'nms_score_threshold': 0.5}}
)
```

**AWS IoT Greengrass:**
- Deploy ML models to edge
- Local inference
- Offline capability

### Skills Required

#### 1. Performance, Cost, and Latency Tradeoffs

**Performance vs. Cost:**

| Instance Type | Use Case | Cost | Performance |
|---------------|----------|------|-------------|
| **ml.t3.medium** | Dev/test | $ | Low |
| **ml.m5.xlarge** | Production CPU | $$ | Medium |
| **ml.p3.2xlarge** | GPU inference | $$$$ | High |
| **ml.inf1.xlarge** | AWS Inferentia | $$ | High (optimized) |
| **Serverless** | Variable traffic | $ (per request) | Medium |

**Latency Optimization:**
- Use same region as application
- Enable VPC endpoints (avoid internet)
- Use instances with enhanced networking
- Batch predictions when possible
- Model optimization (quantization, pruning)

**Cost Optimization:**
- Use Serverless for low/variable traffic
- Use Spot instances for batch (up to 90% savings)
- Right-size instances (CloudWatch metrics)
- Multi-model endpoints (share resources)
- Auto-scaling based on traffic

#### 2. Compute Environment Selection

**Training:**

| Data Size | Model Complexity | Recommended Instance |
|-----------|------------------|---------------------|
| Small (<10GB) | Simple | ml.m5.xlarge (CPU) |
| Medium (10-100GB) | Moderate | ml.p3.2xlarge (1 GPU) |
| Large (>100GB) | Complex | ml.p3.16xlarge (8 GPUs) |
| Very Large | Distributed | ml.p4d.24xlarge cluster |

**Inference:**

```
High throughput + Complex model → GPU (ml.p3, ml.g4dn)
High throughput + Simple model → CPU (ml.m5, ml.c5)
Cost-sensitive + Inference optimized → ml.inf1 (Inferentia)
Variable traffic → Serverless
```

**Instance Family Guide:**
- **T-series**: Burstable, dev/test
- **M-series**: General purpose, balanced
- **C-series**: Compute optimized, high CPU
- **P-series**: GPU instances, training/inference
- **G-series**: GPU instances, inference
- **Inf-series**: AWS Inferentia, cost-effective inference

#### 3. Deployment Orchestrators

**Apache Airflow (Amazon MWAA):**
- Complex DAGs (Directed Acyclic Graphs)
- Multi-cloud orchestration
- Rich plugin ecosystem
- Scheduling and monitoring

```python
from airflow import DAG
from airflow.providers.amazon.aws.operators.sagemaker import (
    SageMakerTrainingOperator,
    SageMakerModelOperator,
    SageMakerEndpointOperator
)

with DAG('ml_pipeline', schedule_interval='@daily') as dag:
    train = SageMakerTrainingOperator(
        task_id='train_model',
        config=training_config
    )
    
    create_model = SageMakerModelOperator(
        task_id='create_model',
        config=model_config
    )
    
    deploy = SageMakerEndpointOperator(
        task_id='deploy_model',
        config=endpoint_config
    )
    
    train >> create_model >> deploy
```

**SageMaker Pipelines:**
- Native SageMaker integration
- ML-specific steps
- Automatic lineage tracking
- Parameter store integration

```python
from sagemaker.workflow.pipeline import Pipeline
from sagemaker.workflow.steps import TrainingStep, CreateModelStep
from sagemaker.workflow.conditions import ConditionGreaterThanOrEqualTo
from sagemaker.workflow.condition_step import ConditionStep

# Define steps
training_step = TrainingStep(
    name='TrainModel',
    estimator=estimator,
    inputs={'training': training_input}
)

condition = ConditionGreaterThanOrEqualTo(
    left=training_step.properties.FinalMetricDataList['accuracy'].Value,
    right=0.90
)

create_model_step = CreateModelStep(
    name='CreateModel',
    model=model,
    inputs=sagemaker.inputs.CreateModelInput(instance_type='ml.m5.xlarge')
)

condition_step = ConditionStep(
    name='CheckAccuracy',
    conditions=[condition],
    if_steps=[create_model_step],
    else_steps=[]
)

pipeline = Pipeline(
    name='MyPipeline',
    steps=[training_step, condition_step]
)

pipeline.upsert(role_arn=role)
pipeline.start()
```

**AWS Step Functions:**
- General-purpose orchestration
- Visual workflow designer
- Integrated AWS service support

**Comparison:**

| Feature | Airflow | SageMaker Pipelines | Step Functions |
|---------|---------|---------------------|----------------|
| **ML Focus** | Medium | High | Low |
| **Ease of Use** | Medium | High | High |
| **Flexibility** | High | Medium | High |
| **Cost** | $$$ (managed) | $$ | $ |
| **Best For** | Complex DAGs | ML workflows | General orchestration |

#### 4. Multi-Model and Multi-Container

**Multi-Model Endpoints:**
- Host multiple models on single endpoint
- Share resources
- Reduce costs (up to 90%)
- Dynamic model loading

```python
from sagemaker.multidatamodel import MultiDataModel

mdm = MultiDataModel(
    name='multi-model-endpoint',
    model_data_prefix='s3://bucket/models/',
    image_uri=container,
    role=role
)

predictor = mdm.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge'
)

# Invoke specific model
prediction = predictor.predict(data, target_model='model1.tar.gz')
```

**Multi-Container Endpoints:**
- Multiple containers in serial or parallel
- Pre/post-processing pipelines
- Ensemble models

```python
from sagemaker.multidatamodel import MultiDataModel
from sagemaker.pipeline import PipelineModel

# Serial pipeline
pipeline_model = PipelineModel(
    name='inference-pipeline',
    role=role,
    models=[preprocessing_model, ml_model, postprocessing_model]
)

predictor = pipeline_model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge'
)
```

#### 5. Deployment Targets

**SageMaker Endpoints:**
- ✅ Managed service
- ✅ Auto-scaling
- ✅ Built-in monitoring
- ❌ SageMaker-specific

**Amazon EKS:**
- ✅ Kubernetes-native
- ✅ Multi-cloud portability
- ✅ Advanced orchestration
- ❌ Complex setup

**Amazon ECS:**
- ✅ AWS-native containers
- ✅ Simpler than EKS
- ✅ Fargate serverless option
- ❌ Less flexible than EKS

**AWS Lambda:**
- ✅ Serverless, no infrastructure
- ✅ Pay per request
- ✅ Auto-scaling
- ❌ 15-minute timeout
- ❌ 10GB memory limit
- ❌ Cold starts

**Decision Guide:**
```
Managed ML workflow → SageMaker
Kubernetes ecosystem → EKS
AWS containers → ECS
Low traffic, simple model → Lambda
Custom requirements → EC2
```

#### 6. Deployment Strategy Selection

**Real-Time:**
- User-facing applications
- <100ms latency requirement
- Interactive experiences

**Batch:**
- Scheduled processing
- Large datasets
- Cost-sensitive
- Overnight reports

**Streaming:**
- Continuous data flow
- Real-time analytics
- IoT applications
- Use Kinesis + Lambda or SageMaker

---

## Task Statement 3.2: Create and Script Infrastructure

### Knowledge Areas

#### 1. On-Demand vs. Provisioned Resources

**On-Demand:**
- Pay per use
- No commitment
- Flexible
- Higher cost per unit

**Provisioned (Reserved/Savings Plans):**
- 1 or 3-year commitment
- Up to 72% savings
- Predictable workloads

**Spot Instances:**
- Up to 90% savings
- Can be interrupted
- Good for training, batch inference

```python
from sagemaker.estimator import Estimator

estimator = Estimator(
    image_uri=container,
    role=role,
    instance_count=1,
    instance_type='ml.p3.2xlarge',
    use_spot_instances=True,
    max_run=3600,
    max_wait=7200  # Wait for spot
)
```

#### 2. Scaling Policies

**Target Tracking:**
- Maintain metric at target
- Example: Keep CPU at 70%

**Step Scaling:**
- Add/remove based on thresholds
- More control than target tracking

**Scheduled Scaling:**
- Time-based scaling
- Predictable patterns

**Comparison:**

| Policy | Use Case | Complexity | Responsiveness |
|--------|----------|------------|----------------|
| **Target Tracking** | Consistent load | Low | Medium |
| **Step Scaling** | Variable spikes | Medium | High |
| **Scheduled** | Predictable patterns | Low | Pre-planned |

#### 3. Infrastructure as Code (IaC)

**AWS CloudFormation:**
- YAML/JSON templates
- Native AWS support
- Mature, stable

```yaml
Resources:
  SageMakerModel:
    Type: AWS::SageMaker::Model
    Properties:
      ModelName: my-model
      PrimaryContainer:
        Image: !Ref ContainerImage
        ModelDataUrl: !Ref ModelS3Uri
      ExecutionRoleArn: !Ref RoleArn
  
  SageMakerEndpoint:
    Type: AWS::SageMaker::Endpoint
    Properties:
      EndpointName: my-endpoint
      EndpointConfigName: !Ref EndpointConfig
```

**AWS CDK:**
- Code-based (Python, TypeScript, etc.)
- Higher-level abstractions
- Object-oriented

```python
from aws_cdk import aws_sagemaker as sagemaker

model = sagemaker.CfnModel(
    self, "Model",
    model_name="my-model",
    primary_container=sagemaker.CfnModel.ContainerDefinitionProperty(
        image=container_image,
        model_data_url=model_s3_uri
    ),
    execution_role_arn=role_arn
)

endpoint = sagemaker.CfnEndpoint(
    self, "Endpoint",
    endpoint_name="my-endpoint",
    endpoint_config_name=endpoint_config.attr_endpoint_config_name
)
```

**Terraform:**
- Multi-cloud support
- Large community
- Declarative syntax

**Comparison:**

| Tool | Language | Cloud | Ease of Use | Best For |
|------|----------|-------|-------------|----------|
| **CloudFormation** | YAML/JSON | AWS only | Medium | AWS-specific |
| **CDK** | Code | AWS only | High | Developers |
| **Terraform** | HCL | Multi-cloud | Medium | Multi-cloud |

#### 4. Containerization

**Docker Basics:**
```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

CMD ["python", "app.py"]
```

**AWS Container Services:**
- **ECR**: Container registry
- **ECS**: Container orchestration
- **EKS**: Kubernetes service
- **Fargate**: Serverless containers

**Build and Push to ECR:**
```bash
# Authenticate
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com

# Build
docker build -t my-model .

# Tag
docker tag my-model:latest 123456789.dkr.ecr.us-east-1.amazonaws.com/my-model:latest

# Push
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/my-model:latest
```

#### 5. SageMaker Endpoint Auto Scaling

**Enable Auto Scaling:**
```python
import boto3

client = boto3.client('application-autoscaling')

# Register scalable target
client.register_scalable_target(
    ServiceNamespace='sagemaker',
    ResourceId=f'endpoint/{endpoint_name}/variant/{variant_name}',
    ScalableDimension='sagemaker:variant:DesiredInstanceCount',
    MinCapacity=1,
    MaxCapacity=10
)

# Define scaling policy
client.put_scaling_policy(
    PolicyName='my-scaling-policy',
    ServiceNamespace='sagemaker',
    ResourceId=f'endpoint/{endpoint_name}/variant/{variant_name}',
    ScalableDimension='sagemaker:variant:DesiredInstanceCount',
    PolicyType='TargetTrackingScaling',
    TargetTrackingScalingPolicyConfiguration={
        'TargetValue': 70.0,
        'PredefinedMetricSpecification': {
            'PredefinedMetricType': 'SageMakerVariantInvocationsPerInstance'
        },
        'ScaleInCooldown': 300,
        'ScaleOutCooldown': 60
    }
)
```

**Scaling Metrics:**
- `InvocationsPerInstance`: Requests per instance
- `ModelLatency`: Response time
- `CPUUtilization`: CPU usage
- `MemoryUtilization`: Memory usage (custom)
- `GPUUtilization`: GPU usage (custom)

### Skills Required

#### 1. Maintainable, Scalable, Cost-Effective Solutions

**Auto Scaling Best Practices:**
```python
# SageMaker endpoint with auto scaling
predictor = model.deploy(
    initial_instance_count=2,  # Start with 2 for HA
    instance_type='ml.m5.xlarge'
)

# Configure auto scaling
predictor.update_endpoint(
    initial_instance_count=2,
    instance_type='ml.m5.xlarge',
    autoscaling_max_instances=10,
    autoscaling_policy={
        'TargetValue': 1000.0,
        'PredefinedMetricType': 'SageMakerVariantInvocationsPerInstance'
    }
)
```

**Spot Instances for Training:**
- 70-90% cost savings
- Checkpointing for recovery
- Managed Spot training handles interruptions

**Lambda Behind Endpoints:**
```python
import boto3
import json

runtime = boto3.client('sagemaker-runtime')

def lambda_handler(event, context):
    # Preprocessing
    input_data = preprocess(event['body'])
    
    # Invoke endpoint
    response = runtime.invoke_endpoint(
        EndpointName='my-endpoint',
        ContentType='application/json',
        Body=json.dumps(input_data)
    )
    
    # Postprocessing
    result = postprocess(response['Body'].read())
    
    return {
        'statusCode': 200,
        'body': json.dumps(result)
    }
```

#### 2. Automate Resource Provisioning

**CloudFormation Stack Communication:**
```yaml
# Stack 1: Outputs
Outputs:
  ModelArn:
    Value: !GetAtt SageMakerModel.ModelArn
    Export:
      Name: !Sub "${AWS::StackName}-ModelArn"

# Stack 2: Import
Resources:
  Endpoint:
    Type: AWS::SageMaker::Endpoint
    Properties:
      EndpointConfigName: !Ref EndpointConfig
      # Reference from Stack 1
      ModelName: !ImportValue Stack1-ModelArn
```

**AWS CDK Cross-Stack References:**
```python
from aws_cdk import Stack, CfnOutput

class ModelStack(Stack):
    def __init__(self, scope, id, **kwargs):
        super().__init__(scope, id, **kwargs)
        
        self.model = sagemaker.CfnModel(...)
        
        # Export for other stacks
        CfnOutput(self, "ModelArn", value=self.model.attr_model_arn, export_name="ModelArn")

class EndpointStack(Stack):
    def __init__(self, scope, id, model_stack, **kwargs):
        super().__init__(scope, id, **kwargs)
        
        # Use from other stack
        endpoint = sagemaker.CfnEndpoint(
            self, "Endpoint",
            model_name=model_stack.model.model_name
        )
```

#### 3. Container Management

**Amazon ECR Lifecycle Policies:**
```json
{
  "rules": [
    {
      "rulePriority": 1,
      "description": "Keep last 10 images",
      "selection": {
        "tagStatus": "any",
        "countType": "imageCountMoreThan",
        "countNumber": 10
      },
      "action": {
        "type": "expire"
      }
    }
  ]
}
```

**BYOC with SageMaker:**
```python
from sagemaker.estimator import Estimator

# Use custom container
estimator = Estimator(
    image_uri='123456789.dkr.ecr.us-east-1.amazonaws.com/my-container:latest',
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge'
)

estimator.fit({'training': 's3://bucket/data/'})
```

**ECS Task Definition:**
```json
{
  "family": "ml-inference",
  "containerDefinitions": [
    {
      "name": "model-server",
      "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/my-model:latest",
      "memory": 2048,
      "cpu": 1024,
      "essential": true,
      "portMappings": [
        {
          "containerPort": 8080,
          "protocol": "tcp"
        }
      ]
    }
  ]
}
```

#### 4. VPC Configuration

**SageMaker in VPC:**
```python
from sagemaker.estimator import Estimator

estimator = Estimator(
    image_uri=container,
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    subnets=['subnet-12345', 'subnet-67890'],
    security_group_ids=['sg-12345'],
    enable_network_isolation=False  # Set True for complete isolation
)

# Deploy with VPC
predictor = model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    vpc_config={
        'Subnets': ['subnet-12345', 'subnet-67890'],
        'SecurityGroupIds': ['sg-12345']
    }
)
```

**VPC Endpoints:**
- Use VPC endpoints for S3, SageMaker, ECR
- Avoid internet gateway
- Reduce latency and costs

#### 5. Deploy with SageMaker SDK

**Complete Deployment Workflow:**
```python
from sagemaker.pytorch import PyTorchModel
from sagemaker.predictor import Predictor

# 1. Create model
model = PyTorchModel(
    model_data='s3://bucket/model.tar.gz',
    role=role,
    framework_version='1.9',
    py_version='py38',
    entry_point='inference.py',
    source_dir='code/'
)

# 2. Deploy to endpoint
predictor = model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    endpoint_name='my-pytorch-endpoint'
)

# 3. Invoke endpoint
result = predictor.predict(data)

# 4. Update endpoint
predictor.update_endpoint(
    initial_instance_count=2,
    instance_type='ml.m5.2xlarge'
)

# 5. Delete endpoint
predictor.delete_endpoint()
```

#### 6. Auto Scaling Metrics

**Custom Metrics with CloudWatch:**
```python
import boto3

cloudwatch = boto3.client('cloudwatch')

# Publish custom metric
cloudwatch.put_metric_data(
    Namespace='SageMaker',
    MetricData=[
        {
            'MetricName': 'PredictionLatency',
            'Value': latency_ms,
            'Unit': 'Milliseconds',
            'Dimensions': [
                {'Name': 'EndpointName', 'Value': endpoint_name},
                {'Name': 'VariantName', 'Value': variant_name}
            ]
        }
    ]
)

# Use custom metric for scaling
client.put_scaling_policy(
    PolicyName='custom-metric-scaling',
    ServiceNamespace='sagemaker',
    ResourceId=f'endpoint/{endpoint_name}/variant/{variant_name}',
    ScalableDimension='sagemaker:variant:DesiredInstanceCount',
    PolicyType='TargetTrackingScaling',
    TargetTrackingScalingPolicyConfiguration={
        'TargetValue': 100.0,
        'CustomizedMetricSpecification': {
            'MetricName': 'PredictionLatency',
            'Namespace': 'SageMaker',
            'Statistic': 'Average'
        }
    }
)
```

---

## Task Statement 3.3: CI/CD Pipelines for ML

### Knowledge Areas

#### 1. AWS CI/CD Services

**AWS CodePipeline:**
- Orchestrates CI/CD workflow
- Integrates with CodeBuild, CodeDeploy
- Quota: 300 pipelines per region

**AWS CodeBuild:**
- Compiles code, runs tests
- Builds containers
- Quota: 60 concurrent builds

**AWS CodeDeploy:**
- Automated deployments
- Blue/green, canary strategies
- Works with EC2, ECS, Lambda, on-premises

**Integration Example:**
```yaml
# buildspec.yml for CodeBuild
version: 0.2

phases:
  pre_build:
    commands:
      - echo Logging in to ECR...
      - aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_URI
  
  build:
    commands:
      - echo Building Docker image...
      - docker build -t $IMAGE_NAME .
      - docker tag $IMAGE_NAME:latest $ECR_URI/$IMAGE_NAME:$CODEBUILD_RESOLVED_SOURCE_VERSION
  
  post_build:
    commands:
      - echo Pushing image...
      - docker push $ECR_URI/$IMAGE_NAME:$CODEBUILD_RESOLVED_SOURCE_VERSION
      - echo Training model...
      - python train.py
      - echo Deploying model...
      - python deploy.py

artifacts:
  files:
    - model.tar.gz
    - endpoint_config.json
```

#### 2. Data Ingestion Automation

**EventBridge + Lambda:**
```python
import boto3

def lambda_handler(event, context):
    # Triggered when new data arrives in S3
    bucket = event['Records'][0]['s3']['bucket']['name']
    key = event['Records'][0]['s3']['object']['key']
    
    # Start SageMaker processing job
    sagemaker = boto3.client('sagemaker')
    sagemaker.create_processing_job(
        ProcessingJobName=f'processing-{context.request_id}',
        ProcessingInputs=[{
            'InputName': 'input',
            'S3Input': {
                'S3Uri': f's3://{bucket}/{key}',
                'LocalPath': '/opt/ml/processing/input'
            }
        }],
        ProcessingOutputConfig={
            'Outputs': [{
                'OutputName': 'output',
                'S3Output': {
                    'S3Uri': 's3://output-bucket/processed/',
                    'LocalPath': '/opt/ml/processing/output'
                }
            }]
        },
        ProcessingResources={
            'ClusterConfig': {
                'InstanceCount': 1,
                'InstanceType': 'ml.m5.xlarge',
                'VolumeSizeInGB': 30
            }
        },
        AppSpecification={
            'ImageUri': processing_container
        },
        RoleArn=role
    )
```

#### 3. Version Control

**Git Best Practices:**
- Branch strategy (main, develop, feature branches)
- Meaningful commit messages
- Tag releases
- .gitignore for large files

**.gitignore for ML:**
```
# Data
data/
*.csv
*.parquet

# Models
models/
*.pkl
*.h5
*.pth
*.tar.gz

# Notebooks
.ipynb_checkpoints/

# Python
__pycache__/
*.pyc
.env

# AWS
.aws-sam/
```

#### 4. CI/CD for ML

**ML Pipeline Stages:**
1. **Source**: Code commit triggers pipeline
2. **Build**: Build container, run unit tests
3. **Test**: Integration tests, model tests
4. **Train**: Train model
5. **Evaluate**: Check model metrics
6. **Deploy**: Deploy if metrics pass
7. **Monitor**: Track production metrics

**Key Differences from Traditional CI/CD:**
- Data versioning needed
- Model evaluation step
- A/B testing deployment
- Model monitoring
- Data drift detection

#### 5. Deployment Strategies

**Blue/Green:**
- Zero downtime
- Instant rollback
- Double resources temporarily

**Canary:**
- Gradual rollout (5%, 25%, 50%, 100%)
- Monitor metrics at each stage
- Automatic rollback on failures

**Linear:**
- Fixed increments (e.g., 10% every 10 minutes)
- Predictable rollout

**CodeDeploy Configuration:**
```json
{
  "version": 0.0,
  "Resources": [
    {
      "TargetService": {
        "Type": "AWS::ECS::Service",
        "Properties": {
          "TaskDefinition": "arn:aws:ecs:region:account:task-definition/ml-task",
          "LoadBalancerInfo": {
            "ContainerName": "model-server",
            "ContainerPort": 8080
          },
          "PlatformVersion": "LATEST"
        }
      }
    }
  ],
  "Hooks": [
    {
      "BeforeInstall": "LambdaFunctionToValidateBeforeInstall"
    },
    {
      "AfterInstall": "LambdaFunctionToValidateAfterInstall"
    }
  ]
}
```

**SageMaker Deployment Strategies:**
```python
from sagemaker.model_monitor import ModelQualityMonitor

# Blue/Green
predictor.update_endpoint(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    model_name='model-v2',
    variant_name='AllTraffic'
)

# Canary
predictor.update_endpoint(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    model_name='model-v2',
    variant_name='canary-variant',
    initial_weight=10  # 10% traffic
)
```

#### 6. Code Repositories and Pipelines

**GitHub Integration:**
```yaml
# .github/workflows/ml-pipeline.yml
name: ML Pipeline

on:
  push:
    branches: [ main ]

jobs:
  train-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Configure AWS
        uses: aws-actions/configure-aws-credentials@v1
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Train Model
        run: python train.py
      
      - name: Deploy Model
        run: python deploy.py
```

**CodePipeline Structure:**
```json
{
  "pipeline": {
    "name": "MLPipeline",
    "roleArn": "arn:aws:iam::account:role/CodePipeline-Role",
    "stages": [
      {
        "name": "Source",
        "actions": [{
          "name": "SourceAction",
          "actionTypeId": {
            "category": "Source",
            "owner": "AWS",
            "provider": "CodeCommit",
            "version": "1"
          },
          "configuration": {
            "RepositoryName": "ml-repo",
            "BranchName": "main"
          }
        }]
      },
      {
        "name": "Build",
        "actions": [{
          "name": "BuildAction",
          "actionTypeId": {
            "category": "Build",
            "owner": "AWS",
            "provider": "CodeBuild",
            "version": "1"
          },
          "configuration": {
            "ProjectName": "ml-build-project"
          }
        }]
      },
      {
        "name": "Deploy",
        "actions": [{
          "name": "DeployAction",
          "actionTypeId": {
            "category": "Invoke",
            "owner": "AWS",
            "provider": "Lambda",
            "version": "1"
          },
          "configuration": {
            "FunctionName": "deploy-model-lambda"
          }
        }]
      }
    ]
  }
}
```

### Skills Required

#### 1. Configure CI/CD Services

**CodeBuild Project:**
```python
import boto3

codebuild = boto3.client('codebuild')

response = codebuild.create_project(
    name='ml-training-project',
    source={
        'type': 'CODECOMMIT',
        'location': 'https://git-codecommit.us-east-1.amazonaws.com/v1/repos/ml-repo'
    },
    artifacts={'type': 'S3', 'location': 'my-bucket'},
    environment={
        'type': 'LINUX_CONTAINER',
        'image': 'aws/codebuild/standard:5.0',
        'computeType': 'BUILD_GENERAL1_LARGE',
        'environmentVariables': [
            {'name': 'MODEL_S3_URI', 'value': 's3://bucket/models/'}
        ]
    },
    serviceRole='arn:aws:iam::account:role/CodeBuild-Role'
)
```

**Troubleshooting Tips:**
- Check IAM roles and permissions
- Review CloudWatch Logs
- Verify buildspec.yml syntax
- Check environment variables
- Validate artifact locations

#### 2. Continuous Deployment Flows

**Gitflow:**
- `main`: Production
- `develop`: Integration
- `feature/*`: New features
- `release/*`: Release preparation
- `hotfix/*`: Production fixes

**GitHub Flow:**
- Simpler than Gitflow
- `main` branch always deployable
- Feature branches for development
- Pull requests for review

**Trunk-Based Development:**
- Short-lived branches
- Frequent integration
- Feature flags for incomplete features

#### 3. Automate ML Orchestration

**SageMaker Pipeline with EventBridge:**
```python
import boto3

events = boto3.client('events')

# Create rule to trigger pipeline
events.put_rule(
    Name='daily-training',
    ScheduleExpression='cron(0 2 * * ? *)',  # 2 AM daily
    State='ENABLED'
)

# Add pipeline as target
events.put_targets(
    Rule='daily-training',
    Targets=[{
        'Id': '1',
        'Arn': f'arn:aws:sagemaker:region:account:pipeline/{pipeline_name}',
        'RoleArn': role_arn,
        'SageMakerPipelineParameters': {
            'PipelineParameterList': [
                {'Name': 'InputData', 'Value': 's3://bucket/data/'}
            ]
        }
    }]
)
```

**Lambda to Trigger Training:**
```python
import boto3
import json

sagemaker = boto3.client('sagemaker')

def lambda_handler(event, context):
    # Start training job
    response = sagemaker.create_training_job(
        TrainingJobName=f'training-job-{context.request_id}',
        AlgorithmSpecification={
            'TrainingImage': container,
            'TrainingInputMode': 'File'
        },
        RoleArn=role,
        InputDataConfig=[{
            'ChannelName': 'training',
            'DataSource': {
                'S3DataSource': {
                    'S3DataType': 'S3Prefix',
                    'S3Uri': 's3://bucket/training-data/'
                }
            }
        }],
        OutputDataConfig={'S3OutputPath': 's3://bucket/models/'},
        ResourceConfig={
            'InstanceType': 'ml.m5.xlarge',
            'InstanceCount': 1,
            'VolumeSizeInGB': 30
        },
        StoppingCondition={'MaxRuntimeInSeconds': 3600}
    )
    
    return {'statusCode': 200, 'body': json.dumps(response)}
```

#### 4. Configure Training and Inference Jobs

**EventBridge Rule for Completed Training:**
```python
# Trigger inference when training completes
events.put_rule(
    Name='training-complete',
    EventPattern=json.dumps({
        'source': ['aws.sagemaker'],
        'detail-type': ['SageMaker Training Job State Change'],
        'detail': {
            'TrainingJobStatus': ['Completed']
        }
    })
)

events.put_targets(
    Rule='training-complete',
    Targets=[{
        'Id': '1',
        'Arn': 'arn:aws:lambda:region:account:function:deploy-model',
        'RoleArn': role_arn
    }]
)
```

#### 5. Automated Testing

**Unit Tests:**
```python
import unittest
import numpy as np

class TestModel(unittest.TestCase):
    def setUp(self):
        self.model = load_model('model.pkl')
    
    def test_prediction_shape(self):
        input_data = np.array([[1, 2, 3, 4]])
        output = self.model.predict(input_data)
        self.assertEqual(output.shape[0], 1)
    
    def test_prediction_range(self):
        input_data = np.array([[1, 2, 3, 4]])
        output = self.model.predict(input_data)
        self.assertTrue(0 <= output[0] <= 1)

if __name__ == '__main__':
    unittest.main()
```

**Integration Tests:**
```python
import boto3
import json

def test_endpoint_integration():
    runtime = boto3.client('sagemaker-runtime')
    
    # Test data
    payload = json.dumps([[1, 2, 3, 4]])
    
    # Invoke endpoint
    response = runtime.invoke_endpoint(
        EndpointName='test-endpoint',
        ContentType='application/json',
        Body=payload
    )
    
    # Validate response
    result = json.loads(response['Body'].read())
    assert 'predictions' in result
    assert len(result['predictions']) > 0
```

**End-to-End Tests:**
```python
def test_e2e_pipeline():
    # 1. Upload test data
    s3.upload_file('test_data.csv', 'bucket', 'test/data.csv')
    
    # 2. Start pipeline
    pipeline.start()
    
    # 3. Wait for completion
    execution = pipeline.describe()
    while execution['PipelineExecutionStatus'] == 'Executing':
        time.sleep(60)
        execution = pipeline.describe()
    
    # 4. Validate outputs
    assert execution['PipelineExecutionStatus'] == 'Succeeded'
    
    # 5. Test deployed endpoint
    result = predictor.predict(test_data)
    assert result is not None
```

#### 6. Model Retraining Mechanisms

**Scheduled Retraining:**
```python
# EventBridge rule for weekly retraining
events.put_rule(
    Name='weekly-retraining',
    ScheduleExpression='cron(0 0 ? * SUN *)',  # Every Sunday
    State='ENABLED'
)
```

**Drift-Based Retraining:**
```python
from sagemaker.model_monitor import ModelQualityMonitor

quality_monitor = ModelQualityMonitor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    max_runtime_in_seconds=1800
)

# Schedule monitoring
quality_monitor.create_monitoring_schedule(
    monitor_schedule_name='quality-monitoring',
    endpoint_input=predictor.endpoint_name,
    ground_truth_input='s3://bucket/ground-truth/',
    problem_type='BinaryClassification',
    schedule_cron_expression='cron(0 * * * ? *)'  # Hourly
)

# Lambda to retrain on drift
def lambda_handler(event, context):
    # Parse monitoring results
    violations = event['detail']['monitoringSchedule']['violations']
    
    if len(violations) > 0:
        # Trigger retraining pipeline
        sagemaker.start_pipeline_execution(
            PipelineName='retraining-pipeline',
            PipelineParameters=[
                {'Name': 'Reason', 'Value': 'Data drift detected'}
            ]
        )
```

**Performance-Based Retraining:**
```python
# Monitor model accuracy
def check_model_performance():
    cloudwatch = boto3.client('cloudwatch')
    
    # Get accuracy metric
    response = cloudwatch.get_metric_statistics(
        Namespace='ModelMetrics',
        MetricName='Accuracy',
        Dimensions=[{'Name': 'ModelName', 'Value': 'my-model'}],
        StartTime=datetime.now() - timedelta(days=7),
        EndTime=datetime.now(),
        Period=3600,
        Statistics=['Average']
    )
    
    avg_accuracy = sum(dp['Average'] for dp in response['Datapoints']) / len(response['Datapoints'])
    
    if avg_accuracy < 0.85:  # Threshold
        # Trigger retraining
        start_retraining_pipeline()
```

---

## Quick Reference

### Deployment Decision Tree

```
Need low latency? 
  Yes → Real-time endpoint
  No → Continue
  
Predictable traffic?
  Yes → Provisioned endpoint
  No → Serverless endpoint
  
Large payloads (>1MB)?
  Yes → Asynchronous endpoint
  No → Continue
  
Scheduled batch processing?
  Yes → Batch Transform
  No → Serverless endpoint
```

### Cost Optimization Checklist

✅ Use Spot instances for training (70-90% savings)
✅ Use Serverless for variable traffic
✅ Enable auto scaling on endpoints
✅ Use multi-model endpoints for multiple models
✅ Right-size instances based on metrics
✅ Use Savings Plans for predictable workloads
✅ Delete unused endpoints and resources
✅ Use SageMaker Neo for edge optimization
✅ Implement model caching

### CI/CD Best Practices

✅ Version control everything (code, data, models)
✅ Automate testing (unit, integration, E2E)
✅ Use feature branches
✅ Implement gradual rollouts (canary/blue-green)
✅ Monitor model performance in production
✅ Enable automatic rollback
✅ Document deployment processes
✅ Use IaC (CloudFormation/CDK)
✅ Implement model retraining triggers
✅ Track model lineage

### Monitoring Metrics

**Endpoint Health:**
- Invocation count
- Model latency (p50, p90, p99)
- Error rate
- CPU/GPU utilization
- Memory utilization

**Model Performance:**
- Prediction accuracy
- Drift detection
- Data quality
- Feature distribution

**Business Metrics:**
- Revenue impact
- User satisfaction
- Conversion rate
- ROI

---

*Last Updated: December 5, 2025*
*Exam: AWS Certified Machine Learning Engineer - Associate (MLA-C01)*
