# Domain 3: Data Operations and Support (22%)

## Overview

This domain covers operational aspects of data pipelines:
- Orchestrating data pipelines and workflows
- Monitoring and logging
- Performance optimization
- Troubleshooting and maintenance

## 3.1 Pipeline Orchestration

### AWS Step Functions

**State Machine for Data Pipeline:**

```python
import boto3
import json

stepfunctions = boto3.client('stepfunctions')

# Define state machine
state_machine_definition = {
    "Comment": "Data pipeline orchestration",
    "StartAt": "ExtractData",
    "States": {
        "ExtractData": {
            "Type": "Task",
            "Resource": "arn:aws:states:::glue:startJobRun.sync",
            "Parameters": {
                "JobName": "extract-job",
                "Arguments": {
                    "--source.$": "$.source",
                    "--date.$": "$.date"
                }
            },
            "ResultPath": "$.extractResult",
            "Next": "CheckDataQuality",
            "Catch": [{
                "ErrorEquals": ["States.ALL"],
                "Next": "NotifyFailure",
                "ResultPath": "$.error"
            }]
        },
        "CheckDataQuality": {
            "Type": "Task",
            "Resource": "arn:aws:states:::lambda:invoke",
            "Parameters": {
                "FunctionName": "data-quality-check",
                "Payload": {
                    "s3Path.$": "$.extractResult.OutputS3Path"
                }
            },
            "ResultPath": "$.qualityResult",
            "Next": "EvaluateQuality"
        },
        "EvaluateQuality": {
            "Type": "Choice",
            "Choices": [{
                "Variable": "$.qualityResult.Payload.passed",
                "BooleanEquals": true,
                "Next": "TransformData"
            }],
            "Default": "NotifyQualityFailure"
        },
        "TransformData": {
            "Type": "Task",
            "Resource": "arn:aws:states:::glue:startJobRun.sync",
            "Parameters": {
                "JobName": "transform-job",
                "Arguments": {
                    "--input.$": "$.extractResult.OutputS3Path"
                }
            },
            "ResultPath": "$.transformResult",
            "Next": "LoadToWarehouse"
        },
        "LoadToWarehouse": {
            "Type": "Task",
            "Resource": "arn:aws:states:::glue:startJobRun.sync",
            "Parameters": {
                "JobName": "load-to-redshift",
                "Arguments": {
                    "--input.$": "$.transformResult.OutputS3Path"
                }
            },
            "ResultPath": "$.loadResult",
            "Next": "NotifySuccess"
        },
        "NotifySuccess": {
            "Type": "Task",
            "Resource": "arn:aws:states:::sns:publish",
            "Parameters": {
                "TopicArn": "arn:aws:sns:region:account:pipeline-success",
                "Message": {
                    "status": "SUCCESS",
                    "executionId.$": "$$.Execution.Id",
                    "recordsProcessed.$": "$.loadResult.RecordsLoaded"
                }
            },
            "End": true
        },
        "NotifyFailure": {
            "Type": "Task",
            "Resource": "arn:aws:states:::sns:publish",
            "Parameters": {
                "TopicArn": "arn:aws:sns:region:account:pipeline-failure",
                "Message": {
                    "status": "FAILURE",
                    "error.$": "$.error",
                    "executionId.$": "$$.Execution.Id"
                }
            },
            "End": true
        },
        "NotifyQualityFailure": {
            "Type": "Task",
            "Resource": "arn:aws:states:::sns:publish",
            "Parameters": {
                "TopicArn": "arn:aws:sns:region:account:quality-failure",
                "Message": {
                    "status": "QUALITY_CHECK_FAILED",
                    "issues.$": "$.qualityResult.Payload.issues"
                }
            },
            "End": true
        }
    }
}

# Create state machine
response = stepfunctions.create_state_machine(
    name='data-pipeline',
    definition=json.dumps(state_machine_definition),
    roleArn='arn:aws:iam::account:role/StepFunctionsExecutionRole',
    type='STANDARD'  # or 'EXPRESS' for high-volume
)

# Start execution
execution = stepfunctions.start_execution(
    stateMachineArn=response['stateMachineArn'],
    input=json.dumps({
        "source": "s3://source-bucket/data/",
        "date": "2025-12-05"
    })
)
```

**Parallel Processing:**

