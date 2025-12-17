# Domain 4: ML Solution Monitoring, Maintenance, and Security

## Overview
This domain covers monitoring ML models in production, optimizing infrastructure and costs, and securing AWS ML resources.

---

## Task Statement 4.1: Monitor Model Inference

### Knowledge Areas

#### 1. Drift in ML Models

**Types of Drift:**

**Data Drift (Input Drift):**
- Changes in input feature distributions
- Example: Customer demographics shift over time
- Detection: Compare training vs. production distributions

**Concept Drift (Target Drift):**
- Relationship between features and target changes
- Example: Customer behavior changes (COVID-19 impact)
- Detection: Monitor model performance metrics

**Label Drift:**
- Distribution of target variable changes
- Example: Class imbalance shifts in production

**Statistical Measures for Drift:**

| Metric | Description | Use Case |
|--------|-------------|----------|
| **KL Divergence** | Measures distribution difference | Continuous features |
| **JS Divergence** | Symmetric KL divergence | Continuous features |
| **Chi-Square** | Tests independence | Categorical features |
| **Kolmogorov-Smirnov** | Two-sample test | Continuous distributions |
| **PSI (Population Stability Index)** | $\sum (actual\% - expected\%) \times \ln(\frac{actual\%}{expected\%})$ | Feature stability |

**PSI Interpretation:**
- PSI < 0.1: No significant change
- PSI 0.1-0.25: Moderate change
- PSI > 0.25: Significant drift

#### 2. Monitoring Techniques

**Data Quality Monitoring:**
- **Completeness**: Missing values percentage
- **Validity**: Data type and format checks
- **Consistency**: Cross-field validation
- **Timeliness**: Data freshness
- **Accuracy**: Reference data comparison

**Model Performance Monitoring:**
- **Accuracy/Error rates**: Classification/regression metrics
- **Latency**: Response time (p50, p90, p99)
- **Throughput**: Requests per second
- **Availability**: Uptime percentage
- **Resource utilization**: CPU, memory, GPU

**Statistical Monitoring:**
```python
# Example: Monitor feature distributions
import numpy as np
from scipy.stats import ks_2samp

def detect_drift(baseline_data, current_data, threshold=0.05):
    """Detect drift using Kolmogorov-Smirnov test"""
    statistic, p_value = ks_2samp(baseline_data, current_data)
    
    drift_detected = p_value < threshold
    return {
        'drift_detected': drift_detected,
        'statistic': statistic,
        'p_value': p_value
    }

# Usage
baseline = training_data['feature_1']
current = production_data['feature_1']
result = detect_drift(baseline, current)
```

#### 3. ML Design Principles for Monitoring

**Well-Architected ML Lens:**

**Operational Excellence:**
- Automated monitoring
- Incident response procedures
- Regular model evaluation

**Security:**
- Encrypted data in transit and at rest
- IAM policies for monitoring access
- Audit trails

**Reliability:**
- Multi-AZ deployments
- Automated failover
- Health checks

**Performance Efficiency:**
- Right-sized instances
- Auto-scaling policies
- Latency optimization

**Cost Optimization:**
- Resource utilization monitoring
- Auto-scaling based on demand
- Spot instances for batch

**Sustainability:**
- Optimize compute resources
- Use efficient algorithms
- Monitor carbon footprint

### Skills Required

#### 1. SageMaker Model Monitor

**Model Quality Monitoring:**
```python
from sagemaker.model_monitor import ModelQualityMonitor
from sagemaker.model_monitor.dataset_format import DatasetFormat

quality_monitor = ModelQualityMonitor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    volume_size_in_gb=20,
    max_runtime_in_seconds=3600
)

# Create baseline
quality_monitor.suggest_baseline(
    baseline_dataset='s3://bucket/baseline-data/baseline.csv',
    dataset_format=DatasetFormat.csv(header=True),
    output_s3_uri='s3://bucket/baseline-output/',
    problem_type='BinaryClassification',
    inference_attribute='prediction',
    ground_truth_attribute='label'
)

# Create monitoring schedule
quality_monitor.create_monitoring_schedule(
    monitor_schedule_name='model-quality-schedule',
    endpoint_input=endpoint_name,
    ground_truth_input='s3://bucket/ground-truth/',
    problem_type='BinaryClassification',
    schedule_cron_expression='cron(0 * * * ? *)',  # Hourly
    statistics=quality_monitor.baseline_statistics(),
    constraints=quality_monitor.suggested_constraints()
)
```

**Data Quality Monitoring:**
```python
from sagemaker.model_monitor import DataQualityMonitor

data_quality_monitor = DataQualityMonitor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge'
)

# Suggest baseline
data_quality_monitor.suggest_baseline(
    baseline_dataset='s3://bucket/training-data/',
    dataset_format=DatasetFormat.csv(header=True),
    output_s3_uri='s3://bucket/data-baseline/'
)

# Create schedule
data_quality_monitor.create_monitoring_schedule(
    monitor_schedule_name='data-quality-schedule',
    endpoint_input=endpoint_name,
    output_s3_uri='s3://bucket/monitoring-output/',
    statistics=data_quality_monitor.baseline_statistics(),
    constraints=data_quality_monitor.suggested_constraints(),
    schedule_cron_expression='cron(0 * * * ? *)'
)
```

**Model Bias Monitoring:**
```python
from sagemaker.clarify import BiasConfig, DataConfig, ModelConfig
from sagemaker.model_monitor import ModelBiasMonitor

bias_monitor = ModelBiasMonitor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge'
)

bias_config = BiasConfig(
    label_values_or_threshold=[1],
    facet_name='gender',
    facet_values_or_threshold=[0]
)

model_config = ModelConfig(
    model_name=model_name,
    instance_type='ml.m5.xlarge',
    instance_count=1,
    accept_type='application/jsonlines'
)

data_config = DataConfig(
    s3_data_input_path='s3://bucket/validation-data/',
    s3_output_path='s3://bucket/bias-output/',
    label='target',
    features='feature1,feature2,feature3',
    dataset_type='text/csv'
)

# Create monitoring schedule
bias_monitor.create_monitoring_schedule(
    monitor_schedule_name='bias-monitoring',
    endpoint_input=endpoint_name,
    ground_truth_input='s3://bucket/ground-truth/',
    analysis_config=bias_config,
    output_s3_uri='s3://bucket/bias-monitoring/',
    schedule_cron_expression='cron(0 0 * * ? *)'  # Daily
)
```

