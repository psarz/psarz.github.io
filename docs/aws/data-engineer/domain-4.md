# Domain 4: Data Security and Governance (18%)

## Overview

This domain covers security and governance aspects:
- Encryption and access control
- Data privacy and compliance
- Data quality and validation
- Lifecycle management and auditing

## 4.1 Encryption

### Encryption at Rest

**S3 Encryption Options:**

| Method | Key Management | Use Case |
|--------|----------------|----------|
| **SSE-S3** | AWS-managed keys | Default, simple |
| **SSE-KMS** | AWS KMS customer keys | Audit trail, key rotation |
| **SSE-C** | Customer-provided keys | Full control, manage keys |
| **Client-Side** | Encrypt before upload | Maximum security |

**S3 Encryption Examples:**

```python
import boto3
import json

s3 = boto3.client('s3')
kms = boto3.client('kms')

# SSE-S3 (AES-256)
s3.put_object(
    Bucket='my-bucket',
    Key='data/file.parquet',
    Body=data,
    ServerSideEncryption='AES256'
)

# SSE-KMS
s3.put_object(
    Bucket='my-bucket',
    Key='data/sensitive.parquet',
    Body=data,
    ServerSideEncryption='aws:kms',
    SSEKMSKeyId='arn:aws:kms:region:account:key/key-id'
)

# Enforce encryption with bucket policy
bucket_policy = {
    "Version": "2012-10-17",
    "Statement": [{
        "Sid": "DenyUnencryptedObjectUploads",
        "Effect": "Deny",
        "Principal": "*",
        "Action": "s3:PutObject",
        "Resource": "arn:aws:s3:::my-bucket/*",
        "Condition": {
            "StringNotEquals": {
                "s3:x-amz-server-side-encryption": ["AES256", "aws:kms"]
            }
        }
    }]
}

s3.put_bucket_policy(
    Bucket='my-bucket',
    Policy=json.dumps(bucket_policy)
)

# Enable default encryption
s3.put_bucket_encryption(
    Bucket='my-bucket',
    ServerSideEncryptionConfiguration={
        'Rules': [{
            'ApplyServerSideEncryptionByDefault': {
                'SSEAlgorithm': 'aws:kms',
                'KMSMasterKeyID': 'arn:aws:kms:region:account:key/key-id'
            },
            'BucketKeyEnabled': True  # Reduce KMS costs
        }]
    }
)
```

**RDS/Aurora Encryption:**

```python
rds = boto3.client('rds')

# Create encrypted database
response = rds.create_db_instance(
    DBInstanceIdentifier='encrypted-db',
    DBInstanceClass='db.r5.large',
    Engine='postgres',
    MasterUsername='admin',
    MasterUserPassword='SecurePassword123!',
    AllocatedStorage=100,
    StorageEncrypted=True,
    KmsKeyId='arn:aws:kms:region:account:key/key-id',
    BackupRetentionPeriod=7  # Encrypted backups
)

# Note: Encryption cannot be added after creation
# Must create encrypted snapshot and restore
```

**Redshift Encryption:**

```python
redshift = boto3.client('redshift')

# Create encrypted cluster
response = redshift.create_cluster(
    ClusterIdentifier='encrypted-warehouse',
    NodeType='ra3.xlplus',
    NumberOfNodes=2,
    MasterUsername='admin',
    MasterUserPassword='SecurePassword123!',
    Encrypted=True,
    KmsKeyId='arn:aws:kms:region:account:key/key-id',
    VpcSecurityGroupIds=['sg-12345'],
    ClusterSubnetGroupName='my-subnet-group'
)

# Encrypt existing unencrypted cluster
# 1. Take snapshot
# 2. Copy snapshot with encryption
# 3. Restore from encrypted snapshot
```

**DynamoDB Encryption:**

