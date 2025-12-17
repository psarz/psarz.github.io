# Domain 2: Data Store Management (26%)

## Overview

This domain covers data storage selection, design, and optimization:
- Choosing appropriate data stores
- Data modeling and schema design
- Data lake architecture
- Storage optimization and lifecycle management

## 2.1 Data Store Selection

### Decision Matrix

| Workload Type | Primary Options | Best For |
|---------------|----------------|----------|
| **OLTP** (Transactional) | RDS, Aurora, DynamoDB | High-throughput transactions, ACID |
| **OLAP** (Analytics) | Redshift, Athena | Complex queries, aggregations |
| **Data Lake** | S3 + Athena/Glue | Unstructured data, flexibility |
| **Key-Value** | DynamoDB, ElastiCache | Fast lookups, session data |
| **Document** | DocumentDB, DynamoDB | JSON documents, flexible schema |
| **Graph** | Neptune | Relationships, network analysis |
| **Time-Series** | Timestream | IoT, metrics, monitoring |
| **In-Memory** | ElastiCache (Redis/Memcached) | Caching, real-time |

### Selection Criteria

```python
def select_data_store(requirements):
    """Decision tree for data store selection"""
    
    # Transaction processing
    if requirements['workload'] == 'OLTP':
        if requirements['nosql_needed']:
            return 'DynamoDB'  # Millisecond latency, infinite scale
        elif requirements['postgres_compatible']:
            return 'Aurora PostgreSQL'  # 3x faster than Postgres
        elif requirements['mysql_compatible']:
            return 'Aurora MySQL'  # 5x faster than MySQL
        else:
            return 'RDS'  # Multi-engine support
    
    # Analytics
    elif requirements['workload'] == 'OLAP':
        if requirements['data_size_tb'] < 1:
            return 'Athena'  # Serverless, cost-effective for small data
        elif requirements['complex_queries']:
            return 'Redshift'  # MPP, optimized for complex analytics
        else:
            return 'Athena'  # Pay per query
    
    # Specialized
    elif requirements['data_type'] == 'graph':
        return 'Neptune'
    elif requirements['data_type'] == 'timeseries':
        return 'Timestream'
    elif requirements['data_type'] == 'document':
        return 'DocumentDB'
    
    # Default to data lake
    return 'S3 + Athena'
```

## 2.2 Amazon S3 and Data Lakes

### S3 Storage Classes

| Class | Use Case | Retrieval Time | Cost (Relative) |
|-------|----------|----------------|-----------------|
| **S3 Standard** | Frequently accessed | Immediate | 100% |
| **S3 Intelligent-Tiering** | Unknown/changing access | Immediate | Auto-optimized |
| **S3 Standard-IA** | Infrequent access | Immediate | 50% |
| **S3 One Zone-IA** | Infrequent, non-critical | Immediate | 40% |
| **S3 Glacier Instant** | Archive, instant retrieval | Immediate | 30% |
| **S3 Glacier Flexible** | Archive | Minutes-hours | 20% |
| **S3 Glacier Deep Archive** | Long-term archive | 12-48 hours | 10% |

**Lifecycle Policy Example:**

```python
import boto3

s3 = boto3.client('s3')

lifecycle_config = {
    'Rules': [
        {
            'Id': 'data-lake-lifecycle',
            'Status': 'Enabled',
            'Filter': {'Prefix': 'raw-data/'},
            'Transitions': [
                {
                    'Days': 30,
                    'StorageClass': 'STANDARD_IA'
                },
                {
                    'Days': 90,
                    'StorageClass': 'GLACIER_IR'
                },
                {
                    'Days': 365,
                    'StorageClass': 'DEEP_ARCHIVE'
                }
            ],
            'Expiration': {
                'Days': 2555  # 7 years
            }
        },
        {
            'Id': 'processed-data-lifecycle',
            'Status': 'Enabled',
            'Filter': {'Prefix': 'processed/'},
            'Transitions': [
                {
                    'Days': 7,
                    'StorageClass': 'INTELLIGENT_TIERING'
                }
            ]
        },
        {
            'Id': 'logs-lifecycle',
            'Status': 'Enabled',
            'Filter': {'Prefix': 'logs/'},
            'Expiration': {
                'Days': 90
            }
        }
    ]
}

response = s3.put_bucket_lifecycle_configuration(
    Bucket='my-data-lake',
    LifecycleConfiguration=lifecycle_config
)
```

