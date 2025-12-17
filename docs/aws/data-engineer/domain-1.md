# Domain 1: Data Ingestion and Transformation (34%)

## Overview

This domain covers the largest portion of the exam (34%) and focuses on:
- Designing and implementing data ingestion pipelines
- Transforming data for analytics
- Working with batch and streaming data
- ETL/ELT patterns and best practices

## 1.1 Data Ingestion Patterns

### Batch Ingestion

**Use Cases:**
- Scheduled data loads (daily, hourly)
- Large dataset transfers
- Historical data migration
- Non-time-sensitive processing

**AWS Services:**
```python
# AWS Glue for batch ETL
import boto3

glue = boto3.client('glue')

# Start a Glue job
response = glue.start_job_run(
    JobName='my-etl-job',
    Arguments={
        '--source_s3_path': 's3://source-bucket/data/',
        '--target_s3_path': 's3://target-bucket/processed/',
        '--enable-metrics': 'true'
    }
)
```

**Services Comparison:**

| Service | Best For | Capacity | Cost |
|---------|----------|----------|------|
| **AWS Glue** | Serverless ETL, auto-scaling | Automatic DPUs | Pay per DPU-hour |
| **Amazon EMR** | Big data frameworks (Spark, Hadoop) | Manual clusters | Pay per instance-hour |
| **AWS Batch** | Docker-based batch jobs | EC2/Fargate | Pay for compute |
| **Lambda** | Simple transformations (<15 min) | Up to 10GB memory | Pay per invocation |

### Streaming Ingestion

**Use Cases:**
- Real-time analytics
- IoT data processing
- Log aggregation
- Change data capture (CDC)

**Kinesis Data Streams Example:**
```python
import boto3
import json

kinesis = boto3.client('kinesis')

# Put record to stream
response = kinesis.put_record(
    StreamName='my-data-stream',
    Data=json.dumps({
        'timestamp': '2025-12-05T10:00:00Z',
        'sensor_id': 'sensor-123',
        'temperature': 72.5,
        'humidity': 45.2
    }),
    PartitionKey='sensor-123'
)
```

**Kinesis Services Decision Tree:**

```
Need to process streaming data?
│
├─ YES: Custom processing needed?
│   │
│   ├─ YES: Use Kinesis Data Streams
│   │        - Full control over processing
│   │        - Custom Lambda/EC2 consumers
│   │        - Replay capability
│   │
│   └─ NO: Direct to destination?
│            Use Kinesis Data Firehose
│            - Auto-scaling
│            - Built-in transformations
│            - Direct to S3/Redshift/OpenSearch
│
└─ NO: Use batch ingestion (Glue, EMR)
```

### Kinesis Data Firehose Example

```python
import boto3
import json

firehose = boto3.client('firehose')

# Put record - automatically batches and delivers
response = firehose.put_record(
    DeliveryStreamName='my-delivery-stream',
    Record={
        'Data': json.dumps({
            'event_type': 'page_view',
            'user_id': 'user-456',
            'page': '/products',
            'timestamp': '2025-12-05T10:00:00Z'
        }) + '\n'  # Newline delimiter
    }
)
```

**Firehose Destinations:**
- Amazon S3
- Amazon Redshift
- Amazon OpenSearch Service
- HTTP endpoints
- Datadog, New Relic, Splunk

### Change Data Capture (CDC)

**AWS Database Migration Service (DMS):**

```python
# DMS Replication Task (via boto3)
dms = boto3.client('dms')

# Create replication task
response = dms.create_replication_task(
    ReplicationTaskIdentifier='mysql-to-s3-cdc',
    SourceEndpointArn='arn:aws:dms:region:account:endpoint:source',
    TargetEndpointArn='arn:aws:dms:region:account:endpoint:target',
    ReplicationInstanceArn='arn:aws:dms:region:account:rep:instance',
    MigrationType='cdc',  # full-load, cdc, or full-load-and-cdc
    TableMappings='''{
        "rules": [{
            "rule-type": "selection",
            "rule-id": "1",
            "rule-name": "include-all-tables",
            "object-locator": {
                "schema-name": "mydb",
                "table-name": "%"
            },
            "rule-action": "include"
        }]
    }'''
)
```

**CDC Patterns:**

| Pattern | Use Case | Service |
|---------|----------|---------|
| **Full Load + CDC** | Initial migration + ongoing sync | DMS |
| **CDC Only** | Already migrated, track changes | DMS, Glue |
| **Transactional Log** | Database-native CDC | Aurora, RDS + Lambda |
| **Event-Driven** | Application-level changes | EventBridge + Lambda |