```json
{
  "StartAt": "ParallelProcessing",
  "States": {
    "ParallelProcessing": {
      "Type": "Parallel",
      "Branches": [
        {
          "StartAt": "ProcessRegion1",
          "States": {
            "ProcessRegion1": {
              "Type": "Task",
              "Resource": "arn:aws:states:::glue:startJobRun.sync",
              "Parameters": {
                "JobName": "process-region",
                "Arguments": {
                  "--region": "us-east-1"
                }
              },
              "End": true
            }
          }
        },
        {
          "StartAt": "ProcessRegion2",
          "States": {
            "ProcessRegion2": {
              "Type": "Task",
              "Resource": "arn:aws:states:::glue:startJobRun.sync",
              "Parameters": {
                "JobName": "process-region",
                "Arguments": {
                  "--region": "us-west-2"
                }
              },
              "End": true
            }
          }
        }
      ],
      "Next": "AggregateResults"
    },
    "AggregateResults": {
      "Type": "Task",
      "Resource": "arn:aws:states:::lambda:invoke",
      "Parameters": {
        "FunctionName": "aggregate-function",
        "Payload.$": "$"
      },
      "End": true
    }
  }
}
```

### Amazon MWAA (Managed Airflow)

**DAG Example:**

```python
from airflow import DAG
from airflow.providers.amazon.aws.operators.glue import GlueJobOperator
from airflow.providers.amazon.aws.operators.emr import EmrAddStepsOperator
from airflow.providers.amazon.aws.sensors.s3 import S3KeySensor
from airflow.providers.amazon.aws.transfers.s3_to_redshift import S3ToRedshiftOperator
from airflow.operators.python import PythonOperator
from airflow.utils.dates import days_ago
from datetime import timedelta

default_args = {
    'owner': 'data-engineering',
    'depends_on_past': False,
    'email': ['alerts@example.com'],
    'email_on_failure': True,
    'email_on_retry': False,
    'retries': 2,
    'retry_delay': timedelta(minutes=5)
}

dag = DAG(
    'daily_data_pipeline',
    default_args=default_args,
    description='Daily data processing pipeline',
    schedule_interval='0 2 * * *',  # 2 AM daily
    start_date=days_ago(1),
    catchup=False,
    tags=['production', 'daily']
)

# Wait for source data
wait_for_data = S3KeySensor(
    task_id='wait_for_source_data',
    bucket_name='source-bucket',
    bucket_key='data/{{ ds }}/data.parquet',
    aws_conn_id='aws_default',
    timeout=3600,
    poke_interval=60,
    dag=dag
)

# Run Glue ETL job
extract_transform = GlueJobOperator(
    task_id='extract_and_transform',
    job_name='etl-job',
    script_args={
        '--input_date': '{{ ds }}',
        '--output_path': 's3://processed-bucket/data/{{ ds }}/'
    },
    aws_conn_id='aws_default',
    dag=dag
)

# Data quality check
def check_data_quality(**context):
    import boto3
    s3 = boto3.client('s3')
    
    # Check file exists and is not empty
    response = s3.head_object(
        Bucket='processed-bucket',
        Key=f'data/{context["ds"]}/data.parquet'
    )
    
    if response['ContentLength'] == 0:
        raise ValueError("Output file is empty")
    
    return True

quality_check = PythonOperator(
    task_id='quality_check',
    python_callable=check_data_quality,
    provide_context=True,
    dag=dag
)

# Load to Redshift
load_to_warehouse = S3ToRedshiftOperator(
    task_id='load_to_redshift',
    schema='public',
    table='daily_data',
    s3_bucket='processed-bucket',
    s3_key='data/{{ ds }}/data.parquet',
    copy_options=['FORMAT AS PARQUET'],
    redshift_conn_id='redshift_default',
    aws_conn_id='aws_default',
    dag=dag
)

# Define dependencies
wait_for_data >> extract_transform >> quality_check >> load_to_warehouse
```

**MWAA Setup:**

