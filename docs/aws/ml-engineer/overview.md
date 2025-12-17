# AWS Certified Machine Learning Engineer - Associate

## Certification Overview

The AWS Certified Machine Learning Engineer - Associate certification validates your ability to design, build, deploy, and maintain machine learning solutions on AWS. This certification is ideal for ML engineers, data scientists, and DevOps engineers working with ML workloads.

## Exam Details

| Attribute | Details |
|-----------|---------|
| **Exam Code** | MLA-C01 |
| **Exam Format** | Multiple choice and multiple response |
| **Number of Questions** | 65 questions |
| **Exam Duration** | 130 minutes  (2 hours 10 minutes) |
| **Passing Score** | 720 out of 1000 |
| **Cost** | $150 USD |
| **Languages** | English, Japanese, Korean, Simplified Chinese |
| **Delivery Method** | Pearson VUE testing center or online proctored |

## Domain Breakdown

The exam is divided into four domains with the following weights:

```
Domain 1: Data Preparation for ML (28%)
├── Task 1.1: Ingest and store data
├── Task 1.2: Transform data and perform feature engineering
└── Task 1.3: Ensure data integrity and prepare data for modeling

Domain 2: ML Model Development (26%)
├── Task 2.1: Choose a modeling approach
├── Task 2.2: Train and refine models
└── Task 2.3: Analyze model performance

Domain 3: Deployment and Orchestration (22%)
├── Task 3.1: Select deployment infrastructure
├── Task 3.2: Create and script infrastructure
└── Task 3.3: Use automated orchestration tools (CI/CD)

Domain 4: Monitoring, Maintenance, and Security (24%)
├── Task 4.1: Monitor model inference
├── Task 4.2: Monitor and optimize infrastructure and costs
└── Task 4.3: Secure AWS resources
```

## Target Audience

This certification is designed for:

- **ML Engineers** who build and deploy production ML systems
- **Data Scientists** who implement ML solutions on AWS
- **DevOps Engineers** who manage ML infrastructure
- **Solutions Architects** specializing in ML workloads
- **Software Engineers** working on ML applications

## Prerequisites

### Recommended Experience
- 1-2 years of hands-on experience with ML/AI on AWS
- Experience with SageMaker and other AWS ML services
- Understanding of ML algorithms and model training
- Python programming skills
- Familiarity with AWS core services (S3, EC2, IAM, VPC)

### Required Knowledge Areas
1. **ML Fundamentals**: Supervised/unsupervised learning, model evaluation
2. **Python Programming**: Pandas, NumPy, Scikit-learn, TensorFlow/PyTorch
3. **AWS Services**: SageMaker, S3, Lambda, EC2, IAM, CloudWatch
4. **Data Engineering**: ETL, data pipelines, data quality
5. **MLOps**: CI/CD, model monitoring, deployment strategies
6. **Security**: Encryption, IAM policies, VPC configuration

## Key AWS Services Covered

### Core ML Services
| Service | Purpose |
|---------|---------|
| **Amazon SageMaker** | End-to-end ML platform |
| **SageMaker Studio** | Integrated development environment |
| **SageMaker Pipelines** | ML workflow orchestration |
| **SageMaker Feature Store** | Feature management |
| **SageMaker Model Registry** | Model versioning and governance |
| **SageMaker Model Monitor** | Model and data quality monitoring |
| **SageMaker Clarify** | Bias detection and explainability |
| **SageMaker Neo** | Model optimization for edge devices |
| **SageMaker JumpStart** | Pre-trained models and solutions |

### AI Services
| Service | Purpose |
|---------|---------|
| **Amazon Bedrock** | Foundation models and generative AI |
| **Amazon Rekognition** | Image and video analysis |
| **Amazon Comprehend** | Natural language processing |
| **Amazon Textract** | Document text and data extraction |
| **Amazon Transcribe** | Speech-to-text conversion |
| **Amazon Translate** | Neural machine translation |
| **Amazon Polly** | Text-to-speech conversion |
| **Amazon Forecast** | Time-series forecasting |
| **Amazon Personalize** | Recommendation systems |

### Data & Infrastructure Services
| Service | Purpose |
|---------|---------|
| **Amazon S3** | Object storage for data and models |
| **AWS Glue** | ETL and data cataloging |
| **AWS Glue DataBrew** | Visual data preparation |
| **Amazon Athena** | SQL queries on S3 data |
| **Amazon Kinesis** | Real-time data streaming |
| **Amazon EMR** | Big data processing (Spark) |
| **Amazon EFS/FSx** | File storage for training |

### Deployment & Monitoring
| Service | Purpose |
|---------|---------|
| **AWS Lambda** | Serverless compute for inference |
| **Amazon ECS/EKS** | Container orchestration |
| **Amazon ECR** | Container registry |
| **AWS CodePipeline** | CI/CD orchestration |
| **AWS CodeBuild** | Build and test automation |
| **AWS CodeDeploy** | Deployment automation |
| **Amazon CloudWatch** | Monitoring and logging |
| **AWS X-Ray** | Distributed tracing |
| **Amazon EventBridge** | Event-driven automation |

### Security & Governance
| Service | Purpose |
|---------|---------|
| **AWS IAM** | Identity and access management |
| **AWS KMS** | Encryption key management |
| **Amazon VPC** | Network isolation |
| **AWS CloudTrail** | API activity logging |
| **AWS Config** | Resource configuration tracking |
| **AWS Secrets Manager** | Secrets storage |

## Exam Content Outline

### Domain 1: Data Preparation for ML (28%)

