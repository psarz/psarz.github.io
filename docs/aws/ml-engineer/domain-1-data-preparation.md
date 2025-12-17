# Domain 1: Data Preparation for Machine Learning (ML)

## Overview
Data preparation is the foundation of successful machine learning projects. This domain covers data ingestion, transformation, feature engineering, and ensuring data integrity for ML modeling.

---

## Task Statement 1.1: Ingest and Store Data

### Knowledge Areas

#### 1. Data Formats and Ingestion Mechanisms

**Common Data Formats:**

- **Apache Parquet**
  - Columnar storage format
  - Highly efficient for analytics workloads
  - Supports complex nested data structures
  - Excellent compression and encoding schemes
  - Best for: Read-heavy operations, analytical queries
  
- **JSON (JavaScript Object Notation)**
  - Human-readable text format
  - Flexible schema (semi-structured)
  - Native support in most programming languages
  - Best for: APIs, configuration files, nested data
  
- **CSV (Comma-Separated Values)**
  - Simple, widely supported format
  - Row-based storage
  - Limited data type support
  - Best for: Simple tabular data, data exchange
  
- **Apache ORC (Optimized Row Columnar)**
  - Columnar storage format
  - Highly optimized for Hive operations
  - Built-in indexes and statistics
  - Best for: Hadoop ecosystem, large-scale data processing
  
- **Apache Avro**
  - Row-based format with schema evolution
  - Compact binary serialization
  - Schema stored with data
  - Best for: Streaming data, schema evolution scenarios
  
- **RecordIO**
  - Binary format used by SageMaker
  - Efficient for ML training
  - Supports pipe mode for streaming
  - Best for: SageMaker training jobs

**Validated vs Non-Validated Formats:**
- **Validated**: Schema enforced, type checking (Parquet, Avro, ORC)
- **Non-Validated**: Flexible schema, no type enforcement (JSON, CSV)

#### 2. Core AWS Data Sources

**Amazon S3 (Simple Storage Service)**
- Object storage service
- Virtually unlimited scalability
- 11 9's of durability (99.999999999%)
- Storage classes for different access patterns:
  - S3 Standard: Frequent access
  - S3 Intelligent-Tiering: Unknown/changing patterns
  - S3 Standard-IA: Infrequent access
  - S3 Glacier: Long-term archival
- Key features:
  - Versioning
  - Lifecycle policies
  - Server-side encryption
  - Cross-region replication

**Amazon EFS (Elastic File System)**
- Fully managed NFS file system
- Elastic scaling (grows/shrinks automatically)
- Concurrent access from multiple EC2 instances
- Best for: Shared file storage, ML training with multiple nodes
- Performance modes:
  - General Purpose: Low latency
  - Max I/O: High aggregate throughput

**Amazon FSx for NetApp ONTAP**
- Fully managed NetApp ONTAP file system
- Multi-protocol support (NFS, SMB, iSCSI)
- Advanced data management features
- Best for: Enterprise workloads, multi-protocol access

#### 3. AWS Streaming Data Sources

**Amazon Kinesis**
- Real-time data streaming platform
- Components:
  - **Kinesis Data Streams**: Collect and process data in real-time
  - **Kinesis Data Firehose**: Load streaming data into data stores
  - **Kinesis Data Analytics**: Analyze streaming data with SQL/Flink
  - **Kinesis Video Streams**: Stream video for ML processing

**Apache Flink on AWS**
- Stream processing framework
- Available on Amazon EMR or Amazon Managed Service for Apache Flink
- Stateful computations over data streams
- Event time processing and windowing

**Apache Kafka on AWS**
- Distributed event streaming platform
- Available via Amazon MSK (Managed Streaming for Apache Kafka)
- High throughput, low latency
- Durable message storage

#### 4. AWS Storage Options - Use Cases and Tradeoffs

| Storage Type | Use Case | Performance | Cost | Durability |
|-------------|----------|-------------|------|------------|
| **Amazon S3** | Object storage, data lakes | High throughput | Low | 99.999999999% |
| **Amazon EBS** | Block storage for EC2 | Very high IOPS | Medium | 99.999% |
| **Amazon EFS** | Shared file storage | Medium-High | Medium-High | 99.999999999% |
| **Amazon FSx** | Enterprise file systems | High | Medium-High | 99.999999999% |
| **Instance Store** | Temporary storage | Highest | Included | Ephemeral |

### Skills Required

#### 1. Extracting Data from AWS Storage

**Amazon S3 Optimization Techniques:**
- **S3 Transfer Acceleration**: 
  - Uses CloudFront edge locations
  - 50-500% faster transfers over long distances
  - Best for: Global uploads/downloads
  
**Amazon EBS Optimization:**
- **Provisioned IOPS (io1/io2)**:
  - Consistent, low-latency performance
  - Up to 64,000 IOPS per volume
  - Best for: I/O intensive workloads, databases
  
- **General Purpose SSD (gp3)**:
  - Balance of price and performance
  - 3,000 IOPS baseline
  - Best for: Most ML workloads

**Data Extraction Strategies:**
```python
# Example: S3 data extraction with boto3
import boto3

s3 = boto3.client('s3')

# Download file
s3.download_file('my-bucket', 'data/train.csv', '/tmp/train.csv')

# Stream large files
obj = s3.get_object(Bucket='my-bucket', Key='large-dataset.csv')
for line in obj['Body'].iter_lines():
    process_line(line)
```

#### 2. Choosing Appropriate Data Formats

**Decision Matrix:**

| Access Pattern | Recommended Format | Reason |
|---------------|-------------------|---------|
| Full table scans | Parquet, ORC | Columnar, efficient compression |
| Row-based access | Avro, CSV | Row-oriented storage |
| Schema evolution | Avro | Built-in schema versioning |
| Human readability | JSON, CSV | Text-based formats |
| ML training | RecordIO, Parquet | Optimized for SageMaker |
| Streaming | Avro, JSON | Compact, fast serialization |

**Format Selection Guidelines:**
- **Analytics queries**: Parquet or ORC (columnar benefits)
- **Transactional operations**: Avro (row-based, schema evolution)
- **Data exchange**: CSV or JSON (universal compatibility)
- **SageMaker training**: RecordIO or Parquet (performance optimized)

#### 3. Ingesting Data into SageMaker Services

**SageMaker Data Wrangler:**
```python
# Import data from S3
import sagemaker
from sagemaker import get_execution_role
from sagemaker.wrangler import DataWrangler

# Create Data Wrangler flow
# Supports: S3, Athena, Redshift, Snowflake

# Data sources:
# - Amazon S3
# - Amazon Athena
# - Amazon Redshift
# - Snowflake
# - Databricks
```

