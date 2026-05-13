from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    me,
    PromotionViewSet, StagiaireViewSet, BrigadeViewSet, MatiereViewSet,
    StageEntryViewSet, FicheInsertionViewSet, ArchiveEntryViewSet,
    SavedAverageViewSet, ScheduledExamViewSet,
)

router = DefaultRouter()
router.register(r'promotions',     PromotionViewSet,     basename='promotion')
router.register(r'stagiaires',     StagiaireViewSet,     basename='stagiaire')
router.register(r'brigades',       BrigadeViewSet,       basename='brigade')
router.register(r'matieres',       MatiereViewSet,       basename='matiere')
router.register(r'stage-entries',  StageEntryViewSet,    basename='stage-entry')
router.register(r'fiches',         FicheInsertionViewSet,basename='fiche')
router.register(r'archives-db',    ArchiveEntryViewSet,  basename='archive')
router.register(r'averages',       SavedAverageViewSet,  basename='saved-average')
router.register(r'exams-schedule', ScheduledExamViewSet, basename='scheduled-exam')

urlpatterns = [
    path('users/me/', me, name='users_me'),
    path('', include(router.urls)),
]