## 1.2 Data Transformation

### ETL vs ELT

**ETL (Extract, Transform, Load):**
```python
# AWS Glue ETL Example
import sys
from awsglue.transforms import *
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext
from awsglue.context import GlueContext
from awsglue.job import Job

args = getResolvedOptions(sys.argv, ['JOB_NAME'])
sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)
job.init(args['JOB_NAME'], args)

# EXTRACT: Read from source
datasource = glueContext.create_dynamic_frame.from_catalog(
    database="mydb",
    table_name="raw_sales"
)

# TRANSFORM: Apply transformations
# 1. Drop null values
transformed = DropNullFields.apply(frame=datasource)

# 2. Map fields
transformed = ApplyMapping.apply(
    frame=transformed,
    mappings=[
        ("order_id", "string", "order_id", "string"),
        ("order_date", "string", "order_date", "date"),
        ("amount", "string", "amount", "decimal"),
        ("customer_id", "string", "customer_id", "string")
    ]
)

# 3. Filter data
transformed = Filter.apply(
    frame=transformed,
    f=lambda x: x["amount"] > 0
)

# LOAD: Write to target
glueContext.write_dynamic_frame.from_options(
    frame=transformed,
    connection_type="s3",
    connection_options={"path": "s3://target-bucket/processed/"},
    format="parquet"
)

job.commit()
```

**ELT (Extract, Load, Transform):**
```sql
-- Load raw data to Redshift first
COPY raw_sales
FROM 's3://source-bucket/sales/'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftS3ReadRole'
FORMAT AS PARQUET;

-- Then transform in the data warehouse
CREATE TABLE processed_sales AS
SELECT 
    order_id,
    CAST(order_date AS DATE) AS order_date,
    CAST(amount AS DECIMAL(10,2)) AS amount,
    customer_id,
    CASE 
        WHEN amount > 1000 THEN 'High Value'
        WHEN amount > 100 THEN 'Medium Value'
        ELSE 'Low Value'
    END AS order_category
FROM raw_sales
WHERE amount > 0;
```

**When to Use Each:**

| Factor | ETL | ELT |
|--------|-----|-----|
| **Data Volume** | Small to medium | Large |
| **Transform Complexity** | Complex logic | Simple aggregations |
| **Storage Cost** | Lower (store only processed) | Higher (store raw + processed) |
| **Processing Power** | External (Glue, EMR) | Warehouse (Redshift) |
| **Flexibility** | Less flexible | Highly flexible |
| **Best For** | Pre-defined transformations | Ad-hoc analysis |

### AWS Glue Transforms

**Built-in Transformations:**

```python
from awsglue.transforms import *

# 1. ApplyMapping - Rename/cast columns
mapped = ApplyMapping.apply(
    frame=df,
    mappings=[("old_name", "string", "new_name", "string")]
)

# 2. Filter - Remove unwanted rows
filtered = Filter.apply(
    frame=df,
    f=lambda x: x["status"] == "active"
)

# 3. Join - Combine datasets
joined = Join.apply(
    frame1=customers,
    frame2=orders,
    keys1=["customer_id"],
    keys2=["customer_id"]
)

# 4. DropFields - Remove columns
dropped = DropFields.apply(
    frame=df,
    paths=["sensitive_field", "unused_field"]
)

# 5. DropNullFields - Remove null columns
cleaned = DropNullFields.apply(frame=df)

# 6. SelectFields - Keep only specified fields
selected = SelectFields.apply(
    frame=df,
    paths=["id", "name", "email"]
)

# 7. Relationalize - Flatten nested structures
flattened = Relationalize.apply(
    frame=nested_df,
    staging_path="s3://temp-bucket/",
    name="root"
)
```

**Custom Transformations with PySpark:**

```python
from pyspark.sql.functions import *
from pyspark.sql.types import *

# Convert DynamicFrame to DataFrame for PySpark
df = datasource.toDF()

# Custom transformations
result = df \
    .withColumn("order_date", to_date(col("order_date"), "yyyy-MM-dd")) \
    .withColumn("amount", col("amount").cast(DecimalType(10, 2))) \
    .withColumn("year", year(col("order_date"))) \
    .withColumn("month", month(col("order_date"))) \
    .withColumn("amount_category",
        when(col("amount") > 1000, "High")
        .when(col("amount") > 100, "Medium")
        .otherwise("Low")
    ) \
    .filter(col("amount") > 0) \
    .dropDuplicates(["order_id"])

# Convert back to DynamicFrame
result_dynamic = DynamicFrame.fromDF(result, glueContext, "result")
```

