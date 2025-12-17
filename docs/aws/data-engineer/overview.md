# AWS Certified Data Engineer - Associate

## Certification Overview

The AWS Certified Data Engineer - Associate certification validates your ability to design, build, operationalize, and secure data pipelines and manage data lifecycle on AWS.

### Exam Details

| Aspect | Details |
|--------|---------|
| **Exam Code** | DEA-C01 |
| **Duration** | 130 minutes |
| **Questions** | 65 questions (multiple choice/response) |
| **Passing Score** | 720/1000 |
| **Cost** | $150 USD |
| **Languages** | English, Japanese, Korean, Simplified Chinese |
| **Validity** | 3 years |
| **Testing** | Pearson VUE or Online Proctored |

### Target Audience

**Ideal Candidate:**
- 2-3 years of data engineering or data architecture experience
- 1-2 years of hands-on AWS experience
- Experience with data pipelines, ETL/ELT processes
- Knowledge of SQL and at least one programming language (Python preferred)

### Exam Domains

```
Domain 1: Data Ingestion and Transformation (34%)
├── Ingestion patterns and services
├── Transformation techniques
├── ETL/ELT processes
└── Streaming and batch processing

Domain 2: Data Store Management (26%)
├── Data store selection
├── Database design and modeling
├── Data lake architecture
└── Storage optimization

Domain 3: Data Operations and Support (22%)
├── Pipeline orchestration
├── Monitoring and logging
├── Performance optimization
└── Troubleshooting

Domain 4: Data Security and Governance (18%)
├── Encryption and access control
├── Compliance and auditing
├── Data quality and validation
└── Lifecycle management
```

## Key AWS Services

### Data Ingestion & Transfer
- **AWS Glue** - Serverless ETL service
- **AWS DMS** - Database Migration Service
- **Amazon Kinesis** - Real-time data streaming
- **AWS DataSync** - Automated data transfer
- **AWS Transfer Family** - SFTP, FTPS, FTP file transfers
- **Amazon AppFlow** - SaaS data integration

### Data Storage
- **Amazon S3** - Object storage (data lakes)
- **Amazon RDS** - Relational databases
- **Amazon Redshift** - Data warehouse
- **Amazon DynamoDB** - NoSQL database
- **Amazon DocumentDB** - MongoDB-compatible
- **Amazon Neptune** - Graph database
- **Amazon Timestream** - Time-series database

### Data Processing & Analytics
- **AWS Glue DataBrew** - Visual data preparation
- **Amazon EMR** - Managed Hadoop/Spark
- **Amazon Athena** - Serverless SQL queries
- **AWS Lake Formation** - Data lake management
- **Amazon QuickSight** - Business intelligence

### Orchestration & Workflow
- **AWS Step Functions** - Visual workflows
- **Amazon MWAA** - Managed Apache Airflow
- **AWS Glue Workflows** - ETL orchestration
- **Amazon EventBridge** - Event-driven architecture

### Monitoring & Governance
- **Amazon CloudWatch** - Monitoring and logging
- **AWS CloudTrail** - API activity auditing
- **AWS Glue Data Catalog** - Metadata management
- **Amazon DataZone** - Data governance
- **AWS Macie** - Sensitive data discovery

## Study Path

### Week 1-2: Foundation
- [ ] Review AWS core services (IAM, VPC, S3)
- [ ] Learn SQL fundamentals
- [ ] Python for data engineering basics
- [ ] Set up AWS account and practice environment

### Week 3-4: Domain 1 - Data Ingestion
- [ ] Study AWS Glue architecture
- [ ] Practice with Kinesis Data Streams
- [ ] Learn DMS migration patterns
- [ ] Build ETL pipelines

### Week 5-6: Domain 2 - Data Stores
- [ ] Compare database services
- [ ] Design data lake on S3
- [ ] Practice with Redshift
- [ ] Learn partitioning strategies

### Week 7-8: Domain 3 - Operations
- [ ] Set up Step Functions workflows
- [ ] Configure CloudWatch monitoring
- [ ] Practice performance tuning
- [ ] Implement error handling

### Week 9-10: Domain 4 - Security
- [ ] Configure encryption (at-rest/in-transit)
- [ ] Implement IAM policies
- [ ] Practice with Lake Formation
- [ ] Learn compliance requirements

### Week 11-12: Practice & Review
- [ ] Take practice exams
- [ ] Review weak areas
- [ ] Hands-on labs
- [ ] Final preparation

## Quick Reference

### Data Ingestion Patterns

| Pattern | Use Case | Service |
|---------|----------|---------|
| **Batch** | Scheduled, large datasets | AWS Glue, EMR |
| **Streaming** | Real-time processing | Kinesis, MSK |
| **Change Data Capture** | Database replication | DMS, Glue CDC |
| **API Integration** | SaaS applications | AppFlow, Lambda |
| **File Transfer** | Legacy systems | Transfer Family |

### Database Selection Guide

| Requirement | Service | Best For |
|-------------|---------|----------|
| OLTP (Transactional) | RDS, Aurora | High-throughput transactions |
| OLAP (Analytics) | Redshift | Data warehousing |
| Key-Value | DynamoDB | Millisecond latency, scale |
| Document | DocumentDB | JSON documents, MongoDB apps |
| Graph | Neptune | Relationship queries |
| Time-Series | Timestream | IoT, metrics, logs |

### ETL vs ELT

**ETL (Extract, Transform, Load):**
- Transform data before loading
- Use when: Limited storage, complex transformations
- Services: AWS Glue, EMR