**SageMaker Feature Store:**
```python
from sagemaker.feature_store.feature_group import FeatureGroup

# Define feature group
feature_group = FeatureGroup(
    name='customer-features',
    sagemaker_session=sagemaker_session
)

# Ingest features
feature_group.ingest(
    data_frame=df,
    max_workers=3,
    wait=True
)
```

**Key Capabilities:**
- Online store: Low-latency feature retrieval (milliseconds)
- Offline store: Historical features in S3 (batch predictions)
- Feature versioning and lineage tracking
- Time-travel queries for point-in-time accuracy

#### 4. Merging Data from Multiple Sources

**AWS Glue:**
```python
# AWS Glue ETL job example
import sys
from awsglue.transforms import *
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext
from awsglue.context import GlueContext
from awsglue.job import Job

# Initialize
glueContext = GlueContext(SparkContext.getOrCreate())
spark = glueContext.spark_session

# Read from multiple sources
datasource1 = glueContext.create_dynamic_frame.from_catalog(
    database="mydb", table_name="table1"
)
datasource2 = glueContext.create_dynamic_frame.from_catalog(
    database="mydb", table_name="table2"
)

# Join data
joined_data = Join.apply(datasource1, datasource2, 'id', 'id')

# Write result
glueContext.write_dynamic_frame.from_options(
    joined_data,
    connection_type="s3",
    connection_options={"path": "s3://output-bucket/merged/"},
    format="parquet"
)
```

**Apache Spark on EMR:**
```python
from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("DataMerge").getOrCreate()

# Read from multiple sources
df1 = spark.read.parquet("s3://bucket1/data/")
df2 = spark.read.csv("s3://bucket2/data/", header=True)
df3 = spark.read.json("s3://bucket3/data/")

# Merge strategies
merged = df1.join(df2, on="key", how="inner")
union = df1.union(df2)  # Same schema required
```

#### 5. Troubleshooting Data Ingestion Issues

**Capacity and Scalability Issues:**

**Problem: S3 Performance Bottlenecks**
- **Solution**: 
  - Use S3 prefix randomization (avoid sequential keys)
  - Enable S3 Transfer Acceleration
  - Use multipart uploads for large files
  - Implement parallelization

**Problem: Kinesis Throttling**
- **Symptoms**: `ProvisionedThroughputExceededException`
- **Solution**:
  - Increase shard count
  - Implement exponential backoff
  - Use Kinesis Data Firehose for automatic scaling

**Problem: EBS IOPS Limits**
- **Solution**:
  - Upgrade to io2 volumes
  - Increase provisioned IOPS
  - Use EBS-optimized instances
  - Implement RAID 0 for higher throughput

**Problem: Glue Job Failures**
- **Common Issues**:
  - Out of memory: Increase DPU (Data Processing Units)
  - Schema mismatches: Use ResolveChoice transform
  - Timeout: Break into smaller jobs or increase timeout

#### 6. Storage Decisions: Cost, Performance, and Structure

**Decision Framework:**

**For Structured Data:**
- **High performance needed**: Amazon RDS (OLTP) or Redshift (OLAP)
- **Cost-sensitive**: Amazon S3 with Athena queries
- **Real-time access**: DynamoDB

**For Unstructured Data:**
- **Default choice**: Amazon S3
- **Shared access needed**: Amazon EFS
- **High IOPS required**: Amazon EBS (attached to EC2)

**For Semi-Structured Data:**
- **Analytics**: S3 + AWS Glue + Athena
- **Real-time processing**: Kinesis + Lambda
- **Search capabilities**: OpenSearch Service

**Cost Optimization Strategies:**
- Use S3 Intelligent-Tiering for unknown access patterns
- Implement S3 lifecycle policies to move old data to Glacier
- Use spot instances for EMR clusters
- Compress data (Parquet/ORC provide 75%+ compression)
- Set up S3 bucket policies to prevent unnecessary transfers

---

## Task Statement 1.2: Transform Data and Perform Feature Engineering

### Knowledge Areas

#### 1. Data Cleaning and Transformation Techniques

**Detecting and Treating Outliers:**

**Detection Methods:**
- **Statistical Methods**:
  - Z-score: Values > 3 standard deviations from mean
  - IQR (Interquartile Range): Values outside Q1-1.5×IQR to Q3+1.5×IQR
  - Modified Z-score: Using median absolute deviation (robust to outliers)

- **Visualization Methods**:
  - Box plots
  - Scatter plots
  - Histograms

**Treatment Strategies:**
```python
# Z-score method
from scipy import stats
import numpy as np

z_scores = np.abs(stats.zscore(df['column']))
df_no_outliers = df[(z_scores < 3)]

# IQR method
Q1 = df['column'].quantile(0.25)
Q3 = df['column'].quantile(0.75)
IQR = Q3 - Q1
df_filtered = df[
    (df['column'] >= Q1 - 1.5 * IQR) & 
    (df['column'] <= Q3 + 1.5 * IQR)
]

# Capping (Winsorization)
lower_bound = df['column'].quantile(0.01)
upper_bound = df['column'].quantile(0.99)
df['column_capped'] = df['column'].clip(lower_bound, upper_bound)
```

**Imputing Missing Data:**

**Strategies:**
1. **Deletion**:
   - Listwise: Remove entire row if any value missing
   - Pairwise: Use available data for each calculation
   
2. **Statistical Imputation**:
   - Mean/Median: For numerical data
   - Mode: For categorical data
   - Forward fill/Backward fill: For time-series
   
3. **Advanced Imputation**:
   - KNN imputation: Use similar records
   - MICE (Multiple Imputation by Chained Equations)
   - Deep learning: Autoencoder-based imputation

```python
# Simple imputation
df['column'].fillna(df['column'].mean(), inplace=True)
df['category'].fillna(df['category'].mode()[0], inplace=True)

# Scikit-learn imputation
from sklearn.impute import SimpleImputer, KNNImputer

# Mean imputation
imputer = SimpleImputer(strategy='mean')
df_imputed = imputer.fit_transform(df)

# KNN imputation
knn_imputer = KNNImputer(n_neighbors=5)
df_imputed = knn_imputer.fit_transform(df)
```

**Combining Data:**
- **Concatenation**: Stack dataframes vertically or horizontally
- **Joining**: Merge based on key columns
- **Aggregation**: Group and summarize data