```python
mwaa = boto3.client('mwaa')

# Create Airflow environment
response = mwaa.create_environment(
    Name='data-pipeline-env',
    ExecutionRoleArn='arn:aws:iam::account:role/MWAAExecutionRole',
    SourceBucketArn='arn:aws:s3:::airflow-bucket',
    DagS3Path='dags/',
    RequirementsS3Path='requirements.txt',
    NetworkConfiguration={
        'SubnetIds': ['subnet-12345', 'subnet-67890'],
        'SecurityGroupIds': ['sg-abcdef']
    },
    EnvironmentClass='mw1.small',  # mw1.small, mw1.medium, mw1.large
    MaxWorkers=5,
    MinWorkers=1,
    Schedulers=2,
    AirflowConfigurationOptions={
        'core.default_task_retries': '2',
        'core.parallelism': '16',
        'scheduler.catchup_by_default': 'False'
    }
)
```

### AWS Glue Workflows

**Orchestrate Multiple Jobs:**

```python
glue = boto3.client('glue')

# Create workflow
workflow = glue.create_workflow(
    Name='etl-workflow',
    Description='Orchestrated ETL pipeline'
)

# Add trigger to start on schedule
schedule_trigger = glue.create_trigger(
    Name='daily-trigger',
    Type='SCHEDULED',
    Schedule='cron(0 2 * * ? *)',  # 2 AM daily
    WorkflowName='etl-workflow',
    Actions=[{
        'JobName': 'extract-job',
        'Arguments': {
            '--date': '{{ execution_date }}'
        }
    }]
)

# Add conditional trigger
quality_trigger = glue.create_trigger(
    Name='quality-check-trigger',
    Type='CONDITIONAL',
    WorkflowName='etl-workflow',
    Actions=[{
        'JobName': 'quality-check-job'
    }],
    Predicate={
        'Logical': 'AND',
        'Conditions': [{
            'LogicalOperator': 'EQUALS',
            'JobName': 'extract-job',
            'State': 'SUCCEEDED'
        }]
    }
)

# Add transform trigger
transform_trigger = glue.create_trigger(
    Name='transform-trigger',
    Type='CONDITIONAL',
    WorkflowName='etl-workflow',
    Actions=[{
        'JobName': 'transform-job'
    }],
    Predicate={
        'Logical': 'AND',
        'Conditions': [{
            'LogicalOperator': 'EQUALS',
            'JobName': 'quality-check-job',
            'State': 'SUCCEEDED'
        }]
    }
)
```

### EventBridge for Event-Driven Architecture

```python
events = boto3.client('events')

# Create rule for S3 object creation
rule = events.put_rule(
    Name='s3-data-arrival',
    EventPattern=json.dumps({
        "source": ["aws.s3"],
        "detail-type": ["Object Created"],
        "detail": {
            "bucket": {
                "name": ["source-bucket"]
            },
            "object": {
                "key": [{
                    "prefix": "incoming-data/"
                }]
            }
        }
    }),
    State='ENABLED'
)

# Add Step Functions as target
events.put_targets(
    Rule='s3-data-arrival',
    Targets=[{
        'Id': '1',
        'Arn': 'arn:aws:states:region:account:stateMachine:data-pipeline',
        'RoleArn': 'arn:aws:iam::account:role/EventBridgeStepFunctionsRole',
        'Input': json.dumps({
            "source": "$.detail.bucket.name",
            "key": "$.detail.object.key"
        })
    }]
)
```

## 3.2 Monitoring and Logging

### CloudWatch Metrics

**Glue Job Metrics:**

```python
cloudwatch = boto3.client('cloudwatch')

# Put custom metric
cloudwatch.put_metric_data(
    Namespace='DataPipeline',
    MetricData=[
        {
            'MetricName': 'RecordsProcessed',
            'Value': 1000000,
            'Unit': 'Count',
            'Timestamp': datetime.now(),
            'Dimensions': [
                {'Name': 'JobName', 'Value': 'etl-job'},
                {'Name': 'Environment', 'Value': 'production'}
            ]
        },
        {
            'MetricName': 'ProcessingTimeSeconds',
            'Value': 1234.5,
            'Unit': 'Seconds',
            'Dimensions': [
                {'Name': 'JobName', 'Value': 'etl-job'}
            ]
        }
    ]
)

# Query metrics
response = cloudwatch.get_metric_statistics(
    Namespace='AWS/Glue',
    MetricName='glue.driver.aggregate.numSucceededTasks',
    Dimensions=[
        {'Name': 'JobName', 'Value': 'etl-job'},
        {'Name': 'Type', 'Value': 'count'}
    ],
    StartTime=datetime.now() - timedelta(hours=1),
    EndTime=datetime.now(),
    Period=300,  # 5 minutes
    Statistics=['Sum', 'Average', 'Maximum']
)
```