### Data Lake Architecture

**Three-Layer Architecture:**

```
┌─────────────────────────────────────────────────┐
│             CONSUMPTION LAYER                    │
│  (QuickSight, Athena, Redshift Spectrum)        │
└─────────────────────────────────────────────────┘
                      ↑
┌─────────────────────────────────────────────────┐
│         GOLD / CURATED LAYER                    │
│  s3://datalake/gold/                            │
│  - Business-ready datasets                       │
│  - Aggregated, joined                           │
│  - Parquet, partitioned                         │
│  - Star schema / dimensional                    │
└─────────────────────────────────────────────────┘
                      ↑
┌─────────────────────────────────────────────────┐
│         SILVER / REFINED LAYER                  │
│  s3://datalake/silver/                          │
│  - Cleaned, validated                           │
│  - Deduped, standardized                        │
│  - Parquet, partitioned                         │
│  - Schema enforced                              │
└─────────────────────────────────────────────────┘
                      ↑
┌─────────────────────────────────────────────────┐
│         BRONZE / RAW LAYER                      │
│  s3://datalake/bronze/                          │
│  - Raw data as ingested                         │
│  - Immutable, append-only                       │
│  - Original format                              │
│  - Date partitioned                             │
└─────────────────────────────────────────────────┘
```

**Implementation:**

```python
# Bronze Layer - Raw ingestion
def ingest_to_bronze(source_data, metadata):
    """Store raw data with metadata"""
    import json
    from datetime import datetime
    
    date = datetime.now()
    s3_key = f"bronze/{metadata['source']}/year={date.year}/month={date.month:02d}/day={date.day:02d}/{metadata['filename']}"
    
    s3.put_object(
        Bucket='my-datalake',
        Key=s3_key,
        Body=source_data,
        Metadata={
            'ingestion-timestamp': date.isoformat(),
            'source-system': metadata['source'],
            'schema-version': metadata.get('schema_version', 'v1')
        }
    )
    
    return s3_key

# Silver Layer - Cleaned data
def process_to_silver(bronze_path):
    """Clean and standardize data"""
    from pyspark.sql.functions import *
    
    # Read from bronze
    df = spark.read.json(bronze_path)
    
    # Clean and standardize
    silver_df = df \
        .dropDuplicates(['id']) \
        .filter(col('id').isNotNull()) \
        .withColumn('processed_at', current_timestamp()) \
        .withColumn('amount', col('amount').cast('decimal(10,2)')) \
        .withColumn('email', lower(trim(col('email'))))
    
    # Write to silver
    silver_df.write \
        .mode('append') \
        .partitionBy('year', 'month') \
        .parquet('s3://my-datalake/silver/customers/')

# Gold Layer - Business aggregates
def create_gold_views():
    """Create business-ready datasets"""
    
    # Read from silver
    customers = spark.read.parquet('s3://my-datalake/silver/customers/')
    orders = spark.read.parquet('s3://my-datalake/silver/orders/')
    
    # Create dimensional model
    customer_metrics = customers.join(orders, 'customer_id') \
        .groupBy('customer_id', 'customer_name', 'region') \
        .agg(
            count('order_id').alias('total_orders'),
            sum('amount').alias('total_revenue'),
            avg('amount').alias('avg_order_value'),
            max('order_date').alias('last_order_date')
        )
    
    # Write to gold
    customer_metrics.write \
        .mode('overwrite') \
        .partitionBy('region') \
        .parquet('s3://my-datalake/gold/customer_metrics/')
```