```python
# Combining examples
import pandas as pd

# Concatenate
combined = pd.concat([df1, df2], axis=0)  # Vertical
combined = pd.concat([df1, df2], axis=1)  # Horizontal

# Join/Merge
merged = pd.merge(df1, df2, on='key', how='inner')  # inner, outer, left, right

# Aggregate
grouped = df.groupby('category').agg({
    'sales': 'sum',
    'quantity': 'mean',
    'price': ['min', 'max']
})
```

**Deduplication:**
```python
# Remove exact duplicates
df_unique = df.drop_duplicates()

# Remove based on specific columns
df_unique = df.drop_duplicates(subset=['id', 'timestamp'], keep='first')

# Fuzzy matching for near-duplicates
from fuzzywuzzy import fuzz
# Compare strings and remove similar ones
```

#### 2. Feature Engineering Techniques

**Data Scaling and Standardization:**

**Normalization (Min-Max Scaling):**
- Scales data to [0, 1] range
- Formula: $X_{scaled} = \frac{X - X_{min}}{X_{max} - X_{min}}$
- Use when: Distribution is not Gaussian, need bounded values

**Standardization (Z-score Scaling):**
- Centers data around mean=0, std=1
- Formula: $X_{standardized} = \frac{X - \mu}{\sigma}$
- Use when: Data is normally distributed, for algorithms sensitive to scale

**Robust Scaling:**
- Uses median and IQR instead of mean and std
- Less sensitive to outliers
- Formula: $X_{robust} = \frac{X - median}{IQR}$

```python
from sklearn.preprocessing import MinMaxScaler, StandardScaler, RobustScaler

# Normalization
scaler = MinMaxScaler()
df_normalized = scaler.fit_transform(df)

# Standardization
scaler = StandardScaler()
df_standardized = scaler.fit_transform(df)

# Robust Scaling
scaler = RobustScaler()
df_robust = scaler.fit_transform(df)
```

**Feature Splitting:**
- Extract components from complex features
- Examples:
  - DateTime: Extract year, month, day, hour, day_of_week, is_weekend
  - Text: Extract length, word count, special characters count
  - URLs: Extract domain, path, parameters

```python
# DateTime splitting
df['year'] = df['timestamp'].dt.year
df['month'] = df['timestamp'].dt.month
df['day_of_week'] = df['timestamp'].dt.dayofweek
df['hour'] = df['timestamp'].dt.hour
df['is_weekend'] = df['timestamp'].dt.dayofweek.isin([5, 6]).astype(int)

# Name splitting
df[['first_name', 'last_name']] = df['full_name'].str.split(' ', expand=True)
```

**Binning (Discretization):**
- Convert continuous variables to discrete bins
- Types:
  - Equal-width binning: Same range for each bin
  - Equal-frequency binning: Same number of samples per bin
  - Custom binning: Domain-specific boundaries

```python
# Equal-width binning
df['age_group'] = pd.cut(df['age'], bins=5, labels=['Very Young', 'Young', 'Middle', 'Senior', 'Elder'])

# Custom binning
bins = [0, 18, 35, 50, 65, 100]
labels = ['Child', 'Young Adult', 'Adult', 'Middle Age', 'Senior']
df['age_category'] = pd.cut(df['age'], bins=bins, labels=labels)

# Equal-frequency binning
df['income_quartile'] = pd.qcut(df['income'], q=4, labels=['Q1', 'Q2', 'Q3', 'Q4'])
```

**Log Transformation:**
- Reduce skewness in right-skewed distributions
- Transform multiplicative relationships to additive
- Handle wide range of values

```python
import numpy as np

# Log transformation
df['log_income'] = np.log1p(df['income'])  # log1p = log(1+x), handles zeros

# Square root transformation
df['sqrt_value'] = np.sqrt(df['value'])

# Box-Cox transformation
from scipy.stats import boxcox
df['boxcox_value'], lambda_param = boxcox(df['value'])
```

**Normalization (Vector Normalization):**
- Scale individual samples to have unit norm
- Types: L1 (Manhattan), L2 (Euclidean)
- Use case: Text features, neural networks

```python
from sklearn.preprocessing import Normalizer

# L2 normalization
normalizer = Normalizer(norm='l2')
df_normalized = normalizer.fit_transform(df)
```

#### 3. Encoding Techniques

**One-Hot Encoding:**
- Creates binary column for each category
- No ordinal relationship assumed
- Can cause high dimensionality (curse of dimensionality)

```python
# Pandas
df_encoded = pd.get_dummies(df, columns=['category'], prefix='cat')

# Scikit-learn
from sklearn.preprocessing import OneHotEncoder

encoder = OneHotEncoder(sparse=False, handle_unknown='ignore')
encoded = encoder.fit_transform(df[['category']])
```

**Binary Encoding:**
- Convert categories to binary numbers
- More compact than one-hot for high cardinality
- Example: 7 categories → 3 binary columns (instead of 7 one-hot)

```python
import category_encoders as ce

encoder = ce.BinaryEncoder(cols=['category'])
df_encoded = encoder.fit_transform(df)
```

**Label Encoding:**
- Assign integer to each category
- Use when: Ordinal relationship exists (e.g., Low=0, Medium=1, High=2)
- ⚠️ Warning: Don't use for nominal data with tree-based models

```python
from sklearn.preprocessing import LabelEncoder

encoder = LabelEncoder()
df['category_encoded'] = encoder.fit_transform(df['category'])

# Ordinal encoding with specified order
from sklearn.preprocessing import OrdinalEncoder

encoder = OrdinalEncoder(categories=[['Low', 'Medium', 'High']])
df_encoded = encoder.fit_transform(df[['rating']])
```

**Advanced Encoding Techniques:**

**Target Encoding (Mean Encoding):**
- Replace category with mean of target variable
- Risk of overfitting (use cross-validation)

```python
import category_encoders as ce

encoder = ce.TargetEncoder(cols=['category'])
df_encoded = encoder.fit_transform(df['category'], df['target'])
```

**Frequency Encoding:**
```python
freq_map = df['category'].value_counts(normalize=True).to_dict()
df['category_freq'] = df['category'].map(freq_map)
```

**Tokenization (for Text):**
```python
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer

# Bag of Words
vectorizer = CountVectorizer(max_features=1000)
bow_features = vectorizer.fit_transform(df['text'])

# TF-IDF
tfidf = TfidfVectorizer(max_features=1000)
tfidf_features = tfidf.fit_transform(df['text'])

# Word embeddings
from transformers import AutoTokenizer, AutoModel

tokenizer = AutoTokenizer.from_pretrained('bert-base-uncased')
tokens = tokenizer(df['text'].tolist(), padding=True, truncation=True, return_tensors='pt')
```