**Key Metrics to Monitor:**

| Service | Key Metrics | Threshold |
|---------|-------------|-----------|
| **Glue** | glue.driver.aggregate.elapsedTime | < job timeout |
| | glue.driver.aggregate.numFailedTasks | == 0 |
| | glue.driver.system.cpuUtilization | < 80% |
| **Kinesis** | IncomingRecords | Monitor trends |
| | WriteProvisionedThroughputExceeded | == 0 |
| | IteratorAgeMilliseconds | < 60000 |
| **Redshift** | CPUUtilization | < 80% |
| | DatabaseConnections | < max_connections |
| | PercentageDiskSpaceUsed | < 80% |
| **DynamoDB** | ConsumedReadCapacityUnits | < Provisioned |
| | ThrottledRequests | == 0 |
| | UserErrors | == 0 |

### CloudWatch Alarms

```python
# Create alarm for Glue job failures
cloudwatch.put_metric_alarm(
    AlarmName='glue-job-failure',
    ComparisonOperator='GreaterThanThreshold',
    EvaluationPeriods=1,
    MetricName='glue.driver.aggregate.numFailedTasks',
    Namespace='AWS/Glue',
    Period=300,
    Statistic='Sum',
    Threshold=0,
    ActionsEnabled=True,
    AlarmActions=[
        'arn:aws:sns:region:account:data-eng-alerts'
    ],
    AlarmDescription='Alert when Glue job has failed tasks',
    Dimensions=[
        {'Name': 'JobName', 'Value': 'etl-job'}
    ]
)

# Create alarm for DynamoDB throttling
cloudwatch.put_metric_alarm(
    AlarmName='dynamodb-throttling',
    ComparisonOperator='GreaterThanThreshold',
    EvaluationPeriods=2,
    DatapointsToAlarm=2,
    MetricName='UserErrors',
    Namespace='AWS/DynamoDB',
    Period=60,
    Statistic='Sum',
    Threshold=10,
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account:dynamodb-alerts'],
    Dimensions=[
        {'Name': 'TableName', 'Value': 'my-table'}
    ]
)

# Composite alarm
cloudwatch.put_composite_alarm(
    AlarmName='pipeline-health',
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account:critical-alerts'],
    AlarmRule='ALARM(glue-job-failure) OR ALARM(dynamodb-throttling)'
)
```

### CloudWatch Logs Insights

**Query Glue Job Logs:**

```python
logs = boto3.client('logs')

# Query logs
response = logs.start_query(
    logGroupName='/aws-glue/jobs/error',
    startTime=int((datetime.now() - timedelta(hours=1)).timestamp()),
    endTime=int(datetime.now().timestamp()),
    queryString='''
        fields @timestamp, @message
        | filter @message like /ERROR/
        | stats count() as error_count by bin(5m)
        | sort @timestamp desc
    '''
)

# Wait for query to complete
query_id = response['queryId']
response = None

while response is None or response['status'] == 'Running':
    time.sleep(1)
    response = logs.get_query_results(queryId=query_id)

# Process results
for result in response['results']:
    print(result)
```

**Useful Log Insights Queries:**

```sql
-- Find errors in Glue job
fields @timestamp, @message
| filter @message like /ERROR/
| sort @timestamp desc
| limit 100

-- Calculate average execution time
fields @timestamp
| filter @message like /Job succeeded/
| parse @message "elapsed time: * seconds" as elapsed_time
| stats avg(elapsed_time) as avg_time by bin(1h)

-- Count records processed
fields @timestamp
| filter @message like /records processed/
| parse @message "* records processed" as record_count
| stats sum(record_count) as total_records by bin(1h)

-- Find slow queries in Redshift
fields @timestamp, @message
| filter userid >= 100
| filter duration > 300000  -- 5 minutes in microseconds
| sort duration desc
| limit 20
```

### AWS X-Ray for Distributed Tracing

