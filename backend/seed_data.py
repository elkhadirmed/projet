import os
import django
from datetime import date

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import Program, Stage

# Create programs
eodr, _ = Program.objects.update_or_create(code='EODR', defaults={'name': 'Eleve Officier Du Rang'})
ista, _ = Program.objects.update_or_create(code='ISTA', defaults={'name': 'ISTA'})

# Create example stages
cat1, _ = Stage.objects.update_or_create(
    nom_stage='CAT1 Stage',
    defaults={'annee': 1, 'category': 'CAT1', 'start_date': date(2026, 6, 1), 'end_date': date(2026, 7, 1)}
)
cat2, _ = Stage.objects.update_or_create(
    nom_stage='CAT2 Stage',
    defaults={'annee': 1, 'category': 'CAT2', 'start_date': date(2026, 8, 1), 'end_date': date(2026, 9, 1)}
)
be_stage, _ = Stage.objects.update_or_create(
    nom_stage='BE Stage',
    defaults={'annee': 2, 'category': 'BE', 'start_date': date(2026, 10, 1), 'end_date': date(2026, 11, 1)}
)

# Attach programs: EODR owns CAT1/CAT2; both EODR and ISTA attend BE
cat1.programs.add(eodr)
cat2.programs.add(eodr)
be_stage.programs.add(eodr, ista)

print('Seeding complete: Programs and Stages created or verified.')
