from django.contrib import admin
from .models import (
    Promotion, Stagiaire, Brigade, Matiere, 
    Professeur, Stage, StageGroupement, Examen, Note
)


@admin.register(Promotion)
class PromotionAdmin(admin.ModelAdmin):
    list_display = ('nom_promotion', 'categorie', 'annee_scolaire', 'created_at')
    list_filter = ('categorie', 'annee_scolaire')
    search_fields = ('nom_promotion',)
    ordering = ['-annee_scolaire', 'nom_promotion']


@admin.register(Stagiaire)
class StagiaireAdmin(admin.ModelAdmin):
    list_display = ('matricule', 'nom', 'prenom', 'promotion', 'categorie', 'grade', 'unite')
    list_filter = ('promotion', 'categorie', 'discipline')
    search_fields = ('matricule', 'nom', 'prenom')
    ordering = ['nom', 'prenom']
    fieldsets = (
        ('Informations Personnelles', {
            'fields': ('matricule', 'nom', 'prenom', 'grade', 'unite')
        }),
        ('Classification', {
            'fields': ('discipline', 'sous_discipline', 'categorie', 'dogme')
        }),
        ('Promotion', {
            'fields': ('promotion',)
        }),
        ('Métadonnées', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Brigade)
class BrigadeAdmin(admin.ModelAdmin):
    list_display = ('nom_brigade', 'created_at')
    search_fields = ('nom_brigade',)


@admin.register(Matiere)
class MatiereAdmin(admin.ModelAdmin):
    list_display = ('nom_matiere', 'coeff', 'volume_horaire')
    search_fields = ('nom_matiere',)
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Professeur)
class ProfesseurAdmin(admin.ModelAdmin):
    list_display = ('matricule', 'nom', 'prenom', 'specialite')
    list_filter = ('specialite',)
    search_fields = ('matricule', 'nom', 'prenom')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Stage)
class StageAdmin(admin.ModelAdmin):
    list_display = ('nom_stage', 'promotion', 'type_stage', 'start_date', 'end_date')
    list_filter = ('promotion', 'type_stage', 'start_date')
    search_fields = ('nom_stage',)
    filter_horizontal = ('matieres',)
    readonly_fields = ('created_at', 'updated_at')


@admin.register(StageGroupement)
class StageGroupementAdmin(admin.ModelAdmin):
    list_display = ('stage', 'brigade', 'created_at')
    list_filter = ('stage__promotion', 'brigade')
    search_fields = ('stage__nom_stage', 'brigade__nom_brigade')


@admin.register(Examen)
class ExamenAdmin(admin.ModelAdmin):
    list_display = ('nom_examen', 'matiere', 'professeur', 'date_examen', 'sem_examen')
    list_filter = ('matiere', 'professeur', 'date_examen', 'sem_examen')
    search_fields = ('nom_examen', 'matiere__nom_matiere')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ('stagiaire', 'examen', 'value_note', 'created_at')
    list_filter = ('examen__matiere', 'examen__date_examen')
    search_fields = ('stagiaire__nom', 'stagiaire__matricule')
    readonly_fields = ('created_at', 'updated_at')