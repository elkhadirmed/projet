from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    me,
    PromotionViewSet, StagiaireViewSet, BrigadeViewSet,
    MatiereViewSet, ProfesseurViewSet, StageViewSet,
    StageGroupementViewSet, ExamenViewSet, NoteViewSet
)

router = DefaultRouter()
router.register(r'promotions', PromotionViewSet, basename='promotion')
router.register(r'stagiaires', StagiaireViewSet, basename='stagiaire')
router.register(r'brigades', BrigadeViewSet, basename='brigade')
router.register(r'matieres', MatiereViewSet, basename='matiere')
router.register(r'professeurs', ProfesseurViewSet, basename='professeur')
router.register(r'stages', StageViewSet, basename='stage')
router.register(r'stage-groupements', StageGroupementViewSet, basename='stage-groupement')
router.register(r'examens', ExamenViewSet, basename='examen')
router.register(r'notes', NoteViewSet, basename='note')

urlpatterns = [
    path('users/me/', me, name='users_me'),
    path('', include(router.urls)),
]
