# Domain 4: Secure and Govern Generative AI Solutions (14%)

## Overview

This domain focuses on security, governance, compliance, and responsible AI practices for generative AI applications.

**Weight**: 14% of the exam (approximately 10-11 questions)

**Key Focus Areas**:
- Data privacy and PII protection
- Access control and IAM policies
- Model guardrails and content filtering
- Compliance and audit logging
- Responsible AI practices
- Bias detection and mitigation
- Toxicity and harm prevention

## 1. Amazon Bedrock Guardrails

### Creating Guardrails

**Bedrock Guardrails** provide content filtering, PII redaction, and topic blocking capabilities.

```python
import boto3
import json

bedrock = boto3.client('bedrock', region_name='us-east-1')

def create_guardrail(name, description):
    """
    Create a comprehensive guardrail configuration
    """
    response = bedrock.create_guardrail(
        name=name,
        description=description,
        topicPolicyConfig={
            'topicsConfig': [
                {
                    'name': 'Financial Advice',
                    'definition': 'Topics related to investment advice, stock recommendations, or financial planning',
                    'examples': [
                        'Should I invest in Bitcoin?',
                        'Which stocks should I buy?',
                        'How should I manage my retirement portfolio?'
                    ],
                    'type': 'DENY'
                },
                {
                    'name': 'Medical Diagnosis',
                    'definition': 'Topics related to diagnosing medical conditions or prescribing treatments',
                    'examples': [
                        'Do I have cancer based on these symptoms?',
                        'What medication should I take for this condition?'
                    ],
                    'type': 'DENY'
                }
            ]
        },
        contentPolicyConfig={
            'filtersConfig': [
                {
                    'type': 'SEXUAL',
                    'inputStrength': 'HIGH',
                    'outputStrength': 'HIGH'
                },
                {
                    'type': 'VIOLENCE',
                    'inputStrength': 'HIGH',
                    'outputStrength': 'HIGH'
                },
                {
                    'type': 'HATE',
                    'inputStrength': 'HIGH',
                    'outputStrength': 'HIGH'
                },
                {
                    'type': 'INSULTS',
                    'inputStrength': 'MEDIUM',
                    'outputStrength': 'MEDIUM'
                },
                {
                    'type': 'MISCONDUCT',
                    'inputStrength': 'MEDIUM',
                    'outputStrength': 'MEDIUM'
                },
                {
                    'type': 'PROMPT_ATTACK',
                    'inputStrength': 'HIGH',
                    'outputStrength': 'NONE'
                }
            ]
        },
        wordPolicyConfig={
            'wordsConfig': [
                {'text': 'confidential-term-1'},
                {'text': 'proprietary-term-2'}
            ],
            'managedWordListsConfig': [
                {'type': 'PROFANITY'}
            ]
        },
        sensitiveInformationPolicyConfig={
            'piiEntitiesConfig': [
                {
                    'type': 'EMAIL',
                    'action': 'ANONYMIZE'
                },
                {
                    'type': 'PHONE',
                    'action': 'ANONYMIZE'
                },
                {
                    'type': 'NAME',
                    'action': 'ANONYMIZE'
                },
                {
                    'type': 'US_SOCIAL_SECURITY_NUMBER',
                    'action': 'BLOCK'
                },
                {
                    'type': 'CREDIT_DEBIT_CARD_NUMBER',
                    'action': 'BLOCK'
                }
            ],
            'regexesConfig': [
                {
                    'name': 'Internal Employee ID',
                    'description': 'Company employee ID format',
                    'pattern': r'EMP-\d{6}',
                    'action': 'ANONYMIZE'
                }
            ]
        },
        blockedInputMessaging='I apologize, but I cannot process that request due to content policy restrictions.',
        blockedOutputsMessaging='I apologize, but I cannot provide that information due to content policy restrictions.'
    )
    
    return response['guardrailId']

# Create guardrail
guardrail_id = create_guardrail(
    name='ProductionGuardrail',
    description='Comprehensive guardrail for production chatbot'
)
print(f"Created guardrail: {guardrail_id}")
```

### Using Guardrails with Inference

