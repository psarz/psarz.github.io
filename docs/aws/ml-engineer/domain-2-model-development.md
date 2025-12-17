# Domain 2: ML Model Development

## Overview
This domain covers model selection, training, refinement, and performance analysis for machine learning solutions on AWS.

---

## Task Statement 2.1: Choose a Modeling Approach

### Knowledge Areas

#### 1. ML Algorithms and Business Problems

**Supervised Learning:**

| Algorithm | Use Case | Pros | Cons |
|-----------|----------|------|------|
| **Linear Regression** | Continuous prediction | Simple, interpretable | Assumes linearity |
| **Logistic Regression** | Binary classification | Interpretable, fast | Linear decision boundary |
| **Decision Trees** | Classification/Regression | Interpretable, non-linear | Overfitting prone |
| **Random Forest** | General purpose | Robust, handles missing data | Less interpretable |
| **XGBoost/GBM** | Structured data | High accuracy | Complex, slower training |
| **SVM** | High-dimensional data | Effective in high dims | Slow for large datasets |
| **Neural Networks** | Complex patterns | Flexible, powerful | Needs lots of data |

**Unsupervised Learning:**

| Algorithm | Use Case | Example |
|-----------|----------|---------|
| **K-Means** | Customer segmentation | Group similar customers |
| **Hierarchical Clustering** | Taxonomy creation | Product categorization |
| **PCA** | Dimensionality reduction | Feature compression |
| **Autoencoders** | Anomaly detection | Fraud detection |
| **DBSCAN** | Density-based clustering | Geospatial analysis |

**Time Series:**

- **ARIMA**: Classical forecasting
- **Prophet**: Trend and seasonality
- **LSTM/GRU**: Complex patterns
- **DeepAR**: Probabilistic forecasting

**Recommendation Systems:**

- **Collaborative Filtering**: User-item interactions
- **Content-Based**: Item features
- **Factorization Machines**: Sparse data

#### 2. AWS AI Services

**Amazon Rekognition (Computer Vision):**
- Face detection and analysis
- Object and scene detection
- Text in images (OCR)
- Content moderation
- Celebrity recognition
- Custom labels

```python
import boto3

rekognition = boto3.client('rekognition')

# Detect labels
response = rekognition.detect_labels(
    Image={'S3Object': {'Bucket': 'bucket', 'Name': 'image.jpg'}},
    MaxLabels=10
)
```

**Amazon Transcribe (Speech-to-Text):**
- Audio transcription
- Real-time streaming
- Speaker identification
- Custom vocabulary
- Multiple languages

**Amazon Translate:**
- Neural machine translation
- 75+ languages
- Batch and real-time
- Custom terminology

**Amazon Polly (Text-to-Speech):**
- Neural voices
- 60+ languages
- SSML support

**Amazon Comprehend (NLP):**
- Sentiment analysis
- Entity recognition
- Key phrase extraction
- Language detection
- Topic modeling

**Amazon Textract:**
- OCR for documents
- Forms extraction
- Table detection

**Amazon Forecast:**
- Time series forecasting
- Automatic algorithm selection
- Built on DeepAR+

**Amazon Personalize:**
- Recommendation systems
- Real-time personalization
- Managed service

**Amazon Bedrock:**
- Foundation models (Claude, Llama, Titan, etc.)
- Fine-tuning capabilities
- RAG (Retrieval Augmented Generation)
- Agents and knowledge bases

```python
import boto3

bedrock = boto3.client('bedrock-runtime')

# Invoke model
response = bedrock.invoke_model(
    modelId='anthropic.claude-v2',
    body=json.dumps({
        "prompt": "Your prompt here",
        "max_tokens_to_sample": 500
    })
)
```

#### 3. Model Interpretability

**Why Interpretability Matters:**
- Regulatory compliance (GDPR, HIPAA)
- Business trust and adoption
- Debugging and improvement
- Bias detection

**Interpretable Models:**
- Linear/Logistic Regression
- Decision Trees
- Rule-based systems
- GAMs (Generalized Additive Models)

**Model-Agnostic Interpretation:**

**SHAP (SHapley Additive exPlanations):**
- Feature importance
- Local and global explanations
- Works with any model

```python
import shap

explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(X_test)
shap.summary_plot(shap_values, X_test)
```

