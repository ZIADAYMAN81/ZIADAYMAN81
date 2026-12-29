## Hi, I'm Ziad Ayman 👋

**Machine learning and generative AI | BSc Computer Science (Artificial Intelligence), The British University in Egypt**<br>
Cairo, Egypt

I build machine learning and generative AI systems end to end: preparing the data, training and testing the model, and serving it through an API. I test models on data they have not seen, compare them with simple baselines, and report what didn't work as well as what did. Each repository below includes its code and results.

**Portfolio website with demos you can try and my CV: [ziadayman81.github.io/ZIADAYMAN81](https://ziadayman81.github.io/ZIADAYMAN81/)**

I'm looking for an **entry-level role in machine learning, generative AI, data science or Python development**.

### 🔭 Featured projects

| Project | What it is | Stack |
|---|---|---|
| [**Hairify**](https://github.com/ZIADAYMAN81/hairify) | Graduation project: EfficientNet-B3 face-shape classifier, **79.2% accuracy, 0.947 AUC** on the official test set (up from 73.0% after retraining, on top of a face-cropping bug fix); FastAPI service on ONNX Runtime in Docker, 19 ms per request on CPU | PyTorch, ONNX Runtime, FastAPI, Docker |
| [**RAG Docs Assistant**](https://github.com/ZIADAYMAN81/rag-docs-assistant) | Local retrieval-augmented question answering over the scikit-learn User Guide, with cited answers and refusals. Keyword, embedding and hybrid search compared on 200 questions with paired tests: hybrid finds the right passage in the top 5 for **95%**; refuses **20/20** off-topic questions | Ollama (qwen2.5, nomic-embed-text), BM25, FastAPI, Docker |
| [**Automated Trading Platform**](https://github.com/ZIADAYMAN81/automated-trading-platform) | Paper-trading research platform (practice money only): backtester, risk engine and crash recovery; **75 strategy tests** with pass rules set in advance, none passed, and reported as such; **2,000+ tests** | Python, pandas, PyTorch, XGBoost, pytest |
| [**SaveFlight**](https://github.com/ZIADAYMAN81/saveflight-secure-airport-platform) | Secure full-stack airport platform: React portal, FastAPI + PostgreSQL API with AES-256-GCM encryption, RBAC for 5 roles, 2FA, signed QR boarding passes; **85 back-end tests** | React, JavaScript, FastAPI, PostgreSQL, Docker, Nginx |
| [**Distributed Banking (Java RMI)**](https://github.com/ZIADAYMAN81/distributed-banking-rmi) | Accounts sharded across worker servers; every transfer is a two-phase-commit transaction with deadlock-free locking. **42 tests**, including 4,000 concurrent transfers with money exactly conserved | Java, RMI, concurrency, Swing |
| [**Online Auction System**](https://github.com/ZIADAYMAN81/online-auction-system) | Swing marketplace with bidding rules, balance holds, automatic settlement, PBKDF2 passwords and crash-safe saves; **33 tests** | Java, Swing |
| [**Connect-6 Game AI**](https://github.com/ZIADAYMAN81/connect6-ai) | Alpha-beta search that plans whole two-stone turns; depth 2 won **20/20** benchmark games against weaker AIs | Python, NumPy, pygame |
| [**C++ Search Algorithms**](https://github.com/ZIADAYMAN81/cpp-search-algorithms) | Non-recursive N-Queens recommender with pre-placed queens, and a memoised game-tree solver; **36 tests**, warning-free at /W4 | C++17, CMake |
| [**Hairify Web App**](https://github.com/ZIADAYMAN81/hairify-web-app) | Try on a new hairstyle in your own photo: a Stable Diffusion model takes the old hair off and paints the new hair, while its attention layers look at your real hair to match the texture (closer to it in 14 of 17 test pictures); packaged with Docker; **134 tests** | PyTorch, Diffusers, OpenCV, Flask, JavaScript, Docker |
| [**Egypt BMW Market Analysis**](https://github.com/ZIADAYMAN81/egypt-bmw-market-analysis) | Polite web scraper (828 listings), cleaning pipeline, 8.5%/year depreciation, GPU XGBoost price model with **7.1% median error** | requests, BeautifulSoup, XGBoost |
| [**World Bank Poverty Analysis**](https://github.com/ZIADAYMAN81/world-bank-poverty-analysis) | World Bank API pipeline (217 countries, 1990-2024), k-means segmentation, Egypt case study, **Streamlit dashboard** | pandas, Streamlit, Plotly |
| [**Hotel Cancellation Prediction**](https://github.com/ZIADAYMAN81/hotel-cancellation-prediction) | 119K bookings, leakage-safe features, time-based test: **0.887 ROC-AUC** with GPU XGBoost and SHAP | XGBoost (CUDA), scikit-learn |
| [**Fraud Detection System**](https://github.com/ZIADAYMAN81/fraud-detection-mlflow) | 300K payments, 2.2% fraud: GPU XGBoost catches 87.6% of fraud at a 4.8% flag rate (**94% lower losses**). Served with FastAPI in Docker: a feature store matching training exactly, per-transaction explanations, 7.8 ms latency; drift monitoring caught a time-dependent feature, and the MLflow registry promotes only stable models | XGBoost, MLflow, FastAPI, Docker |
| [**Insurance Claim Fraud**](https://github.com/ZIADAYMAN81/insurance-claim-fraud-detection) | 15K vehicle insurance claims, 6% fraud, tested on a future year: reviewing the riskiest 20% of claims finds **47%** of fraud (2.3x random); SMOTE, GPU XGBoost, bootstrap intervals, MLflow | imbalanced-learn, XGBoost, MLflow |
| [**EuroSAT Satellite Classification**](https://github.com/ZIADAYMAN81/eurosat-multispectral-classification) | 13-band Sentinel-2 land-cover classification: compact CNN at **98.7% test accuracy**, 13.5 points above a deep fully connected network with 370x more parameters | PyTorch, rasterio |
| [**Named Entity Recognition**](https://github.com/ZIADAYMAN81/ner-bilstm-skipgram) | BiLSTM with custom Skip-gram embeddings on CoNLL-2003; word-shape features raised entity F1 from **0.69 to 0.78** | TensorFlow/Keras, gensim |
| [**Smart Study Planner (NLP)**](https://github.com/ZIADAYMAN81/smart-study-planner-nlp) | Fine-tuned DistilBERT sentiment engine (**87.8%**, above a TF-IDF baseline) with LLaMA 3.3 agents that plan a student's next session | Hugging Face Transformers, Groq |
| [**Social Distancing Monitor**](https://github.com/ZIADAYMAN81/social-distancing-monitor-yolov8) | Real-time YOLOv8 person detection with perspective-aware distance limits, CLI and logging; ~12 FPS on CPU | YOLOv8, OpenCV |
| [**Multi-Agent Robot Navigation**](https://github.com/ZIADAYMAN81/multi-agent-robot-navigation) | 4 Actor–Critic agents in a Pygame library, with inter-agent communication tuned by PSO | TensorFlow/Keras, Pygame |
| [**SVHN Lightweight CNNs**](https://github.com/ZIADAYMAN81/svhn-lightweight-cnn-benchmark) | 9 MobileNetV3, ShuffleNetV2 and SqueezeNet variants compared on accuracy vs. training time | PyTorch, torchvision |
| [**Used Car Price Prediction**](https://github.com/ZIADAYMAN81/used-car-price-prediction) | 413K cars.com listings, features parsed from free text, out-of-fold target encoding: GPU XGBoost explains **96.6%** of price variation (median error 4.7%), plus a deal finder | XGBoost (CUDA), pandas |
| [**Credit Risk Signal Audit**](https://github.com/ZIADAYMAN81/credit-risk-signal-audit) | Proved a 60%-accurate risk model only predicted the majority class: permutation test, Holm-corrected tests and a planted-signal control show the data has **no signal** | scikit-learn, SciPy |
| [**Prison Management DB**](https://github.com/ZIADAYMAN81/prison-management-database) | 22-table relational schema with analytical T-SQL queries | SQL Server |
| [**Java Distributed Systems**](https://github.com/ZIADAYMAN81/java-rmi-distributed-systems) | RMI publish–subscribe with remote callbacks; socket-based coordinator search | Java, RMI, Swing |

### 🛠️ Tech
**Languages:** Python · SQL · Java · JavaScript · HTML · CSS · C++<br>
**Web & deployment:** React · FastAPI · Flask · REST APIs · Docker · Nginx · ONNX Runtime<br>
**Generative AI & LLMs:** RAG (BM25, embeddings, hybrid search) · prompt engineering · structured output · LLM evaluation · Ollama · Groq / LLaMA 3.3<br>
**ML / DL:** PyTorch · TensorFlow/Keras · scikit-learn · XGBoost · Hugging Face Transformers · timm · Optuna · SHAP<br>
**Data & MLOps:** pandas · NumPy · web scraping · Streamlit · Plotly · matplotlib · seaborn · MLflow · Jupyter · Git<br>
**Computer vision & NLP:** OpenCV · YOLOv8 · FAISS · Word2Vec · BiLSTM · DistilBERT<br>
**Software engineering:** object-oriented programming · data structures & algorithms · distributed systems (Java RMI) · concurrency · automated testing · GitHub Actions<br>
**Databases:** SQL Server (T-SQL) · PostgreSQL

### 📫 Contact
[![LinkedIn](https://img.shields.io/badge/LinkedIn-ziad--ayman--ai-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/ziad-ayman-ai/) [![Email](https://img.shields.io/badge/Email-ziadayman81%40gmail.com-D14836?logo=gmail&logoColor=white)](mailto:ziadayman81@gmail.com)

**Phone:** +20 155 969 5440