### Data Quality Checks

**AWS Glue Data Quality:**

```python
# Define data quality rules
rules = """
Rules = [
    RowCount > 100,
    IsComplete "customer_id",
    IsUnique "order_id",
    ColumnValues "amount" > 0,
    ColumnValues "status" in ["pending", "completed", "cancelled"],
    ColumnDataType "order_date" = "DATE",
    Completeness "email" > 0.95,
    StandardDeviation "amount" < 1000
]
"""

# Evaluate data quality
result = glueContext.evaluate_data_quality(
    frame=datasource,
    ruleset=rules,
    publishing_options={
        "cloudWatchMetricsEnabled": True,
        "resultsS3Prefix": "s3://bucket/dq-results/"
    }
)

# Get passed and failed rules
passed = result.select("DataQuality.passed")
failed = result.select("DataQuality.failed")
```

### AWS Glue DataBrew

**Visual Data Preparation:**

```python
databrew = boto3.client('databrew')

# Create dataset
dataset_response = databrew.create_dataset(
    Name='sales-dataset',
    Input={
        'S3InputDefinition': {
            'Bucket': 'source-bucket',
            'Key': 'sales-data/'
        }
    }
)

# Create recipe (transformation steps)
recipe_response = databrew.create_recipe(
    Name='sales-cleaning-recipe',
    Steps=[
        {
            'Action': {
                'Operation': 'REMOVE_DUPLICATES',
                'Parameters': {
                    'sourceColumns': '["order_id"]'
                }
            }
        },
        {
            'Action': {
                'Operation': 'DELETE_INVALID_ROWS',
                'Parameters': {
                    'sourceColumn': 'amount',
                    'condition': 'LESS_THAN',
                    'value': '0'
                }
            }
        },
        {
            'Action': {
                'Operation': 'FILL_WITH_VALUE',
                'Parameters': {
                    'sourceColumn': 'description',
                    'value': 'N/A'
                }
            }
        }
    ]
)

# Create and run job
job_response = databrew.create_job(
    Name='sales-cleaning-job',
    Type='RECIPE',
    DatasetName='sales-dataset',
    RecipeReference={'Name': 'sales-cleaning-recipe'},
    Outputs=[{
        'Location': {
            'Bucket': 'target-bucket',
            'Key': 'cleaned-sales/'
        },
        'Format': 'PARQUET'
    }],
    RoleArn='arn:aws:iam::account:role/DataBrewRole'
)
```

## 1.3 Data Formats and Optimization

### File Format Comparison

| Format | Type | Best For | Pros | Cons |
|--------|------|----------|------|------|
| **Parquet** | Columnar | Analytics, OLAP | Fast queries, compression | Slow writes |
| **ORC** | Columnar | Hadoop ecosystems | Optimized for Hive | Less universal |
| **Avro** | Row-based | Streaming, CDC | Schema evolution | Larger size |
| **JSON** | Text | APIs, documents | Human-readable | Slow parsing, large |
| **CSV** | Text | Simple data | Universal | No schema, no types |

**Parquet Example:**

```python
# Write to Parquet with partitioning
df.write \
    .mode("overwrite") \
    .partitionBy("year", "month") \
    .parquet("s3://bucket/data/sales/")

# Read optimized Parquet
df = spark.read \
    .parquet("s3://bucket/data/sales/year=2025/month=12/")
```

### Partitioning Strategies

**S3 Partitioning:**

```
# Good: Hive-style partitioning
s3://bucket/data/sales/year=2025/month=12/day=05/data.parquet

# Better: Time-based with hierarchy
s3://bucket/data/sales/dt=2025-12-05/hour=10/data.parquet

# Bad: Too many partitions (millions of files)
s3://bucket/data/sales/year=2025/month=12/day=05/hour=10/minute=30/
```

**Partitioning Best Practices:**

| Scenario | Strategy | Example |
|----------|----------|---------|
| **Time-series data** | Date partitions | `year=2025/month=12/day=05/` |
| **Regional data** | Region partitions | `region=us-east-1/` |
| **Multi-tenant** | Tenant partitions | `tenant_id=123/` |
| **High-cardinality** | Avoid partitioning | Use columnar format instead |

### Compression

**Compression Codecs:**