**Key Topics:**
- Data formats (Parquet, JSON, CSV, Avro, ORC)
- Data ingestion (S3, Kinesis, Glue)
- Feature engineering and transformation
- Data quality and validation
- Bias detection and mitigation
- Data security and compliance

**AWS Services:** S3, Glue, Kinesis, SageMaker Data Wrangler, SageMaker Feature Store, SageMaker Ground Truth

### Domain 2: ML Model Development (26%)

**Key Topics:**
- Algorithm selection for business problems
- SageMaker built-in algorithms
- Model training and hyperparameter tuning
- Regularization techniques
- Model evaluation metrics
- Ensemble methods
- Model compression

**AWS Services:** SageMaker Training, SageMaker Automatic Model Tuning, SageMaker Experiments, SageMaker Debugger, Amazon Bedrock, SageMaker JumpStart

### Domain 3: Deployment and Orchestration (22%)

**Key Topics:**
- Deployment strategies (real-time, batch, async, serverless)
- Infrastructure as Code (CloudFormation, CDK)
- Container management (Docker, ECR, ECS, EKS)
- Auto-scaling and load balancing
- CI/CD pipelines for ML
- Multi-model and multi-container deployments

**AWS Services:** SageMaker Endpoints, Lambda, ECS/EKS, CodePipeline, SageMaker Pipelines, Step Functions

### Domain 4: Monitoring, Maintenance, and Security (24%)

**Key Topics:**
- Model drift detection
- Performance monitoring
- Cost optimization
- Security best practices
- IAM policies and roles
- VPC configuration
- Encryption and compliance

**AWS Services:** SageMaker Model Monitor, CloudWatch, CloudTrail, IAM, KMS, VPC, Cost Explorer, Trusted Advisor

## Study Path

### Week 1-2: Foundation
- Review AWS ML fundamentals
- Set up AWS account and SageMaker Studio
- Complete SageMaker getting started tutorials
- Study Domain 1: Data Preparation

### Week 3-4: Model Development
- Study Domain 2: ML Model Development
- Practice with SageMaker built-in algorithms
- Experiment with hyperparameter tuning
- Build and train 2-3 models

### Week 5-6: Deployment
- Study Domain 3: Deployment and Orchestration
- Deploy models to different endpoint types
- Create CI/CD pipeline for ML
- Practice with containers and orchestration

### Week 7-8: Operations & Security
- Study Domain 4: Monitoring and Security
- Set up model monitoring
- Configure VPC and security groups
- Review cost optimization techniques

### Week 9-10: Review & Practice
- Complete all practice exams
- Review weak areas
- Go through quick reference guides
- Final hands-on practice

## Exam Tips

### Before the Exam
✅ Get 7-8 hours of sleep the night before  
✅ Arrive 15 minutes early (testing center) or test connection (online)  
✅ Have valid ID ready  
✅ Review key formulas and metrics  
✅ Review service comparison tables  

### During the Exam
✅ Read questions carefully (watch for "NOT" or "EXCEPT")  
✅ Eliminate obviously wrong answers first  
✅ Flag difficult questions and return later  
✅ Manage your time (2.6 minutes per question)  
✅ Don't spend too much time on one question  

### Common Question Patterns
- **Scenario-based**: Given a situation, choose the best approach
- **Comparison**: Which service/algorithm is most appropriate?
- **Troubleshooting**: What could cause this issue?
- **Best practices**: Which option follows AWS best practices?
- **Cost optimization**: What's the most cost-effective solution?

## Scoring and Results

- **Scaled Score**: 100-1000 (passing score: 720)
- **Immediate Results**: Pass/fail shown at testing center
- **Detailed Report**: Available in 5 business days
- **Certificate**: Digital badge and certificate in your AWS Certification account
- **Validity**: 3 years from exam date

## Recertification

To maintain your certification:
- **Option 1**: Retake the current exam before expiration
- **Option 2**: Pass a higher-level ML certification
- **Option 3**: Complete AWS Recertification exam (when available)

## Additional Resources

### Official AWS Resources
- [AWS Training Portal](https://www.aws.training/)
- [AWS Skill Builder](https://skillbuilder.aws/)
- [Exam Guide PDF](https://d1.awsstatic.com/training-and-certification/docs-ml/AWS-Certified-Machine-Learning-Engineer-Associate_Exam-Guide.pdf)
- [Sample Questions](https://d1.awsstatic.com/training-and-certification/docs-ml/AWS-Certified-Machine-Learning-Engineer-Associate_Sample-Questions.pdf)

### Hands-on Labs
- [SageMaker Examples Repository](https://github.com/aws/amazon-sagemaker-examples)
- [AWS Workshops](https://workshops.aws/)
- [AWS Free Tier](https://aws.amazon.com/free/)

### Community
- [AWS ML Community](https://aws.amazon.com/machine-learning/community/)
- [r/AWSCertifications](https://www.reddit.com/r/AWSCertifications/)
- [AWS re:Post](https://repost.aws/)

## Next Steps

Ready to start? Begin with:

1. [Domain 1: Data Preparation for ML](domain-1-data-preparation.md)
2. [Domain 2: ML Model Development](domain-2-model-development.md)
3. [Domain 3: Deployment and Orchestration](domain-3-deployment-orchestration.md)
4. [Domain 4: Monitoring, Maintenance, and Security](domain-4-monitoring-security.md)

**Good luck with your certification journey!** 🚀

---

*Last Updated: December 5, 2025*  
*Exam Version: MLA-C01 v1.0*