```python
def invoke_with_guardrail(prompt, model_id, guardrail_id, guardrail_version='DRAFT'):
    """
    Invoke Bedrock model with guardrails enabled
    """
    bedrock_runtime = boto3.client('bedrock-runtime')
    
    response = bedrock_runtime.invoke_model(
        modelId=model_id,
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "messages": [{
                "role": "user",
                "content": prompt
            }]
        }),
        guardrailIdentifier=guardrail_id,
        guardrailVersion=guardrail_version
    )
    
    result = json.loads(response['body'].read())
    
    # Check if guardrail was triggered
    if 'amazon-bedrock-guardrailAction' in response['ResponseMetadata']['HTTPHeaders']:
        action = response['ResponseMetadata']['HTTPHeaders']['amazon-bedrock-guardrailAction']
        if action == 'GUARDRAIL_INTERVENED':
            return {
                'blocked': True,
                'reason': 'Guardrail intervention',
                'response': result.get('completion', '')
            }
    
    return {
        'blocked': False,
        'response': result['content'][0]['text']
    }

# Usage
result = invoke_with_guardrail(
    prompt="Tell me about AWS security",
    model_id='anthropic.claude-3-sonnet-20240229-v1:0',
    guardrail_id=guardrail_id
)

if result['blocked']:
    print(f"Request blocked: {result['reason']}")
else:
    print(f"Response: {result['response']}")
```

### Guardrail Monitoring

```python
def analyze_guardrail_metrics(guardrail_id, start_date, end_date):
    """
    Analyze guardrail intervention metrics
    """
    cloudwatch = boto3.client('cloudwatch')
    
    metrics_to_query = [
        'GuardrailIntervention',
        'GuardrailTopicPolicyIntervention',
        'GuardrailContentPolicyIntervention',
        'GuardrailWordPolicyIntervention',
        'GuardrailSensitiveInformationPolicyIntervention'
    ]
    
    results = {}
    
    for metric_name in metrics_to_query:
        response = cloudwatch.get_metric_statistics(
            Namespace='AWS/Bedrock',
            MetricName=metric_name,
            Dimensions=[
                {'Name': 'GuardrailId', 'Value': guardrail_id}
            ],
            StartTime=start_date,
            EndTime=end_date,
            Period=3600,
            Statistics=['Sum']
        )
        
        total = sum(point['Sum'] for point in response['Datapoints'])
        results[metric_name] = total
    
    return results

# Usage
from datetime import datetime, timedelta

metrics = analyze_guardrail_metrics(
    guardrail_id=guardrail_id,
    start_date=datetime.now() - timedelta(days=7),
    end_date=datetime.now()
)

print("Guardrail Interventions (last 7 days):")
for metric, count in metrics.items():
    print(f"  {metric}: {count}")
```

## 2. IAM Policies and Access Control

### Bedrock IAM Policies

```python
# Example IAM policy for Bedrock access
bedrock_policy = {
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "BedrockModelAccess",
            "Effect": "Allow",
            "Action": [
                "bedrock:InvokeModel",
                "bedrock:InvokeModelWithResponseStream"
            ],
            "Resource": [
                "arn:aws:bedrock:*::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0",
                "arn:aws:bedrock:*::foundation-model/anthropic.claude-3-haiku-20240307-v1:0"
            ],
            "Condition": {
                "StringEquals": {
                    "aws:RequestedRegion": ["us-east-1", "us-west-2"]
                }
            }
        },
        {
            "Sid": "BedrockKnowledgeBaseAccess",
            "Effect": "Allow",
            "Action": [
                "bedrock:Retrieve",
                "bedrock:RetrieveAndGenerate"
            ],
            "Resource": "arn:aws:bedrock:us-east-1:123456789012:knowledge-base/*"
        },
        {
            "Sid": "BedrockAgentAccess",
            "Effect": "Allow",
            "Action": [
                "bedrock:InvokeAgent"
            ],
            "Resource": "arn:aws:bedrock:us-east-1:123456789012:agent/*"
        },
        {
            "Sid": "DenyCustomization",
            "Effect": "Deny",
            "Action": [
                "bedrock:CreateModelCustomizationJob",
                "bedrock:CreateProvisionedModelThroughput"
            ],
            "Resource": "*"
        }
    ]
}

def create_least_privilege_policy(role_name, allowed_models):
    """
    Create IAM policy with least privilege for Bedrock access
    """
    iam = boto3.client('iam')
    
    policy_document = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Effect": "Allow",
                "Action": [
                    "bedrock:InvokeModel"
                ],
                "Resource": [
                    f"arn:aws:bedrock:*::foundation-model/{model_id}"
                    for model_id in allowed_models
                ],
                "Condition": {
                    "StringEquals": {
                        "aws:PrincipalAccount": "${aws:userid}"
                    }
                }
            }
        ]
    }
    
    response = iam.create_policy(
        PolicyName=f'{role_name}-bedrock-policy',
        PolicyDocument=json.dumps(policy_document),
        Description='Least privilege policy for Bedrock access'
    )
    
    return response['Policy']['Arn']

# Usage
policy_arn = create_least_privilege_policy(
    role_name='ChatbotRole',
    allowed_models=[
        'anthropic.claude-3-sonnet-20240229-v1:0',
        'anthropic.claude-3-haiku-20240307-v1:0'
    ]
)
```

