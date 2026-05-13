from django.db import models


class Promotion(models.Model):
    id_promotion = models.AutoField(primary_key=True)
    nom_promotion = models.CharField(max_length=100)

    CATEGORIE_CHOICES = [
        ('OFFICIER', 'Officier'),
        ('ODR', 'ODR'),
        ('EODR', 'EODR'),
    ]
    categorie = models.CharField(max_length=20, choices=CATEGORIE_CHOICES)
    annee_scolaire = models.CharField(max_length=9)

    created_at = models.DateTimeField(auto_now_add=True, db_column='cree_le')
    updated_at = models.DateTimeField(auto_now=True, db_column='modifie_le')

    class Meta:
        db_table = 'promotions'
        ordering = ['nom_promotion']
        verbose_name = 'Promotion'
        verbose_name_plural = 'Promotions'

    def __str__(self):
        return f"{self.nom_promotion} ({self.categorie}) - {self.annee_scolaire}"


class Stagiaire(models.Model):
    id_stagiaire = models.AutoField(primary_key=True)
    matricule = models.CharField(max_length=20, unique=True)
    nom = models.CharField(max_length=50)
    prenom = models.CharField(max_length=50)
    grade = models.CharField(max_length=20, blank=True, null=True)
    unite = models.CharField(max_length=100, blank=True, null=True)

    dogme = models.TextField(blank=True, null=True)
    discipline = models.CharField(max_length=50, blank=True, null=True)
    sous_discipline = models.CharField(max_length=50, blank=True, null=True)

    CATEGORIE_CHOICES = [
        ('OFFICIER', 'Officier'),
        ('ODR', 'ODR'),
        ('EODR', 'EODR'),
    ]
    categorie = models.CharField(max_length=20, choices=CATEGORIE_CHOICES)

    promotion = models.ForeignKey(Promotion, on_delete=models.CASCADE, related_name='stagiaires')

    created_at = models.DateTimeField(auto_now_add=True, db_column='cree_le')
    updated_at = models.DateTimeField(auto_now=True, db_column='modifie_le')

    class Meta:
        db_table = 'stagiaires'
        ordering = ['nom', 'prenom']
        unique_together = ['matricule']
        verbose_name = 'Stagiaire'
        verbose_name_plural = 'Stagiaires'

    def __str__(self):
        return f"{self.nom} {self.prenom} ({self.matricule})"

    @property
    def full_name(self):
        return f"{self.nom} {self.prenom}"


class Brigade(models.Model):
    id_brigade = models.AutoField(primary_key=True)
    nom_brigade = models.CharField(max_length=50, unique=True)

    created_at = models.DateTimeField(auto_now_add=True, db_column='cree_le')
    updated_at = models.DateTimeField(auto_now=True, db_column='modifie_le')

    class Meta:
        db_table = 'brigades'
        ordering = ['nom_brigade']
        verbose_name = 'Brigade'
        verbose_name_plural = 'Brigades'

    def __str__(self):
        return self.nom_brigade


class Matiere(models.Model):
    id_matiere = models.AutoField(primary_key=True)
    nom_matiere = models.CharField(max_length=80, unique=True)
    coeff = models.DecimalField(max_digits=4, decimal_places=2)
    volume_horaire = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True, db_column='cree_le')
    updated_at = models.DateTimeField(auto_now=True, db_column='modifie_le')

    class Meta:
        db_table = 'matieres'
        ordering = ['nom_matiere']
        verbose_name = 'Matière'
        verbose_name_plural = 'Matières'

    def __str__(self):
        return f"{self.nom_matiere} (Coeff: {self.coeff})"


# ── Frontend-specific models ──────────────────────────────────────────────────

class StageEntry(models.Model):
    CATEGORY_CHOICES = [
        ('OFFICIER',         'Officier'),
        ('OFFICIER_DU_RANG', 'Officier du Rang'),
        ('EODR',             'EODR'),
    ]
    category       = models.CharField(max_length=20, choices=CATEGORY_CHOICES, db_column='categorie')
    nom_stage      = models.CharField(max_length=200)
    student_count  = models.IntegerField(default=0, db_column='nombre_stagiaires')
    duration_weeks = models.IntegerField(default=0, db_column='duree_semaines')
    start_date     = models.DateField(null=True, blank=True, db_column='date_debut')
    brigades       = models.JSONField(default=list)
    specialities   = models.JSONField(default=list, db_column='specialites')

    class Meta:
        db_table = 'stages'
        unique_together = [('category', 'nom_stage')]
        ordering = ['category', 'nom_stage']

    def __str__(self):
        return f"{self.category} — {self.nom_stage}"