```python
from aws_xray_sdk.core import xray_recorder
from aws_xray_sdk.core import patch_all

# Patch AWS SDK
patch_all()

@xray_recorder.capture('process_data')
def process_data(event):
    """Traced function"""
    
    # Add metadata
    xray_recorder.put_metadata('records_count', len(event['records']))
    xray_recorder.put_annotation('job_type', 'etl')
    
    # Subsegment for S3 operation
    with xray_recorder.capture('read_from_s3'):
        s3 = boto3.client('s3')
        data = s3.get_object(Bucket='bucket', Key='key')
    
    # Process
    with xray_recorder.capture('transform'):
        result = transform(data)
    
    # Write
    with xray_recorder.capture('write_to_s3'):
        s3.put_object(Bucket='output', Key='output', Body=result)
    
    return result
```

## 3.3 Performance Optimization

### Glue Job Optimization

**DPU Sizing:**

```python
# Calculate DPUs needed
def calculate_dpus(data_size_gb, target_time_minutes):
    """
    Rule of thumb:
    - 1 DPU ≈ 4 GB/min processing
    - Standard DPU = 4 vCPU, 16 GB RAM
    - G.1X = 4 vCPU, 16 GB RAM, 64 GB disk
    - G.2X = 8 vCPU, 32 GB RAM, 128 GB disk
    """
    
    processing_rate_per_dpu = 4  # GB per minute
    required_rate = data_size_gb / target_time_minutes
    dpus = required_rate / processing_rate_per_dpu
    
    # Round up to nearest valid DPU count
    return max(2, int(dpus) + 1)

# Example: 100 GB in 10 minutes
dpus = calculate_dpus(100, 10)
print(f"DPUs needed: {dpus}")  # Output: ~3

# Create job with optimized settings
glue.create_job(
    Name='optimized-job',
    Role='arn:aws:iam::account:role/GlueRole',
    Command={
        'Name': 'glueetl',
        'ScriptLocation': 's3://bucket/scripts/job.py',
        'PythonVersion': '3'
    },
    DefaultArguments={
        '--job-language': 'python',
        '--enable-metrics': 'true',
        '--enable-continuous-cloudwatch-log': 'true',
        '--enable-spark-ui': 'true',
        '--spark-event-logs-path': 's3://bucket/spark-logs/',
        # Performance tuning
        '--conf': 'spark.sql.adaptive.enabled=true',
        '--conf': 'spark.sql.adaptive.coalescePartitions.enabled=true',
        '--conf': 'spark.sql.files.maxPartitionBytes=134217728',  # 128 MB
        '--enable-glue-datacatalog': 'true'
    },
    MaxRetries=1,
    Timeout=120,  # minutes
    GlueVersion='4.0',
    WorkerType='G.1X',  # or 'G.2X', 'G.025X', 'G.4X', 'G.8X'
    NumberOfWorkers=10
)
```

**Optimize Spark Code:**

```python
from pyspark.sql.functions import *

# Bad: Multiple reads of same data
df1 = spark.read.parquet("s3://bucket/data/")
result1 = df1.filter(col("status") == "active").count()
df2 = spark.read.parquet("s3://bucket/data/")
result2 = df2.filter(col("status") == "inactive").count()

# Good: Cache and reuse
df = spark.read.parquet("s3://bucket/data/")
df.cache()  # Or df.persist()
result1 = df.filter(col("status") == "active").count()
result2 = df.filter(col("status") == "inactive").count()
df.unpersist()

# Bad: Large shuffle
df.repartition(1000)

# Good: Repartition based on data size and cores
optimal_partitions = (data_size_gb * 1024) / 128  # 128 MB per partition
df.repartition(int(optimal_partitions))

# Bad: Collect large dataset
data = df.collect()  # Don't do this!

# Good: Use distributed operations
df.write.parquet("s3://bucket/output/")

# Bad: UDF without broadcast
def lookup(id):
    # Fetches from database for each row - SLOW!
    return database.get(id)

# Good: Broadcast small lookup table
lookup_dict = {"key1": "value1", "key2": "value2"}
broadcast_lookup = spark.sparkContext.broadcast(lookup_dict)

def lookup_broadcast(id):
    return broadcast_lookup.value.get(id)
```

### Redshift Performance Tuning

**Workload Management (WLM):**

```sql
-- Manual WLM configuration via parameter group
-- Queue 1: ETL jobs (high memory)
-- Queue 2: Business analysts (medium)
-- Queue 3: Dashboards (low, high concurrency)

-- Check WLM queue assignment
SELECT 
    query,
    service_class,
    queue_elapsed,
    exec_elapsed
FROM svl_qlog
WHERE userid > 1
ORDER BY starttime DESC
LIMIT 10;

-- Set query group for routing
SET query_group TO 'etl';

-- Run query (routed to ETL queue)
COPY large_table FROM 's3://bucket/data/' ...;

-- Reset
RESET query_group;
```