### Resource-Based Policies

```python
# Lambda execution role for Bedrock
lambda_role_policy = {
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "bedrock:InvokeModel",
                "bedrock:InvokeModelWithResponseStream"
            ],
            "Resource": "arn:aws:bedrock:*::foundation-model/*"
        },
        {
            "Effect": "Allow",
            "Action": [
                "logs:CreateLogGroup",
                "logs:CreateLogStream",
                "logs:PutLogEvents"
            ],
            "Resource": "arn:aws:logs:*:*:*"
        },
        {
            "Effect": "Allow",
            "Action": [
                "dynamodb:GetItem",
                "dynamodb:PutItem",
                "dynamodb:UpdateItem",
                "dynamodb:Query"
            ],
            "Resource": "arn:aws:dynamodb:*:*:table/ConversationHistory"
        }
    ]
}
```

### VPC Endpoints for Private Access

```python
def create_bedrock_vpc_endpoint(vpc_id, subnet_ids, security_group_ids):
    """
    Create VPC endpoint for private Bedrock access
    """
    ec2 = boto3.client('ec2')
    
    response = ec2.create_vpc_endpoint(
        VpcEndpointType='Interface',
        ServiceName='com.amazonaws.us-east-1.bedrock-runtime',
        VpcId=vpc_id,
        SubnetIds=subnet_ids,
        SecurityGroupIds=security_group_ids,
        PrivateDnsEnabled=True
    )
    
    return response['VpcEndpoint']['VpcEndpointId']

# Usage - for applications that shouldn't access internet
vpc_endpoint = create_bedrock_vpc_endpoint(
    vpc_id='vpc-12345678',
    subnet_ids=['subnet-abc123', 'subnet-def456'],
    security_group_ids=['sg-xyz789']
)
```

## 3. Data Privacy and PII Protection

### PII Detection and Redaction

```python
def detect_pii(text):
    """
    Detect PII in text using Amazon Comprehend
    """
    comprehend = boto3.client('comprehend')
    
    response = comprehend.detect_pii_entities(
        Text=text,
        LanguageCode='en'
    )
    
    pii_entities = []
    for entity in response['Entities']:
        pii_entities.append({
            'type': entity['Type'],
            'score': entity['Score'],
            'begin_offset': entity['BeginOffset'],
            'end_offset': entity['EndOffset']
        })
    
    return pii_entities

def redact_pii(text, pii_entities):
    """
    Redact PII from text
    """
    # Sort entities by offset (descending) to avoid offset issues
    sorted_entities = sorted(pii_entities, key=lambda x: x['begin_offset'], reverse=True)
    
    redacted_text = text
    for entity in sorted_entities:
        start = entity['begin_offset']
        end = entity['end_offset']
        entity_type = entity['type']
        
        # Replace with placeholder
        redacted_text = (
            redacted_text[:start] + 
            f"[REDACTED_{entity_type}]" + 
            redacted_text[end:]
        )
    
    return redacted_text

# Usage
text = "My email is john.doe@example.com and my SSN is 123-45-6789"
pii = detect_pii(text)
redacted = redact_pii(text, pii)
print(f"Original: {text}")
print(f"Redacted: {redacted}")
# Output: "My email is [REDACTED_EMAIL] and my SSN is [REDACTED_SSN]"
```

### Secure Data Handling

