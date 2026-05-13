from datetime import date
from rest_framework import serializers
from .models import (
    Promotion, Stagiaire, Brigade, Matiere,
    StageEntry, FicheInsertion, FicheNote, ArchiveEntry, SavedAverage, ScheduledExam,
)

# Frontend category keys → existing DB CATEGORIE_CHOICES (Stagiaire/Promotion use 'ODR')
CATEGORY_MAP = {
    'OFFICIER':         'OFFICIER',
    'OFFICIER_DU_RANG': 'ODR',
    'EODR':             'EODR',
}


def _current_school_year():
    """Return e.g. '2025-2026' — school year rolls over in September."""
    today = date.today()
    if today.month >= 9:
        return f"{today.year}-{today.year + 1}"
    return f"{today.year - 1}-{today.year}"


def _get_or_create_default_promotion(frontend_category):
    """Find or create a default Promotion for the given category."""
    db_cat = CATEGORY_MAP.get(frontend_category, 'OFFICIER')
    annee  = _current_school_year()
    promo, _ = Promotion.objects.get_or_create(
        categorie=db_cat,
        annee_scolaire=annee,
        defaults={'nom_promotion': f"Promotion {db_cat} {annee}"},
    )
    return promo, db_cat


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


# ── Frontend-specific serializers ─────────────────────────────────────────────

class StageEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = StageEntry
        fields = '__all__'

    def _sync_reference_tables(self, instance):
        """Ensure the default Promotion exists and mirror brigades into the Brigade table."""
        _get_or_create_default_promotion(instance.category)

        for brigade_name in (instance.brigades or []):
            if brigade_name:
                Brigade.objects.get_or_create(nom_brigade=str(brigade_name)[:50])

    def create(self, validated_data):
        instance = super().create(validated_data)
        try: self._sync_reference_tables(instance)
        except Exception: pass
        return instance

    def update(self, instance, validated_data):
        instance = super().update(instance, validated_data)
        try: self._sync_reference_tables(instance)
        except Exception: pass
        return instance


class FicheNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = FicheNote
        fields = ['id', 'prenom', 'nom', 'grade', 'matricule', 'unite', 'note']


class FicheInsertionSerializer(serializers.ModelSerializer):
    """Read serializer — includes nested rows"""
    rows = FicheNoteSerializer(many=True, read_only=True)

    class Meta:
        model = FicheInsertion
        fields = '__all__'


class FicheInsertionCreateSerializer(serializers.ModelSerializer):
    """Write serializer — accepts rows as a list of raw dicts"""
    rows = serializers.ListField(child=serializers.DictField(), write_only=True, required=False, default=list)

    class Meta:
        model = FicheInsertion
        fields = ['category', 'cat_label', 'nom_stage', 'speciality', 'brigade', 'subject', 'coeff',
                  'date_test', 'date_remise', 'correcteur', 'chef_module', 'dir_formation', 'rows']
        extra_kwargs = {
            'date_test':   {'required': False, 'allow_null': True},
            'date_remise': {'required': False, 'allow_null': True},
        }

    def create(self, validated_data):
        rows_data = validated_data.pop('rows', [])
        fiche = FicheInsertion.objects.create(**validated_data)

        # ── Auto-populate DB reference tables from the fiche context ────────
        frontend_cat = fiche.category
        promotion, db_cat = _get_or_create_default_promotion(frontend_cat)

        # Matière (subject)
        if fiche.subject:
            Matiere.objects.get_or_create(
                nom_matiere=fiche.subject[:80],
                defaults={'coeff': fiche.coeff or 1},
            )

        # Brigade
        if fiche.brigade:
            Brigade.objects.get_or_create(nom_brigade=fiche.brigade[:50])

        # ── Create/link Stagiaires + FicheNotes for each row ────────────────
        for row in rows_data:
            matricule = str(row.get('matricule', '')).strip()
            prenom    = str(row.get('prenom', '')).strip()[:50]
            nom       = str(row.get('nom', '')).strip()[:50]
            grade     = str(row.get('grade', '')).strip()[:20]
            unite     = str(row.get('unite', '')).strip()[:100]

            stagiaire = None
            if matricule:
                stagiaire = Stagiaire.objects.filter(matricule=matricule).first()
                if stagiaire is None and (nom or prenom):
                    # Auto-create a new Stagiaire for this matricule
                    stagiaire = Stagiaire.objects.create(
                        matricule=matricule[:20],
                        nom=nom or '?',
                        prenom=prenom or '?',
                        grade=grade or None,
                        unite=unite or None,
                        categorie=db_cat,
                        promotion=promotion,
                    )

            note_raw = row.get('note', None)
            note_val = None
            if note_raw not in (None, '', 'null'):
                try:
                    note_val = float(note_raw)
                except (ValueError, TypeError):
                    pass

            FicheNote.objects.create(
                fiche=fiche,
                stagiaire=stagiaire,
                prenom=prenom,
                nom=nom,
                grade=grade,
                matricule=matricule,
                unite=unite,
                note=note_val,
            )
        return fiche


class ArchiveEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = ArchiveEntry
        fields = '__all__'


class SavedAverageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedAverage
        fields = '__all__'


class ScheduledExamSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScheduledExam
        fields = '__all__'