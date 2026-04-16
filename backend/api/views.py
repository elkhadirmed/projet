from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import TokenAuthentication
from .models import (
    Promotion, Stagiaire, Brigade, Matiere,
    Professeur, Stage, StageGroupement, Examen, Note
)
from .serializers import (
    PromotionSerializer, StagiaireSerializer, BrigadeSerializer,
    MatiereSerializer, ProfesseurSerializer, StageSerializer,
    StageGroupementSerializer, ExamenSerializer, NoteSerializer
)


@api_view(['GET'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    return Response(
        {
            'id': user.id,
            'username': user.get_username(),
            'email': getattr(user, 'email', '') or '',
            'is_staff': bool(getattr(user, 'is_staff', False)),
            'is_superuser': bool(getattr(user, 'is_superuser', False)),
        }
    )


class PromotionViewSet(viewsets.ModelViewSet):
    queryset = Promotion.objects.all()
    serializer_class = PromotionSerializer
    permission_classes = [IsAuthenticated]


class StagiaireViewSet(viewsets.ModelViewSet):
    queryset = Stagiaire.objects.all()
    serializer_class = StagiaireSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = super().get_queryset()
        promotion = self.request.query_params.get('promotion', None)
        if promotion is not None:
            queryset = queryset.filter(promotion_id=promotion)
        return queryset


class BrigadeViewSet(viewsets.ModelViewSet):
    queryset = Brigade.objects.all()
    serializer_class = BrigadeSerializer
    permission_classes = [IsAuthenticated]


class MatiereViewSet(viewsets.ModelViewSet):
    queryset = Matiere.objects.all()
    serializer_class = MatiereSerializer
    permission_classes = [IsAuthenticated]


class ProfesseurViewSet(viewsets.ModelViewSet):
    queryset = Professeur.objects.all()
    serializer_class = ProfesseurSerializer
    permission_classes = [IsAuthenticated]


class StageViewSet(viewsets.ModelViewSet):
    queryset = Stage.objects.all()
    serializer_class = StageSerializer
    permission_classes = [IsAuthenticated]


class StageGroupementViewSet(viewsets.ModelViewSet):
    queryset = StageGroupement.objects.all()
    serializer_class = StageGroupementSerializer
    permission_classes = [IsAuthenticated]


class ExamenViewSet(viewsets.ModelViewSet):
    queryset = Examen.objects.all()
    serializer_class = ExamenSerializer
    permission_classes = [IsAuthenticated]


class NoteViewSet(viewsets.ModelViewSet):
    queryset = Note.objects.all()
    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]
    
    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """Bulk create notes"""
        notes_data = request.data.get('notes', [])
        notes = [Note(**note_data) for note_data in notes_data]
        Note.objects.bulk_create(notes)
        return Response({'status': 'notes created'}, status=status.HTTP_201_CREATED)