#### 4. Tools for Data Transformation

**SageMaker Data Wrangler:**
- Visual interface for data preparation
- 300+ built-in transformations
- Key features:
  - Data quality insights
  - Quick model evaluation
  - Export to Python, Spark, or SageMaker Pipeline
  - Integration with SageMaker Feature Store

**Common Transformations in Data Wrangler:**
- Handle missing values
- Manage outliers
- Encode categorical variables
- Scale and normalize
- Process text (tokenization, vectorization)
- Handle datetime features
- Generate feature importance reports

**AWS Glue:**
- Serverless ETL service
- Built-in transformations:
  - ApplyMapping: Change schema
  - DropFields: Remove columns
  - Filter: Filter rows
  - Join: Combine datasets
  - Map: Custom transformations
- Supports Python and Scala
- Glue DataBrew for visual data preparation

**AWS Glue DataBrew:**
- Visual data preparation tool
- 250+ pre-built transformations
- Data quality rules
- Profile data for insights
- No coding required

**Example Transformations:**
```python
# AWS Glue transformation
from awsglue.transforms import *

# Drop fields
dropfields = DropFields.apply(
    frame=datasource,
    paths=["unnecessary_column"]
)

# Apply mapping (rename/change types)
applymapping = ApplyMapping.apply(
    frame=datasource,
    mappings=[
        ("old_name", "string", "new_name", "string"),
        ("age", "string", "age", "int")
    ]
)

# Filter
filtered = Filter.apply(
    frame=datasource,
    f=lambda x: x["age"] > 18
)
```

#### 5. Services for Streaming Data Transformation

**AWS Lambda:**
- Serverless compute for event-driven transformations
- Triggered by Kinesis, S3, DynamoDB Streams
- Sub-second processing latency
- Automatic scaling

```python
# Lambda function for Kinesis stream processing
import base64
import json

def lambda_handler(event, context):
    output = []
    
    for record in event['Records']:
        # Decode data
        payload = base64.b64decode(record['kinesis']['data'])
        data = json.loads(payload)
        
        # Transform data
        transformed = {
            'id': data['id'],
            'value': data['value'] * 2,  # Example transformation
            'timestamp': data['timestamp']
        }
        
        # Encode for output
        output_record = {
            'recordId': record['recordId'],
            'result': 'Ok',
            'data': base64.b64encode(json.dumps(transformed).encode()).decode()
        }
        output.append(output_record)
    
    return {'records': output}
```

**Apache Spark Streaming:**
- Micro-batch processing
- Available on EMR or AWS Glue
- Rich transformation APIs

```python
from pyspark.sql import SparkSession
from pyspark.sql.functions import *

spark = SparkSession.builder.appName("StreamProcessing").getOrCreate()

# Read stream
stream_df = spark.readStream \
    .format("kinesis") \
    .option("streamName", "my-stream") \
    .option("region", "us-east-1") \
    .load()

# Transform
transformed = stream_df \
    .withColumn("value", col("value").cast("double")) \
    .withColumn("timestamp", current_timestamp()) \
    .filter(col("value") > 0)

# Write stream
query = transformed.writeStream \
    .format("parquet") \
    .option("path", "s3://output-bucket/streaming/") \
    .option("checkpointLocation", "s3://checkpoint/") \
    .start()
```

#### 6. Data Annotation and Labeling

**Amazon SageMaker Ground Truth:**
- Managed data labeling service
- Supports:
  - Image classification
  - Object detection (bounding boxes)
  - Semantic segmentation
  - Text classification
  - Named entity recognition
  - Video classification

**Key Features:**
- **Automated data labeling**: ML model labels data, humans verify
- **Active learning**: Prioritizes difficult examples
- **Workforce options**:
  - Amazon Mechanical Turk
  - Private workforce (your team)
  - Third-party vendors
- **Quality control**: Multiple workers, consensus, validation

**Ground Truth Plus:**
- Fully managed service
- Expert workforce provided by AWS
- No ML expertise required
- Custom workflows

**Amazon Mechanical Turk:**
- Crowdsourcing marketplace
- Access to global workforce
- Pay per task (HIT - Human Intelligence Task)
- Use for: Simple labeling, data collection, surveys

### Skills Required

#### 1. Transforming Data with AWS Tools

**AWS Glue Example:**
```python
import sys
from awsglue.transforms import *
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext
from awsglue.context import GlueContext
from awsglue.job import Job
from awsglue.dynamicframe import DynamicFrame
from pyspark.sql.functions import *

# Initialize
args = getResolvedOptions(sys.argv, ['JOB_NAME'])
sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)
job.init(args['JOB_NAME'], args)

# Read data
datasource = glueContext.create_dynamic_frame.from_catalog(
    database="mydb",
    table_name="raw_data"
)

# Transform
# 1. Convert to DataFrame for complex operations
df = datasource.toDF()

# 2. Data cleaning
df = df.dropna(subset=['critical_column'])
df = df.filter(col('value') > 0)

# 3. Feature engineering
df = df.withColumn('log_value', log1p(col('value')))
df = df.withColumn('year', year(col('timestamp')))
df = df.withColumn('is_weekend', 
    when(dayofweek(col('timestamp')).isin([1, 7]), 1).otherwise(0))

# 4. Convert back to DynamicFrame
dynamic_frame = DynamicFrame.fromDF(df, glueContext, "transformed")

# Write output
glueContext.write_dynamic_frame.from_options(
    frame=dynamic_frame,
    connection_type="s3",
    connection_options={"path": "s3://output-bucket/transformed/"},
    format="parquet"
)

job.commit()
```

**SageMaker Data Wrangler Workflow:**
1. Import data from various sources
2. Apply transformations visually or with code
3. Analyze data quality and distributions
4. Generate insights and feature importance
5. Export to:
   - SageMaker Pipeline
   - Python code
   - Feature Store
   - S3

#### 2. Creating and Managing Features

