from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class Promotion(models.Model):
    """Promotion (Parcours/Programme) entity"""
    id_promotion = models.AutoField(primary_key=True)
    nom_promotion = models.CharField(max_length=100)
    
    CATEGORIE_CHOICES = [
        ('OFFICIER', 'Officier'),
        ('ODR', 'ODR'),
        ('EODR', 'EODR'),
    ]
    categorie = models.CharField(max_length=20, choices=CATEGORIE_CHOICES)
    annee_scolaire = models.CharField(max_length=9)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'promotions'
        ordering = ['nom_promotion']
        verbose_name = 'Promotion'
        verbose_name_plural = 'Promotions'
    
    def __str__(self):
        return f"{self.nom_promotion} ({self.categorie}) - {self.annee_scolaire}"


class Stagiaire(models.Model):
    """Stagiaire entity"""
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
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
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
    """Brigade entity"""
    id_brigade = models.AutoField(primary_key=True)
    nom_brigade = models.CharField(max_length=50, unique=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'brigades'
        ordering = ['nom_brigade']
        verbose_name = 'Brigade'
        verbose_name_plural = 'Brigades'
    
    def __str__(self):
        return self.nom_brigade


class Matiere(models.Model):
    """Matiere entity"""
    id_matiere = models.AutoField(primary_key=True)
    nom_matiere = models.CharField(max_length=80, unique=True)
    coeff = models.DecimalField(max_digits=4, decimal_places=2)
    volume_horaire = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'matieres'
        ordering = ['nom_matiere']
        verbose_name = 'Matière'
        verbose_name_plural = 'Matières'
    
    def __str__(self):
        return f"{self.nom_matiere} (Coeff: {self.coeff})"


class Professeur(models.Model):
    """Professeur entity"""
    id_prof = models.AutoField(primary_key=True)
    matricule = models.CharField(max_length=20, unique=True)
    nom = models.CharField(max_length=50)
    prenom = models.CharField(max_length=50)
    grade = models.CharField(max_length=30, blank=True, null=True)
    specialite = models.CharField(max_length=50, blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'professeurs'
        ordering = ['nom', 'prenom']
        unique_together = ['matricule']
        verbose_name = 'Professeur'
        verbose_name_plural = 'Professeurs'
    
    def __str__(self):
        return f"{self.nom} {self.prenom}"


class Stage(models.Model):
    """Stage entity"""
    id_stage = models.AutoField(primary_key=True)
    nom_stage = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)
    type_stage = models.CharField(max_length=20, blank=True, null=True)
    
    start_date = models.DateField()
    end_date = models.DateField()
    
    promotion = models.ForeignKey(Promotion, on_delete=models.CASCADE, related_name='stages')
    matieres = models.ManyToManyField(Matiere, related_name='stages', blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'stages'
        ordering = ['-start_date']
        verbose_name = 'Stage'
        verbose_name_plural = 'Stages'
    
    def __str__(self):
        return f"{self.nom_stage} ({self.start_date} - {self.end_date})"


class StageGroupement(models.Model):
    """Association between Stage and Brigade"""
    id_stage_groupement = models.AutoField(primary_key=True)
    stage = models.ForeignKey(Stage, on_delete=models.CASCADE, related_name='brigade_groupements')
    brigade = models.ForeignKey(Brigade, on_delete=models.CASCADE, related_name='stage_groupements')
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'stage_groupements'
        unique_together = ['stage', 'brigade']
        verbose_name = 'Stage Groupement'
        verbose_name_plural = 'Stage Groupements'
    
    def __str__(self):
        return f"{self.stage.nom_stage} - {self.brigade.nom_brigade}"


class Examen(models.Model):
    """Examen entity"""
    id_examen = models.AutoField(primary_key=True)
    nom_examen = models.CharField(max_length=100)
    date_examen = models.DateField()
    sem_examen = models.IntegerField(blank=True, null=True)
    
    matiere = models.ForeignKey(Matiere, on_delete=models.CASCADE, related_name='examens')
    professeur = models.ForeignKey(Professeur, on_delete=models.CASCADE, related_name='examens')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'examens'
        ordering = ['-date_examen']
        verbose_name = 'Examen'
        verbose_name_plural = 'Examens'
    
    def __str__(self):
        return f"{self.nom_examen} - {self.matiere.nom_matiere}"


class Note(models.Model):
    """Note entity"""
    id_note = models.AutoField(primary_key=True)
    value_note = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(20)]
    )
    
    stagiaire = models.ForeignKey(Stagiaire, on_delete=models.CASCADE, related_name='notes')
    examen = models.ForeignKey(Examen, on_delete=models.CASCADE, related_name='notes')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'notes'
        unique_together = ['stagiaire', 'examen']
        ordering = ['-created_at']
        verbose_name = 'Note'
        verbose_name_plural = 'Notes'
    
    def __str__(self):
        return f"{self.stagiaire.full_name} - {self.examen.nom_examen}: {self.value_note}/20"