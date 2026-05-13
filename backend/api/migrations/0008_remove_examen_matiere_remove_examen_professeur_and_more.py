# Drop legacy tables (Professeur, Stage, StageGroupement, Examen, Note) and convert
# the remaining frontend tables' primary keys to BigAutoField.

from django.db import migrations, models


def drop_legacy_tables(apps, schema_editor):
    """Drop the five legacy tables with raw SQL, ignoring already-dropped state."""
    if schema_editor.connection.vendor != 'mysql':
        return
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
        for table in ('notes', 'examens', 'stage_groupements', 'stages', 'professeurs'):
            cursor.execute(f"DROP TABLE IF EXISTS `{table}`")
        cursor.execute("SET FOREIGN_KEY_CHECKS = 1")


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0007_stageentry_start_date'),
    ]

    operations = [
        # 1) Drop the old MySQL tables
        migrations.RunPython(drop_legacy_tables, noop_reverse),

        # 2) Tell Django to forget the model definitions (state-only, no SQL)
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.DeleteModel(name='Note'),
                migrations.DeleteModel(name='Examen'),
                migrations.DeleteModel(name='StageGroupement'),
                migrations.DeleteModel(name='Stage'),
                migrations.DeleteModel(name='Professeur'),
            ],
            database_operations=[],
        ),

        # 3) Bump ID columns to BigAutoField (DEFAULT_AUTO_FIELD compliance)
        migrations.AlterField(
            model_name='archiveentry',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
        migrations.AlterField(
            model_name='ficheinsertion',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
        migrations.AlterField(
            model_name='fichenote',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
        migrations.AlterField(
            model_name='savedaverage',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
        migrations.AlterField(
            model_name='scheduledexam',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
        migrations.AlterField(
            model_name='stageentry',
            name='id',
            field=models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID'),
        ),
    ]