**SageMaker Feature Store:**
```python
from sagemaker.feature_store.feature_group import FeatureGroup
from sagemaker.feature_store.feature_definition import FeatureDefinition
from sagemaker.feature_store.feature_definition import FeatureTypeEnum
import time

# Define feature definitions
feature_definitions = [
    FeatureDefinition(feature_name='customer_id', feature_type=FeatureTypeEnum.STRING),
    FeatureDefinition(feature_name='age', feature_type=FeatureTypeEnum.INTEGRAL),
    FeatureDefinition(feature_name='income', feature_type=FeatureTypeEnum.FRACTIONAL),
    FeatureDefinition(feature_name='event_time', feature_type=FeatureTypeEnum.STRING)
]

# Create feature group
feature_group_name = 'customer-features'
feature_group = FeatureGroup(
    name=feature_group_name,
    feature_definitions=feature_definitions,
    sagemaker_session=sagemaker_session
)

# Create online and offline stores
feature_group.create(
    s3_uri=f's3://{bucket}/feature-store/{feature_group_name}',
    record_identifier_name='customer_id',
    event_time_feature_name='event_time',
    role_arn=role,
    enable_online_store=True
)

# Ingest data
import pandas as pd
import time

df['event_time'] = pd.Timestamp.now().isoformat()

feature_group.ingest(
    data_frame=df,
    max_workers=3,
    wait=True
)

# Retrieve features (online)
record = feature_group.get_record(record_identifier_value_as_string='customer_123')

# Query features (offline)
query = feature_group.athena_query()
table = query.table_name
query_string = f'SELECT * FROM "{table}" WHERE customer_id = \'customer_123\''
query.run(query_string, output_location=f's3://{bucket}/query-results/')
query.wait()
df = query.as_dataframe()
```

**Feature Store Best Practices:**
- Use online store for real-time inference
- Use offline store for training and batch inference
- Implement feature versioning
- Document feature definitions
- Monitor feature drift
- Implement access controls

#### 3. Validating and Labeling Data

**SageMaker Ground Truth Labeling Job:**
```python
import sagemaker

# Create labeling job
sagemaker_client = boto3.client('sagemaker')

response = sagemaker_client.create_labeling_job(
    LabelingJobName='image-classification-job',
    LabelAttributeName='class',
    InputConfig={
        'DataSource': {
            'S3DataSource': {
                'ManifestS3Uri': 's3://bucket/input-manifest.json'
            }
        }
    },
    OutputConfig={
        'S3OutputPath': 's3://bucket/output/'
    },
    RoleArn=role,
    HumanTaskConfig={
        'WorkteamArn': workteam_arn,
        'UiConfig': {
            'UiTemplateS3Uri': 's3://bucket/ui-template.html'
        },
        'PreHumanTaskLambdaArn': pre_lambda_arn,
        'TaskTitle': 'Classify images',
        'TaskDescription': 'Select the category for each image',
        'NumberOfHumanWorkersPerDataObject': 3,
        'TaskTimeLimitInSeconds': 600,
        'AnnotationConsolidationConfig': {
            'AnnotationConsolidationLambdaArn': consolidation_lambda_arn
        }
    }
)
```

**Input Manifest Format:**
```json
{
  "source-ref": "s3://bucket/images/image1.jpg"
}
{
  "source-ref": "s3://bucket/images/image2.jpg"
}
```

**Automated Data Labeling:**
- Ground Truth trains a model on labeled data
- Model automatically labels confident predictions
- Uncertain predictions sent to humans
- Reduces labeling costs by up to 70%

---

## Task Statement 1.3: Ensure Data Integrity and Prepare Data for Modeling

### Knowledge Areas

#### 1. Pre-Training Bias Metrics

**For Numeric Data:**

**Class Imbalance (CI):**
- Measures imbalance in dataset composition
- Formula: $CI = \frac{n_a - n_d}{n_a + n_d}$
  - $n_a$: advantaged class samples
  - $n_d$: disadvantaged class samples
- Range: [-1, 1]
- Interpretation:
  - Positive: Advantaged class overrepresented
  - Negative: Disadvantaged class overrepresented
  - Zero: Perfect balance

**Difference in Proportions of Labels (DPL):**
- Compares positive outcome rates across groups
- Formula: $DPL = \frac{n_a^{(1)}}{n_a} - \frac{n_d^{(1)}}{n_d}$
  - $n_a^{(1)}$: advantaged class with positive label
  - $n_d^{(1)}$: disadvantaged class with positive label
- Range: [-1, 1]
- Interpretation:
  - Positive: Advantaged group has higher positive rate
  - Negative: Disadvantaged group has higher positive rate
  - Zero: Equal positive rates

**Kullback-Leibler (KL) Divergence:**
- Measures how label distributions differ between groups
- Formula: $KL(P_a || P_d) = \sum_y P_a(y) \log \frac{P_a(y)}{P_d(y)}$
- Range: [0, +∞)
- Interpretation:
  - 0: Identical distributions
  - Higher: More divergence

**Jensen-Shannon (JS) Divergence:**
- Symmetric version of KL divergence
- Formula: $JS = \frac{1}{2}[KL(P_a || P) + KL(P_d || P)]$
- Range: [0, ln(2)]
- More stable than KL divergence

**For Text Data:**

Additional considerations:
- Word distribution bias
- Sentiment bias
- Representation bias
- Association bias (e.g., gender-profession associations)

**For Image Data:**

- Demographic parity
- Representation across categories
- Visual attribute balance
- Spatial distribution bias

#### 2. Strategies to Address Class Imbalance

**Resampling Techniques:**

**Oversampling (Minority Class):**
- **Random Oversampling**: Duplicate minority samples
- **SMOTE (Synthetic Minority Over-sampling Technique)**:
  - Creates synthetic examples
  - Interpolates between minority samples
  - Formula: $x_{new} = x_i + \lambda \times (x_{nn} - x_i)$
  - $\lambda \in [0,1]$, $x_{nn}$ is nearest neighbor

```python
from imblearn.over_sampling import SMOTE, RandomOverSampler

# SMOTE
smote = SMOTE(sampling_strategy='minority')
X_resampled, y_resampled = smote.fit_resample(X, y)

# Random oversampling
ros = RandomOverSampler(random_state=42)
X_resampled, y_resampled = ros.fit_resample(X, y)
```

**Undersampling (Majority Class):**
- **Random Undersampling**: Remove majority samples
- **Tomek Links**: Remove borderline majority samples
- **Cluster Centroids**: Replace clusters with centroids

```python
from imblearn.under_sampling import RandomUnderSampler, TomekLinks

# Random undersampling
rus = RandomUnderSampler(random_state=42)
X_resampled, y_resampled = rus.fit_resample(X, y)

# Tomek Links
tomek = TomekLinks()
X_resampled, y_resampled = tomek.fit_resample(X, y)
```

**Combined Methods:**
```python
from imblearn.combine import SMOTETomek

# SMOTE + Tomek Links
smt = SMOTETomek(random_state=42)
X_resampled, y_resampled = smt.fit_resample(X, y)
```