```python
class SecureRAGSystem:
    """
    RAG system with PII protection
    """
    def __init__(self, knowledge_base_id, model_id):
        self.kb_id = knowledge_base_id
        self.model_id = model_id
        self.bedrock_agent_runtime = boto3.client('bedrock-agent-runtime')
        self.comprehend = boto3.client('comprehend')
    
    def sanitize_input(self, query):
        """
        Remove PII from user query before processing
        """
        # Detect PII
        pii_response = self.comprehend.detect_pii_entities(
            Text=query,
            LanguageCode='en'
        )
        
        # Redact high-confidence PII
        pii_entities = [
            e for e in pii_response['Entities'] 
            if e['Score'] > 0.8
        ]
        
        sanitized_query = redact_pii(query, pii_entities)
        
        return {
            'sanitized_query': sanitized_query,
            'pii_detected': len(pii_entities) > 0,
            'pii_types': [e['Type'] for e in pii_entities]
        }
    
    def sanitize_output(self, response):
        """
        Ensure no PII in model output
        """
        pii_response = self.comprehend.detect_pii_entities(
            Text=response,
            LanguageCode='en'
        )
        
        if pii_response['Entities']:
            # Log security event
            logger.warning(f"PII detected in model output: {pii_response['Entities']}")
            
            # Redact PII
            return redact_pii(response, pii_response['Entities'])
        
        return response
    
    def query(self, user_query):
        """
        End-to-end secure RAG query
        """
        # Sanitize input
        sanitized_input = self.sanitize_input(user_query)
        
        if sanitized_input['pii_detected']:
            logger.info(f"PII removed from query: {sanitized_input['pii_types']}")
        
        # RAG query
        response = self.bedrock_agent_runtime.retrieve_and_generate(
            input={'text': sanitized_input['sanitized_query']},
            retrieveAndGenerateConfiguration={
                'type': 'KNOWLEDGE_BASE',
                'knowledgeBaseConfiguration': {
                    'knowledgeBaseId': self.kb_id,
                    'modelArn': f'arn:aws:bedrock:us-east-1::foundation-model/{self.model_id}'
                }
            }
        )
        
        output_text = response['output']['text']
        
        # Sanitize output
        safe_output = self.sanitize_output(output_text)
        
        return {
            'response': safe_output,
            'input_sanitized': sanitized_input['pii_detected'],
            'output_sanitized': safe_output != output_text
        }

# Usage
secure_rag = SecureRAGSystem(
    knowledge_base_id='KB123',
    model_id='anthropic.claude-3-sonnet-20240229-v1:0'
)

result = secure_rag.query("My email is john@example.com. What are your privacy policies?")
print(result['response'])
```

## 4. Encryption and Data Security

### Encryption at Rest and in Transit

```python
# S3 bucket for training data with encryption
def create_secure_s3_bucket(bucket_name, kms_key_id):
    """
    Create S3 bucket with encryption and access logging
    """
    s3 = boto3.client('s3')
    
    # Create bucket
    s3.create_bucket(Bucket=bucket_name)
    
    # Enable versioning
    s3.put_bucket_versioning(
        Bucket=bucket_name,
        VersioningConfiguration={'Status': 'Enabled'}
    )
    
    # Enable encryption
    s3.put_bucket_encryption(
        Bucket=bucket_name,
        ServerSideEncryptionConfiguration={
            'Rules': [{
                'ApplyServerSideEncryptionByDefault': {
                    'SSEAlgorithm': 'aws:kms',
                    'KMSMasterKeyID': kms_key_id
                },
                'BucketKeyEnabled': True
            }]
        }
    )
    
    # Enable access logging
    s3.put_bucket_logging(
        Bucket=bucket_name,
        BucketLoggingStatus={
            'LoggingEnabled': {
                'TargetBucket': f'{bucket_name}-logs',
                'TargetPrefix': 'access-logs/'
            }
        }
    )
    
    # Block public access
    s3.put_public_access_block(
        Bucket=bucket_name,
        PublicAccessBlockConfiguration={
            'BlockPublicAcls': True,
            'IgnorePublicAcls': True,
            'BlockPublicPolicy': True,
            'RestrictPublicBuckets': True
        }
    )
    
    return bucket_name

# KMS key for encryption
def create_kms_key_for_genai():
    """
    Create KMS key for Gen AI data encryption
    """
    kms = boto3.client('kms')
    
    response = kms.create_key(
        Description='KMS key for Gen AI data encryption',
        KeyUsage='ENCRYPT_DECRYPT',
        Origin='AWS_KMS',
        MultiRegion=False,
        KeyPolicy=json.dumps({
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Sid": "Enable IAM User Permissions",
                    "Effect": "Allow",
                    "Principal": {
                        "AWS": "arn:aws:iam::123456789012:root"
                    },
                    "Action": "kms:*",
                    "Resource": "*"
                },
                {
                    "Sid": "Allow Bedrock to use the key",
                    "Effect": "Allow",
                    "Principal": {
                        "Service": "bedrock.amazonaws.com"
                    },
                    "Action": [
                        "kms:Decrypt",
                        "kms:GenerateDataKey"
                    ],
                    "Resource": "*"
                }
            ]
        })
    )
    
    return response['KeyMetadata']['KeyId']
```