**Feature Attribution Drift:**
```python
from sagemaker.model_monitor import ModelExplainabilityMonitor

explainability_monitor = ModelExplainabilityMonitor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge'
)

explainability_monitor.create_monitoring_schedule(
    monitor_schedule_name='explainability-schedule',
    endpoint_input=endpoint_name,
    output_s3_uri='s3://bucket/explainability-output/',
    model_config=model_config,
    schedule_cron_expression='cron(0 0 * * ? *)'
)
```

#### 2. Workflow Anomaly Detection

**CloudWatch Alarms:**
```python
import boto3

cloudwatch = boto3.client('cloudwatch')

# Create alarm for high error rate
cloudwatch.put_metric_alarm(
    AlarmName='HighModelErrorRate',
    ComparisonOperator='GreaterThanThreshold',
    EvaluationPeriods=2,
    MetricName='ModelInvocationErrors',
    Namespace='AWS/SageMaker',
    Period=300,
    Statistic='Sum',
    Threshold=10,
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account:ml-alerts'],
    AlarmDescription='Alert when model errors exceed threshold',
    Dimensions=[
        {'Name': 'EndpointName', 'Value': endpoint_name},
        {'Name': 'VariantName', 'Value': 'AllTraffic'}
    ]
)

# Alarm for high latency
cloudwatch.put_metric_alarm(
    AlarmName='HighModelLatency',
    ComparisonOperator='GreaterThanThreshold',
    EvaluationPeriods=3,
    MetricName='ModelLatency',
    Namespace='AWS/SageMaker',
    Period=60,
    Statistic='Average',
    Threshold=1000,  # 1 second
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account:ml-alerts']
)
```

**Custom Metrics:**
```python
def publish_custom_metrics(endpoint_name, predictions, ground_truth):
    """Publish custom performance metrics to CloudWatch"""
    cloudwatch = boto3.client('cloudwatch')
    
    # Calculate accuracy
    accuracy = (predictions == ground_truth).mean()
    
    # Publish metric
    cloudwatch.put_metric_data(
        Namespace='MLModels',
        MetricData=[
            {
                'MetricName': 'PredictionAccuracy',
                'Value': accuracy,
                'Unit': 'Percent',
                'Dimensions': [
                    {'Name': 'EndpointName', 'Value': endpoint_name}
                ]
            }
        ]
    )
```

**EventBridge for Monitoring:**
```python
import boto3
import json

events = boto3.client('events')

# Rule for monitoring job failures
events.put_rule(
    Name='monitoring-job-failure',
    EventPattern=json.dumps({
        'source': ['aws.sagemaker'],
        'detail-type': ['SageMaker Model Monitor Execution Status'],
        'detail': {
            'MonitoringExecutionStatus': ['Failed']
        }
    }),
    State='ENABLED'
)

# Target: SNS notification
events.put_targets(
    Rule='monitoring-job-failure',
    Targets=[{
        'Id': '1',
        'Arn': 'arn:aws:sns:region:account:monitoring-alerts',
        'Input': json.dumps({
            'message': 'Monitoring job failed',
            'severity': 'HIGH'
        })
    }]
)
```

#### 3. Data Distribution Changes

**SageMaker Clarify for Distribution Analysis:**
```python
from sagemaker.clarify import DataConfig, BiasConfig, SageMakerClarifyProcessor

clarify_processor = SageMakerClarifyProcessor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    sagemaker_session=session
)

data_config = DataConfig(
    s3_data_input_path='s3://bucket/production-data/',
    s3_output_path='s3://bucket/clarify-output/',
    label='target',
    headers=['feature1', 'feature2', 'feature3', 'target'],
    dataset_type='text/csv'
)

bias_config = BiasConfig(
    label_values_or_threshold=[1],
    facet_name='sensitive_feature',
    facet_values_or_threshold=[0]
)

# Detect pre-training bias
clarify_processor.run_pre_training_bias(
    data_config=data_config,
    bias_config=bias_config,
    methods='all'
)

# Compare with baseline
baseline_metrics = load_baseline_metrics('s3://bucket/baseline-metrics/')
current_metrics = load_clarify_results('s3://bucket/clarify-output/')

drift_detected = compare_distributions(baseline_metrics, current_metrics)
```

**Statistical Tests:**
```python
from scipy.stats import chi2_contingency, ks_2samp
import pandas as pd

def detect_categorical_drift(baseline_df, current_df, feature, threshold=0.05):
    """Detect drift in categorical features using Chi-Square test"""
    # Create contingency table
    baseline_counts = baseline_df[feature].value_counts()
    current_counts = current_df[feature].value_counts()
    
    # Align indices
    all_categories = set(baseline_counts.index) | set(current_counts.index)
    contingency_table = pd.DataFrame({
        'baseline': [baseline_counts.get(cat, 0) for cat in all_categories],
        'current': [current_counts.get(cat, 0) for cat in all_categories]
    })
    
    # Chi-square test
    chi2, p_value, dof, expected = chi2_contingency(contingency_table.T)
    
    return {
        'feature': feature,
        'drift_detected': p_value < threshold,
        'chi2_statistic': chi2,
        'p_value': p_value
    }

def detect_numerical_drift(baseline_df, current_df, feature, threshold=0.05):
    """Detect drift in numerical features using KS test"""
    baseline_values = baseline_df[feature].dropna()
    current_values = current_df[feature].dropna()
    
    statistic, p_value = ks_2samp(baseline_values, current_values)
    
    return {
        'feature': feature,
        'drift_detected': p_value < threshold,
        'ks_statistic': statistic,
        'p_value': p_value
    }
```

