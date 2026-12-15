import sqlalchemy

url = "postgresql+psycopg://postgres:Uday%40314%23%24%25@db.jawtbnikrjizpqdjmxzx.supabase.co:5432/postgres"
engine = sqlalchemy.create_engine(url)
try:
    with engine.connect() as conn:
        print("Success! Connected via direct connection.")
except Exception as e:
    print(f"Direct connection failed: {e}")

url_pooler = "postgresql+psycopg://postgres.jawtbnikrjizpqdjmxzx:Uday%40314%23%24%25@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require"
engine2 = sqlalchemy.create_engine(url_pooler)
try:
    with engine2.connect() as conn:
        print("Success! Connected via pooler connection.")
except Exception as e:
    print(f"Pooler connection failed: {e}")