### AWS Lake Formation

**Centralized Data Lake Management:**

```python
lakeformation = boto3.client('lakeformation')

# Register S3 location
response = lakeformation.register_resource(
    ResourceArn='arn:aws:s3:::my-datalake',
    UseServiceLinkedRole=True
)

# Create database
glue = boto3.client('glue')
glue.create_database(
    DatabaseInput={
        'Name': 'sales_db',
        'Description': 'Sales data warehouse',
        'LocationUri': 's3://my-datalake/gold/sales/'
    }
)

# Grant permissions
lakeformation.grant_permissions(
    Principal={
        'DataLakePrincipalIdentifier': 'arn:aws:iam::account:role/DataAnalyst'
    },
    Resource={
        'Database': {
            'Name': 'sales_db'
        }
    },
    Permissions=['SELECT', 'DESCRIBE'],
    PermissionsWithGrantOption=[]
)

# Column-level security
lakeformation.grant_permissions(
    Principal={
        'DataLakePrincipalIdentifier': 'arn:aws:iam::account:role/DataAnalyst'
    },
    Resource={
        'TableWithColumns': {
            'DatabaseName': 'sales_db',
            'Name': 'customers',
            'ColumnNames': ['customer_id', 'name', 'region']
            # Excludes sensitive columns like 'ssn', 'credit_card'
        }
    },
    Permissions=['SELECT']
)
```

## 2.3 Amazon Redshift

### Redshift Architecture

**Components:**
- **Leader Node**: Query planning, coordination
- **Compute Nodes**: Data storage, query execution
- **Slices**: Partitions of compute node memory and disk

### Table Design

**Distribution Styles:**

```sql
-- KEY Distribution (for large fact tables with joins)
CREATE TABLE orders (
    order_id INT,
    customer_id INT,
    order_date DATE,
    amount DECIMAL(10,2)
)
DISTSTYLE KEY
DISTKEY (customer_id)  -- Join key
SORTKEY (order_date);  -- Range queries

-- ALL Distribution (for small dimension tables)
CREATE TABLE customers (
    customer_id INT,
    customer_name VARCHAR(255),
    region VARCHAR(50)
)
DISTSTYLE ALL;  -- Replicate to all nodes

-- EVEN Distribution (no join key)
CREATE TABLE logs (
    log_id BIGINT,
    timestamp TIMESTAMP,
    message TEXT
)
DISTSTYLE EVEN;  -- Round-robin

-- AUTO Distribution (let Redshift decide)
CREATE TABLE products (
    product_id INT,
    product_name VARCHAR(255),
    category VARCHAR(100)
)
DISTSTYLE AUTO
SORTKEY AUTO;
```

**Sort Keys:**

```sql
-- Single Column Sort Key (most selective column)
CREATE TABLE events (
    event_id BIGINT,
    event_date DATE,
    user_id INT
)
SORTKEY (event_date);  -- Range queries on date

-- Compound Sort Key (multiple columns, order matters)
CREATE TABLE sales (
    sale_id BIGINT,
    sale_date DATE,
    region VARCHAR(50),
    product_id INT
)
COMPOUND SORTKEY (sale_date, region);  -- Prefix-based filtering

-- Interleaved Sort Key (equal weight to all columns)
CREATE TABLE transactions (
    transaction_id BIGINT,
    date DATE,
    customer_id INT,
    store_id INT
)
INTERLEAVED SORTKEY (date, customer_id, store_id);  -- Multi-dimensional queries
```

### Loading Data

**COPY Command (Fastest Method):**

