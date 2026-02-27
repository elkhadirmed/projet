from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UserViewSet, BrigadeViewSet, EleveViewSet, MatiereViewSet,
    ProfesseurViewSet, ExamenViewSet, NoteViewSet, StageViewSet
)

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'brigades', BrigadeViewSet)
router.register(r'eleves', EleveViewSet)
router.register(r'matieres', MatiereViewSet)
router.register(r'professeurs', ProfesseurViewSet)
router.register(r'examens', ExamenViewSet)
router.register(r'notes', NoteViewSet)
router.register(r'stages', StageViewSet)
urlpatterns = [
    path('', include(router.urls)),
]