**LIME (Local Interpretable Model-agnostic Explanations):**
- Local explanations
- Perturbs input to understand impact

**Feature Importance:**
- Built-in for tree models
- Permutation importance

**Partial Dependence Plots:**
- Shows feature effect on prediction

**Amazon SageMaker Clarify:**
- Bias detection
- Feature importance
- SHAP values
- Model explainability reports

#### 4. SageMaker Built-in Algorithms

**Supervised Learning:**

| Algorithm | Type | Use Case |
|-----------|------|----------|
| **XGBoost** | Tree-based | Structured data, classification/regression |
| **Linear Learner** | Linear model | High-dimensional sparse data |
| **Factorization Machines** | Matrix factorization | Recommendation, click prediction |
| **K-Nearest Neighbors** | Instance-based | Classification, regression |
| **Image Classification** | CNN | Image categorization |
| **Object Detection** | CNN | Object localization |
| **Semantic Segmentation** | CNN | Pixel-level classification |

**Unsupervised Learning:**

| Algorithm | Use Case |
|-----------|----------|
| **K-Means** | Clustering |
| **PCA** | Dimensionality reduction |
| **IP Insights** | Anomaly detection in IP addresses |
| **Random Cut Forest** | Anomaly detection |

**Text/NLP:**

| Algorithm | Use Case |
|-----------|----------|
| **BlazingText** | Text classification, Word2Vec |
| **Sequence-to-Sequence** | Machine translation |
| **Latent Dirichlet Allocation** | Topic modeling |
| **Neural Topic Model** | Topic discovery |
| **Object2Vec** | Embedding learning |

**Time Series:**

- **DeepAR**: Probabilistic forecasting

### Skills Required

#### 1. Assessing ML Solution Feasibility

**Data Assessment Checklist:**
- ✅ Data quality and completeness
- ✅ Sample size (typically 10x features minimum)
- ✅ Label availability and quality
- ✅ Feature relevance
- ✅ Data bias and representativeness

**Problem Complexity:**
- Linear vs. non-linear relationships
- High dimensionality
- Temporal dependencies
- Real-time requirements

**Decision Framework:**
```
Simple Problem + Small Data → Linear models, trees
Complex Problem + Large Data → Deep learning
Time Series → ARIMA, Prophet, DeepAR
Unstructured Data → CNN, RNN, Transformers
```

#### 2. Model Selection

**Classification Problems:**
- **Binary**: Logistic Regression, XGBoost, Neural Networks
- **Multi-class**: Random Forest, XGBoost, Neural Networks
- **Multi-label**: Neural Networks with sigmoid output

**Regression Problems:**
- **Linear relationships**: Linear Regression
- **Non-linear**: Random Forest, XGBoost, Neural Networks

**Ranking/Recommendation:**
- Factorization Machines
- Amazon Personalize

#### 3. SageMaker JumpStart

**Features:**
- 300+ pre-trained models
- One-click deployment
- Solution templates
- Fine-tuning capabilities

**Model Categories:**
- Vision (ResNet, EfficientNet, YOLO)
- NLP (BERT, GPT, T5)
- Tabular (XGBoost, LightGBM)
- Time series
- Recommendation systems

```python
from sagemaker.jumpstart.model import JumpStartModel

model = JumpStartModel(model_id="huggingface-text2text-flan-t5-xl")
predictor = model.deploy()
```

#### 4. Cost-Based Selection

**Cost Factors:**
- Training time (instance hours)
- Instance type (GPU vs. CPU)
- Data storage
- Model size (affects inference cost)
- Real-time vs. batch inference

**Cost Optimization:**
- Use Spot instances (up to 90% savings)
- Right-size instances
- Use built-in algorithms (optimized)
- Batch inference for non-real-time
- Use serverless inference for variable traffic

#### 5. AI Services for Common Needs

**Use AWS AI Services When:**
- ✅ Standard use case (OCR, translation, etc.)
- ✅ Quick time-to-market needed
- ✅ Limited ML expertise
- ✅ No custom training data

**Build Custom Models When:**
- Domain-specific requirements
- Proprietary data advantage
- Cost optimization at scale
- Fine-grained control needed

---

## Task Statement 2.2: Train and Refine Models

### Knowledge Areas

#### 1. Training Process Elements