**Synthetic Data Generation:**

**For Tabular Data:**
- **CTGAN (Conditional Tabular GAN)**: Deep learning approach
- **TVAE (Tabular Variational Autoencoder)**
- **Gaussian Copula**: Statistical approach

**For Image Data:**
- **Data Augmentation**:
  - Rotation, flipping, scaling
  - Color jittering
  - Cropping, padding
  - Mixup, CutMix
  
```python
from torchvision import transforms

transform = transforms.Compose([
    transforms.RandomHorizontalFlip(),
    transforms.RandomRotation(10),
    transforms.ColorJitter(brightness=0.2, contrast=0.2),
    transforms.RandomCrop(224),
    transforms.ToTensor()
])
```

- **GANs (Generative Adversarial Networks)**
- **Diffusion Models**

**For Text Data:**
- Back-translation
- Synonym replacement
- Random insertion/deletion
- Paraphrasing with language models

**Algorithmic Approaches:**
- **Class weights**: Penalize misclassification of minority class
- **Focal loss**: Focus on hard examples
- **Ensemble methods**: Combine multiple models

```python
from sklearn.utils.class_weight import compute_class_weight

# Compute class weights
class_weights = compute_class_weight(
    class_weight='balanced',
    classes=np.unique(y),
    y=y
)

# Use in scikit-learn
from sklearn.ensemble import RandomForestClassifier
clf = RandomForestClassifier(class_weight='balanced')

# Use in deep learning (PyTorch)
import torch.nn as nn
criterion = nn.CrossEntropyLoss(weight=torch.tensor(class_weights))
```

#### 3. Data Encryption Techniques

**Encryption at Rest:**

**S3 Server-Side Encryption:**
- **SSE-S3**: S3-managed keys
  - Default encryption
  - AES-256
  - No additional cost
  
- **SSE-KMS**: AWS KMS-managed keys
  - Fine-grained access control
  - Audit trail in CloudTrail
  - Envelope encryption
  
- **SSE-C**: Customer-provided keys
  - You manage keys
  - AWS encrypts/decrypts

**Client-Side Encryption:**
- Encrypt before uploading to AWS
- Full control over keys and encryption process

**EBS Encryption:**
- AES-256 encryption
- Transparent to applications
- Minimal performance impact

**RDS Encryption:**
- AES-256 encryption
- Encrypts: Database, backups, snapshots, replicas
- Must be enabled at creation time

**Encryption in Transit:**

**TLS/SSL:**
- HTTPS for API calls
- SSL for database connections
- TLS 1.2+ recommended

**VPN:**
- AWS VPN for site-to-site
- AWS Client VPN for remote access

#### 4. Data Classification, Anonymization, and Masking

**Data Classification:**

**Sensitivity Levels:**
1. **Public**: No protection needed
2. **Internal**: Company confidential
3. **Confidential**: Business-critical
4. **Restricted**: Highly sensitive (PII, PHI)

**AWS Tools:**
- **Amazon Macie**: Discovers and classifies sensitive data in S3
  - PII detection
  - Financial data
  - Credentials
  - Automated classification with ML

**Data Anonymization:**

**Techniques:**

1. **Data Masking**:
   - Replace sensitive data with fictitious but realistic data
   - Preserves format and data type
   
   ```python
   # Example: Mask email
   def mask_email(email):
       username, domain = email.split('@')
       return f"{username[0]}***@{domain}"
   
   # Example: Mask phone
   def mask_phone(phone):
       return f"XXX-XXX-{phone[-4:]}"
   ```

2. **Tokenization**:
   - Replace sensitive data with random tokens
   - Maintain mapping in secure vault
   - Reversible

3. **Pseudonymization**:
   - Replace identifiers with pseudonyms
   - Consistent across dataset
   - Can be reversed with key

4. **Generalization**:
   - Replace specific values with ranges
   - Example: Age 34 → Age 30-40
   - Reduces precision to protect privacy

5. **Perturbation**:
   - Add noise to numerical data
   - Preserves statistical properties
   - Differential privacy

6. **K-Anonymity**:
   - Each record indistinguishable from k-1 others
   - Suppression and generalization

**AWS Glue DataBrew for Masking:**
```python
# DataBrew transformations
# - Redact: Remove sensitive data
# - Substitute: Replace with placeholder
# - Encrypt: Use cryptographic encryption
# - Hash: One-way hashing
# - Shuffle: Randomize within column
```

**Data Masking in AWS:**
- **AWS DMS (Database Migration Service)**: Mask during migration
- **AWS Glue**: Custom masking in ETL jobs
- **AWS Glue DataBrew**: Visual masking operations

#### 5. Compliance Requirements

**PII (Personally Identifiable Information):**
- Examples: Name, email, phone, SSN, address
- Regulations: GDPR, CCPA, HIPAA
- Requirements:
  - Consent for collection
  - Right to access/delete
  - Breach notification
  - Data minimization

**PHI (Protected Health Information):**
- Subset of PII related to health
- HIPAA compliance required
- Includes:
  - Medical records
  - Health insurance info
  - Prescription data
  - Biometric data

**Data Residency:**
- Data must remain in specific geographic location
- AWS Regions and Availability Zones
- Considerations:
  - Data sovereignty laws
  - Industry regulations
  - Customer requirements

**AWS Compliance Services:**
- **AWS Artifact**: Access compliance reports
- **AWS Config**: Monitor compliance
- **AWS Security Hub**: Centralized security findings
- **AWS CloudTrail**: Audit API calls

**Compliance Frameworks:**
- GDPR (Europe)
- CCPA (California)
- HIPAA (Healthcare, US)
- PCI DSS (Payment cards)
- SOC 2 (Security controls)
- ISO 27001 (Information security)

### Skills Required

#### 1. Validating Data Quality

**AWS Glue DataBrew:**
```python
# Create data quality rules in DataBrew
# - Completeness: Check for missing values
# - Uniqueness: Check for duplicates
# - Validity: Check data types and formats
# - Consistency: Check cross-field rules
# - Accuracy: Check against reference data
```

**Profile Report Features:**
- Column statistics (mean, median, std)
- Missing value analysis
- Correlation matrix
- Distribution plots
- Outlier detection
- Data type inference