#### 4. A/B Testing in Production

**Production Variants:**
```python
from sagemaker.model import Model

# Model A (control)
model_a = Model(
    image_uri=container,
    model_data='s3://bucket/model-a/model.tar.gz',
    role=role,
    name='model-a'
)

# Model B (treatment)
model_b = Model(
    image_uri=container,
    model_data='s3://bucket/model-b/model.tar.gz',
    role=role,
    name='model-b'
)

# Deploy both variants
from sagemaker.multidatamodel import MultiDataModel

predictor = model_a.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    endpoint_name='ab-test-endpoint'
)

# Add variant B
predictor.update_endpoint(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    model_name='model-b',
    variant_name='variant-b',
    initial_weight=50  # 50% traffic
)
```

**Monitor A/B Test Results:**
```python
def analyze_ab_test(endpoint_name, variant_a, variant_b, duration_hours=24):
    """Analyze A/B test results from CloudWatch"""
    cloudwatch = boto3.client('cloudwatch')
    end_time = datetime.utcnow()
    start_time = end_time - timedelta(hours=duration_hours)
    
    metrics_to_compare = ['ModelLatency', 'Invocations', 'InvocationErrors']
    results = {}
    
    for metric_name in metrics_to_compare:
        # Get metrics for variant A
        response_a = cloudwatch.get_metric_statistics(
            Namespace='AWS/SageMaker',
            MetricName=metric_name,
            Dimensions=[
                {'Name': 'EndpointName', 'Value': endpoint_name},
                {'Name': 'VariantName', 'Value': variant_a}
            ],
            StartTime=start_time,
            EndTime=end_time,
            Period=3600,
            Statistics=['Average', 'Sum']
        )
        
        # Get metrics for variant B
        response_b = cloudwatch.get_metric_statistics(
            Namespace='AWS/SageMaker',
            MetricName=metric_name,
            Dimensions=[
                {'Name': 'EndpointName', 'Value': endpoint_name},
                {'Name': 'VariantName', 'Value': variant_b}
            ],
            StartTime=start_time,
            EndTime=end_time,
            Period=3600,
            Statistics=['Average', 'Sum']
        )
        
        results[metric_name] = {
            'variant_a': response_a['Datapoints'],
            'variant_b': response_b['Datapoints']
        }
    
    return results

# Statistical significance test
from scipy.stats import ttest_ind

def test_significance(metric_a, metric_b, alpha=0.05):
    """Test if difference between variants is statistically significant"""
    t_stat, p_value = ttest_ind(metric_a, metric_b)
    
    return {
        'statistically_significant': p_value < alpha,
        't_statistic': t_stat,
        'p_value': p_value
    }
```

**Gradual Rollout:**
```python
def gradual_rollout(predictor, new_variant_name, stages=[10, 25, 50, 75, 100]):
    """Gradually shift traffic to new variant"""
    for weight in stages:
        print(f"Shifting {weight}% traffic to {new_variant_name}")
        
        predictor.update_endpoint_weights_and_capacities(
            desired_weights_and_capacities=[
                {
                    'VariantName': 'variant-a',
                    'DesiredWeight': 100 - weight
                },
                {
                    'VariantName': new_variant_name,
                    'DesiredWeight': weight
                }
            ]
        )
        
        # Monitor for 1 hour
        time.sleep(3600)
        
        # Check metrics
        metrics = analyze_ab_test(predictor.endpoint_name, 'variant-a', new_variant_name, 1)
        
        # Rollback if error rate increases
        error_rate_new = calculate_error_rate(metrics, new_variant_name)
        error_rate_old = calculate_error_rate(metrics, 'variant-a')
        
        if error_rate_new > error_rate_old * 1.5:  # 50% increase
            print("Error rate increased, rolling back!")
            predictor.update_endpoint_weights_and_capacities(
                desired_weights_and_capacities=[
                    {'VariantName': 'variant-a', 'DesiredWeight': 100},
                    {'VariantName': new_variant_name, 'DesiredWeight': 0}
                ]
            )
            break
```

---

## Task Statement 4.2: Monitor and Optimize Infrastructure

### Knowledge Areas

#### 1. Key Performance Metrics

**Utilization Metrics:**
- **CPU Utilization**: Percentage of CPU used (target: 60-80%)
- **GPU Utilization**: GPU usage (target: >80% for inference)
- **Memory Utilization**: RAM usage (avoid >90%)
- **Disk I/O**: Read/write throughput

**Throughput Metrics:**
- **Invocations per second**: Request rate
- **Tokens per second**: For LLM inference
- **Batch size**: Items processed per request

**Availability Metrics:**
- **Uptime**: Percentage of time service is available
- **Error rate**: Failed requests / total requests
- **Health check status**: Endpoint health

**Scalability Metrics:**
- **Auto-scaling events**: Scale-out/scale-in frequency
- **Capacity utilization**: Used capacity / total capacity
- **Queue depth**: Pending requests

**Fault Tolerance:**
- **Multi-AZ deployment**: Cross-AZ redundancy
- **Automatic failover**: Recovery time
- **Circuit breaker**: Error handling

#### 2. Monitoring and Observability Tools

**AWS X-Ray:**
- Distributed tracing
- Request flow visualization
- Performance bottleneck identification
- Service map

```python
from aws_xray_sdk.core import xray_recorder
from aws_xray_sdk.core import patch_all

# Patch all supported libraries
patch_all()

@xray_recorder.capture('predict')
def predict(data):
    # Preprocessing
    subsegment = xray_recorder.begin_subsegment('preprocess')
    processed_data = preprocess(data)
    xray_recorder.end_subsegment()
    
    # Model inference
    subsegment = xray_recorder.begin_subsegment('inference')
    prediction = model.predict(processed_data)
    xray_recorder.end_subsegment()
    
    return prediction
```