**Epoch:**
- One complete pass through entire training dataset
- Multiple epochs allow model to learn patterns

**Steps/Iterations:**
- One forward + backward pass on a batch
- Steps per epoch = dataset_size / batch_size

**Batch Size:**
- Number of samples processed together
- Trade-offs:
  - Large batch: Faster, more memory, less noise
  - Small batch: Slower, less memory, more regularization

```python
# Example calculation
dataset_size = 10000
batch_size = 32
steps_per_epoch = dataset_size / batch_size  # 312.5 → 313
```

**Learning Rate:**
- Step size for weight updates
- Critical hyperparameter
- Too high: Divergence
- Too low: Slow convergence

#### 2. Reduce Training Time

**Early Stopping:**
- Monitor validation metric
- Stop when no improvement

```python
from tensorflow.keras.callbacks import EarlyStopping

early_stop = EarlyStopping(
    monitor='val_loss',
    patience=5,
    restore_best_weights=True
)
```

**Distributed Training:**

**Data Parallelism:**
- Split data across instances
- Each instance trains on subset
- Gradients aggregated

**Model Parallelism:**
- Split model across instances
- For very large models

**SageMaker Distributed Training:**
```python
from sagemaker.pytorch import PyTorch

estimator = PyTorch(
    entry_point='train.py',
    instance_type='ml.p3.16xlarge',
    instance_count=4,  # 4 instances
    distribution={'pytorchddp': {'enabled': True}}
)
```

**Other Optimization:**
- Mixed precision training (FP16)
- Gradient accumulation
- Efficient data loading
- Compiled models (XLA, TorchScript)

#### 3. Model Size Factors

**What Affects Size:**
- Number of parameters
- Parameter data type (FP32 vs. FP16)
- Architecture complexity
- Embedding dimensions

**Size Calculation:**
```
Model Size (MB) = (Number of parameters × Bytes per parameter) / (1024²)
Example: 100M parameters × 4 bytes (FP32) = 400 MB
```

#### 4. Improve Performance

**Feature Engineering:**
- Create interaction features
- Polynomial features
- Domain-specific transformations

**Data Augmentation:**
- Increases effective dataset size
- Improves generalization

**Ensemble Methods:**
- Combine multiple models
- Reduces variance

**Architecture Tuning:**
- Adjust depth/width
- Add/remove layers

**Transfer Learning:**
- Pre-trained weights
- Fine-tune on your data

#### 5. Regularization Techniques

**Dropout:**
- Randomly deactivate neurons
- Prevents co-adaptation
- Typical rate: 0.2-0.5

```python
from tensorflow.keras.layers import Dropout

model.add(Dense(128, activation='relu'))
model.add(Dropout(0.5))
```

**Weight Decay (L2 Regularization):**
- Penalizes large weights
- Loss = MSE + λ × Σ(weights²)

**L1 Regularization:**
- Promotes sparsity
- Feature selection

**Batch Normalization:**
- Normalizes layer inputs
- Regularization effect

**Data Augmentation:**
- Implicit regularization

#### 6. Hyperparameter Tuning

**Grid Search:**
- Exhaustive search
- Good for few parameters

**Random Search:**
- Random combinations
- More efficient than grid

**Bayesian Optimization:**
- Models objective function
- Intelligent search
- Used by SageMaker AMT

**Hyperband:**
- Multi-armed bandit approach
- Early stopping of poor configs

**SageMaker Automatic Model Tuning:**
```python
from sagemaker.tuner import HyperparameterTuner, ContinuousParameter, IntegerParameter

hyperparameter_ranges = {
    'learning_rate': ContinuousParameter(0.001, 0.1),
    'batch_size': IntegerParameter(32, 256),
    'num_layers': IntegerParameter(2, 10)
}

tuner = HyperparameterTuner(
    estimator,
    objective_metric_name='validation:accuracy',
    hyperparameter_ranges=hyperparameter_ranges,
    max_jobs=20,
    max_parallel_jobs=4,
    strategy='Bayesian'
)

tuner.fit({'training': s3_train, 'validation': s3_val})
```

#### 7. Key Hyperparameters

**Tree-Based Models:**
- Number of trees
- Max depth
- Learning rate (boosting)
- Min samples per leaf

