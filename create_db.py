import psycopg

try:
    # Connect to the default 'postgres' database
    conn = psycopg.connect(
        dbname="postgres", 
        user="postgres", 
        password="Devashish@1235", 
        host="localhost", 
        autocommit=True  # Required to create a database
    )
    cur = conn.cursor()
    cur.execute("CREATE DATABASE inventory_db;")
    print("✅ Database 'inventory_db' created successfully!")
except Exception as e:
    print(f"❌ Error: {e}")
finally:
    if 'conn' in locals():
        conn.close()