**CloudWatch Lambda Insights:**
- Automatic metrics collection
- Performance anomaly detection
- Cold start analysis

**CloudWatch Logs Insights:**
- Query and analyze logs
- Pattern detection
- Performance analysis

```sql
-- Example queries for CloudWatch Logs Insights

-- Find slowest requests
fields @timestamp, @message, @duration
| filter @message like /prediction/
| sort @duration desc
| limit 20

-- Error analysis
fields @timestamp, @message
| filter @message like /ERROR/
| stats count() by @message

-- Latency percentiles
fields @duration
| filter @type = "REPORT"
| stats avg(@duration), pct(@duration, 50), pct(@duration, 90), pct(@duration, 99)
```

#### 3. CloudTrail for ML Activities

**Create Trail:**
```python
import boto3

cloudtrail = boto3.client('cloudtrail')

response = cloudtrail.create_trail(
    Name='ml-audit-trail',
    S3BucketName='my-cloudtrail-bucket',
    IncludeGlobalServiceEvents=True,
    IsMultiRegionTrail=True,
    EnableLogFileValidation=True
)

# Start logging
cloudtrail.start_logging(Name='ml-audit-trail')
```

**Query Training Events:**
```python
# Use CloudTrail Lake for querying
def query_training_jobs(start_time, end_time):
    """Query SageMaker training job events"""
    query = f"""
    SELECT
        eventTime,
        userIdentity.principalId,
        requestParameters.trainingJobName,
        requestParameters.hyperParameters,
        responseElements.trainingJobArn
    FROM
        cloudtrail_events
    WHERE
        eventName = 'CreateTrainingJob'
        AND eventTime >= '{start_time}'
        AND eventTime < '{end_time}'
    ORDER BY eventTime DESC
    """
    
    return execute_cloudtrail_query(query)
```

**Automated Retraining Trigger:**
```python
# EventBridge rule for model registration
events.put_rule(
    Name='model-registered',
    EventPattern=json.dumps({
        'source': ['aws.sagemaker'],
        'detail-type': ['SageMaker Model Package State Change'],
        'detail': {
            'ModelPackageGroupName': ['production-models'],
            'ModelApprovalStatus': ['Approved']
        }
    })
)

# Trigger retraining pipeline
events.put_targets(
    Rule='model-registered',
    Targets=[{
        'Id': '1',
        'Arn': 'arn:aws:lambda:region:account:function:trigger-retraining',
        'RoleArn': role_arn
    }]
)
```

#### 4. Instance Type Differences

**Instance Families:**

| Family | Type | vCPU | Memory | Use Case | Cost |
|--------|------|------|--------|----------|------|
| **T-series** | Burstable | 2-8 | 1-32 GB | Dev/test, low traffic | $ |
| **M-series** | General | 2-96 | 8-384 GB | Balanced workloads | $$ |
| **C-series** | Compute | 2-96 | 4-192 GB | CPU-intensive inference | $$ |
| **R-series** | Memory | 2-96 | 16-768 GB | Large models, caching | $$$ |
| **P-series** | GPU | 8-96 | 64-1152 GB | Deep learning training | $$$$ |
| **G-series** | GPU | 4-96 | 16-384 GB | Graphics, inference | $$$ |
| **Inf-series** | Inferentia | 4-32 | 8-128 GB | Cost-effective inference | $$ |
| **Trn-series** | Trainium | 32-128 | 512-2048 GB | Large-scale training | $$$ |

**Selection Guide:**
```
Small models + High volume → C-series (CPU optimized)
Large models + Memory-intensive → R-series (Memory optimized)
Deep learning inference → G-series or Inf-series
Real-time + Cost-sensitive → Inf1 (Inferentia)
Training large models → P-series or Trn-series
Variable traffic → T-series or Serverless
```

#### 5. Cost Analysis Tools

**AWS Cost Explorer:**
- Historical cost analysis
- Forecasting
- Cost allocation by tags
- Rightsizing recommendations

```python
import boto3
from datetime import datetime, timedelta

ce = boto3.client('ce')

# Get cost by service
response = ce.get_cost_and_usage(
    TimePeriod={
        'Start': (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d'),
        'End': datetime.now().strftime('%Y-%m-%d')
    },
    Granularity='DAILY',
    Metrics=['UnblendedCost'],
    GroupBy=[
        {'Type': 'DIMENSION', 'Key': 'SERVICE'},
        {'Type': 'TAG', 'Key': 'Project'}
    ],
    Filter={
        'Dimensions': {
            'Key': 'SERVICE',
            'Values': ['Amazon SageMaker']
        }
    }
)
```

**AWS Trusted Advisor:**
- Cost optimization recommendations
- Security checks
- Performance improvements
- Fault tolerance

**AWS Budgets:**
```python
budgets = boto3.client('budgets')

# Create budget
response = budgets.create_budget(
    AccountId='123456789012',
    Budget={
        'BudgetName': 'ML-Monthly-Budget',
        'BudgetLimit': {
            'Amount': '5000',
            'Unit': 'USD'
        },
        'TimeUnit': 'MONTHLY',
        'BudgetType': 'COST',
        'CostFilters': {
            'Service': ['Amazon SageMaker']
        }
    },
    NotificationsWithSubscribers=[
        {
            'Notification': {
                'NotificationType': 'ACTUAL',
                'ComparisonOperator': 'GREATER_THAN',
                'Threshold': 80,
                'ThresholdType': 'PERCENTAGE'
            },
            'Subscribers': [
                {
                    'SubscriptionType': 'EMAIL',
                    'Address': 'admin@example.com'
                }
            ]
        }
    ]
)
```

#### 6. Cost Tracking Techniques

