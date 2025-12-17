# Quick Reference Guide - AWS ML Engineer Certification

This quick reference provides condensed information for last-minute review before the exam.

## AWS Service Quick Reference

### Data Services

| Service | Primary Use | Key Features | When to Use |
|---------|-------------|--------------|-------------|
| **S3** | Object storage | Scalable, durable, cheap | Default storage for data/models |
| **Glue** | ETL service | Serverless, data catalog | Transform and prepare data |
| **Kinesis** | Streaming data | Real-time, scalable | Streaming ingestion |
| **Athena** | Query S3 | Serverless SQL | Ad-hoc queries on S3 |
| **EMR** | Big data | Spark, Hadoop | Large-scale processing |

### ML Services

| Service | Primary Use | Best For | Limitations |
|---------|-------------|----------|-------------|
| **SageMaker Training** | Model training | Any ML model | Requires coding |
| **SageMaker Endpoints** | Real-time inference | <1s latency | Always running cost |
| **Batch Transform** | Batch inference | Large datasets | Minutes-hours latency |
| **Serverless Inference** | Variable traffic | Intermittent requests | Cold start delay |
| **Async Inference** | Large payloads | >1MB requests | Up to 15 min |

### AI Services (No ML Expertise Required)

| Service | Capability | Input | Output |
|---------|------------|-------|--------|
| **Rekognition** | Computer vision | Images/videos | Labels, faces, objects |
| **Comprehend** | NLP | Text | Sentiment, entities, topics |
| **Textract** | Document OCR | Documents | Text, forms, tables |
| **Transcribe** | Speech-to-text | Audio | Text transcription |
| **Translate** | Translation | Text | Translated text |
| **Forecast** | Time-series | Historical data | Predictions |
| **Personalize** | Recommendations | User-item interactions | Recommendations |

## Data Formats

| Format | Type | Best For | Compression | Schema |
|--------|------|----------|-------------|--------|
| **Parquet** | Columnar | Analytics, ML | Excellent | Yes |
| **ORC** | Columnar | Hive/Hadoop | Excellent | Yes |
| **Avro** | Row | Streaming, schema evolution | Good | Yes |
| **JSON** | Text | APIs, flexibility | Poor | No |
| **CSV** | Text | Simple, universal | Poor | No |
| **RecordIO** | Binary | SageMaker training | Good | No |

## ML Algorithms Quick Reference

### Supervised Learning

| Algorithm | Type | Use Case | SageMaker Built-in |
|-----------|------|----------|-------------------|
| Linear/Logistic Regression | Linear | Simple problems | ✅ Linear Learner |
| Decision Trees | Tree | Interpretable | ❌ |
| Random Forest | Ensemble | General purpose | ❌ |
| XGBoost | Boosting | Structured data | ✅ XGBoost |
| Neural Networks | Deep learning | Complex patterns | ✅ Image/Object Detection |
| SVM | Kernel-based | High-dimensional | ❌ |
| KNN | Instance-based | Simple classification | ✅ K-Nearest Neighbors |

### Unsupervised Learning

| Algorithm | Purpose | SageMaker Built-in |
|-----------|---------|-------------------|
| K-Means | Clustering | ✅ |
| PCA | Dimensionality reduction | ✅ |
| Random Cut Forest | Anomaly detection | ✅ |
| Hierarchical Clustering | Taxonomy | ❌ |
| Autoencoders | Feature learning | ❌ (custom) |

## Evaluation Metrics

### Classification

| Metric | Formula | When to Use | Range |
|--------|---------|-------------|-------|
| **Accuracy** | (TP+TN) / Total | Balanced classes | 0-1 |
| **Precision** | TP / (TP+FP) | Minimize false positives | 0-1 |
| **Recall** | TP / (TP+FN) | Minimize false negatives | 0-1 |
| **F1 Score** | 2×(P×R)/(P+R) | Balance P and R | 0-1 |
| **AUC-ROC** | Area under curve | Overall performance | 0.5-1 |