**ELT (Extract, Load, Transform):**
- Load raw data, transform in warehouse
- Use when: Abundant storage, flexible analysis
- Services: Redshift Spectrum, Athena

### Data Lake Zones

```
Raw Zone (Bronze)
├── Ingested data as-is
├── No transformations
└── S3 Standard

Curated Zone (Silver)
├── Cleaned and validated
├── Basic transformations
└── S3 Standard-IA

Analytics Zone (Gold)
├── Business-ready datasets
├── Aggregated and optimized
└── S3 Intelligent-Tiering
```

### Kinesis Services Comparison

| Service | Use Case | Capacity |
|---------|----------|----------|
| **Data Streams** | Custom processing, real-time | Manual scaling (shards) |
| **Data Firehose** | Load to destinations | Auto-scaling |
| **Data Analytics** | SQL on streaming data | Managed |
| **Video Streams** | Video ingestion/processing | Per stream |

### Redshift Best Practices

**Distribution Styles:**
- `KEY`: Large tables with joins
- `ALL`: Small dimension tables
- `EVEN`: No common join columns
- `AUTO`: Let Redshift decide

**Sort Keys:**
- Range queries: Use sort key on date/time
- Joins: Sort on join columns
- Single column vs Compound: Based on query patterns

### Glue Job Types

| Type | Use Case | Language |
|------|----------|----------|
| **Python Shell** | Simple scripts, APIs | Python |
| **Spark (Scala)** | Complex transformations | Scala |
| **Spark (Python)** | Most common ETL | PySpark |
| **Streaming** | Real-time processing | PySpark |

### Security Best Practices

**Encryption:**
- ✅ S3: SSE-S3, SSE-KMS, or SSE-C
- ✅ RDS: Enable encryption at creation
- ✅ Redshift: KMS encryption
- ✅ Kinesis: Server-side encryption

**Access Control:**
- ✅ Use IAM roles (not users for services)
- ✅ Implement least privilege
- ✅ Enable MFA for sensitive operations
- ✅ Use Lake Formation for data lake permissions

**Compliance:**
- ✅ Enable CloudTrail logging
- ✅ Use AWS Config for compliance
- ✅ Implement data retention policies
- ✅ Use Macie for PII detection

## Exam Tips

### Time Management
- 130 minutes / 65 questions = 2 minutes per question
- First pass: 70 minutes (confident answers)
- Second pass: 45 minutes (flagged questions)
- Review: 15 minutes

### Common Question Themes

**Most Cost-Effective Solution:**
- S3 > EBS for storage
- Serverless > provisioned (variable workloads)
- Reserved capacity for predictable workloads

**Best Performance:**
- Consider latency requirements
- Evaluate data transfer costs
- Look for caching opportunities

**Most Secure:**
- Encryption everywhere
- Least privilege access
- VPC endpoints for AWS services

**Operationally Efficient:**
- Managed services over self-managed
- Automation over manual processes
- Monitoring and alerting

### Keywords to Watch

| Keyword | Likely Answer |
|---------|---------------|
| "Real-time" | Kinesis, Lambda |
| "Serverless" | Glue, Athena, Lambda |
| "Data warehouse" | Redshift |
| "NoSQL" | DynamoDB |
| "Data lake" | S3 + Glue/Athena |
| "Migration" | DMS |
| "Orchestration" | Step Functions, MWAA |
| "PII/sensitive data" | Macie, KMS |

## Study Resources

### Official AWS Resources
- [AWS Skill Builder - Data Engineer Learning Plan](https://skillbuilder.aws/)
- [AWS Data Engineer Exam Guide](https://d1.awsstatic.com/training-and-certification/docs-data-engineer-associate/AWS-Certified-Data-Engineer-Associate_Exam-Guide.pdf)
- [AWS Workshops - Data & Analytics](https://workshops.aws/)
- [AWS Whitepapers - Data Analytics](https://aws.amazon.com/whitepapers/)

### Hands-On Practice
- [AWS Glue Getting Started](https://docs.aws.amazon.com/glue/)
- [Redshift Tutorials](https://docs.aws.amazon.com/redshift/)
- [Kinesis Examples](https://github.com/aws-samples/amazon-kinesis-data-streams-for-aws-glue-streaming-etl)
- [Data Lake on AWS](https://aws.amazon.com/solutions/implementations/data-lake-solution/)

### Community Resources
- AWS Data & Analytics Community
- r/aws (Reddit)
- AWS re:Post
- LinkedIn AWS groups

## Prerequisites Check

Before starting your preparation:

- [ ] Comfortable with SQL queries
- [ ] Basic Python programming
- [ ] Understanding of ETL concepts
- [ ] Familiar with AWS core services (IAM, VPC, S3)
- [ ] Experience with at least one database system
- [ ] Basic understanding of data modeling

## Success Metrics

Track your preparation:

- [ ] Completed all 4 domain study notes
- [ ] Built 5+ data pipelines in AWS
- [ ] Practiced with Glue, Kinesis, Redshift
- [ ] Configured data lake with proper zones
- [ ] Implemented encryption and access controls
- [ ] Set up monitoring and alerting
- [ ] Scored 85%+ on practice exams
- [ ] Understand cost optimization strategies

## Next Steps

1. **Start with Domain 1** - [Data Ingestion and Transformation](domain-1.md)
2. **Practice Hands-On** - Build real data pipelines
3. **Join Study Groups** - Learn with others
4. **Take Practice Exams** - Identify weak areas
5. **Schedule Exam** - Set your target date

---

**Good luck with your AWS Data Engineer certification journey!** 🚀

*Last Updated: December 5, 2025*
