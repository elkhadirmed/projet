from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator


class User(AbstractUser):
    """Custom user model with role-based access"""
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('instructor', 'Instructor'),
        ('viewer', 'Viewer'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='viewer')
    
    class Meta:
        db_table = 'users'


class Brigade(models.Model):
    """Brigade entity"""
    id_brigade = models.AutoField(primary_key=True)
    nom_brigade = models.CharField(max_length=100, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'brigades'
        ordering = ['nom_brigade']
    
    def __str__(self):
        return self.nom_brigade


class Program(models.Model):
    """Program (parcours) like EODR, ISTA"""
    id_program = models.AutoField(primary_key=True)
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'programs'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.code})"


class Eleve(models.Model):
    """Eleve entity"""
    id_eleve = models.AutoField(primary_key=True)
    matricule = models.CharField(max_length=50, unique=True)
    grade = models.CharField(max_length=50, blank=True, null=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    unite = models.CharField(max_length=100, blank=True, null=True)
    brigade = models.ForeignKey(Brigade, on_delete=models.CASCADE, related_name='eleves')
    email = models.EmailField(unique=True, blank=True, null=True)
    photo = models.ImageField(upload_to='eleves/', blank=True, null=True)
    # Program/Year information
    programme = models.ForeignKey(Program, on_delete=models.SET_NULL, related_name='eleves', null=True, blank=True)
    annee = models.PositiveSmallIntegerField(choices=[(1, '1er annee'), (2, '2eme annee')], null=True, blank=True)
    current_stage = models.ForeignKey('Stage', on_delete=models.SET_NULL, related_name='participants', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'eleves'
        ordering = ['nom', 'prenom']
    
    def __str__(self):
        return f"{self.nom} {self.prenom} ({self.matricule})"
    
    @property
    def full_name(self):
        return f"{self.nom} {self.prenom}"


class Matiere(models.Model):
    """Matiere entity"""
    id_matiere = models.AutoField(primary_key=True)
    nom_matiere = models.CharField(max_length=100, unique=True)
    coeff = models.DecimalField(max_digits=4, decimal_places=2, default=1.0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'matieres'
        ordering = ['nom_matiere']
    
    def __str__(self):
        return f"{self.nom_matiere} (Coeff: {self.coeff})"


class Professeur(models.Model):
    """Professeur entity"""
    id_prof = models.AutoField(primary_key=True)
    matricule = models.CharField(max_length=50, unique=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    specialite = models.CharField(max_length=100, blank=True, null=True)
    grade = models.CharField(max_length=50, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'professeurs'
        ordering = ['nom', 'prenom']
    
    def __str__(self):
        return f"{self.nom} {self.prenom}"


class Stage(models.Model):
    """Stage entity"""
    id_stage = models.AutoField(primary_key=True)
    nom_stage = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    # Programs and year this stage belongs to (a stage may serve multiple programs)
    programs = models.ManyToManyField(Program, related_name='stages', blank=True)
    annee = models.PositiveSmallIntegerField(choices=[(1, '1er annee'), (2, '2eme annee')], null=True, blank=True)
    STAGE_CATEGORY_CHOICES = [
        ('CAT1', 'CAT1'),
        ('CAT2', 'CAT2'),
        ('BE', 'BE'),
    ]
    category = models.CharField(max_length=10, choices=STAGE_CATEGORY_CHOICES, blank=True, null=True)
    start_date = models.DateField()
    end_date = models.DateField()
    location = models.CharField(max_length=200, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'stages'
        ordering = ['-start_date']
    
    def __str__(self):
        return f"{self.nom_stage} ({self.start_date} - {self.end_date})"


class Examen(models.Model):
    """Examen entity"""
    id_examen = models.AutoField(primary_key=True)
    nom_examen = models.CharField(max_length=200)
    date_examen = models.DateField()
    matiere = models.ForeignKey(Matiere, on_delete=models.CASCADE, related_name='examens')
    professeur = models.ForeignKey(Professeur, on_delete=models.CASCADE, related_name='examens')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'examens'
        ordering = ['-date_examen']
    
    def __str__(self):
        return f"{self.nom_examen} - {self.matiere.nom_matiere}"


class Note(models.Model):
    """Note entity"""
    eleve = models.ForeignKey(Eleve, on_delete=models.CASCADE, related_name='notes')
    examen = models.ForeignKey(Examen, on_delete=models.CASCADE, related_name='notes')
    value_note = models.DecimalField(
        max_digits=5, 
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(20)]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'notes'
        unique_together = ['eleve', 'examen']
        ordering = ['-examen__date_examen']
    
    def __str__(self):
        return f"{self.eleve.full_name} - {self.examen.nom_examen}: {self.value_note}"