```sql
-- From S3 (Parquet - best performance)
COPY sales
FROM 's3://my-bucket/sales/'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftRole'
FORMAT AS PARQUET;

-- From S3 (CSV with options)
COPY customers
FROM 's3://my-bucket/customers/customers.csv'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftRole'
FORMAT AS CSV
DELIMITER ','
IGNOREHEADER 1
DATEFORMAT 'YYYY-MM-DD'
REGION 'us-east-1'
COMPUPDATE ON
STATUPDATE ON;

-- From S3 (JSON)
COPY events
FROM 's3://my-bucket/events/'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftRole'
FORMAT AS JSON 'auto'
TIMEFORMAT 'auto';

-- Parallel load from multiple files
COPY orders
FROM 's3://my-bucket/orders/orders_'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftRole'
FORMAT AS PARQUET
MANIFEST;  -- Uses manifest file listing all parts

-- From DynamoDB
COPY dynamodb_data
FROM 'dynamodb://my-table'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftRole'
READRATIO 25;  -- Use 25% of DynamoDB throughput
```

**Best Practices for COPY:**
1. Use columnar formats (Parquet/ORC)
2. Compress files (gzip, bzip2)
3. Split into multiple files (1-125 MB each)
4. Use manifest for file list
5. Set COMPUPDATE and STATUPDATE to ON

### Query Optimization

**Explain Plan:**

```sql
-- Analyze query execution
EXPLAIN
SELECT 
    c.customer_name,
    COUNT(o.order_id) as order_count,
    SUM(o.amount) as total_revenue
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE o.order_date >= '2025-01-01'
GROUP BY c.customer_name
ORDER BY total_revenue DESC
LIMIT 10;

-- Key metrics to check:
-- - DS_DIST_ALL_NONE: Good (no redistribution)
-- - DS_BCAST_INNER: Acceptable (small table broadcast)
-- - DS_DIST_BOTH: Bad (redistribute both tables)
```

**Vacuum and Analyze:**

```sql
-- Reclaim space and sort rows
VACUUM DELETE ONLY customers;  -- Quick, just deletes
VACUUM SORT ONLY customers;    -- Resort rows
VACUUM REINDEX customers;      -- Rebuild interleaved indexes
VACUUM FULL customers;         -- Delete + sort

-- Update statistics for query optimizer
ANALYZE customers;
ANALYZE orders;

-- Automatic vacuum (Redshift manages)
-- Enable with: VACUUM DELETE ON, VACUUM SORT ON
```

### Redshift Spectrum

**Query External Data in S3:**

```sql
-- Create external schema
CREATE EXTERNAL SCHEMA spectrum_schema
FROM DATA CATALOG
DATABASE 'spectrum_db'
IAM_ROLE 'arn:aws:iam::account:role/RedshiftSpectrumRole'
CREATE EXTERNAL DATABASE IF NOT EXISTS;

-- Create external table
CREATE EXTERNAL TABLE spectrum_schema.sales (
    sale_id BIGINT,
    product_id INT,
    quantity INT,
    amount DECIMAL(10,2),
    sale_date DATE
)
STORED AS PARQUET
LOCATION 's3://my-datalake/sales/'
TABLE PROPERTIES ('numRows'='100000000');

-- Query external + internal tables together
SELECT 
    p.product_name,
    SUM(s.quantity) as total_sold,
    SUM(s.amount) as total_revenue
FROM spectrum_schema.sales s  -- External (S3)
JOIN products p               -- Internal (Redshift)
  ON s.product_id = p.product_id
WHERE s.sale_date >= '2025-01-01'
GROUP BY p.product_name
ORDER BY total_revenue DESC;
```

### Materialized Views

```sql
-- Create materialized view
CREATE MATERIALIZED VIEW sales_summary AS
SELECT 
    DATE_TRUNC('day', sale_date) as sale_day,
    product_id,
    COUNT(*) as sale_count,
    SUM(amount) as total_amount
FROM sales
GROUP BY DATE_TRUNC('day', sale_date), product_id;

-- Refresh materialized view
REFRESH MATERIALIZED VIEW sales_summary;

-- Auto-refresh (Redshift manages)
CREATE MATERIALIZED VIEW sales_summary 
AUTO REFRESH YES
AS
SELECT ...;
```

