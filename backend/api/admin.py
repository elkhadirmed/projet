from django.contrib import admin
from .models import (
    Promotion, Stagiaire, Brigade, Matiere,
    StageEntry, FicheInsertion, FicheNote,
    ArchiveEntry, SavedAverage, ScheduledExam,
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
    list_filter = ('promotion', 'categorie')
    search_fields = ('matricule', 'nom', 'prenom')
    ordering = ['nom', 'prenom']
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


@admin.register(StageEntry)
class StageEntryAdmin(admin.ModelAdmin):
    list_display = ('nom_stage', 'category', 'student_count', 'duration_weeks', 'start_date')
    list_filter = ('category',)
    search_fields = ('nom_stage',)


@admin.register(FicheInsertion)
class FicheInsertionAdmin(admin.ModelAdmin):
    list_display = ('nom_stage', 'category', 'speciality', 'brigade', 'subject', 'coeff', 'saved_at')
    list_filter = ('category',)
    search_fields = ('nom_stage', 'subject', 'brigade')
    ordering = ['-saved_at']


@admin.register(FicheNote)
class FicheNoteAdmin(admin.ModelAdmin):
    list_display = ('matricule', 'nom', 'prenom', 'note', 'fiche')
    search_fields = ('matricule', 'nom', 'prenom')


@admin.register(ArchiveEntry)
class ArchiveEntryAdmin(admin.ModelAdmin):
    list_display = ('stage_name', 'year', 'cat_label', 'brigade', 'created_at')
    list_filter = ('cat_label', 'year')
    search_fields = ('stage_name',)
    ordering = ['-created_at']


@admin.register(SavedAverage)
class SavedAverageAdmin(admin.ModelAdmin):
    list_display = ('label', 'category', 'stage', 'brigade', 'saved_at')
    list_filter = ('category',)
    search_fields = ('label', 'stage')
    ordering = ['-saved_at']


@admin.register(ScheduledExam)
class ScheduledExamAdmin(admin.ModelAdmin):
    list_display = ('title', 'kind', 'category', 'stage', 'exam_date', 'end_date')
    list_filter = ('kind', 'category')
    search_fields = ('title', 'stage', 'subject')
    ordering = ['exam_date', 'exam_time']
