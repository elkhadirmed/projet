from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.authentication import TokenAuthentication
from .models import (
    Promotion, Stagiaire, Brigade, Matiere,
    StageEntry, FicheInsertion, ArchiveEntry, SavedAverage, ScheduledExam,
)
from .serializers import (
    PromotionSerializer, StagiaireSerializer, BrigadeSerializer, MatiereSerializer,
    StageEntrySerializer,
    FicheInsertionSerializer, FicheInsertionCreateSerializer,
    ArchiveEntrySerializer, SavedAverageSerializer, ScheduledExamSerializer,
)


def _user_payload(user):
    return {
        'id': user.id,
        'username': user.get_username(),
        'email': getattr(user, 'email', '') or '',
        'first_name': getattr(user, 'first_name', '') or '',
        'last_name':  getattr(user, 'last_name',  '') or '',
        'is_staff': bool(getattr(user, 'is_staff', False)),
        'is_superuser': bool(getattr(user, 'is_superuser', False)),
    }


@api_view(['GET', 'PATCH'])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user

    if request.method == 'PATCH':
        from django.contrib.auth import get_user_model
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError as DjangoValidationError

        User = get_user_model()
        data = request.data or {}

        # Username — must be unique
        new_username = (data.get('username') or '').strip()
        if new_username and new_username != user.username:
            if User.objects.exclude(pk=user.pk).filter(username=new_username).exists():
                return Response({'error': "Ce nom d'utilisateur est déjà utilisé."}, status=status.HTTP_400_BAD_REQUEST)
            user.username = new_username

        # Email + names — free-form
        if 'email'      in data: user.email      = (data.get('email') or '').strip()
        if 'first_name' in data: user.first_name = (data.get('first_name') or '').strip()
        if 'last_name'  in data: user.last_name  = (data.get('last_name')  or '').strip()

        # Password change — requires current password
        new_password = data.get('new_password')
        if new_password:
            current_password = data.get('current_password') or ''
            if not user.check_password(current_password):
                return Response({'error': 'Mot de passe actuel incorrect.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                validate_password(new_password, user=user)
            except DjangoValidationError as exc:
                return Response({'error': ' '.join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(new_password)

        try:
            user.save()
        except Exception as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        # If the password changed, the existing token still works (TokenAuthentication binds the
        # token to the user, not the password), so no need to re-issue.

    return Response(_user_payload(user))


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


# ── Frontend-specific viewsets ────────────────────────────────────────────────

class StageEntryViewSet(viewsets.ModelViewSet):
    queryset = StageEntry.objects.all()
    serializer_class = StageEntrySerializer
    permission_classes = [IsAuthenticated]


class FicheInsertionViewSet(viewsets.ModelViewSet):
    queryset = FicheInsertion.objects.prefetch_related('rows').all()
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return FicheInsertionCreateSerializer
        return FicheInsertionSerializer

    def create(self, request, *args, **kwargs):
        serializer = FicheInsertionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        fiche = serializer.save()
        return Response(FicheInsertionSerializer(fiche).data, status=status.HTTP_201_CREATED)


class ArchiveEntryViewSet(viewsets.ModelViewSet):
    queryset = ArchiveEntry.objects.all()
    serializer_class = ArchiveEntrySerializer
    permission_classes = [IsAuthenticated]


class SavedAverageViewSet(viewsets.ModelViewSet):
    queryset = SavedAverage.objects.all()
    serializer_class = SavedAverageSerializer
    permission_classes = [IsAuthenticated]


class ScheduledExamViewSet(viewsets.ModelViewSet):
    queryset = ScheduledExam.objects.all()
    serializer_class = ScheduledExamSerializer
    permission_classes = [IsAuthenticated]