## 2.4 Amazon DynamoDB

### Table Design

**Single Table Design:**

```python
dynamodb = boto3.resource('dynamodb')

# Create table with composite key
table = dynamodb.create_table(
    TableName='ecommerce',
    KeySchema=[
        {'AttributeName': 'PK', 'KeyType': 'HASH'},   # Partition key
        {'AttributeName': 'SK', 'KeyType': 'RANGE'}   # Sort key
    ],
    AttributeDefinitions=[
        {'AttributeName': 'PK', 'AttributeType': 'S'},
        {'AttributeName': 'SK', 'AttributeType': 'S'},
        {'AttributeName': 'GSI1PK', 'AttributeType': 'S'},
        {'AttributeName': 'GSI1SK', 'AttributeType': 'S'}
    ],
    GlobalSecondaryIndexes=[{
        'IndexName': 'GSI1',
        'KeySchema': [
            {'AttributeName': 'GSI1PK', 'KeyType': 'HASH'},
            {'AttributeName': 'GSI1SK', 'KeyType': 'RANGE'}
        ],
        'Projection': {'ProjectionType': 'ALL'},
        'ProvisionedThroughput': {
            'ReadCapacityUnits': 5,
            'WriteCapacityUnits': 5
        }
    }],
    BillingMode='PAY_PER_REQUEST'  # Or 'PROVISIONED'
)

# Access patterns:
# 1. Get customer: PK=CUSTOMER#123, SK=METADATA
# 2. Get order: PK=ORDER#456, SK=METADATA
# 3. Get customer orders: PK=CUSTOMER#123, SK begins_with ORDER#
# 4. Get orders by status: GSI1PK=STATUS#pending, GSI1SK=timestamp
```

**Data Model Example:**

| PK | SK | Type | GSI1PK | GSI1SK | Attributes |
|----|----|----|--------|--------|------------|
| CUSTOMER#123 | METADATA | Customer | EMAIL#user@example.com | CUSTOMER#123 | {name, email, ...} |
| CUSTOMER#123 | ORDER#001 | Order | STATUS#pending | 2025-12-05T10:00:00Z | {amount, items, ...} |
| CUSTOMER#123 | ORDER#002 | Order | STATUS#completed | 2025-12-04T15:30:00Z | {amount, items, ...} |
| ORDER#001 | METADATA | Order | STATUS#pending | 2025-12-05T10:00:00Z | {customer_id, total, ...} |
| ORDER#001 | ITEM#1 | OrderItem | PRODUCT#789 | ORDER#001 | {product_id, quantity, ...} |

### Capacity Planning

**Read/Write Capacity Units:**

```python
# Read Capacity Units (RCU)
# 1 RCU = 1 strongly consistent read/sec (up to 4 KB)
#       = 2 eventually consistent reads/sec (up to 4 KB)

def calculate_rcu(item_size_kb, reads_per_sec, strongly_consistent=True):
    """Calculate RCUs needed"""
    # Round up to nearest 4 KB
    blocks = (item_size_kb + 3) // 4
    
    if strongly_consistent:
        return blocks * reads_per_sec
    else:
        return (blocks * reads_per_sec) / 2

# Example: 100 reads/sec, 10 KB items, eventually consistent
rcu_needed = calculate_rcu(10, 100, strongly_consistent=False)
print(f"RCUs needed: {rcu_needed}")  # Output: 150

# Write Capacity Units (WCU)
# 1 WCU = 1 write/sec (up to 1 KB)

def calculate_wcu(item_size_kb, writes_per_sec):
    """Calculate WCUs needed"""
    return item_size_kb * writes_per_sec

# Example: 50 writes/sec, 5 KB items
wcu_needed = calculate_wcu(5, 50)
print(f"WCUs needed: {wcu_needed}")  # Output: 250
```