```python
dynamodb = boto3.client('dynamodb')

# Create table with encryption
table = dynamodb.create_table(
    TableName='secure-table',
    KeySchema=[
        {'AttributeName': 'id', 'KeyType': 'HASH'}
    ],
    AttributeDefinitions=[
        {'AttributeName': 'id', 'AttributeType': 'S'}
    ],
    BillingMode='PAY_PER_REQUEST',
    SSESpecification={
        'Enabled': True,
        'SSEType': 'KMS',  # or 'AWS_OWNED_KMS_KEY'
        'KMSMasterKeyId': 'arn:aws:kms:region:account:key/key-id'
    }
)

# DynamoDB encryption is enabled by default with AWS-owned keys
# Use customer-managed KMS for audit trail
```

### Encryption in Transit

**TLS/SSL Configuration:**

```python
# S3 - Enforce HTTPS
bucket_policy = {
    "Version": "2012-10-17",
    "Statement": [{
        "Sid": "DenyNonSecureTransport",
        "Effect": "Deny",
        "Principal": "*",
        "Action": "s3:*",
        "Resource": [
            "arn:aws:s3:::my-bucket",
            "arn:aws:s3:::my-bucket/*"
        ],
        "Condition": {
            "Bool": {
                "aws:SecureTransport": "false"
            }
        }
    }]
}

s3.put_bucket_policy(
    Bucket='my-bucket',
    Policy=json.dumps(bucket_policy)
)

# RDS - Require SSL
# Connect with SSL parameter
import psycopg2

conn = psycopg2.connect(
    host='mydb.xyz.rds.amazonaws.com',
    database='mydb',
    user='admin',
    password='password',
    sslmode='require',  # or 'verify-full'
    sslrootcert='/path/to/rds-ca-2019-root.pem'
)

# Kinesis - Encryption in transit
kinesis = boto3.client('kinesis')

# Enable server-side encryption
kinesis.start_stream_encryption(
    StreamName='my-stream',
    EncryptionType='KMS',
    KeyId='arn:aws:kms:region:account:key/key-id'
)
```

### AWS KMS Best Practices

```python
kms = boto3.client('kms')

# Create customer-managed key
key_response = kms.create_key(
    Description='Data lake encryption key',
    KeyUsage='ENCRYPT_DECRYPT',
    Origin='AWS_KMS',
    MultiRegion=False,
    Tags=[
        {'TagKey': 'Environment', 'TagValue': 'Production'},
        {'TagKey': 'Purpose', 'TagValue': 'DataEncryption'}
    ]
)

key_id = key_response['KeyMetadata']['KeyId']

# Create alias
kms.create_alias(
    AliasName='alias/datalake-key',
    TargetKeyId=key_id
)

# Enable automatic key rotation
kms.enable_key_rotation(KeyId=key_id)

# Grant permissions
kms.create_grant(
    KeyId=key_id,
    GranteePrincipal='arn:aws:iam::account:role/DataEngineerRole',
    Operations=[
        'Encrypt',
        'Decrypt',
        'GenerateDataKey',
        'GenerateDataKeyWithoutPlaintext',
        'DescribeKey'
    ]
)

# Key policy
key_policy = {
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "Enable IAM User Permissions",
            "Effect": "Allow",
            "Principal": {
                "AWS": f"arn:aws:iam::{account_id}:root"
            },
            "Action": "kms:*",
            "Resource": "*"
        },
        {
            "Sid": "Allow Glue to use the key",
            "Effect": "Allow",
            "Principal": {
                "Service": "glue.amazonaws.com"
            },
            "Action": [
                "kms:Decrypt",
                "kms:GenerateDataKey"
            ],
            "Resource": "*"
        }
    ]
}

kms.put_key_policy(
    KeyId=key_id,
    PolicyName='default',
    Policy=json.dumps(key_policy)
)
```

## 4.2 Access Control

### IAM Policies for Data Services