```python
# Parquet with compression
df.write \
    .option("compression", "snappy") \
    .parquet("s3://bucket/data/")

# Available codecs:
# - snappy: Fast, moderate compression (DEFAULT)
# - gzip: Slower, better compression
# - lzo: Fast, splittable
# - brotli: Best compression, slower
# - zstd: Good balance
```

**Compression Comparison:**

| Codec | Speed | Ratio | Splittable | Use Case |
|-------|-------|-------|------------|----------|
| **Snappy** | Fast | 2:1 | Yes | Default choice |
| **Gzip** | Slow | 3:1 | No | Long-term storage |
| **LZO** | Fast | 2:1 | Yes | MapReduce |
| **Zstd** | Medium | 2.5:1 | Yes | Balanced |

## 1.4 Streaming Data Processing

### Amazon Kinesis Data Streams

**Architecture:**

```
Producers → Kinesis Stream (Shards) → Consumers
                ↓
         Data Records (24h-365d retention)
```

**Sharding Strategy:**

```python
import hashlib

def calculate_shards_needed(records_per_second, avg_record_size_kb):
    """
    Each shard provides:
    - Write: 1 MB/sec or 1000 records/sec
    - Read: 2 MB/sec
    """
    # Calculate based on throughput
    data_rate_mb = (records_per_second * avg_record_size_kb) / 1024
    shards_by_data = data_rate_mb / 1
    
    # Calculate based on record count
    shards_by_count = records_per_second / 1000
    
    # Return the higher requirement
    return max(int(shards_by_data) + 1, int(shards_by_count) + 1)

# Example: 5000 records/sec, 2KB each
needed_shards = calculate_shards_needed(5000, 2)
print(f"Shards needed: {needed_shards}")  # Output: 10
```

**Lambda Consumer:**

```python
import json
import base64

def lambda_handler(event, context):
    """Process Kinesis records"""
    
    for record in event['Records']:
        # Decode data
        payload = base64.b64decode(record['kinesis']['data'])
        data = json.loads(payload)
        
        # Process record
        process_record(data)
    
    return {
        'statusCode': 200,
        'body': json.dumps(f'Processed {len(event["Records"])} records')
    }

def process_record(data):
    """Your processing logic"""
    print(f"Processing: {data}")
    # Transform, validate, store, etc.
```

### Amazon Kinesis Data Firehose

**Transformation with Lambda:**

```python
import json
import base64

def lambda_handler(event, context):
    """Transform records before delivery"""
    
    output_records = []
    
    for record in event['records']:
        # Decode input
        payload = base64.b64decode(record['data'])
        data = json.loads(payload)
        
        # Transform
        transformed = {
            'timestamp': data['timestamp'],
            'user_id': data['user_id'],
            'event_type': data['event_type'],
            'value': float(data.get('value', 0)),
            'processed_at': context.timestamp
        }
        
        # Encode output
        output_data = json.dumps(transformed) + '\n'
        output_record = {
            'recordId': record['recordId'],
            'result': 'Ok',
            'data': base64.b64encode(output_data.encode()).decode()
        }
        output_records.append(output_record)
    
    return {'records': output_records}
```

**Firehose Configuration:**

```python
firehose = boto3.client('firehose')

response = firehose.create_delivery_stream(
    DeliveryStreamName='processed-events',
    DeliveryStreamType='DirectPut',
    S3DestinationConfiguration={
        'RoleARN': 'arn:aws:iam::account:role/FirehoseRole',
        'BucketARN': 'arn:aws:s3:::target-bucket',
        'Prefix': 'events/year=!{timestamp:yyyy}/month=!{timestamp:MM}/day=!{timestamp:dd}/',
        'ErrorOutputPrefix': 'errors/',
        'BufferingHints': {
            'SizeInMBs': 128,  # Buffer size (1-128 MB)
            'IntervalInSeconds': 300  # Buffer time (60-900 sec)
        },
        'CompressionFormat': 'GZIP',
        'ProcessingConfiguration': {
            'Enabled': True,
            'Processors': [{
                'Type': 'Lambda',
                'Parameters': [{
                    'ParameterName': 'LambdaArn',
                    'ParameterValue': 'arn:aws:lambda:region:account:function:transform'
                }]
            }]
        }
    }
)
```

### AWS Glue Streaming ETL

**Process Kinesis Stream:**