**Tagging Strategy:**
```python
# Apply tags when creating resources
estimator = Estimator(
    image_uri=container,
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    tags=[
        {'Key': 'Project', 'Value': 'CustomerChurn'},
        {'Key': 'Environment', 'Value': 'Production'},
        {'Key': 'CostCenter', 'Value': 'ML-Team'},
        {'Key': 'Owner', 'Value': 'data-science'}
    ]
)

# Tag endpoint
predictor = model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    tags=[
        {'Key': 'Application', 'Value': 'RecommendationEngine'},
        {'Key': 'Lifecycle', 'Value': 'Production'}
    ]
)
```

**Cost Allocation Tags:**
```python
# Enable cost allocation tags
ce = boto3.client('ce')

response = ce.update_cost_allocation_tags_status(
    CostAllocationTagsStatus=[
        {'TagKey': 'Project', 'Status': 'Active'},
        {'TagKey': 'Environment', 'Status': 'Active'},
        {'TagKey': 'CostCenter', 'Status': 'Active'}
    ]
)
```

### Skills Required

#### 1. CloudWatch Configuration

**Logs and Alarms:**
```python
logs = boto3.client('logs')
cloudwatch = boto3.client('cloudwatch')

# Create log group
logs.create_log_group(logGroupName='/aws/sagemaker/endpoints/my-endpoint')

# Create alarm for high CPU
cloudwatch.put_metric_alarm(
    AlarmName='HighCPUUtilization',
    ComparisonOperator='GreaterThanThreshold',
    EvaluationPeriods=2,
    MetricName='CPUUtilization',
    Namespace='AWS/SageMaker',
    Period=300,
    Statistic='Average',
    Threshold=80.0,
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account:alerts'],
    Dimensions=[
        {'Name': 'EndpointName', 'Value': 'my-endpoint'},
        {'Name': 'VariantName', 'Value': 'AllTraffic'}
    ]
)

# Composite alarm
cloudwatch.put_composite_alarm(
    AlarmName='EndpointUnhealthy',
    AlarmRule='ALARM(HighCPUUtilization) OR ALARM(HighErrorRate)',
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account:critical-alerts']
)
```

#### 2. Performance Dashboards

**CloudWatch Dashboard:**
```python
dashboard_body = {
    'widgets': [
        {
            'type': 'metric',
            'properties': {
                'metrics': [
                    ['AWS/SageMaker', 'ModelLatency', {'stat': 'Average'}],
                    ['...', {'stat': 'p99'}]
                ],
                'period': 300,
                'stat': 'Average',
                'region': 'us-east-1',
                'title': 'Model Latency'
            }
        },
        {
            'type': 'metric',
            'properties': {
                'metrics': [
                    ['AWS/SageMaker', 'Invocations'],
                    ['AWS/SageMaker', 'InvocationErrors']
                ],
                'period': 300,
                'stat': 'Sum',
                'title': 'Invocations and Errors'
            }
        }
    ]
}

cloudwatch.put_dashboard(
    DashboardName='ML-Monitoring',
    DashboardBody=json.dumps(dashboard_body)
)
```

**QuickSight Dashboard:**
```python
import boto3

quicksight = boto3.client('quicksight')

# Create dataset from S3
response = quicksight.create_data_set(
    AwsAccountId='123456789012',
    DataSetId='ml-metrics',
    Name='ML Model Metrics',
    ImportMode='SPICE',
    PhysicalTableMap={
        'metrics': {
            'S3Source': {
                'DataSourceArn': 'arn:aws:quicksight:region:account:datasource/id',
                'InputColumns': [
                    {'Name': 'timestamp', 'Type': 'DATETIME'},
                    {'Name': 'accuracy', 'Type': 'DECIMAL'},
                    {'Name': 'latency', 'Type': 'DECIMAL'}
                ]
            }
        }
    }
)
```

#### 3. Rightsizing Instances

**SageMaker Inference Recommender:**
```python
from sagemaker.inference_recommender import InferenceRecommender

recommender = InferenceRecommender(
    role=role,
    model_package_arn=model_package_arn
)

# Run recommendation job
recommender.run(
    job_name='recommendation-job',
    job_type='Default',
    traffic_pattern={
        'TrafficType': 'PHASES',
        'Phases': [
            {
                'InitialNumberOfUsers': 1,
                'SpawnRate': 1,
                'DurationInSeconds': 120
            },
            {
                'InitialNumberOfUsers': 10,
                'SpawnRate': 2,
                'DurationInSeconds': 300
            }
        ]
    }
)

# Get recommendations
recommendations = recommender.get_recommendations()
for rec in recommendations:
    print(f"Instance: {rec['InstanceType']}")
    print(f"Initial Count: {rec['InitialInstanceCount']}")
    print(f"Cost: ${rec['CostPerHour']}/hour")
    print(f"Latency P99: {rec['ModelLatency']['P99']}ms")
```

**AWS Compute Optimizer:**
```python
compute_optimizer = boto3.client('compute-optimizer')

# Get recommendations
response = compute_optimizer.get_ec2_instance_recommendations(
    instanceArns=['arn:aws:ec2:region:account:instance/i-1234567890abcdef0']
)

for recommendation in response['instanceRecommendations']:
    current = recommendation['currentInstanceType']
    options = recommendation['recommendationOptions']
    
    for option in options:
        print(f"Current: {current}")
        print(f"Recommended: {option['instanceType']}")
        print(f"Savings: ${option['projectedUtilizationMetrics']}")
```

#### 4. Latency and Scaling Troubleshooting

