import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()
from django.db import connection

tables = connection.introspection.table_names()
print('Tables present:', tables)

def describe(table):
    try:
        with connection.cursor() as cursor:
            desc = connection.introspection.get_table_description(cursor, table)
            print(f"\nColumns in {table}:")
            for col in desc:
                print(' -', col.name)
    except Exception as e:
        print(f"Cannot describe {table}: {e}")

for t in ['programs','stages','eleves']:
    describe(t)
    
describe('api_eleve')