```python
from awsglue.context import GlueContext
from awsglue.transforms import *
from pyspark.context import SparkContext
from pyspark.sql.functions import *

glueContext = GlueContext(SparkContext())

# Read from Kinesis
kinesis_stream = glueContext.create_data_frame.from_options(
    connection_type="kinesis",
    connection_options={
        "streamARN": "arn:aws:kinesis:region:account:stream/my-stream",
        "startingPosition": "TRIM_HORIZON",
        "inferSchema": "true"
    },
    transformation_ctx="kinesis_stream"
)

# Apply transformations
processed = kinesis_stream \
    .withColumn("timestamp", from_unixtime(col("timestamp"))) \
    .withColumn("hour", hour(col("timestamp"))) \
    .filter(col("value") > 0) \
    .dropDuplicates(["id"])

# Write to S3 with checkpointing
query = processed.writeStream \
    .format("parquet") \
    .option("path", "s3://bucket/streaming-output/") \
    .option("checkpointLocation", "s3://bucket/checkpoints/") \
    .partitionBy("hour") \
    .trigger(processingTime="1 minute") \
    .start()

query.awaitTermination()
```

## 1.5 Data Migration

### AWS DataSync

**On-premises to S3 Migration:**

```python
datasync = boto3.client('datasync')

# Create source location (on-premises NFS)
source_response = datasync.create_location_nfs(
    ServerHostname='10.0.0.50',
    Subdirectory='/data/exports',
    OnPremConfig={
        'AgentArns': ['arn:aws:datasync:region:account:agent/agent-id']
    }
)

# Create destination location (S3)
dest_response = datasync.create_location_s3(
    S3BucketArn='arn:aws:s3:::target-bucket',
    Subdirectory='/imported-data',
    S3Config={
        'BucketAccessRoleArn': 'arn:aws:iam::account:role/DataSyncS3Role'
    }
)

# Create task
task_response = datasync.create_task(
    SourceLocationArn=source_response['LocationArn'],
    DestinationLocationArn=dest_response['LocationArn'],
    Options={
        'VerifyMode': 'POINT_IN_TIME_CONSISTENT',
        'OverwriteMode': 'ALWAYS',
        'PreserveDeletedFiles': 'PRESERVE',
        'TransferMode': 'CHANGED'
    },
    Schedule={
        'ScheduleExpression': 'cron(0 2 * * ? *)'  # Daily at 2 AM
    }
)

# Start task execution
execution_response = datasync.start_task_execution(
    TaskArn=task_response['TaskArn']
)
```

### AWS Transfer Family

**SFTP Server for Data Ingestion:**

```python
transfer = boto3.client('transfer')

# Create SFTP server
server_response = transfer.create_server(
    Domain='S3',
    EndpointType='PUBLIC',
    Protocols=['SFTP'],
    IdentityProviderType='SERVICE_MANAGED'
)

# Create user
user_response = transfer.create_user(
    ServerId=server_response['ServerId'],
    UserName='data-uploader',
    HomeDirectory='/target-bucket/uploads',
    Role='arn:aws:iam::account:role/TransferRole',
    SshPublicKeyBody='ssh-rsa AAAAB3NzaC1yc2E...'
)

# Users can now SFTP to: <ServerId>.server.transfer.<region>.amazonaws.com
```

## Key Takeaways

### Ingestion Decision Matrix

| Requirement | Service | Reason |
|-------------|---------|--------|
| Real-time streaming | Kinesis Data Streams | Custom processing, replay |
| Simple streaming to S3 | Kinesis Data Firehose | Auto-scaling, managed |
| Batch ETL | AWS Glue | Serverless, catalog integration |
| Big data processing | EMR | Full Spark/Hadoop control |
| Database migration | DMS | CDC, minimal downtime |
| File transfer | DataSync, Transfer Family | Scheduled, managed |

### Transformation Best Practices

✅ **DO:**
- Use columnar formats (Parquet) for analytics
- Partition by commonly filtered columns
- Compress data (Snappy for balance)
- Implement data quality checks
- Use serverless when possible

❌ **DON'T:**
- Over-partition (creates too many small files)
- Store raw logs as JSON (use Parquet)
- Skip compression
- Mix processing frameworks unnecessarily
- Ignore data quality issues

### Performance Optimization

1. **Reduce Data Scanning:**
   - Use partitioning
   - Use columnar formats
   - Implement predicate pushdown

2. **Optimize Processing:**
   - Right-size Glue DPUs
   - Use broadcast joins for small tables
   - Cache frequently accessed data

3. **Minimize Data Movement:**
   - Process in same region as storage
   - Use VPC endpoints
   - Compress transferred data

---

**Next:** [Domain 2: Data Store Management](domain-2.md)