**Latency Analysis:**
```python
def analyze_latency(endpoint_name, hours=24):
    """Analyze latency patterns"""
    cloudwatch = boto3.client('cloudwatch')
    end_time = datetime.utcnow()
    start_time = end_time - timedelta(hours=hours)
    
    response = cloudwatch.get_metric_statistics(
        Namespace='AWS/SageMaker',
        MetricName='ModelLatency',
        Dimensions=[
            {'Name': 'EndpointName', 'Value': endpoint_name},
            {'Name': 'VariantName', 'Value': 'AllTraffic'}
        ],
        StartTime=start_time,
        EndTime=end_time,
        Period=300,
        Statistics=['Average', 'Minimum', 'Maximum'],
        ExtendedStatistics=['p50', 'p90', 'p99']
    )
    
    return {
        'average': statistics.mean([dp['Average'] for dp in response['Datapoints']]),
        'p50': statistics.mean([dp['p50'] for dp in response['Datapoints']]),
        'p90': statistics.mean([dp['p90'] for dp in response['Datapoints']]),
        'p99': statistics.mean([dp['p99'] for dp in response['Datapoints']])
    }

# Diagnose latency issues
latency_stats = analyze_latency('my-endpoint')

if latency_stats['p99'] > 1000:  # >1 second
    print("High latency detected!")
    print("Recommendations:")
    print("1. Scale out endpoint instances")
    print("2. Optimize model (quantization, pruning)")
    print("3. Enable model caching")
    print("4. Use faster instance type")
```

**Scaling Issues:**
```python
def diagnose_scaling_issues(endpoint_name):
    """Diagnose auto-scaling problems"""
    asg = boto3.client('application-autoscaling')
    cloudwatch = boto3.client('cloudwatch')
    
    # Get scaling activities
    response = asg.describe_scaling_activities(
        ServiceNamespace='sagemaker',
        ResourceId=f'endpoint/{endpoint_name}/variant/AllTraffic',
        MaxResults=50
    )
    
    issues = []
    
    for activity in response['ScalingActivities']:
        if activity['StatusCode'] == 'Failed':
            issues.append({
                'time': activity['StartTime'],
                'reason': activity['StatusMessage'],
                'cause': activity['Cause']
            })
    
    return issues
```

#### 5. Cost Optimization

**Spot Instances for Training:**
```python
estimator = Estimator(
    image_uri=container,
    role=role,
    instance_count=2,
    instance_type='ml.p3.2xlarge',
    use_spot_instances=True,
    max_run=7200,  # 2 hours
    max_wait=10800,  # 3 hours (wait for spot)
    checkpoint_s3_uri='s3://bucket/checkpoints/',
    checkpoint_local_path='/opt/ml/checkpoints'
)
```

**Multi-Model Endpoints:**
```python
from sagemaker.multidatamodel import MultiDataModel

# Deploy multiple models on one endpoint
mdm = MultiDataModel(
    name='multi-model',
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

**Serverless for Variable Traffic:**
```python
from sagemaker.serverless import ServerlessInferenceConfig

serverless_config = ServerlessInferenceConfig(
    memory_size_in_mb=4096,
    max_concurrency=10
)

predictor = model.deploy(
    serverless_inference_config=serverless_config
)
```

**Cost Analysis:**
```python
def analyze_costs(start_date, end_date, tags):
    """Analyze costs by tags"""
    ce = boto3.client('ce')
    
    response = ce.get_cost_and_usage(
        TimePeriod={'Start': start_date, 'End': end_date},
        Granularity='DAILY',
        Metrics=['UnblendedCost', 'UsageQuantity'],
        GroupBy=[
            {'Type': 'TAG', 'Key': 'Project'},
            {'Type': 'DIMENSION', 'Key': 'USAGE_TYPE'}
        ],
        Filter={
            'Tags': {
                'Key': 'Project',
                'Values': tags
            }
        }
    )
    
    # Calculate costs by resource type
    costs = {}
    for result in response['ResultsByTime']:
        for group in result['Groups']:
            resource = group['Keys'][1]
            cost = float(group['Metrics']['UnblendedCost']['Amount'])
            costs[resource] = costs.get(resource, 0) + cost
    
    return sorted(costs.items(), key=lambda x: x[1], reverse=True)
```

---

## Task Statement 4.3: Secure AWS Resources

### Knowledge Areas

#### 1. IAM Roles, Policies, and Groups

**IAM Roles for SageMaker:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "sagemaker.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

**Least Privilege Policy:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::my-ml-bucket/models/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "sagemaker:CreateTrainingJob",
        "sagemaker:DescribeTrainingJob"
      ],
      "Resource": "arn:aws:sagemaker:*:*:training-job/project-*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:log-group:/aws/sagemaker/*"
    }
  ]
}
```

**SageMaker Role Manager:**
- Pre-configured roles for common personas
- Data scientist, ML Ops, Admin roles
- Automatic least privilege

```python
from sagemaker import get_execution_role

# Get pre-configured role
role = get_execution_role()

# Or create custom role with SageMaker Role Manager
sagemaker = boto3.client('sagemaker')
response = sagemaker.create_presigned_domain_url(
    DomainId='domain-id',
    UserProfileName='data-scientist',
    SessionExpirationDurationInSeconds=3600
)
```