**AWS Glue Data Quality:**
```python
# Define data quality rules
rules = [
    "RowCount > 1000",
    "IsComplete 'customer_id'",
    "IsUnique 'customer_id'",
    "ColumnValues 'age' >= 0",
    "ColumnValues 'age' <= 120",
    "ColumnDataType 'email' = 'String'",
    "ColumnValues 'status' in ['active', 'inactive']"
]

# Evaluate data quality
from awsglue.dataqualit import DataQualityEvaluation

quality_result = DataQualityEvaluation().evaluate(
    datasource=dynamic_frame,
    rules=rules
)

# Check results
if quality_result.failed_rules:
    print(f"Failed rules: {quality_result.failed_rules}")
```

**Custom Validation:**
```python
import pandas as pd
import numpy as np

def validate_data_quality(df):
    report = {}
    
    # Check missing values
    report['missing_values'] = df.isnull().sum().to_dict()
    
    # Check duplicates
    report['duplicate_rows'] = df.duplicated().sum()
    
    # Check data types
    report['data_types'] = df.dtypes.to_dict()
    
    # Check value ranges
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    report['value_ranges'] = {
        col: {'min': df[col].min(), 'max': df[col].max()}
        for col in numeric_cols
    }
    
    # Check outliers (Z-score method)
    from scipy import stats
    report['outliers'] = {}
    for col in numeric_cols:
        z_scores = np.abs(stats.zscore(df[col].dropna()))
        report['outliers'][col] = (z_scores > 3).sum()
    
    return report

# Run validation
quality_report = validate_data_quality(df)
print(quality_report)
```

#### 2. Identifying and Mitigating Bias

**Amazon SageMaker Clarify:**

**Pre-training Bias Detection:**
```python
from sagemaker import clarify

# Configure Clarify
clarify_processor = clarify.SageMakerClarifyProcessor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    sagemaker_session=session
)

# Bias configuration
bias_config = clarify.BiasConfig(
    label_values_or_threshold=[1],
    facet_name='gender',  # Sensitive attribute
    facet_values_or_threshold=[0],  # Reference group
    group_name='age_group'
)

# Data configuration
data_config = clarify.DataConfig(
    s3_data_input_path='s3://bucket/data.csv',
    s3_output_path='s3://bucket/clarify-output/',
    label='target',
    headers=df.columns.tolist(),
    dataset_type='text/csv'
)

# Run bias analysis
clarify_processor.run_pre_training_bias(
    data_config=data_config,
    bias_config=bias_config
)
```

**Bias Metrics Computed:**
- Class Imbalance (CI)
- Difference in Proportions of Labels (DPL)
- Kullback-Leibler Divergence (KL)
- Jensen-Shannon Divergence (JS)
- Lp-norm (LP)
- Total Variation Distance (TVD)
- Kolmogorov-Smirnov (KS)
- Conditional Demographic Disparity (CDD)

**Post-training Bias Detection:**
```python
# Model configuration
model_config = clarify.ModelConfig(
    model_name='my-model',
    instance_type='ml.m5.xlarge',
    instance_count=1,
    content_type='text/csv',
    accept_type='application/json'
)

# Predictions configuration
predictions_config = clarify.ModelPredictedLabelConfig(
    probability_threshold=0.5
)

# Run post-training bias
clarify_processor.run_post_training_bias(
    data_config=data_config,
    bias_config=bias_config,
    model_config=model_config,
    model_predicted_label_config=predictions_config
)
```

**Types of Bias:**

1. **Selection Bias**: Non-representative sample
   - Mitigation: Stratified sampling, collect more diverse data

2. **Measurement Bias**: Errors in data collection
   - Mitigation: Improve measurement tools, calibrate instruments

3. **Historical Bias**: Bias in historical data
   - Mitigation: Reweight samples, synthetic data generation

4. **Aggregation Bias**: Wrong level of granularity
   - Mitigation: Segment analysis, subgroup modeling

5. **Representation Bias**: Underrepresentation of groups
   - Mitigation: Oversampling, targeted data collection

#### 3. Preparing Data to Reduce Prediction Bias

**Dataset Splitting:**

**Best Practices:**
- **Training set**: 70-80% of data
- **Validation set**: 10-15% of data
- **Test set**: 10-15% of data

**Stratified Splitting:**
- Maintains class distribution across splits
- Important for imbalanced datasets

```python
from sklearn.model_selection import train_test_split

# Stratified split
X_train, X_temp, y_train, y_temp = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42
)

X_val, X_test, y_val, y_test = train_test_split(
    X_temp, y_temp, test_size=0.5, stratify=y_temp, random_state=42
)
```

**Time-Series Splitting:**
```python
from sklearn.model_selection import TimeSeriesSplit

tscv = TimeSeriesSplit(n_splits=5)

for train_index, test_index in tscv.split(X):
    X_train, X_test = X[train_index], X[test_index]
    y_train, y_test = y[train_index], y[test_index]
```

**Shuffling:**

**Purpose:**
- Remove ordering bias
- Ensure IID (Independent and Identically Distributed) assumption

**When to Shuffle:**
- Before training (always)
- Between epochs (optional, but recommended)
- Not for time-series data

```python
from sklearn.utils import shuffle

# Shuffle data
X_shuffled, y_shuffled = shuffle(X, y, random_state=42)

# In PyTorch DataLoader
from torch.utils.data import DataLoader

train_loader = DataLoader(
    dataset,
    batch_size=32,
    shuffle=True  # Shuffles each epoch
)
```

**Data Augmentation:**

**For Images:**
```python
import torchvision.transforms as transforms

# Augmentation pipeline
augmentation = transforms.Compose([
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(degrees=15),
    transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
    transforms.RandomResizedCrop(224, scale=(0.8, 1.0)),
    transforms.RandomAffine(degrees=0, translate=(0.1, 0.1)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])
```

**For Text:**
```python
import nlpaug.augmenter.word as naw

# Synonym replacement
aug = naw.SynonymAug(aug_src='wordnet')
augmented_text = aug.augment(text)

# Back translation
aug = naw.BackTranslationAug(
    from_model_name='facebook/wmt19-en-de',
    to_model_name='facebook/wmt19-de-en'
)
augmented_text = aug.augment(text)
```

**For Audio:**
```python
import audiomentations as am

# Audio augmentation
augment = am.Compose([
    am.AddGaussianNoise(min_amplitude=0.001, max_amplitude=0.015, p=0.5),
    am.TimeStretch(min_rate=0.8, max_rate=1.25, p=0.5),
    am.PitchShift(min_semitones=-4, max_semitones=4, p=0.5),
    am.Shift(min_fraction=-0.5, max_fraction=0.5, p=0.5)
])

augmented_audio = augment(audio, sample_rate)
```