**S3 Access Policy:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadOnlyAccessToRawData",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::datalake-bucket",
        "arn:aws:s3:::datalake-bucket/raw/*"
      ],
      "Condition": {
        "StringEquals": {
          "aws:PrincipalOrgID": "o-123456"
        }
      }
    },
    {
      "Sid": "WriteAccessToProcessed",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::datalake-bucket/processed/*",
      "Condition": {
        "StringEquals": {
          "s3:x-amz-server-side-encryption": "aws:kms"
        }
      }
    }
  ]
}
```

**Glue Service Role:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "glue:*",
        "s3:GetBucketLocation",
        "s3:ListBucket",
        "s3:ListAllMyBuckets",
        "s3:GetBucketAcl",
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:glue:*:*:*",
        "arn:aws:s3:::aws-glue-*",
        "arn:aws:s3:::datalake-*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:/aws-glue/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "kms:Decrypt",
        "kms:Encrypt",
        "kms:GenerateDataKey"
      ],
      "Resource": "arn:aws:kms:*:*:key/*",
      "Condition": {
        "StringLike": {
          "kms:ViaService": [
            "s3.*.amazonaws.com",
            "glue.*.amazonaws.com"
          ]
        }
      }
    }
  ]
}
```

**Redshift IAM Role:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::data-warehouse-bucket",
        "arn:aws:s3:::data-warehouse-bucket/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "kms:Decrypt",
        "kms:DescribeKey"
      ],
      "Resource": "arn:aws:kms:region:account:key/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "glue:GetDatabase",
        "glue:GetTable",
        "glue:GetPartitions"
      ],
      "Resource": "*"
    }
  ]
}
```

### Lake Formation Permissions

**Fine-Grained Access Control:**

```python
lakeformation = boto3.client('lakeformation')

# Register data lake location
lakeformation.register_resource(
    ResourceArn='arn:aws:s3:::datalake-bucket/data',
    UseServiceLinkedRole=True
)

# Grant database permissions
lakeformation.grant_permissions(
    Principal={
        'DataLakePrincipalIdentifier': 'arn:aws:iam::account:role/DataAnalyst'
    },
    Resource={
        'Database': {
            'Name': 'sales_db'
        }
    },
    Permissions=['DESCRIBE'],
    PermissionsWithGrantOption=[]
)

# Grant table permissions (column-level)
lakeformation.grant_permissions(
    Principal={
        'DataLakePrincipalIdentifier': 'arn:aws:iam::account:role/DataAnalyst'
    },
    Resource={
        'TableWithColumns': {
            'DatabaseName': 'sales_db',
            'Name': 'customers',
            'ColumnNames': ['customer_id', 'name', 'email', 'region']
            # Excludes sensitive columns: ssn, credit_card
        }
    },
    Permissions=['SELECT'],
    PermissionsWithGrantOption=[]
)

# Grant data location permissions
lakeformation.grant_permissions(
    Principal={
        'DataLakePrincipalIdentifier': 'arn:aws:iam::account:role/DataEngineer'
    },
    Resource={
        'DataLocation': {
            'ResourceArn': 'arn:aws:s3:::datalake-bucket/processed/'
        }
    },
    Permissions=['DATA_LOCATION_ACCESS']
)

# Row-level security with data filters
lakeformation.create_data_cells_filter(
    TableData={
        'DatabaseName': 'sales_db',
        'TableName': 'orders',
        'Name': 'region_filter',
        'RowFilter': {
            'FilterExpression': 'region = \'us-east-1\''
        },
        'ColumnNames': ['order_id', 'customer_id', 'amount', 'region']
    }
)
```

### VPC Security

**VPC Endpoints for AWS Services:**

```python
ec2 = boto3.client('ec2')

# S3 Gateway Endpoint
s3_endpoint = ec2.create_vpc_endpoint(
    VpcId='vpc-12345',
    ServiceName='com.amazonaws.us-east-1.s3',
    RouteTableIds=['rtb-12345'],
    PolicyDocument=json.dumps({
        "Statement": [{
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:*",
            "Resource": "arn:aws:s3:::datalake-bucket/*"
        }]
    })
)

# Glue Interface Endpoint
glue_endpoint = ec2.create_vpc_endpoint(
    VpcId='vpc-12345',
    VpcEndpointType='Interface',
    ServiceName='com.amazonaws.us-east-1.glue',
    SubnetIds=['subnet-12345', 'subnet-67890'],
    SecurityGroupIds=['sg-12345']
)

# Redshift in Private Subnet
redshift.create_cluster(
    ClusterIdentifier='private-warehouse',
    NodeType='ra3.xlplus',
    NumberOfNodes=2,
    MasterUsername='admin',
    MasterUserPassword='SecurePassword123!',
    VpcSecurityGroupIds=['sg-redshift'],
    ClusterSubnetGroupName='private-subnet-group',
    PubliclyAccessible=False  # Not internet-accessible
)
```

**Security Group Configuration:**

```python
# Redshift security group
ec2.authorize_security_group_ingress(
    GroupId='sg-redshift',
    IpPermissions=[{
        'IpProtocol': 'tcp',
        'FromPort': 5439,
        'ToPort': 5439,
        'UserIdGroupPairs': [{
            'GroupId': 'sg-glue-jobs',  # Allow from Glue jobs only
            'Description': 'Allow Glue ETL access'
        }]
    }]
)

# RDS security group
ec2.authorize_security_group_ingress(
    GroupId='sg-rds',
    IpPermissions=[{
        'IpProtocol': 'tcp',
        'FromPort': 5432,
        'ToPort': 5432,
        'IpRanges': [{
            'CidrIp': '10.0.0.0/16',  # VPC CIDR only
            'Description': 'Internal VPC access'
        }]
    }]
)
```

## 4.3 Data Privacy and Compliance

### PII Detection and Masking

**Amazon Macie for PII Discovery:**

```python
macie = boto3.client('macie2')

# Enable Macie
macie.enable_macie()

# Create classification job
job = macie.create_classification_job(
    s3JobDefinition={
        'bucketDefinitions': [{
            'accountId': account_id,
            'buckets': ['datalake-bucket']
        }],
        'scoping': {
            'includes': {
                'and': [{
                    'simpleScopeTerm': {
                        'comparator': 'EQ',
                        'key': 'OBJECT_EXTENSION',
                        'values': ['parquet', 'csv', 'json']
                    }
                }]
            }
        }
    },
    jobType='ONE_TIME',
    name='pii-discovery-job',
    description='Scan for PII in data lake'
)

# Get findings
findings = macie.list_findings(
    findingCriteria={
        'criterion': {
            'category': {
                'eq': ['SENSITIVE_DATA']
            }
        }
    }
)
```

**Data Masking in Glue:**

```python
from pyspark.sql.functions import *
from pyspark.sql.types import *

# Mask PII fields
def mask_pii(df):
    """Mask sensitive data"""
    
    # Email: keep domain, mask username
    df = df.withColumn('email_masked',
        concat(lit('***'), substring_index(col('email'), '@', -1))
    )
    
    # Phone: mask middle digits
    df = df.withColumn('phone_masked',
        regexp_replace(col('phone'), '(\\d{3})\\d{4}(\\d{4})', '$1****$2')
    )
    
    # SSN: mask first 5 digits
    df = df.withColumn('ssn_masked',
        concat(lit('***-**-'), substring(col('ssn'), -4, 4))
    )
    
    # Credit card: show last 4 digits only
    df = df.withColumn('cc_masked',
        concat(lit('****-****-****-'), substring(col('credit_card'), -4, 4))
    )
    
    # Address: keep city/state, mask street
    df = df.withColumn('address_masked',
        concat(lit('***'), lit(', '), col('city'), lit(', '), col('state'))
    )
    
    return df

# Apply masking
masked_df = mask_pii(source_df)

# Drop original PII columns
final_df = masked_df.drop('email', 'phone', 'ssn', 'credit_card', 'address')
```

**Dynamic Data Masking in Redshift:**

```sql
-- Create view with masked data
CREATE VIEW customers_masked AS
SELECT 
    customer_id,
    '***@' || SPLIT_PART(email, '@', 2) AS email_masked,
    REGEXP_REPLACE(phone, '(\d{3})\d{4}(\d{4})', '\1****\2') AS phone_masked,
    '***-**-' || RIGHT(ssn, 4) AS ssn_masked,
    city,
    state
FROM customers;

-- Grant access to masked view only
GRANT SELECT ON customers_masked TO analyst_group;
REVOKE SELECT ON customers FROM analyst_group;
```

### Compliance and Auditing

**CloudTrail for Data Access Logging:**

```python
cloudtrail = boto3.client('cloudtrail')

# Create trail
trail = cloudtrail.create_trail(
    Name='data-access-trail',
    S3BucketName='audit-logs-bucket',
    IsMultiRegionTrail=True,
    EnableLogFileValidation=True,  # Integrity checking
    KmsKeyId='arn:aws:kms:region:account:key/key-id'
)

# Enable S3 data events
cloudtrail.put_event_selectors(
    TrailName='data-access-trail',
    EventSelectors=[{
        'ReadWriteType': 'All',
        'IncludeManagementEvents': True,
        'DataResources': [{
            'Type': 'AWS::S3::Object',
            'Values': ['arn:aws:s3:::datalake-bucket/*']
        }]
    }]
)

# Query CloudTrail logs with Athena
query = """
SELECT 
    useridentity.principalid,
    eventname,
    requestparameters.bucketName,
    requestparameters.key,
    eventtime,
    sourceipaddress
FROM cloudtrail_logs
WHERE eventname IN ('GetObject', 'PutObject', 'DeleteObject')
    AND requestparameters.bucketName = 'datalake-bucket'
    AND eventtime >= '2025-12-01'
ORDER BY eventtime DESC
"""
```

**AWS Config for Compliance:**

```python
config = boto3.client('config')

# Create config rule for S3 encryption
config.put_config_rule(
    ConfigRule={
        'ConfigRuleName': 's3-bucket-encryption-enabled',
        'Description': 'Checks that S3 buckets have encryption enabled',
        'Source': {
            'Owner': 'AWS',
            'SourceIdentifier': 'S3_BUCKET_SERVER_SIDE_ENCRYPTION_ENABLED'
        },
        'Scope': {
            'ComplianceResourceTypes': ['AWS::S3::Bucket']
        }
    }
)

# Create rule for RDS encryption
config.put_config_rule(
    ConfigRule={
        'ConfigRuleName': 'rds-storage-encrypted',
        'Description': 'Checks that RDS instances have encryption enabled',
        'Source': {
            'Owner': 'AWS',
            'SourceIdentifier': 'RDS_STORAGE_ENCRYPTED'
        }
    }
)

# Query compliance status
response = config.describe_compliance_by_config_rule(
    ConfigRuleNames=['s3-bucket-encryption-enabled'],
    ComplianceTypes=['NON_COMPLIANT']
)
```

### GDPR/CCPA Compliance

**Data Deletion (Right to be Forgotten):**

```python
def delete_user_data(user_id):
    """Delete all user data across systems"""
    
    # S3: Delete user files
    s3 = boto3.client('s3')
    paginator = s3.get_paginator('list_objects_v2')
    
    for page in paginator.paginate(
        Bucket='user-data-bucket',
        Prefix=f'users/{user_id}/'
    ):
        if 'Contents' in page:
            objects = [{'Key': obj['Key']} for obj in page['Contents']]
            s3.delete_objects(
                Bucket='user-data-bucket',
                Delete={'Objects': objects}
            )
    
    # DynamoDB: Delete user records
    dynamodb = boto3.resource('dynamodb')
    table = dynamodb.Table('users')
    
    # Query all items for user
    response = table.query(
        KeyConditionExpression='PK = :pk',
        ExpressionAttributeValues={':pk': f'USER#{user_id}'}
    )
    
    # Delete items
    with table.batch_writer() as batch:
        for item in response['Items']:
            batch.delete_item(Key={'PK': item['PK'], 'SK': item['SK']})
    
    # Redshift: Delete/anonymize user data
    redshift_data = boto3.client('redshift-data')
    
    redshift_data.execute_statement(
        ClusterIdentifier='my-cluster',
        Database='mydb',
        Sql=f"""
            UPDATE users 
            SET email = '[DELETED]',
                name = '[DELETED]',
                phone = '[DELETED]',
                deleted_at = GETDATE()
            WHERE user_id = '{user_id}';
            
            DELETE FROM user_events WHERE user_id = '{user_id}';
        """
    )
    
    # Log deletion for audit
    cloudwatch_logs = boto3.client('logs')
    cloudwatch_logs.put_log_events(
        logGroupName='/compliance/data-deletion',
        logStreamName='user-deletions',
        logEvents=[{
            'timestamp': int(datetime.now().timestamp() * 1000),
            'message': json.dumps({
                'user_id': user_id,
                'action': 'data_deleted',
                'timestamp': datetime.now().isoformat(),
                'requester': 'compliance-system'
            })
        }]
    )
```

## 4.4 Data Quality and Validation

### AWS Glue Data Quality

**Define Quality Rules:**

```python
# Comprehensive data quality rules
quality_rules = """
Rules = [
    # Completeness checks
    IsComplete "customer_id",
    IsComplete "order_date",
    Completeness "email" > 0.95,
    
    # Uniqueness checks
    IsUnique "order_id",
    IsPrimaryKey "customer_id",
    
    # Data type validation
    ColumnDataType "order_date" = "DATE",
    ColumnDataType "amount" = "DECIMAL",
    
    # Value range checks
    ColumnValues "amount" > 0,
    ColumnValues "quantity" between 1 and 1000,
    ColumnValues "status" in ["pending", "completed", "cancelled", "refunded"],
    
    # Statistical checks
    Mean "amount" between 10 and 10000,
    StandardDeviation "amount" < 5000,
    ColumnLength "customer_id" = 36,  # UUID length
    
    # Pattern matching
    ColumnValues "email" matches "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    ColumnValues "phone" matches "^\\d{3}-\\d{3}-\\d{4}$",
    
    # Row count checks
    RowCount > 1000,
    RowCount between 10000 and 1000000,
    
    # Freshness checks
    ColumnValues "created_at" > (current_date - interval '7' day),
    
    # Referential integrity
    ReferentialIntegrity "customer_id" "customers.customer_id"
]
"""

# Apply in Glue job
result = glueContext.evaluate_data_quality(
    frame=datasource,
    ruleset=quality_rules,
    publishing_options={
        "dataQualityEvaluationContext": "order_validation",
        "enableDataQualityCloudWatchMetrics": True,
        "enableDataQualityResultsPublishing": True,
        "resultsS3Prefix": "s3://dq-results/orders/"
    }
)

# Check results
if result.select("DataQuality.failed").count() > 0:
    # Handle failures
    failed_rules = result.select("DataQuality.failed").collect()
    print(f"Failed rules: {failed_rules}")
    
    # Send alert
    sns = boto3.client('sns')
    sns.publish(
        TopicArn='arn:aws:sns:region:account:dq-alerts',
        Subject='Data Quality Check Failed',
        Message=f'Failed rules: {failed_rules}'
    )
    
    # Optionally stop pipeline
    raise Exception("Data quality check failed")
```

**Custom Validation Functions:**

```python
from pyspark.sql.functions import *

def validate_data(df):
    """Custom data validation"""
    
    validation_results = {}
    
    # Check for nulls in required fields
    required_fields = ['customer_id', 'order_id', 'amount']
    for field in required_fields:
        null_count = df.filter(col(field).isNull()).count()
        validation_results[f'{field}_nulls'] = null_count
    
    # Check for duplicates
    total_rows = df.count()
    distinct_rows = df.dropDuplicates(['order_id']).count()
    validation_results['duplicates'] = total_rows - distinct_rows
    
    # Check value ranges
    invalid_amounts = df.filter(col('amount') <= 0).count()
    validation_results['invalid_amounts'] = invalid_amounts
    
    # Check date ranges
    future_dates = df.filter(col('order_date') > current_date()).count()
    validation_results['future_dates'] = future_dates
    
    # Statistical outliers (3 sigma rule)
    from pyspark.sql.functions import mean, stddev
    stats = df.select(mean('amount'), stddev('amount')).first()
    avg_amount = stats[0]
    std_amount = stats[1]
    
    outliers = df.filter(
        (col('amount') < (avg_amount - 3 * std_amount)) |
        (col('amount') > (avg_amount + 3 * std_amount))
    ).count()
    validation_results['outliers'] = outliers
    
    # Check referential integrity
    # Assume we have a customers dimension
    customers_df = spark.read.parquet('s3://bucket/dimensions/customers/')
    orphan_records = df.join(
        customers_df,
        df.customer_id == customers_df.customer_id,
        'left_anti'
    ).count()
    validation_results['orphan_records'] = orphan_records
    
    # Report results
    print("Validation Results:")
    for check, count in validation_results.items():
        print(f"  {check}: {count}")
        
        # Fail if critical issues found
        if count > 0 and check in ['customer_id_nulls', 'order_id_nulls']:
            raise ValueError(f"Critical validation failure: {check} = {count}")
    
    return validation_results
```

## 4.5 Data Lifecycle Management

### S3 Lifecycle Policies

**Tiered Storage Strategy:**

```python
s3 = boto3.client('s3')

lifecycle_config = {
    'Rules': [
        {
            'Id': 'hot-to-warm',
            'Status': 'Enabled',
            'Filter': {'Prefix': 'data/transactions/'},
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
            ]
        },
        {
            'Id': 'temp-data-cleanup',
            'Status': 'Enabled',
            'Filter': {'Prefix': 'temp/'},
            'Expiration': {'Days': 7}
        },
        {
            'Id': 'incomplete-multipart-cleanup',
            'Status': 'Enabled',
            'Filter': {},
            'AbortIncompleteMultipartUpload': {
                'DaysAfterInitiation': 7
            }
        },
        {
            'Id': 'old-versions-cleanup',
            'Status': 'Enabled',
            'Filter': {},
            'NoncurrentVersionTransitions': [
                {
                    'NoncurrentDays': 30,
                    'StorageClass': 'GLACIER'
                }
            ],
            'NoncurrentVersionExpiration': {
                'NoncurrentDays': 90
            }
        }
    ]
}

s3.put_bucket_lifecycle_configuration(
    Bucket='datalake-bucket',
    LifecycleConfiguration=lifecycle_config
)
```

### Data Retention and Archival

**Automated Archival System:**

```python
def archive_old_data(days_to_keep=2555):  # 7 years
    """Archive data older than retention period"""
    
    glue = boto3.client('glue')
    s3 = boto3.client('s3')
    
    cutoff_date = datetime.now() - timedelta(days=days_to_keep)
    
    # Get partitions to archive
    response = glue.get_partitions(
        DatabaseName='analytics',
        TableName='transactions'
    )
    
    for partition in response['Partitions']:
        # Parse partition date
        partition_date = datetime.strptime(
            partition['Values'][0],  # Assuming first partition key is date
            '%Y-%m-%d'
        )
        
        if partition_date < cutoff_date:
            # Move to Glacier
            partition_location = partition['StorageDescriptor']['Location']
            bucket = partition_location.split('/')[2]
            prefix = '/'.join(partition_location.split('/')[3:])
            
            # List objects in partition
            paginator = s3.get_paginator('list_objects_v2')
            for page in paginator.paginate(Bucket=bucket, Prefix=prefix):
                if 'Contents' not in page:
                    continue
                    
                for obj in page['Contents']:
                    # Copy to archive location
                    copy_source = {'Bucket': bucket, 'Key': obj['Key']}
                    archive_key = f"archive/{obj['Key']}"
                    
                    s3.copy_object(
                        CopySource=copy_source,
                        Bucket=bucket,
                        Key=archive_key,
                        StorageClass='DEEP_ARCHIVE'
                    )
                    
                    # Delete original
                    s3.delete_object(Bucket=bucket, Key=obj['Key'])
            
            # Update partition location
            partition['StorageDescriptor']['Location'] = \
                f"s3://{bucket}/archive/{prefix}"
            
            glue.update_partition(
                DatabaseName='analytics',
                TableName='transactions',
                PartitionValueList=partition['Values'],
                PartitionInput={
                    'StorageDescriptor': partition['StorageDescriptor']
                }
            )
```

## Key Takeaways

### Security Best Practices

✅ **DO:**
- Enable encryption at rest and in transit
- Use AWS KMS for key management
- Implement least privilege access (IAM)
- Use VPC endpoints for private connectivity
- Enable CloudTrail for auditing
- Regularly rotate credentials
- Use Lake Formation for fine-grained access
- Implement data masking for PII
- Enable MFA for sensitive operations

❌ **DON'T:**
- Store credentials in code
- Use overly permissive IAM policies
- Expose databases to internet
- Skip encryption
- Ignore access logs
- Grant wildcard permissions
- Mix production and development data

### Compliance Checklist

**GDPR/CCPA Requirements:**
- [ ] Data encryption (at rest and in transit)
- [ ] Access controls and audit logs
- [ ] Data retention policies
- [ ] Data deletion procedures
- [ ] PII identification and masking
- [ ] Consent management
- [ ] Breach notification procedures
- [ ] Data portability support

**SOC 2/ISO 27001:**
- [ ] Access control policies
- [ ] Change management
- [ ] Incident response plan
- [ ] Regular security audits
- [ ] Vulnerability assessments
- [ ] Disaster recovery plan

### Data Quality Framework

**Four Pillars:**
1. **Accuracy**: Data is correct and precise
2. **Completeness**: All required data is present
3. **Consistency**: Data is uniform across systems
4. **Timeliness**: Data is up-to-date

**Implementation:**
- Validate at ingestion
- Monitor data quality metrics
- Alert on quality issues
- Quarantine bad data
- Track data lineage

---

## Exam Preparation Summary

### High-Priority Topics

1. **Encryption**: SSE-S3 vs SSE-KMS vs SSE-C
2. **IAM Policies**: Service roles, permissions
3. **Lake Formation**: Fine-grained access control
4. **Data Quality**: Glue Data Quality rules
5. **Compliance**: GDPR, CloudTrail, Config
6. **VPC**: Endpoints, security groups
7. **Data Masking**: PII protection techniques
8. **Lifecycle Management**: S3 storage classes

### Common Exam Scenarios

- "Encrypt data with audit trail" → SSE-KMS
- "Fine-grained column access" → Lake Formation
- "Detect PII in S3" → Amazon Macie
- "Audit data access" → CloudTrail + Athena
- "Cost-effective archival" → Glacier/Deep Archive
- "Mask sensitive data" → Data transformation + views
- "Private database connectivity" → VPC Endpoints

**Congratulations on completing all domains!** 🎉

Review all four domains, practice hands-on, and you'll be ready for the AWS Certified Data Engineer - Associate exam!