**Query Performance Analysis:**

```sql
-- Identify slow queries
SELECT 
    query,
    TRIM(querytxt) as sql,
    starttime,
    endtime,
    DATEDIFF(seconds, starttime, endtime) as duration_sec,
    aborted
FROM stl_query
WHERE userid > 1
    AND starttime >= DATEADD(day, -1, GETDATE())
ORDER BY duration_sec DESC
LIMIT 10;

-- Check table statistics
SELECT 
    "table",
    size,
    tbl_rows,
    skew_sortkey1,
    skew_rows
FROM svv_table_info
WHERE schema = 'public'
ORDER BY size DESC;

-- Analyze query execution plan
EXPLAIN
SELECT ...;

-- Check for distribution key problems
SELECT 
    slice,
    COUNT(*) as num_rows
FROM my_table
GROUP BY slice
ORDER BY slice;
-- If uneven distribution, consider changing DISTKEY
```

**Vacuum and Analyze Scheduling:**

```python
import boto3

redshift_data = boto3.client('redshift-data')

# Schedule vacuum during maintenance window
def run_maintenance(cluster_id, database, table_name):
    """Run vacuum and analyze"""
    
    # Vacuum
    vacuum_response = redshift_data.execute_statement(
        ClusterIdentifier=cluster_id,
        Database=database,
        Sql=f'VACUUM {table_name};'
    )
    
    # Wait for vacuum to complete
    waiter = redshift_data.get_waiter('describe_statement')
    waiter.wait(Id=vacuum_response['Id'])
    
    # Analyze
    analyze_response = redshift_data.execute_statement(
        ClusterIdentifier=cluster_id,
        Database=database,
        Sql=f'ANALYZE {table_name};'
    )
    
    return analyze_response
```

### DynamoDB Performance

**Read/Write Optimization:**

```python
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table('my-table')

# Bad: Individual puts (slow)
for item in items:
    table.put_item(Item=item)

# Good: Batch write (25 items at a time)
with table.batch_writer() as batch:
    for item in items:
        batch.put_item(Item=item)

# Bad: Scan entire table
response = table.scan()
items = response['Items']

# Good: Query with partition key
response = table.query(
    KeyConditionExpression='PK = :pk',
    ExpressionAttributeValues={':pk': 'CUSTOMER#123'}
)

# Good: Parallel scan for large tables
def parallel_scan(table_name, segment, total_segments):
    """Scan one segment"""
    dynamodb = boto3.resource('dynamodb')
    table = dynamodb.Table(table_name)
    
    response = table.scan(
        Segment=segment,
        TotalSegments=total_segments
    )
    return response['Items']

from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=10) as executor:
    futures = [
        executor.submit(parallel_scan, 'my-table', i, 10)
        for i in range(10)
    ]
    results = [f.result() for f in futures]
```

**DynamoDB Accelerator (DAX):**

```python
from dax import Dax

# Create DAX client
dax_client = Dax.client(
    endpoint_url='my-cluster.dax-clusters.us-east-1.amazonaws.com:8111'
)

# Cached read (microsecond latency)
response = dax_client.get_item(
    TableName='my-table',
    Key={'PK': {'S': 'CUSTOMER#123'}, 'SK': {'S': 'METADATA'}}
)

# Query (cached)
response = dax_client.query(
    TableName='my-table',
    KeyConditionExpression='PK = :pk',
    ExpressionAttributeValues={':pk': {'S': 'CUSTOMER#123'}}
)
```

## 3.4 Troubleshooting

### Common Issues and Solutions

**Glue Job Failures:**

| Error | Cause | Solution |
|-------|-------|----------|
| OutOfMemoryError | Too much data for DPUs | Increase workers or partition data |
| S3 Access Denied | IAM permissions | Add S3 permissions to Glue role |
| Timeout | Job takes too long | Increase timeout, optimize code |
| Data quality issues | Invalid data | Add validation, use Try-Except |
| DynamicFrame conversion error | Schema issues | Check schema, use resolveChoice |

**Debugging Glue Jobs:**