**Benefits of Augmentation:**
- Increases dataset size
- Improves model generalization
- Reduces overfitting
- Adds robustness to variations

#### 4. Configuring Data for Model Training

**Amazon EFS Configuration:**

**Best for:**
- Training with multiple instances
- Shared file system needed
- Frequent small file access

**Setup:**
```python
from sagemaker.inputs import FileSystemInput

# Configure EFS
file_system_id = 'fs-12345678'
file_system_directory_path = '/training-data'

file_system_input = FileSystemInput(
    file_system_id=file_system_id,
    file_system_type='EFS',
    directory_path=file_system_directory_path,
    file_system_access_mode='ro'  # read-only
)

# Use in training job
estimator.fit(file_system_input)
```

**Amazon FSx for Lustre Configuration:**

**Best for:**
- Large-scale ML training
- High throughput requirements
- S3 data repository integration

**Features:**
- Up to 1 TB/s throughput
- Sub-millisecond latencies
- Automatic S3 data loading
- Lazy loading from S3

**Setup:**
```python
from sagemaker.inputs import FileSystemInput

# Configure FSx
file_system_input = FileSystemInput(
    file_system_id='fs-0123456789abcdef0',
    file_system_type='FSxLustre',
    directory_path='/fsx/training',
    file_system_access_mode='ro'
)

# Use in training
estimator.fit(file_system_input)
```

**S3 Input Modes:**

**File Mode:**
- Downloads entire dataset before training
- Data stored on training instance volume
- Slower start, faster training
- Use when: Small to medium datasets

```python
from sagemaker.inputs import TrainingInput

s3_input = TrainingInput(
    s3_data='s3://bucket/training-data/',
    content_type='application/x-parquet',
    input_mode='File'
)
```

**Pipe Mode:**
- Streams data directly from S3
- No local disk copy
- Faster start, uses less disk space
- Use when: Large datasets, RecordIO format

```python
s3_input = TrainingInput(
    s3_data='s3://bucket/training-data/',
    content_type='application/x-recordio',
    input_mode='Pipe'
)
```

**FastFile Mode:**
- Best of both worlds
- Lazy loading from S3
- Fast start time
- Supports any file format

```python
s3_input = TrainingInput(
    s3_data='s3://bucket/training-data/',
    content_type='application/x-parquet',
    input_mode='FastFile'
)
```

**Data Format Recommendations:**

| Training Scenario | Recommended Format | Input Mode |
|------------------|-------------------|------------|
| Small dataset (<10 GB) | CSV, JSON | File |
| Medium dataset (10-100 GB) | Parquet | File or FastFile |
| Large dataset (>100 GB) | RecordIO, Parquet | Pipe or FastFile |
| Shared across instances | Any | EFS or FSx |
| Streaming requirement | RecordIO | Pipe |

**Data Loading Best Practices:**

1. **Use appropriate instance storage**:
   - ml.m5 (EBS-optimized): General purpose
   - ml.p3 (Local NVMe): Fast local storage
   - ml.p4d (Local NVMe + FSx): Highest performance

2. **Optimize S3 prefix structure**:
   - Use hash prefixes for high request rates
   - Organize by partition for parallel access

3. **Enable S3 Transfer Acceleration**:
   - For global data uploads
   - 50-500% faster transfers

4. **Use compressed formats**:
   - Parquet, ORC: Built-in compression
   - gzip for CSV/JSON

5. **Implement data caching**:
   - Cache preprocessed data
   - Use SageMaker Processing for one-time transforms

---

## Summary and Key Takeaways

### Domain 1 Critical Concepts

**Data Ingestion:**
- Choose the right format (Parquet for analytics, Avro for streaming, RecordIO for SageMaker)
- Use appropriate storage (S3 for objects, EFS for shared files, FSx for high-performance)
- Implement streaming with Kinesis, Flink, or Kafka
- Optimize with S3 Transfer Acceleration and EBS Provisioned IOPS

**Data Transformation:**
- Apply proper cleaning (outliers, missing values, deduplication)
- Perform feature engineering (scaling, normalization, binning, log transforms)
- Use encoding techniques (one-hot, label, target encoding)
- Leverage AWS tools (Glue, DataBrew, Data Wrangler)

**Data Integrity:**
- Measure and mitigate bias (CI, DPL, KL divergence)
- Address class imbalance (SMOTE, resampling, synthetic data)
- Implement encryption (at rest and in transit)
- Apply anonymization (masking, tokenization, generalization)
- Ensure compliance (PII, PHI, data residency)

**Model Preparation:**
- Validate data quality (AWS Glue Data Quality, DataBrew)
- Detect bias (SageMaker Clarify)
- Prepare datasets (stratified splitting, shuffling, augmentation)
- Configure storage (EFS, FSx, S3 input modes)

### Best Practices Checklist

- ✅ Always validate data quality before training
- ✅ Check for bias in pre-training data
- ✅ Use stratified splitting for imbalanced datasets
- ✅ Implement data augmentation to improve generalization
- ✅ Choose file format based on access patterns
- ✅ Enable encryption for sensitive data
- ✅ Use SageMaker Feature Store for feature management
- ✅ Apply appropriate scaling/normalization techniques
- ✅ Document data transformations and feature engineering
- ✅ Monitor data drift over time
- ✅ Implement proper data governance and compliance controls

---

## Additional Resources

### AWS Documentation
- [Amazon SageMaker Developer Guide](https://docs.aws.amazon.com/sagemaker/)
- [AWS Glue Developer Guide](https://docs.aws.amazon.com/glue/)
- [Amazon S3 User Guide](https://docs.aws.amazon.com/s3/)
- [Amazon Kinesis Documentation](https://docs.aws.amazon.com/kinesis/)
- [SageMaker Feature Store Guide](https://docs.aws.amazon.com/sagemaker/latest/dg/feature-store.html)

### Exam Preparation
- Focus on understanding when to use each service/technique
- Practice hands-on with AWS console and SDK
- Understand trade-offs between different approaches
- Know cost implications of different storage and compute options
- Be familiar with real-world scenarios and troubleshooting

### Key Services to Master
- Amazon S3 and storage classes
- Amazon SageMaker (Data Wrangler, Feature Store, Clarify, Ground Truth)
- AWS Glue and Glue DataBrew
- Amazon Kinesis Data Streams and Firehose
- Amazon EFS and FSx for Lustre
- AWS KMS for encryption

---

*Last Updated: December 5, 2025*
*Exam: AWS Certified Machine Learning Engineer - Associate (MLA-C01)*
