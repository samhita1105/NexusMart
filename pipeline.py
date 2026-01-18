"""
Full NexusMart pipeline - after renaming files
"""

# from src.bronze import convert_hm, convert_olist                # uncomment if you need to re-run
# from src.silver_hm import create_hm_silver
from src.silver_olist import create_olist_silver
from src.gold_queries import create_gold_queries
from src.gold_churn import train_churn_model
from src.gold_recs import create_recommendations

if __name__ == "__main__":
    print("Running full NexusMart pipeline...\n")
    
    # Uncomment lines below only if you need to rebuild earlier layers
    # convert_hm()
    # convert_olist()
    # create_hm_silver()
    
    # print("→ Creating Olist silver layer...")
    # create_olist_silver()
    
    print("→ Creating gold analytical tables...")
    create_gold_queries()
    
    print("→ Training churn model...")
    train_churn_model()
    
    print("→ Creating basic recommendations...")
    create_recommendations()
    
    print("\n" + "═"*70)
    print("Pipeline completed successfully!")
    print("Next: run the dashboard →  streamlit run app.py")
    print("═"*70)