from rest_framework import serializers
from .models import (
    Promotion, Stagiaire, Brigade, Matiere,
    Professeur, Stage, StageGroupement, Examen, Note
)


class PromotionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Promotion
        fields = '__all__'


class StagiaireSerializer(serializers.ModelSerializer):
    promotion_details = PromotionSerializer(source='promotion', read_only=True)
    
    class Meta:
        model = Stagiaire
        fields = '__all__'


class BrigadeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brigade
        fields = '__all__'


class MatiereSerializer(serializers.ModelSerializer):
    class Meta:
        model = Matiere
        fields = '__all__'


class ProfesseurSerializer(serializers.ModelSerializer):
    class Meta:
        model = Professeur
        fields = '__all__'


class StageSerializer(serializers.ModelSerializer):
    promotion_details = PromotionSerializer(source='promotion', read_only=True)
    
    class Meta:
        model = Stage
        fields = '__all__'


class StageGroupementSerializer(serializers.ModelSerializer):
    stage_details = StageSerializer(source='stage', read_only=True)
    brigade_details = BrigadeSerializer(source='brigade', read_only=True)
    
    class Meta:
        model = StageGroupement
        fields = '__all__'


class ExamenSerializer(serializers.ModelSerializer):
    matiere_details = MatiereSerializer(source='matiere', read_only=True)
    professeur_details = ProfesseurSerializer(source='professeur', read_only=True)
    
    class Meta:
        model = Examen
        fields = '__all__'


class NoteSerializer(serializers.ModelSerializer):
    stagiaire_details = StagiaireSerializer(source='stagiaire', read_only=True)
    examen_details = ExamenSerializer(source='examen', read_only=True)
    
    class Meta:
        model = Note
        fields = '__all__'