**Bucket Policies:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowSageMakerAccess",
      "Effect": "Allow",
      "Principal": {
        "Service": "sagemaker.amazonaws.com"
      },
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::my-ml-bucket/*",
      "Condition": {
        "StringEquals": {
          "aws:SourceAccount": "123456789012"
        }
      }
    }
  ]
}
```

#### 2. SageMaker Security Features

**Encryption:**
- **At Rest**: S3 (SSE-S3, SSE-KMS), EBS volumes
- **In Transit**: TLS 1.2+, VPC endpoints

```python
from sagemaker.estimator import Estimator

estimator = Estimator(
    image_uri=container,
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    # Encryption at rest
    volume_kms_key='arn:aws:kms:region:account:key/key-id',
    output_kms_key='arn:aws:kms:region:account:key/key-id',
    # Network isolation
    enable_network_isolation=True
)
```

**Network Isolation:**
```python
# Training job in VPC
estimator = Estimator(
    image_uri=container,
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    subnets=['subnet-12345', 'subnet-67890'],
    security_group_ids=['sg-12345'],
    enable_network_isolation=True  # No internet access
)

# Endpoint in VPC
predictor = model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    vpc_config={
        'Subnets': ['subnet-12345', 'subnet-67890'],
        'SecurityGroupIds': ['sg-12345']
    }
)
```

**Compliance:**
- HIPAA eligible
- PCI DSS compliant
- SOC 1, 2, 3 certified
- ISO 27001 certified
- GDPR compliant

#### 3. Network Access Controls

**VPC Configuration:**
```python
# Security group for SageMaker
ec2 = boto3.client('ec2')

security_group = ec2.create_security_group(
    GroupName='sagemaker-sg',
    Description='Security group for SageMaker endpoints',
    VpcId='vpc-12345'
)

# Allow inbound from application layer
ec2.authorize_security_group_ingress(
    GroupId=security_group['GroupId'],
    IpPermissions=[
        {
            'IpProtocol': 'tcp',
            'FromPort': 443,
            'ToPort': 443,
            'UserIdGroupPairs': [
                {'GroupId': 'sg-app-layer'}
            ]
        }
    ]
)
```

**VPC Endpoints:**
```python
# Create VPC endpoint for SageMaker Runtime
vpc_endpoint = ec2.create_vpc_endpoint(
    VpcId='vpc-12345',
    ServiceName='com.amazonaws.us-east-1.sagemaker.runtime',
    VpcEndpointType='Interface',
    SubnetIds=['subnet-12345', 'subnet-67890'],
    SecurityGroupIds=['sg-12345'],
    PrivateDnsEnabled=True
)
```

**Private Link:**
- Access SageMaker without internet gateway
- Traffic stays within AWS network
- Reduced security exposure

#### 4. CI/CD Security Best Practices

**Secrets Management:**
```python
import boto3
import json

secrets = boto3.client('secretsmanager')

# Store API key
secrets.create_secret(
    Name='ml-api-key',
    SecretString=json.dumps({'api_key': 'secret-value'}),
    KmsKeyId='arn:aws:kms:region:account:key/key-id'
)

# Retrieve in pipeline
def get_secret(secret_name):
    response = secrets.get_secret_value(SecretId=secret_name)
    return json.loads(response['SecretString'])
```

**Secure Build Process:**
```yaml
# buildspec.yml
version: 0.2

env:
  secrets-manager:
    API_KEY: ml-api-key:api_key
  parameter-store:
    MODEL_BUCKET: /ml/model-bucket

phases:
  pre_build:
    commands:
      - echo "Running security scan..."
      - bandit -r src/
      - safety check
  
  build:
    commands:
      - echo "Building with secrets from Secrets Manager"
      - python train.py --api-key $API_KEY
  
  post_build:
    commands:
      - echo "Scanning Docker image..."
      - aws ecr start-image-scan --repository-name my-model --image-id imageTag=latest
```

**Code Scanning:**
- **Bandit**: Python security scanner
- **Safety**: Dependency vulnerability checker
- **ECR Image Scanning**: Container vulnerabilities
- **SonarQube**: Code quality and security

### Skills Required

#### 1. Least Privilege Access

**Model Artifacts:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadModelArtifacts",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::ml-models",
        "arn:aws:s3:::ml-models/production/*"
      ]
    },
    {
      "Sid": "DenyModification",
      "Effect": "Deny",
      "Action": [
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::ml-models/production/*"
    }
  ]
}
```

**Conditional Access:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "sagemaker:CreateEndpoint",
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "aws:RequestedRegion": ["us-east-1", "us-west-2"]
        },
        "StringLike": {
          "sagemaker:VpcSubnets": ["subnet-*"]
        }
      }
    }
  ]
}
```

#### 2. IAM Configuration

**Cross-Account Access:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::111111111111:role/DataScienceRole"
      },
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::shared-models",
        "arn:aws:s3:::shared-models/*"
      ]
    }
  ]
}
```

**Service Control Policies (SCPs):**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Deny",
      "Action": "sagemaker:CreateEndpoint",
      "Resource": "*",
      "Condition": {
        "StringNotEquals": {
          "sagemaker:NetworkIsolation": "true"
        }
      }
    }
  ]
}
```

#### 3. Monitoring and Auditing

**CloudTrail Monitoring:**
```python
def monitor_ml_activities():
    """Monitor ML-related API calls"""
    cloudtrail = boto3.client('cloudtrail')
    
    # Lookup events
    response = cloudtrail.lookup_events(
        LookupAttributes=[
            {
                'AttributeKey': 'EventName',
                'AttributeValue': 'CreateTrainingJob'
            }
        ],
        MaxResults=50
    )
    
    for event in response['Events']:
        username = event['Username']
        event_time = event['EventTime']
        resources = event.get('Resources', [])
        
        print(f"User: {username} created training job at {event_time}")
        for resource in resources:
            print(f"  Resource: {resource['ResourceName']}")
```

**Config Rules:**
```python
config = boto3.client('config')

# Create rule to check encryption
config.put_config_rule(
    ConfigRule={
        'ConfigRuleName': 'sagemaker-endpoint-encrypted',
        'Description': 'Checks if SageMaker endpoints use KMS encryption',
        'Source': {
            'Owner': 'AWS',
            'SourceIdentifier': 'SAGEMAKER_ENDPOINT_CONFIGURATION_KMS_KEY_CONFIGURED'
        }
    }
)
```

**Security Hub:**
```python
securityhub = boto3.client('securityhub')

# Get findings
response = securityhub.get_findings(
    Filters={
        'ProductName': [{'Value': 'SageMaker', 'Comparison': 'EQUALS'}],
        'SeverityLabel': [{'Value': 'CRITICAL', 'Comparison': 'EQUALS'}]
    }
)

for finding in response['Findings']:
    print(f"Finding: {finding['Title']}")
    print(f"Severity: {finding['Severity']['Label']}")
    print(f"Resource: {finding['Resources'][0]['Id']}")
```

#### 4. Security Troubleshooting

**Common Issues:**

**Issue 1: Access Denied**
```python
def troubleshoot_access_denied(role_arn, resource_arn):
    """Simulate IAM policy evaluation"""
    iam = boto3.client('iam')
    
    response = iam.simulate_principal_policy(
        PolicySourceArn=role_arn,
        ActionNames=['s3:GetObject'],
        ResourceArns=[resource_arn]
    )
    
    for result in response['EvaluationResults']:
        print(f"Action: {result['EvalActionName']}")
        print(f"Decision: {result['EvalDecision']}")
        if result['EvalDecision'] == 'explicitDeny':
            print(f"Denied by: {result.get('MatchedStatements')}")
```

**Issue 2: VPC Connectivity**
```python
def check_vpc_connectivity(security_group_id, vpc_id):
    """Check VPC and security group configuration"""
    ec2 = boto3.client('ec2')
    
    # Check security group rules
    sg_response = ec2.describe_security_groups(
        GroupIds=[security_group_id]
    )
    
    print("Inbound Rules:")
    for rule in sg_response['SecurityGroups'][0]['IpPermissions']:
        print(f"  Protocol: {rule.get('IpProtocol')}")
        print(f"  Port: {rule.get('FromPort')}-{rule.get('ToPort')}")
    
    # Check VPC endpoints
    vpc_endpoints = ec2.describe_vpc_endpoints(
        Filters=[
            {'Name': 'vpc-id', 'Values': [vpc_id]},
            {'Name': 'service-name', 'Values': ['*sagemaker*']}
        ]
    )
    
    print(f"VPC Endpoints: {len(vpc_endpoints['VpcEndpoints'])}")
```

#### 5. VPC Architecture

**Complete VPC Setup:**
```python
import boto3

ec2 = boto3.client('ec2')

# 1. Create VPC
vpc = ec2.create_vpc(CidrBlock='10.0.0.0/16')
vpc_id = vpc['Vpc']['VpcId']

# 2. Create subnets (multi-AZ)
subnet_1 = ec2.create_subnet(
    VpcId=vpc_id,
    CidrBlock='10.0.1.0/24',
    AvailabilityZone='us-east-1a'
)

subnet_2 = ec2.create_subnet(
    VpcId=vpc_id,
    CidrBlock='10.0.2.0/24',
    AvailabilityZone='us-east-1b'
)

# 3. Create security group
sg = ec2.create_security_group(
    GroupName='ml-endpoint-sg',
    Description='Security group for ML endpoints',
    VpcId=vpc_id
)

# 4. Configure security group rules
ec2.authorize_security_group_ingress(
    GroupId=sg['GroupId'],
    IpPermissions=[
        {
            'IpProtocol': 'tcp',
            'FromPort': 443,
            'ToPort': 443,
            'IpRanges': [{'CidrIp': '10.0.0.0/16'}]
        }
    ]
)

# 5. Create VPC endpoints
s3_endpoint = ec2.create_vpc_endpoint(
    VpcId=vpc_id,
    ServiceName='com.amazonaws.us-east-1.s3',
    VpcEndpointType='Gateway',
    RouteTableIds=['rtb-12345']
)

sagemaker_endpoint = ec2.create_vpc_endpoint(
    VpcId=vpc_id,
    ServiceName='com.amazonaws.us-east-1.sagemaker.runtime',
    VpcEndpointType='Interface',
    SubnetIds=[subnet_1['Subnet']['SubnetId'], subnet_2['Subnet']['SubnetId']],
    SecurityGroupIds=[sg['GroupId']]
)

# 6. Deploy SageMaker endpoint in VPC
predictor = model.deploy(
    initial_instance_count=2,
    instance_type='ml.m5.xlarge',
    vpc_config={
        'Subnets': [
            subnet_1['Subnet']['SubnetId'],
            subnet_2['Subnet']['SubnetId']
        ],
        'SecurityGroupIds': [sg['GroupId']]
    }
)
```

---

## Quick Reference

### Monitoring Checklist

✅ Enable SageMaker Model Monitor
✅ Set up data quality baselines
✅ Configure bias monitoring
✅ Create CloudWatch alarms for key metrics
✅ Implement A/B testing for new models
✅ Monitor drift regularly
✅ Set up automated alerts
✅ Track model performance trends
✅ Review monitoring dashboards weekly

### Cost Optimization Checklist

✅ Use Spot Instances for training (70-90% savings)
✅ Enable auto-scaling on endpoints
✅ Use Serverless for variable traffic
✅ Implement multi-model endpoints
✅ Rightssize instances with Inference Recommender
✅ Apply cost allocation tags
✅ Set up AWS Budgets with alerts
✅ Review Cost Explorer monthly
✅ Delete unused resources
✅ Use Savings Plans for predictable workloads

### Security Checklist

✅ Enable encryption at rest (KMS)
✅ Use TLS for data in transit
✅ Implement least privilege IAM policies
✅ Deploy in VPC with private subnets
✅ Enable VPC endpoints
✅ Use network isolation for sensitive workloads
✅ Enable CloudTrail logging
✅ Implement Security Hub
✅ Regular security audits
✅ Secrets in AWS Secrets Manager
✅ Scan containers for vulnerabilities
✅ Enable MFA for privileged access

### Key Metrics to Monitor

**Model Performance:**
- Accuracy, Precision, Recall, F1
- Error rate
- Prediction distribution

**Infrastructure:**
- CPU/GPU utilization (60-80% target)
- Memory utilization (<90%)
- Latency (p50, p90, p99)
- Throughput (requests/sec)

**Business:**
- Cost per prediction
- Availability (>99.9%)
- User satisfaction

---

*Last Updated: December 5, 2025*
*Exam: AWS Certified Machine Learning Engineer - Associate (MLA-C01)*