**When to use:**
- **Accuracy**: Balanced datasets
- **Precision**: Spam detection (false positive costly)
- **Recall**: Disease detection (false negative costly)
- **F1**: Imbalanced classes
- **AUC**: Compare models overall

### Regression

| Metric | Formula | Characteristics |
|--------|---------|----------------|
| **MSE** | $\frac{1}{n}\sum(y-\hat{y})^2$ | Penalizes large errors |
| **RMSE** | $\sqrt{MSE}$ | Same units as target |
| **MAE** | $\frac{1}{n}\sum\|y-\hat{y}\|$ | Robust to outliers |
| **R²** | $1-\frac{SS_{res}}{SS_{tot}}$ | Variance explained (0-1) |

## Instance Types

### Training

| Type | vCPU | Memory | Use Case | Cost |
|------|------|--------|----------|------|
| **ml.m5.xlarge** | 4 | 16 GB | Small models, dev | $ |
| **ml.c5.2xlarge** | 8 | 16 GB | CPU-intensive | $$ |
| **ml.p3.2xlarge** | 8 | 61 GB + 1 GPU | Deep learning | $$$$ |
| **ml.p4d.24xlarge** | 96 | 1152 GB + 8 GPUs | Large-scale training | $$$$$ |
| **ml.trn1.32xlarge** | 128 | 512 GB + Trainium | Cost-effective training | $$$ |

### Inference

| Type | Use Case | Cost Model | Best For |
|------|----------|------------|----------|
| **Real-time** | <100ms latency | Always running | Production apps |
| **Serverless** | Variable traffic | Per request | Intermittent use |
| **Batch** | Bulk processing | Job duration | Scheduled jobs |
| **Async** | Large payloads | Job duration | >1MB requests |
| **ml.inf1** | Inferentia chip | Running | Cost-optimized |

## Deployment Strategies

| Strategy | Downtime | Rollback | Risk | Best For |
|----------|----------|----------|------|----------|
| **All-at-once** | Yes | Manual | High | Dev/test |
| **Blue/Green** | No | Instant | Low | Production |
| **Canary** | No | Gradual | Very Low | Critical systems |
| **Linear** | No | Gradual | Low | Controlled rollout |

## Scaling Policies

| Type | Behavior | Use Case | Responsiveness |
|------|----------|----------|----------------|
| **Target Tracking** | Maintain metric at target | Steady traffic | Medium |
| **Step Scaling** | Add/remove by thresholds | Variable spikes | High |
| **Scheduled** | Time-based | Predictable patterns | Planned |

## Cost Optimization

### Training

| Strategy | Savings | Trade-off |
|----------|---------|-----------|
| **Spot Instances** | 70-90% | Can be interrupted |
| **Managed Spot Training** | 70-90% | Automatic checkpointing |
| **Savings Plans** | Up to 64% | 1-3 year commitment |
| **Right-sizing** | 20-40% | Need proper monitoring |

### Inference

| Strategy | Savings | Best For |
|----------|---------|----------|
| **Serverless** | 70%+ | Low/variable traffic |
| **Multi-model Endpoints** | Up to 90% | Multiple models |
| **Auto-scaling** | 30-50% | Variable traffic |
| **Inf1 Instances** | 45% | Inference workloads |
| **Batch Transform** | 60%+ | No real-time need |

## Security Best Practices

### IAM

```json
// Least privilege principle
{
  "Effect": "Allow",
  "Action": ["s3:GetObject"],
  "Resource": "arn:aws:s3:::my-bucket/models/*"
}
```

### Encryption

| Type | Service | Key Management |
|------|---------|----------------|
| **At Rest** | S3, EBS | SSE-S3, SSE-KMS |
| **In Transit** | All | TLS 1.2+ |
| **Model Artifacts** | S3 | KMS |

### Network