class FicheInsertion(models.Model):
    CATEGORY_CHOICES = [
        ('OFFICIER',         'Officier'),
        ('OFFICIER_DU_RANG', 'Officier du Rang'),
        ('EODR',             'EODR'),
    ]
    category      = models.CharField(max_length=20, choices=CATEGORY_CHOICES, db_column='categorie')
    cat_label     = models.CharField(max_length=100, blank=True, db_column='libelle_categorie')
    nom_stage     = models.CharField(max_length=200, blank=True)
    speciality    = models.CharField(max_length=200, blank=True, db_column='specialite')
    brigade       = models.CharField(max_length=200, blank=True)
    subject       = models.CharField(max_length=200, blank=True, db_column='matiere')
    coeff         = models.DecimalField(max_digits=5, decimal_places=2, default=1)
    date_test     = models.DateField(null=True, blank=True)
    date_remise   = models.DateField(null=True, blank=True)
    correcteur    = models.CharField(max_length=200, blank=True)
    chef_module   = models.CharField(max_length=200, blank=True)
    dir_formation = models.CharField(max_length=200, blank=True)
    saved_at      = models.DateTimeField(auto_now_add=True, db_column='enregistre_le')

    class Meta:
        db_table = 'fiches'
        ordering = ['-saved_at']

    def __str__(self):
        return f"{self.cat_label} — {self.nom_stage} / {self.brigade} / {self.subject}"


class FicheNote(models.Model):
    fiche     = models.ForeignKey(FicheInsertion, on_delete=models.CASCADE, related_name='rows')
    stagiaire = models.ForeignKey(Stagiaire, on_delete=models.SET_NULL, null=True, blank=True, related_name='fiche_notes')
    prenom    = models.CharField(max_length=100)
    nom       = models.CharField(max_length=100)
    grade     = models.CharField(max_length=50, blank=True)
    matricule = models.CharField(max_length=50, blank=True)
    unite     = models.CharField(max_length=100, blank=True)
    note      = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)

    class Meta:
        db_table = 'notes'
        ordering = ['nom', 'prenom']

    def __str__(self):
        return f"{self.nom} {self.prenom} — {self.note}"


class ScheduledExam(models.Model):
    EXAM_KIND_CHOICES = [
        ('final',   'Examen final'),
        ('partiel', 'Examen partiel'),
        ('devoir',  'Devoir'),
        ('autre',   'Autre'),
    ]
    title       = models.CharField(max_length=255, db_column='titre')
    exam_date   = models.DateField(db_column='date_examen')
    end_date    = models.DateField(null=True, blank=True, db_column='date_fin')
    exam_time   = models.TimeField(null=True, blank=True, db_column='heure_examen')
    kind        = models.CharField(max_length=20, choices=EXAM_KIND_CHOICES, default='final', db_column='type_examen')
    category    = models.CharField(max_length=20, blank=True, db_column='categorie')
    cat_label   = models.CharField(max_length=100, blank=True, db_column='libelle_categorie')
    stage       = models.CharField(max_length=200, blank=True)
    speciality  = models.CharField(max_length=200, blank=True, db_column='specialite')
    brigade     = models.CharField(max_length=200, blank=True)
    subject     = models.CharField(max_length=200, blank=True, db_column='matiere')
    location    = models.CharField(max_length=200, blank=True, db_column='lieu')
    description = models.TextField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True, db_column='cree_le')

    class Meta:
        db_table = 'examens'
        ordering = ['exam_date', 'exam_time']

    def __str__(self):
        return f"{self.title} — {self.exam_date}"


class SavedAverage(models.Model):
    label      = models.CharField(max_length=255, blank=True, db_column='libelle')
    category   = models.CharField(max_length=20, blank=True, db_column='categorie')
    cat_label  = models.CharField(max_length=100, blank=True, db_column='libelle_categorie')
    stage      = models.CharField(max_length=200, blank=True)
    brigade    = models.CharField(max_length=200, blank=True)
    subjects   = models.JSONField(default=list, db_column='matieres')
    results    = models.JSONField(default=list, db_column='resultats')
    saved_at   = models.DateTimeField(auto_now_add=True, db_column='enregistre_le')

    class Meta:
        db_table = 'moyennes'
        ordering = ['-saved_at']

    def __str__(self):
        return self.label or f"Moyennes {self.stage} / {self.brigade}"


class ArchiveEntry(models.Model):
    stage_name  = models.CharField(max_length=200, db_column='nom_stage')
    year        = models.CharField(max_length=20, db_column='annee')
    cat_label   = models.CharField(max_length=100, blank=True, db_column='libelle_categorie')
    stage       = models.CharField(max_length=200, blank=True)
    brigade     = models.CharField(max_length=200, blank=True)
    subjects    = models.JSONField(default=list, db_column='matieres')
    averages    = models.JSONField(default=list, db_column='resultats')
    pv_filename = models.CharField(max_length=255, blank=True, db_column='fichier_pv')
    pv_rows     = models.JSONField(default=list, db_column='lignes_pv')
    created_at  = models.DateTimeField(auto_now_add=True, db_column='cree_le')

    class Meta:
        db_table = 'archives'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.stage_name} — {self.year}"
