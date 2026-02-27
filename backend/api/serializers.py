from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Brigade, Eleve, Matiere, Professeur, Examen, Note, Stage

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """User serializer"""
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'date_joined']
        read_only_fields = ['id', 'date_joined']


class UserRegistrationSerializer(serializers.ModelSerializer):
    """User registration serializer"""
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    password2 = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'}, label='Confirm Password')
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password2', 'first_name', 'last_name', 'role']
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        return user


class BrigadeSerializer(serializers.ModelSerializer):
    """Brigade serializer"""
    eleves_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Brigade
        fields = ['id_brigade', 'nom_brigade', 'eleves_count', 'created_at', 'updated_at']
        read_only_fields = ['id_brigade', 'created_at', 'updated_at']
    
    def get_eleves_count(self, obj):
        return obj.eleves.count()


class EleveSerializer(serializers.ModelSerializer):
    """Eleve serializer"""
    brigade_name = serializers.CharField(source='brigade.nom_brigade', read_only=True)
    full_name = serializers.CharField(read_only=True)
    average = serializers.SerializerMethodField()
    
    class Meta:
        model = Eleve
        fields = ['id_eleve', 'matricule', 'grade', 'nom', 'prenom', 'full_name', 'unite', 
                  'brigade', 'brigade_name', 'email', 'photo', 'average', 'created_at', 'updated_at']
        read_only_fields = ['id_eleve', 'created_at', 'updated_at']
    
    def get_average(self, obj):
        notes = obj.notes.all()
        if not notes:
            return None
        total_points = sum(note.value_note * note.examen.matiere.coeff for note in notes)
        total_coeff = sum(note.examen.matiere.coeff for note in notes)
        if total_coeff == 0:
            return 0
        return round(total_points / total_coeff, 2)


class MatiereSerializer(serializers.ModelSerializer):
    """Matiere serializer"""
    class Meta:
        model = Matiere
        fields = ['id_matiere', 'nom_matiere', 'coeff', 'created_at', 'updated_at']
        read_only_fields = ['id_matiere', 'created_at', 'updated_at']


class ProfesseurSerializer(serializers.ModelSerializer):
    """Professeur serializer"""
    full_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Professeur
        fields = ['id_prof', 'matricule', 'nom', 'prenom', 'full_name', 'specialite', 'grade', 'created_at', 'updated_at']
        read_only_fields = ['id_prof', 'created_at', 'updated_at']
    
    def get_full_name(self, obj):
        return f"{obj.nom} {obj.prenom}"


class ExamenSerializer(serializers.ModelSerializer):
    """Examen serializer"""
    matiere_name = serializers.CharField(source='matiere.nom_matiere', read_only=True)
    professeur_name = serializers.SerializerMethodField()
    notes_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Examen
        fields = ['id_examen', 'nom_examen', 'date_examen', 'matiere', 'matiere_name', 
                  'professeur', 'professeur_name', 'notes_count', 'created_at', 'updated_at']
        read_only_fields = ['id_examen', 'created_at', 'updated_at']
    
    def get_professeur_name(self, obj):
        return f"{obj.professeur.nom} {obj.professeur.prenom}"
    
    def get_notes_count(self, obj):
        return obj.notes.count()


class NoteSerializer(serializers.ModelSerializer):
    """Note serializer"""
    eleve_name = serializers.CharField(source='eleve.full_name', read_only=True)
    eleve_matricule = serializers.CharField(source='eleve.matricule', read_only=True)
    examen_name = serializers.CharField(source='examen.nom_examen', read_only=True)
    matiere_name = serializers.CharField(source='examen.matiere.nom_matiere', read_only=True)
    
    class Meta:
        model = Note
        fields = ['id', 'eleve', 'eleve_name', 'eleve_matricule', 'examen', 'examen_name', 
                  'matiere_name', 'value_note', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate_value_note(self, value):
        if value < 0 or value > 20:
            raise serializers.ValidationError("Mark must be between 0 and 20.")
        return value


class EleveDetailSerializer(EleveSerializer):
    """Detailed eleve serializer with notes"""
    notes = serializers.SerializerMethodField()
    
    class Meta(EleveSerializer.Meta):
        fields = EleveSerializer.Meta.fields + ['notes']
    
    def get_notes(self, obj):
        notes = obj.notes.select_related('examen__matiere', 'examen__professeur').all()
        return NoteSerializer(notes, many=True).data


class BulkMarkEntrySerializer(serializers.Serializer):
    """Serializer for bulk mark entry"""
    # We assume the exam already exists or we create it. 
    # The prompt says "choosing or creating an exam (matière + professeur + date)"
    # So we need fields to identify/create the exam.
    id_matiere = serializers.IntegerField(required=True)
    id_prof = serializers.IntegerField(required=True)
    date_examen = serializers.DateField(required=True)
    nom_examen = serializers.CharField(required=True)
    
    notes = serializers.ListField(
        child=serializers.DictField(
            child=serializers.CharField()
        ),
        required=True
    )
    
    def validate_notes(self, value):
        """Validate notes list"""
        if not value:
            raise serializers.ValidationError("Notes list cannot be empty.")
        
        for note_data in value:
            if 'id_eleve' not in note_data:
                raise serializers.ValidationError("Each note must have an id_eleve.")
            if 'value_note' not in note_data:
                raise serializers.ValidationError("Each note must have a value_note.")
            
            try:
                mark_value = float(note_data['value_note'])
                if mark_value < 0 or mark_value > 20:
                    raise serializers.ValidationError("Mark must be between 0 and 20.")
            except (ValueError, TypeError):
                raise serializers.ValidationError("Mark must be a valid number.")
        
        return value

class StageSerializer(serializers.ModelSerializer):
    """Stage serializer"""
    program_codes = serializers.SlugRelatedField(
        many=True, 
        read_only=True, 
        slug_field='code', 
        source='programs'
    )

    class Meta:
        model = Stage
        fields = ['id_stage', 'nom_stage', 'description', 'start_date', 'end_date', 'location', 'category', 'program_codes', 'created_at', 'updated_at']
        read_only_fields = ['id_stage', 'created_at', 'updated_at']

class CSVImportSerializer(serializers.Serializer):
    """Serializer for CSV import"""
    file = serializers.FileField(required=True)
    
    def validate_file(self, value):
        """Validate CSV file"""
        if not value.name.endswith('.csv'):
            raise serializers.ValidationError("File must be a CSV file.")
        return value