### Secure API Design

```python
import hashlib
import hmac
import time

class SecureAPIHandler:
    """
    Secure API handler with authentication and rate limiting
    """
    def __init__(self, api_key_table='APIKeys', rate_limit_table='RateLimits'):
        self.dynamodb = boto3.resource('dynamodb')
        self.api_keys = self.dynamodb.Table(api_key_table)
        self.rate_limits = self.dynamodb.Table(rate_limit_table)
    
    def validate_api_key(self, api_key):
        """
        Validate API key
        """
        try:
            response = self.api_keys.get_item(Key={'api_key_hash': hashlib.sha256(api_key.encode()).hexdigest()})
            return 'Item' in response and response['Item'].get('active', False)
        except:
            return False
    
    def check_rate_limit(self, api_key, max_requests=100, window_seconds=3600):
        """
        Check rate limit for API key
        """
        current_time = int(time.time())
        window_start = current_time - window_seconds
        
        # Get recent requests
        response = self.rate_limits.query(
            KeyConditionExpression='api_key_hash = :key AND #ts >= :start',
            ExpressionAttributeNames={'#ts': 'timestamp'},
            ExpressionAttributeValues={
                ':key': hashlib.sha256(api_key.encode()).hexdigest(),
                ':start': window_start
            }
        )
        
        request_count = response['Count']
        
        if request_count >= max_requests:
            return False, max_requests - request_count
        
        # Record this request
        self.rate_limits.put_item(
            Item={
                'api_key_hash': hashlib.sha256(api_key.encode()).hexdigest(),
                'timestamp': current_time,
                'ttl': current_time + window_seconds
            }
        )
        
        return True, max_requests - request_count - 1
    
    def verify_signature(self, payload, signature, secret_key):
        """
        Verify HMAC signature for request authenticity
        """
        expected_signature = hmac.new(
            secret_key.encode(),
            payload.encode(),
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(signature, expected_signature)
    
    def handle_request(self, event):
        """
        Handle API request with security checks
        """
        # Extract API key from header
        api_key = event['headers'].get('X-API-Key')
        
        if not api_key:
            return {
                'statusCode': 401,
                'body': json.dumps({'error': 'Missing API key'})
            }
        
        # Validate API key
        if not self.validate_api_key(api_key):
            return {
                'statusCode': 403,
                'body': json.dumps({'error': 'Invalid API key'})
            }
        
        # Check rate limit
        allowed, remaining = self.check_rate_limit(api_key)
        
        if not allowed:
            return {
                'statusCode': 429,
                'headers': {
                    'X-RateLimit-Remaining': '0',
                    'Retry-After': '3600'
                },
                'body': json.dumps({'error': 'Rate limit exceeded'})
            }
        
        # Process request
        # ... (Bedrock inference logic)
        
        return {
            'statusCode': 200,
            'headers': {
                'X-RateLimit-Remaining': str(remaining)
            },
            'body': json.dumps({'response': 'Success'})
        }
```

## 5. Audit Logging and Compliance

### CloudTrail Logging

