from django.contrib import admin
from .models import User, Brigade, Eleve, Matiere, Professeur, Examen, Note

# Register your models here.
admin.site.register(User)

@admin.register(Brigade)
class BrigadeAdmin(admin.ModelAdmin):
    list_display = ('nom_brigade', 'created_at')

@admin.register(Eleve)
class EleveAdmin(admin.ModelAdmin):
    list_display = ('matricule', 'nom', 'prenom', 'brigade', 'grade')
    search_fields = ('nom', 'prenom', 'matricule')

@admin.register(Matiere)
class MatiereAdmin(admin.ModelAdmin):
    list_display = ('nom_matiere', 'coeff')

@admin.register(Professeur)
class ProfesseurAdmin(admin.ModelAdmin):
    list_display = ('matricule', 'nom', 'prenom', 'specialite')

@admin.register(Examen)
class ExamenAdmin(admin.ModelAdmin):
    list_display = ('nom_examen', 'date_examen', 'matiere', 'professeur')

@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ('eleve', 'examen', 'value_note')