| Component | Purpose | Best Practice |
|-----------|---------|---------------|
| **VPC** | Network isolation | Private subnets |
| **Security Groups** | Firewall | Least privilege |
| **VPC Endpoints** | AWS service access | Avoid internet |
| **Network Isolation** | Complete isolation | Sensitive workloads |

## Monitoring Metrics

### Model Performance

| Metric | Threshold | Action |
|--------|-----------|--------|
| **Accuracy** | <85% | Retrain model |
| **Latency p99** | >1000ms | Scale or optimize |
| **Error Rate** | >5% | Investigate |
| **Drift (PSI)** | >0.25 | Retrain |

### Infrastructure

| Metric | Target | Action if Exceeded |
|--------|--------|-------------------|
| **CPU Utilization** | 60-80% | Scale out/in |
| **Memory** | <90% | Increase memory |
| **Invocations/sec** | Depends | Auto-scale |
| **ModelLatency** | <1000ms | Optimize/scale |

## Common Formulas

### Bias Metrics

- **Class Imbalance (CI)**: $(n_a - n_d) / (n_a + n_d)$
- **DPL**: $\frac{n_a^{(1)}}{n_a} - \frac{n_d^{(1)}}{n_d}$
- **PSI**: $\sum (actual\% - expected\%) \times \ln(\frac{actual\%}{expected\%})$

### Feature Engineering

- **Normalization**: $x' = \frac{x - x_{min}}{x_{max} - x_{min}}$
- **Standardization**: $x' = \frac{x - \mu}{\sigma}$
- **Log Transform**: $x' = \log(1 + x)$

## Exam Tips

### Time Management
- 170 minutes for 65 questions = 2.6 min/question
- Flag difficult questions, return later
- Leave no question unanswered (no penalty)

### Question Patterns
1. **Scenario-based**: Read carefully, identify key requirements
2. **Best practice**: Choose AWS-recommended approach
3. **Cost optimization**: Usually prefer serverless, managed services
4. **Security**: Always prefer encryption, least privilege
5. **Troubleshooting**: Eliminate obviously wrong answers

### Keywords to Watch
- **"Most cost-effective"** → Spot, Serverless, Batch
- **"Lowest latency"** → Real-time endpoint, GPU
- **"Secure"** → VPC, encryption, IAM
- **"Scalable"** → Auto-scaling, serverless
- **"Minimal operational overhead"** → Managed services, serverless

### Common Traps
- ❌ Over-engineering simple problems
- ❌ Choosing more expensive option when cheaper works
- ❌ Ignoring security requirements
- ❌ Forgetting service limits/quotas
- ❌ Not considering cost implications

## Service Limits (Important!)

| Service | Limit | Workaround |
|---------|-------|------------|
| **SageMaker Endpoints** | 50 per region | Request increase |
| **S3 Bucket** | 100 per account | Request increase |
| **Lambda Timeout** | 15 minutes | Use Fargate/ECS |
| **Lambda Memory** | 10 GB | Use containers |
| **API Gateway** | 10,000 RPS | CloudFront, caching |

## Last-Minute Checklist

### Core Concepts
- [ ] Understand difference between endpoint types
- [ ] Know when to use which algorithm
- [ ] Memorize key evaluation metrics
- [ ] Understand bias detection metrics
- [ ] Know deployment strategies

### AWS Services
- [ ] SageMaker components (Training, Endpoints, Pipelines)
- [ ] AI services capabilities
- [ ] Data services (S3, Glue, Kinesis)
- [ ] Monitoring (CloudWatch, Model Monitor)
- [ ] Security (IAM, KMS, VPC)

### Best Practices
- [ ] Cost optimization strategies
- [ ] Security best practices
- [ ] Deployment patterns
- [ ] Monitoring and alerting
- [ ] MLOps principles

---

**Remember**: Focus on understanding concepts, not just memorizing. AWS wants you to choose the best solution for the given scenario!

*Last Updated: December 5, 2025*