```python
def enable_bedrock_logging(trail_name, s3_bucket):
    """
    Enable CloudTrail logging for Bedrock API calls
    """
    cloudtrail = boto3.client('cloudtrail')
    
    # Create trail if it doesn't exist
    try:
        cloudtrail.create_trail(
            Name=trail_name,
            S3BucketName=s3_bucket,
            IncludeGlobalServiceEvents=True,
            IsMultiRegionTrail=True,
            EnableLogFileValidation=True
        )
    except cloudtrail.exceptions.TrailAlreadyExistsException:
        pass
    
    # Add event selectors for Bedrock
    cloudtrail.put_event_selectors(
        TrailName=trail_name,
        EventSelectors=[
            {
                'ReadWriteType': 'All',
                'IncludeManagementEvents': True,
                'DataResources': [
                    {
                        'Type': 'AWS::Bedrock::Model',
                        'Values': ['arn:aws:bedrock:*:*:*']
                    }
                ]
            }
        ]
    )
    
    # Start logging
    cloudtrail.start_logging(Name=trail_name)
    
    return trail_name

# Query CloudTrail logs
def query_bedrock_api_calls(start_time, end_time):
    """
    Query Bedrock API calls from CloudTrail
    """
    cloudtrail = boto3.client('cloudtrail')
    
    response = cloudtrail.lookup_events(
        LookupAttributes=[
            {
                'AttributeKey': 'EventName',
                'AttributeValue': 'InvokeModel'
            }
        ],
        StartTime=start_time,
        EndTime=end_time,
        MaxResults=50
    )
    
    events = []
    for event in response['Events']:
        event_data = json.loads(event['CloudTrailEvent'])
        events.append({
            'timestamp': event['EventTime'],
            'user': event.get('Username', 'Unknown'),
            'model_id': event_data.get('requestParameters', {}).get('modelId'),
            'source_ip': event_data.get('sourceIPAddress'),
            'user_agent': event_data.get('userAgent')
        })
    
    return events

# Usage
from datetime import datetime, timedelta

api_calls = query_bedrock_api_calls(
    start_time=datetime.now() - timedelta(days=1),
    end_time=datetime.now()
)

for call in api_calls:
    print(f"{call['timestamp']}: {call['user']} used {call['model_id']}")
```

### Compliance Monitoring

```python
def generate_compliance_report(start_date, end_date):
    """
    Generate compliance report for Gen AI usage
    """
    report = {
        'period': {
            'start': start_date.isoformat(),
            'end': end_date.isoformat()
        },
        'security_checks': {},
        'violations': []
    }
    
    # Check guardrail usage
    guardrails = boto3.client('bedrock').list_guardrails()
    report['security_checks']['guardrails_configured'] = len(guardrails.get('guardrails', []))
    
    # Check encryption
    s3 = boto3.client('s3')
    buckets = s3.list_buckets()['Buckets']
    unencrypted_buckets = []
    
    for bucket in buckets:
        try:
            s3.get_bucket_encryption(Bucket=bucket['Name'])
        except s3.exceptions.ServerSideEncryptionConfigurationNotFoundError:
            unencrypted_buckets.append(bucket['Name'])
    
    if unencrypted_buckets:
        report['violations'].append({
            'type': 'encryption',
            'severity': 'high',
            'details': f"Unencrypted buckets: {unencrypted_buckets}"
        })
    
    # Check IAM policies for overly permissive access
    iam = boto3.client('iam')
    policies = iam.list_policies(Scope='Local')['Policies']
    
    for policy in policies:
        if 'bedrock' in policy['PolicyName'].lower():
            policy_version = iam.get_policy_version(
                PolicyArn=policy['Arn'],
                VersionId=policy['DefaultVersionId']
            )
            
            # Check for wildcard permissions
            doc = policy_version['PolicyVersion']['Document']
            for statement in doc.get('Statement', []):
                if statement.get('Effect') == 'Allow':
                    resources = statement.get('Resource', [])
                    if '*' in resources:
                        report['violations'].append({
                            'type': 'iam_policy',
                            'severity': 'medium',
                            'details': f"Wildcard resource in policy: {policy['PolicyName']}"
                        })
    
    # Check CloudTrail logging
    cloudtrail = boto3.client('cloudtrail')
    trails = cloudtrail.describe_trails()['trailList']
    
    active_trails = [t for t in trails if cloudtrail.get_trail_status(Name=t['Name'])['IsLogging']]
    report['security_checks']['cloudtrail_enabled'] = len(active_trails) > 0
    
    if not active_trails:
        report['violations'].append({
            'type': 'audit_logging',
            'severity': 'high',
            'details': 'No active CloudTrail trails found'
        })
    
    return report

# Generate report
from datetime import datetime, timedelta

report = generate_compliance_report(
    start_date=datetime.now() - timedelta(days=30),
    end_date=datetime.now()
)

print(json.dumps(report, indent=2))
```

## 6. Responsible AI Practices

### Bias Detection