### DynamoDB Streams

**Change Data Capture:**

```python
# Enable streams on table
table.update(
    StreamSpecification={
        'StreamEnabled': True,
        'StreamViewType': 'NEW_AND_OLD_IMAGES'  # Options: KEYS_ONLY, NEW_IMAGE, OLD_IMAGE, NEW_AND_OLD_IMAGES
    }
)

# Lambda function to process stream
import json

def lambda_handler(event, context):
    """Process DynamoDB stream events"""
    
    for record in event['Records']:
        event_name = record['eventName']  # INSERT, MODIFY, REMOVE
        
        if event_name == 'INSERT':
            new_image = record['dynamodb']['NewImage']
            process_new_item(new_image)
        
        elif event_name == 'MODIFY':
            old_image = record['dynamodb']['OldImage']
            new_image = record['dynamodb']['NewImage']
            process_update(old_image, new_image)
        
        elif event_name == 'REMOVE':
            old_image = record['dynamodb']['OldImage']
            process_deletion(old_image)
    
    return {'statusCode': 200}
```

### DynamoDB to S3 Export

```python
# Export to S3 for analytics
dynamodb = boto3.client('dynamodb')

response = dynamodb.export_table_to_point_in_time(
    TableArn='arn:aws:dynamodb:region:account:table/my-table',
    S3Bucket='my-export-bucket',
    S3Prefix='dynamodb-exports/',
    S3SseAlgorithm='AES256',
    ExportFormat='DYNAMODB_JSON',  # or 'ION'
    ExportType='FULL_EXPORT'
)

# Query exported data with Athena
# 1. Create external table pointing to export
# 2. Use Athena to query
```

## 2.5 Amazon RDS and Aurora

### RDS vs Aurora

| Feature | RDS | Aurora |
|---------|-----|--------|
| **Performance** | Standard | 5x MySQL, 3x PostgreSQL |
| **Storage** | EBS-based | Distributed, auto-scaling |
| **Replicas** | Up to 5 | Up to 15 |
| **Failover** | 1-2 minutes | <30 seconds |
| **Backtrack** | No | Yes (rewind in time) |
| **Serverless** | No | Yes (v1 and v2) |
| **Global Database** | No | Yes |

### Aurora Serverless v2

```python
rds = boto3.client('rds')

# Create Aurora Serverless v2 cluster
response = rds.create_db_cluster(
    DBClusterIdentifier='my-serverless-cluster',
    Engine='aurora-postgresql',
    EngineVersion='15.3',
    ServerlessV2ScalingConfiguration={
        'MinCapacity': 0.5,  # 0.5-128 ACUs
        'MaxCapacity': 16
    },
    EnableHttpEndpoint=True,  # Data API
    MasterUsername='admin',
    MasterUserPassword='SecurePassword123!',
    DatabaseName='mydb'
)

# Add instance to cluster
rds.create_db_instance(
    DBInstanceIdentifier='my-serverless-instance',
    DBInstanceClass='db.serverless',
    Engine='aurora-postgresql',
    DBClusterIdentifier='my-serverless-cluster'
)
```

### Read Replicas

```python
# Create read replica
rds.create_db_instance_read_replica(
    DBInstanceIdentifier='my-db-replica-1',
    SourceDBInstanceIdentifier='my-primary-db',
    DBInstanceClass='db.r5.large',
    AvailabilityZone='us-east-1b',
    PubliclyAccessible=False
)

# Application connection pattern
import psycopg2

# Write to primary
write_conn = psycopg2.connect(
    host='my-primary-db.xyz.rds.amazonaws.com',
    database='mydb',
    user='admin',
    password='password'
)

# Read from replica
read_conn = psycopg2.connect(
    host='my-db-replica-1.xyz.rds.amazonaws.com',
    database='mydb',
    user='admin',
    password='password'
)
```

## 2.6 Specialized Databases

### Amazon Timestream