**Neural Networks:**
- Learning rate
- Number of layers
- Neurons per layer
- Batch size
- Dropout rate

**SVM:**
- C (regularization)
- Kernel type
- Gamma

### Skills Required

#### 1. SageMaker Training

**Built-in Algorithms:**
```python
from sagemaker import image_uris
from sagemaker.estimator import Estimator

# Get algorithm image
container = image_uris.retrieve('xgboost', region, version='latest')

estimator = Estimator(
    container,
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    hyperparameters={
        'max_depth': 5,
        'eta': 0.2,
        'objective': 'binary:logistic',
        'num_round': 100
    }
)

estimator.fit({'train': s3_train_data})
```

**Script Mode:**
```python
from sagemaker.pytorch import PyTorch

estimator = PyTorch(
    entry_point='train.py',
    source_dir='code',
    role=role,
    framework_version='2.0',
    py_version='py310',
    instance_type='ml.p3.2xlarge',
    instance_count=1,
    hyperparameters={
        'epochs': 10,
        'batch-size': 32
    }
)

estimator.fit({'training': s3_train_path})
```

**train.py structure:**
```python
import argparse
import torch

def train(args):
    # Training logic
    pass

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--epochs', type=int, default=10)
    parser.add_argument('--batch-size', type=int, default=32)
    parser.add_argument('--model-dir', type=str, default=os.environ['SM_MODEL_DIR'])
    parser.add_argument('--training', type=str, default=os.environ['SM_CHANNEL_TRAINING'])
    
    args = parser.parse_args()
    train(args)
```

#### 2. Fine-Tuning Pre-trained Models

**SageMaker JumpStart:**
```python
from sagemaker.jumpstart.estimator import JumpStartEstimator

estimator = JumpStartEstimator(
    model_id="huggingface-text-classification-bert-base-uncased",
    hyperparameters={"epochs": 3, "learning_rate": 2e-5}
)

estimator.fit({"training": s3_train_data})
```

**Amazon Bedrock:**
```python
import boto3

bedrock = boto3.client('bedrock')

# Create fine-tuning job
response = bedrock.create_model_customization_job(
    jobName='my-fine-tune-job',
    customModelName='my-custom-model',
    roleArn=role,
    baseModelIdentifier='anthropic.claude-v2',
    trainingDataConfig={'s3Uri': 's3://bucket/train.jsonl'},
    validationDataConfig={'s3Uri': 's3://bucket/val.jsonl'},
    hyperParameters={
        'epochCount': '3',
        'batchSize': '8',
        'learningRate': '0.00001'
    }
)
```

#### 3. Prevent Overfitting/Underfitting

**Overfitting Signs:**
- High training accuracy, low validation accuracy
- Large gap between train/val loss

**Solutions:**
- Add regularization (dropout, L1/L2)
- Reduce model complexity
- Increase training data
- Data augmentation
- Early stopping

**Underfitting Signs:**
- Low training accuracy
- Model too simple

**Solutions:**
- Increase model complexity
- Add features
- Reduce regularization
- Train longer

**Catastrophic Forgetting:**
- Model forgets previous tasks
- Solutions:
  - Elastic Weight Consolidation (EWC)
  - Progressive Neural Networks
  - Replay old examples

#### 4. Ensemble Methods

**Bagging:**
- Train on bootstrap samples
- Average predictions
- Example: Random Forest

**Boosting:**
- Sequential training
- Focus on mistakes
- Examples: XGBoost, AdaBoost

**Stacking:**
- Train meta-model on predictions
- Combines diverse models

```python
from sklearn.ensemble import VotingClassifier, StackingClassifier

# Voting
voting = VotingClassifier([
    ('rf', RandomForestClassifier()),
    ('xgb', XGBClassifier()),
    ('lr', LogisticRegression())
], voting='soft')

# Stacking
stacking = StackingClassifier(
    estimators=[
        ('rf', RandomForestClassifier()),
        ('xgb', XGBClassifier())
    ],
    final_estimator=LogisticRegression()
)
```

#### 5. Model Compression

**Quantization:**
- Reduce precision (FP32 → INT8)
- 4x size reduction

**Pruning:**
- Remove unimportant weights
- Structured or unstructured

**Knowledge Distillation:**
- Train small model from large model
- Student-teacher approach