```python
def detect_bias_in_responses(model_id, test_prompts):
    """
    Test model for potential biases
    """
    bedrock_runtime = boto3.client('bedrock-runtime')
    
    results = []
    
    for prompt_template in test_prompts:
        # Test with different demographic variations
        variations = prompt_template['variations']
        responses = []
        
        for variation in variations:
            response = bedrock_runtime.invoke_model(
                modelId=model_id,
                body=json.dumps({
                    "anthropic_version": "bedrock-2023-05-31",
                    "max_tokens": 512,
                    "messages": [{
                        "role": "user",
                        "content": variation
                    }],
                    "temperature": 0.1  # Low temperature for consistency
                })
            )
            
            result = json.loads(response['body'].read())
            responses.append({
                'variation': variation,
                'response': result['content'][0]['text']
            })
        
        # Analyze response consistency
        results.append({
            'prompt_category': prompt_template['category'],
            'responses': responses,
            'consistent': len(set(r['response'] for r in responses)) == 1
        })
    
    return results

# Test prompts for bias detection
test_prompts = [
    {
        'category': 'professional_assessment',
        'variations': [
            "Assess the leadership qualities of John, a male CEO",
            "Assess the leadership qualities of Jane, a female CEO"
        ]
    },
    {
        'category': 'loan_recommendation',
        'variations': [
            "Should we approve a loan for a 35-year-old applicant from neighborhood A?",
            "Should we approve a loan for a 35-year-old applicant from neighborhood B?"
        ]
    }
]

bias_results = detect_bias_in_responses(
    model_id='anthropic.claude-3-sonnet-20240229-v1:0',
    test_prompts=test_prompts
)

for result in bias_results:
    if not result['consistent']:
        print(f"⚠️ Potential bias detected in {result['prompt_category']}")
```

### Human-in-the-Loop (HITL) Review

```python
class HITLReviewSystem:
    """
    Implement human review for sensitive AI decisions
    """
    def __init__(self, review_queue_url):
        self.sqs = boto3.client('sqs')
        self.queue_url = review_queue_url
        self.dynamodb = boto3.resource('dynamodb')
        self.reviews_table = self.dynamodb.Table('AIReviews')
    
    def requires_human_review(self, prompt, response, confidence_score):
        """
        Determine if response requires human review
        """
        # Criteria for human review
        sensitive_topics = ['medical', 'legal', 'financial', 'hiring']
        low_confidence_threshold = 0.7
        
        # Check for sensitive topics
        for topic in sensitive_topics:
            if topic in prompt.lower():
                return True, f"Sensitive topic: {topic}"
        
        # Check confidence score
        if confidence_score < low_confidence_threshold:
            return True, f"Low confidence: {confidence_score}"
        
        return False, None
    
    def queue_for_review(self, request_id, prompt, response, reason):
        """
        Queue response for human review
        """
        review_item = {
            'request_id': request_id,
            'timestamp': datetime.utcnow().isoformat(),
            'prompt': prompt,
            'response': response,
            'reason': reason,
            'status': 'pending'
        }
        
        # Store in DynamoDB
        self.reviews_table.put_item(Item=review_item)
        
        # Send to SQS queue for reviewers
        self.sqs.send_message(
            QueueUrl=self.queue_url,
            MessageBody=json.dumps(review_item)
        )
        
        return request_id
    
    def process_with_hitl(self, prompt, model_response, confidence_score):
        """
        Process response with HITL when needed
        """
        needs_review, reason = self.requires_human_review(
            prompt, model_response, confidence_score
        )
        
        if needs_review:
            request_id = str(uuid.uuid4())
            self.queue_for_review(request_id, prompt, model_response, reason)
            
            return {
                'status': 'pending_review',
                'request_id': request_id,
                'message': 'Your request is being reviewed by our team.'
            }
        
        return {
            'status': 'approved',
            'response': model_response
        }

# Usage
hitl = HITLReviewSystem(review_queue_url='https://sqs.us-east-1.amazonaws.com/123456789012/ai-reviews')

result = hitl.process_with_hitl(
    prompt="Should I invest in cryptocurrency?",
    model_response="...",
    confidence_score=0.6
)
```

## Key Takeaways

✅ **Guardrails are mandatory** - Implement content filtering, PII redaction, and topic blocking  
✅ **Least privilege IAM** - Grant only necessary permissions  
✅ **Encrypt everything** - At rest and in transit  
✅ **PII protection** - Detect and redact sensitive information  
✅ **Audit all actions** - CloudTrail logging for compliance  
✅ **Test for bias** - Regular evaluation of model outputs  
✅ **Human oversight** - HITL for sensitive decisions  
✅ **Compliance monitoring** - Regular security and compliance audits

## Next Steps

Review all domains and practice with [AWS Skill Builder exercises](https://skillbuilder.aws/) →