**Time-Series Database:**

```python
import boto3
from datetime import datetime

timestream_write = boto3.client('timestream-write')

# Write time-series data
response = timestream_write.write_records(
    DatabaseName='IoTDatabase',
    TableName='SensorData',
    Records=[
        {
            'Time': str(int(datetime.now().timestamp() * 1000)),
            'TimeUnit': 'MILLISECONDS',
            'Dimensions': [
                {'Name': 'device_id', 'Value': 'sensor-001'},
                {'Name': 'location', 'Value': 'warehouse-a'}
            ],
            'MeasureName': 'temperature',
            'MeasureValue': '72.5',
            'MeasureValueType': 'DOUBLE'
        }
    ]
)

# Query with Timestream Query
timestream_query = boto3.client('timestream-query')

query = """
SELECT 
    device_id,
    bin(time, 5m) AS time_bucket,
    AVG(measure_value::double) AS avg_temp
FROM "IoTDatabase"."SensorData"
WHERE time BETWEEN ago(1h) AND now()
    AND measure_name = 'temperature'
GROUP BY device_id, bin(time, 5m)
ORDER BY time_bucket DESC
"""

result = timestream_query.query(QueryString=query)
```

### Amazon Neptune

**Graph Database:**

```python
# Gremlin query example (property graph)
from gremlin_python.driver import client

gremlin_client = client.Client(
    'wss://my-cluster.neptune.amazonaws.com:8182/gremlin',
    'g'
)

# Add vertices and edges
add_data = """
g.addV('person').property('name', 'Alice').property('age', 30).as('alice')
 .addV('person').property('name', 'Bob').property('age', 25).as('bob')
 .addV('product').property('name', 'Widget').property('price', 29.99).as('widget')
 .addE('knows').from('alice').to('bob')
 .addE('purchased').from('alice').to('widget').property('quantity', 2)
"""

gremlin_client.submit(add_data).all().result()

# Query: Find friends of Alice who purchased same product
query = """
g.V().has('person', 'name', 'Alice')
 .out('knows')
 .where(
   out('purchased').in('purchased').has('name', 'Alice')
 )
 .values('name')
"""

results = gremlin_client.submit(query).all().result()
```

## Key Takeaways

### Storage Selection Quick Guide

| Scenario | Solution | Why |
|----------|----------|-----|
| Petabyte-scale analytics | Redshift | MPP, columnar storage |
| Flexible ad-hoc queries | Athena + S3 | Serverless, pay per query |
| Millisecond latency | DynamoDB | NoSQL, auto-scaling |
| Complex transactions | Aurora | ACID, high performance |
| Time-series IoT data | Timestream | Purpose-built, auto-scaling |
| Recommendation engine | Neptune | Graph relationships |
| Data lake foundation | S3 + Lake Formation | Unlimited, durable |

### Cost Optimization

✅ **DO:**
- Use S3 Intelligent-Tiering for unknown access patterns
- Enable auto-scaling for DynamoDB
- Use Redshift Spectrum for infrequent data
- Implement data lifecycle policies
- Use Aurora Serverless for variable workloads

❌ **DON'T:**
- Store hot data in Glacier
- Over-provision Redshift clusters
- Use RDS for analytics workloads
- Ignore query optimization
- Skip compression

### Performance Best Practices

**Redshift:**
- Choose correct distribution and sort keys
- Use COPY for bulk loads
- Vacuum and analyze regularly
- Use columnar formats (Parquet)
- Implement workload management (WLM)

**DynamoDB:**
- Design for access patterns
- Use single-table design when possible
- Implement caching (DAX)
- Batch operations
- Use eventually consistent reads when acceptable

**S3:**
- Use appropriate storage class
- Implement multipart upload for large files
- Use S3 Select for filtering
- Enable transfer acceleration for global uploads
- Partition data logically

---

**Next:** [Domain 3: Data Operations and Support](domain-3.md)