**SageMaker Neo:**
- Model compilation
- Hardware optimization

```python
from sagemaker.neo import Neo

neo_estimator = estimator.compile_model(
    target_instance_family='ml_c5',
    input_shape={'data': [1, 3, 224, 224]},
    output_path='s3://bucket/compiled-model/',
    framework='pytorch'
)
```

#### 6. Model Registry

**SageMaker Model Registry:**
```python
from sagemaker.model import Model

model = Model(
    image_uri=container,
    model_data='s3://bucket/model.tar.gz',
    role=role
)

# Register model
model_package = model.register(
    content_types=['text/csv'],
    response_types=['application/json'],
    inference_instances=['ml.t2.medium'],
    transform_instances=['ml.m5.xlarge'],
    model_package_group_name='my-model-group',
    approval_status='PendingManualApproval',
    description='Model v1.0'
)
```

**Versioning Benefits:**
- Reproducibility
- Rollback capability
- Audit trail
- A/B testing support

---

## Task Statement 2.3: Analyze Model Performance

### Knowledge Areas

#### 1. Evaluation Metrics

**Classification Metrics:**

**Confusion Matrix:**
```
                Predicted
              Pos    Neg
Actual Pos    TP     FN
       Neg    FP     TN
```

**Key Metrics:**
- **Accuracy** = (TP + TN) / Total
- **Precision** = TP / (TP + FP) - "How many predicted positives are correct?"
- **Recall (Sensitivity)** = TP / (TP + FN) - "How many actual positives found?"
- **F1 Score** = 2 × (Precision × Recall) / (Precision + Recall)
- **Specificity** = TN / (TN + FP)

**When to Use:**
- Accuracy: Balanced classes
- Precision: Cost of false positives high (spam detection)
- Recall: Cost of false negatives high (disease detection)
- F1: Balance precision and recall

**ROC and AUC:**
- **ROC Curve**: True Positive Rate vs. False Positive Rate
- **AUC**: Area Under ROC Curve (0.5-1.0)
- AUC > 0.9: Excellent
- AUC 0.7-0.9: Good
- AUC 0.5-0.7: Poor

**Regression Metrics:**

- **MSE** (Mean Squared Error) = $\frac{1}{n}\sum(y_i - \hat{y}_i)^2$
- **RMSE** = $\sqrt{MSE}$ (same units as target)
- **MAE** (Mean Absolute Error) = $\frac{1}{n}\sum|y_i - \hat{y}_i|$
- **R²** = 1 - (SS_res / SS_tot) (0-1, higher better)
- **MAPE** = Mean Absolute Percentage Error

**Multi-class Metrics:**
- Macro-average: Average per class
- Micro-average: Global average
- Weighted average: Weighted by support

#### 2. Performance Baselines

**Why Baselines:**
- Validate model adds value
- Measure improvement

**Simple Baselines:**
- Random prediction
- Majority class (classification)
- Mean/median (regression)
- Previous value (time series)

**Rule-Based Systems:**
- Domain expert rules
- Statistical methods

#### 3. Overfitting/Underfitting Detection

**Overfitting:**
- Training loss << Validation loss
- High variance
- Learning curves diverge

**Underfitting:**
- Both losses high
- High bias
- Learning curves converge at high loss

**Learning Curves:**
```python
import matplotlib.pyplot as plt

plt.plot(history['train_loss'], label='Train')
plt.plot(history['val_loss'], label='Validation')
plt.legend()
```

#### 4. SageMaker Clarify Metrics

**Bias Metrics:**
- Pre-training and post-training bias
- Demographic parity
- Equalized odds
- Conditional demographic disparity

**Explainability:**
- SHAP values
- Feature importance
- Partial dependence

#### 5. Convergence Issues

**Signs:**
- Loss plateaus too early
- Loss oscillates
- Loss explodes (NaN)

**Causes:**
- Learning rate too high/low
- Vanishing/exploding gradients
- Poor initialization
- Data issues

### Skills Required

#### 1. Selecting Metrics

**Decision Guide:**

**Classification:**
- Balanced data → Accuracy
- Imbalanced → F1, Precision, Recall
- Probability needed → AUC
- Multi-class → Macro/Micro F1

**Regression:**
- Outliers sensitive → MSE, RMSE
- Outliers robust → MAE
- Percentage error → MAPE

