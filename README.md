# 🛒 NexusMart – Enterprise Retail Analytics Lakehouse

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![DuckDB](https://img.shields.io/badge/DuckDB-Powered-yellow.svg)](https://duckdb.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Streamlit](https://img.shields.io/badge/Streamlit-Dashboard-red.svg)](https://streamlit.io/)

> **Production-grade retail analytics platform processing 31M+ transactions with sub-second query performance using modern lakehouse architecture.**


---

##  Table of Contents
- [Overview](#-overview)
- [Architecture](#-architecture)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Performance Metrics](#-performance-metrics)
- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)

---

##  Overview

**NexusMart** is a complete end-to-end retail analytics lakehouse demonstrating modern data engineering best practices. Built entirely with open-source tools, it processes real-world datasets at enterprise scale without requiring cloud infrastructure.

**Datasets Used:**
- **H&M Personalized Fashion Recommendations** (~31.8M transactions, 1.37M customers, 105K products)
- **Olist Brazilian E-commerce** (100K orders, delivery analytics, geolocation data)

This project showcases how modern data lakehouses can deliver **database-level performance** using just columnar files and vectorized query engines.

---
##  Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   MEDALLION ARCHITECTURE                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  BRONZE (Raw Data)                                          │
│  ├── H&M CSVs (35GB) → Polars → Parquet (720MB)           │
│  └── Olist CSVs (4GB) → Polars → Parquet (compressed)     │
│                          ↓                                  │
│  SILVER (Cleaned & Enriched)                                │
│  ├── Partitioned by date (year/month)                      │
│  ├── Null handling & type validation                       │
│  └── Deduplicated & standardized                           │
│                          ↓                                  │
│  GOLD (Analytics-Ready)                                     │
│  ├── Star schema views (sales_fact, dim_*)                 │
│  ├── Aggregated metrics tables                             │
│  ├── ML features (churn prediction)                        │
│  └── Recommendation engine data                            │
│                          ↓                                  │
│           DuckDB (Vectorized SQL Engine)                    │
│                          ↓                                  │
│      Streamlit Dashboard (Interactive Analytics)            │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Why This Matters:**
- **No database setup** – Query Parquet files directly
- **98% storage reduction** – Columnar compression (35GB → 720MB)
- **Sub-second queries** – Vectorized execution on 30M+ rows
- **Scalable to petabytes** – Same architecture used by Snowflake, BigQuery

---

##  Key Features

###  **Analytics Capabilities**
- **Revenue Analysis** – By product category, sales channel, time period
- **Customer Segmentation** – Purchase frequency, lifetime value, demographics
- **Trend Detection** – Moving averages, seasonality, anomaly detection
- **Cohort Analysis** – Customer retention tracking over time
- **Geographic Insights** – Delivery performance by region (Olist data)

###  **Machine Learning**
- **Churn Prediction** – Logistic regression model (~72% accuracy)
- **Product Recommendations** – Popularity-based recommendation engine
- **Feature Engineering** – RFM analysis, purchase patterns

###  **Interactive Dashboard**
- Real-time KPI cards (Revenue, Transactions, Customers, AOV)
- Dynamic filters (date range, category, channel)
- Beautiful Plotly visualizations with drill-down capabilities
- Mobile-responsive design
###  **Performance Optimizations**
- Partitioned Parquet storage (year/month)
- Predicate pushdown & column pruning
- Vectorized batch processing
- Lazy evaluation with Polars

---

## Tech Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Data Processing** | Polars | Fast, memory-efficient DataFrame library (10x+ faster than Pandas) |
| **Analytics Engine** | DuckDB | In-process OLAP database with vectorized execution |
| **Storage Format** | Parquet | Columnar file format with compression & encoding |
| **Visualization** | Plotly | Interactive charts with zoom, pan, hover |
| **Dashboard** | Streamlit | Rapid web app development for data science |
| **ML Framework** | scikit-learn | Churn prediction & recommendation models |
| **Language** | Python 3.10+ | Modern Python with type hints |

---

##  Performance Metrics

| Metric | Value | Benchmark |
|--------|-------|-----------|
| **Total Records** | 31.8M transactions | Enterprise-scale dataset |
| **Query Latency** | <1 second | 30M+ row aggregations |
| **Storage Size** | 720MB compressed | vs. 35GB CSV (98% reduction) |
| **DuckDB vs Pandas** | **10-15x faster** | Same query comparison |
| **Memory Usage** | <2GB RAM | Efficient streaming & lazy eval |
| **Dashboard Load Time** | <3 seconds | Initial page render |

**Example Query Performance:**
```sql
-- Revenue by category on 31.8M rows
SELECT product_group_name, SUM(price) as revenue
FROM sales_fact JOIN dim_articles USING (article_id)
GROUP BY product_group_name
ORDER BY revenue DESC;
-- Execution time: 0.43 seconds ⚡
```

---

##  Quick Start

### Prerequisites
- Python 3.10 or higher
- 8GB+ RAM recommended
- 5GB free disk space for datasets

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/nexusmart-retail-analytics.git
cd nexusmart-retail-analytics

# 2. Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt
```

### Download Datasets

**Option 1: Kaggle API (Recommended)**
```bash
# Install Kaggle CLI
pip install kaggle

# Configure API key (get from kaggle.com/settings)

# Download H&M dataset
kaggle competitions download -c h-and-m-personalized-fashion-recommendations
unzip h-and-m-personalized-fashion-recommendations.zip -d data/raw/hm/

# Download Olist dataset
kaggle datasets download -d olistbr/brazilian-ecommerce
unzip brazilian-ecommerce.zip -d data/raw/olist/
```

**Option 2: Manual Download**
1. H&M: https://www.kaggle.com/competitions/h-and-m-personalized-fashion-recommendations/data
2. Olist: https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce

Place files in:
```
data/raw/hm/
  ├── articles.csv
  ├── customers.csv
  └── transactions_train.csv

data/raw/olist/
  ├── olist_orders_dataset.csv
  ├── olist_order_items_dataset.csv
  └── ... (9 CSV files total)
```

### Run the Project

```bash
# Build complete data lakehouse (Bronze → Silver → Gold)
python pipeline.py
# Expected runtime: 5-10 minutes
# Output: Processed Parquet files in data/bronze, data/silver, data/gold

# dashboard
streamlit run app.py
# Opens in browser at http://localhost:8501
```

---

##  Project Structure

```
nexusmart-retail/
├── src/                      # Core processing modules
│   ├── __init__.py
│   ├── bronze.py            # Raw CSV → Parquet conversion
│   ├── silver_hm.py         # H&M data cleaning & enrichment
│   ├── silver_olist.py      # Olist data transformation
│   ├── gold_queries.py      # Star schema & analytics views
│   ├── gold_churn.py        # Churn prediction model
│   ├── gold_recs.py         # Recommendation engine
│   └── utils.py             # Shared utilities
│
├── app.py                   # Streamlit dashboard application
├── pipeline.py              # End-to-end ETL orchestration
├── requirements.txt         # Python dependencies
├── README.md               # This file
│
├── data/                    # Data directory (gitignored)
│   ├── raw/                # Original CSV files
│   ├── bronze/             # Raw Parquet (minimally processed)
│   ├── silver/             # Cleaned, partitioned Parquet
│   └── gold/               # Analytics-ready aggregations
│
├── notebooks/              # Exploratory analysis (optional)
   └── analysis.ipynb
```

---