```python
# Enable job bookmarks to track processed data
glue.update_job(
    JobName='my-job',
    JobUpdate={
        'DefaultArguments': {
            '--job-bookmark-option': 'job-bookmark-enable',
            '--enable-continuous-cloudwatch-log': 'true',
            '--enable-metrics': 'true'
        }
    }
)

# Add error handling in script
try:
    df = glueContext.create_dynamic_frame.from_catalog(
        database="mydb",
        table_name="mytable"
    )
    
    # Log record count
    record_count = df.count()
    print(f"Processing {record_count} records")
    
    # Process
    result = process(df)
    
except Exception as e:
    print(f"ERROR: {str(e)}")
    import traceback
    traceback.print_exc()
    raise
```

**Redshift Query Hanging:**

```sql
-- Find blocking queries
SELECT 
    a.txn_owner,
    a.txn_db,
    a.xid,
    a.pid,
    a.txn_start,
    a.lock_mode,
    a.relation,
    b.pid as blocking_pid,
    b.txn_start as blocking_txn_start
FROM svv_transactions a
LEFT JOIN svv_transactions b ON a.relation = b.relation 
    AND a.granted = 'f' 
    AND b.granted = 't'
WHERE a.txn_db = 'mydb'
ORDER BY a.txn_start;

-- Kill blocking query
SELECT pg_terminate_backend(blocking_pid);

-- Check for long-running queries
SELECT 
    pid,
    user_name,
    starttime,
    DATEDIFF(minutes, starttime, GETDATE()) as runtime_minutes,
    TRIM(query_text) as query
FROM stv_recents
WHERE status = 'Running'
    AND user_name != 'rdsdb'
ORDER BY starttime;
```

**Kinesis Consumer Lag:**

```python
cloudwatch = boto3.client('cloudwatch')

# Check iterator age (lag)
response = cloudwatch.get_metric_statistics(
    Namespace='AWS/Kinesis',
    MetricName='GetRecords.IteratorAgeMilliseconds',
    Dimensions=[
        {'Name': 'StreamName', 'Value': 'my-stream'}
    ],
    StartTime=datetime.now() - timedelta(hours=1),
    EndTime=datetime.now(),
    Period=300,
    Statistics=['Maximum']
)

# If lag is high:
# 1. Increase shard count
# 2. Optimize consumer processing
# 3. Scale out consumers
# 4. Consider Kinesis Data Firehose
```

### Incident Response Playbook

**Pipeline Failure:**

1. **Assess Impact**
   - Check CloudWatch metrics
   - Review logs in CloudWatch Logs Insights
   - Identify failed component

2. **Immediate Action**
   - Stop upstream data ingestion if needed
   - Notify stakeholders
   - Check data integrity

3. **Root Cause Analysis**
   - Review error logs
   - Check for schema changes
   - Verify permissions
   - Check service quotas

4. **Resolution**
   - Fix issue
   - Reprocess failed data
   - Update monitoring/alerts
   - Document incident

5. **Prevention**
   - Add validation checks
   - Implement circuit breakers
   - Improve error handling
   - Update runbooks

## Key Takeaways

### Orchestration Best Practices

✅ **DO:**
- Use idempotent operations
- Implement retry logic with exponential backoff
- Add data quality checks
- Monitor pipeline metrics
- Use workflow orchestration (Step Functions, MWAA)
- Implement proper error handling

❌ **DON'T:**
- Hard-code dependencies
- Skip error handling
- Ignore failed tasks
- Over-complicate workflows
- Forget to test failure scenarios

### Monitoring Essentials

**Must-Monitor Metrics:**
- Pipeline execution time
- Record counts (input vs output)
- Error rates
- Resource utilization (CPU, memory, disk)
- Cost per execution
- Data quality metrics

**Alerting Strategy:**
- Critical: Pipeline failures, data quality issues
- Warning: Performance degradation, approaching limits
- Info: Successful completions, metrics trends

### Performance Optimization Priorities

1. **Data Format**: Use Parquet/ORC
2. **Partitioning**: Optimize partition strategy
3. **Compression**: Enable appropriate compression
4. **Caching**: Cache frequently accessed data
5. **Parallelization**: Distribute processing
6. **Resource Sizing**: Right-size compute resources

---

**Next:** [Domain 4: Data Security and Governance](domain-4.md)