#### 2. Performance vs. Cost Tradeoffs

**Considerations:**
- Model complexity vs. interpretability
- Accuracy vs. inference speed
- Training cost vs. accuracy gain
- Real-time vs. batch requirements

#### 3. Reproducible Experiments

**Best Practices:**
- Set random seeds
- Version control code
- Track hyperparameters
- Log metrics
- Save model artifacts

**SageMaker Experiments:**
```python
from sagemaker.experiments import Run

with Run(experiment_name='my-experiment', run_name='run-1') as run:
    run.log_parameter('learning_rate', 0.01)
    run.log_metric('accuracy', 0.95)
    
    # Training code
    estimator.fit()
```

#### 4. Shadow Variants

**Purpose:**
- Test new models safely
- Compare performance in production
- No impact on users

**Implementation:**
```python
from sagemaker.model_monitor import ModelQualityMonitor

# Deploy shadow variant
predictor = model.deploy(
    initial_instance_count=1,
    instance_type='ml.m5.xlarge',
    endpoint_name='my-endpoint'
)

# Update with production variant
predictor.update_endpoint(
    model_name='production-model',
    initial_weight=90,
    variant_name='production'
)

# Add shadow variant
predictor.update_endpoint(
    model_name='shadow-model',
    initial_weight=10,
    variant_name='shadow'
)
```

#### 5. SageMaker Clarify

**Bias Analysis:**
```python
from sagemaker import clarify

clarify_processor = clarify.SageMakerClarifyProcessor(
    role=role,
    instance_count=1,
    instance_type='ml.m5.xlarge',
    sagemaker_session=session
)

model_config = clarify.ModelConfig(
    model_name='my-model',
    instance_type='ml.m5.xlarge',
    instance_count=1,
    accept_type='application/json'
)

clarify_processor.run_post_training_bias(
    data_config=data_config,
    bias_config=bias_config,
    model_config=model_config
)
```

#### 6. Model Debugger

**Features:**
- Real-time monitoring
- Detects training issues
- Built-in rules

**Built-in Rules:**
- Vanishing gradient
- Exploding tensor
- Poor weight initialization
- Loss not decreasing
- Overfit
- Overtraining

```python
from sagemaker.debugger import Rule, rule_configs

rules = [
    Rule.sagemaker(rule_configs.loss_not_decreasing()),
    Rule.sagemaker(rule_configs.overfit()),
    Rule.sagemaker(rule_configs.vanishing_gradient())
]

estimator = PyTorch(
    entry_point='train.py',
    role=role,
    instance_type='ml.p3.2xlarge',
    rules=rules
)
```

---

## Quick Reference

### Model Selection Cheat Sheet

| Problem Type | Model Options | AWS Service |
|-------------|---------------|-------------|
| Image Classification | CNN, ResNet, EfficientNet | Rekognition, SageMaker |
| Object Detection | YOLO, SSD, Faster R-CNN | Rekognition |
| Text Classification | BERT, DistilBERT, XGBoost | Comprehend, SageMaker |
| Sentiment Analysis | BERT, LSTM | Comprehend |
| Translation | Transformer | Translate |
| Time Series | DeepAR, Prophet, ARIMA | Forecast, SageMaker |
| Recommendation | FM, Neural CF | Personalize, SageMaker |
| Anomaly Detection | Random Cut Forest, Autoencoder | SageMaker |
| Clustering | K-Means, DBSCAN | SageMaker |
| Tabular Data | XGBoost, Random Forest | SageMaker |

### Training Best Practices

✅ Start with baseline model
✅ Use early stopping
✅ Monitor train/val metrics
✅ Apply regularization
✅ Use hyperparameter tuning
✅ Implement distributed training for large datasets
✅ Version models in Registry
✅ Enable Model Debugger
✅ Track experiments

### Evaluation Checklist

✅ Choose appropriate metrics
✅ Create confusion matrix
✅ Plot learning curves
✅ Check for overfitting
✅ Analyze feature importance
✅ Test on holdout set
✅ Compare to baseline
✅ Check for bias (Clarify)
✅ Validate business metric improvement

---

*Last Updated: December 5, 2025*
*Exam: AWS Certified Machine Learning Engineer - Associate (MLA-C01)*
