from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
import csv
import io

try:
    from django_filters.rest_framework import DjangoFilterBackend
except ImportError:
    # django-filter not installed - use empty tuple as fallback
    DjangoFilterBackend = None
try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
except ImportError:
    # ReportLab not installed - will raise error if PDF generation is attempted
    pass

from .models import Brigade, Eleve, Matiere, Professeur, Examen, Note, Stage
from .serializers import (
    BrigadeSerializer, EleveSerializer, MatiereSerializer, ProfesseurSerializer,
    ExamenSerializer, NoteSerializer, BulkMarkEntrySerializer, CSVImportSerializer,
    UserSerializer, UserRegistrationSerializer, EleveDetailSerializer, StageSerializer
)
from .permissions import IsAdmin, IsAdminOrInstructor, IsAdminOrReadOnly, IsAdminOrInstructorOrReadOnly, CanEnterMarks


class UserViewSet(viewsets.ModelViewSet):
    """ViewSet for User model"""
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['role']
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering_fields = ['username', 'date_joined']
    
    def get_queryset(self):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        return User.objects.all()
    
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def register(self, request):
        """Register a new user"""
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def me(self, request):
        """Get current user information"""
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)


class BrigadeViewSet(viewsets.ModelViewSet):
    """ViewSet for Brigade model"""
    queryset = Brigade.objects.all()
    serializer_class = BrigadeSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nom_brigade']
    ordering_fields = ['nom_brigade', 'created_at']
    
    @action(detail=True, methods=['get'])
    def eleves(self, request, pk=None):
        """Get all eleves for a brigade"""
        brigade = self.get_object()
        eleves = brigade.eleves.all()
        serializer = EleveSerializer(eleves, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'], permission_classes=[IsAdminOrInstructor])
    def import_csv(self, request, pk=None):
        """Import eleves from CSV file"""
        brigade = self.get_object()
        serializer = CSVImportSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        csv_file = request.FILES['file']
        
        try:
            decoded_file = csv_file.read().decode('utf-8-sig')
            io_string = io.StringIO(decoded_file)
            reader = csv.DictReader(io_string)
            
            created_count = 0
            updated_count = 0
            errors = []
            
            with transaction.atomic():
                for row_num, row in enumerate(reader, start=2):
                    try:
                        # Extract data from CSV
                        nom = row.get('nom', '').strip()
                        prenom = row.get('prenom', '').strip()
                        email = row.get('email', '').strip()
                        matricule = row.get('matricule', '').strip()
                        grade = row.get('grade', '').strip()
                        unite = row.get('unite', '').strip()
                        
                        if not all([nom, prenom, matricule]):
                            errors.append(f"Row {row_num}: Missing required fields")
                            continue
                        
                        # Check if eleve exists
                        eleve, created = Eleve.objects.update_or_create(
                            matricule=matricule,
                            defaults={
                                'nom': nom,
                                'prenom': prenom,
                                'email': email,
                                'grade': grade,
                                'unite': unite,
                                'brigade': brigade
                            }
                        )
                        
                        if created:
                            created_count += 1
                        else:
                            updated_count += 1
                    
                    except Exception as e:
                        errors.append(f"Row {row_num}: {str(e)}")
            
            return Response({
                'message': 'CSV import completed',
                'created': created_count,
                'updated': updated_count,
                'errors': errors
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response({
                'error': f'Failed to process CSV file: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)


class EleveViewSet(viewsets.ModelViewSet):
    """ViewSet for Eleve model"""
    queryset = Eleve.objects.select_related('brigade').all()
    permission_classes = [IsAdminOrInstructorOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['brigade']
    search_fields = ['nom', 'prenom', 'email', 'matricule']
    ordering_fields = ['nom', 'prenom', 'matricule', 'created_at']
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return EleveDetailSerializer
        return EleveSerializer
    
    @action(detail=True, methods=['get'])
    def notes(self, request, pk=None):
        """Get all notes for an eleve"""
        eleve = self.get_object()
        notes = eleve.notes.select_related('examen__matiere', 'examen__professeur').all()
        serializer = NoteSerializer(notes, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def generate_pdf(self, request, pk=None):
        """Generate PDF report for eleve"""
        eleve = self.get_object()
        
        # Create the HttpResponse object with PDF headers
        response = HttpResponse(content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="eleve_{eleve.matricule}_report.pdf"'
        
        # Create the PDF object
        doc = SimpleDocTemplate(response, pagesize=A4)
        elements = []
        styles = getSampleStyleSheet()
        
        # Title
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#1a237e'),
            spaceAfter=30,
            alignment=1  # Center
        )
        elements.append(Paragraph("Student Report", title_style))
        elements.append(Spacer(1, 0.3*inch))
        
        # Student Information
        info_style = styles['Normal']
        info_data = [
            ['Full Name:', eleve.full_name],
            ['Matricule:', eleve.matricule],
            ['Email:', eleve.email],
            ['Grade:', eleve.grade or 'N/A'],
            ['Unite:', eleve.unite or 'N/A'],
            ['Brigade:', eleve.brigade.nom_brigade],
        ]
        
        info_table = Table(info_data, colWidths=[2*inch, 4*inch])
        info_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#e3f2fd')),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ]))
        elements.append(info_table)
        elements.append(Spacer(1, 0.5*inch))
        
        # Marks Section
        elements.append(Paragraph("Notes", styles['Heading2']))
        elements.append(Spacer(1, 0.2*inch))
        
        notes = eleve.notes.select_related('examen__matiere', 'examen__professeur').all()
        
        if notes:
            notes_data = [['Matiere', 'Professeur', 'Date', 'Note']]
            for note in notes:
                notes_data.append([
                    note.examen.matiere.nom_matiere,
                    str(note.examen.professeur),
                    str(note.examen.date_examen),
                    str(note.value_note)
                ])
            
            notes_table = Table(notes_data, colWidths=[2*inch, 2*inch, 1.5*inch, 1*inch])
            notes_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a237e')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 12),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ]))
            elements.append(notes_table)
            elements.append(Spacer(1, 0.3*inch))
            
            # Average
            total_points = sum(note.value_note * note.examen.matiere.coeff for note in notes)
            total_coeff = sum(note.examen.matiere.coeff for note in notes)
            average = round(total_points / total_coeff, 2) if total_coeff > 0 else None
            
            if average is not None:
                avg_text = f"<b>Overall Average: {average}/20</b>"
                elements.append(Paragraph(avg_text, styles['Normal']))
        else:
            elements.append(Paragraph("No notes available.", styles['Normal']))
        
        # Build PDF
        doc.build(elements)
        return response


class MatiereViewSet(viewsets.ModelViewSet):
    """ViewSet for Matiere model"""
    queryset = Matiere.objects.all()
    serializer_class = MatiereSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nom_matiere']
    ordering_fields = ['nom_matiere', 'created_at']


class ProfesseurViewSet(viewsets.ModelViewSet):
    """ViewSet for Professeur model"""
    queryset = Professeur.objects.all()
    serializer_class = ProfesseurSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nom', 'prenom', 'matricule', 'specialite']
    ordering_fields = ['nom', 'prenom', 'created_at']


class ExamenViewSet(viewsets.ModelViewSet):
    """ViewSet for Examen model"""
    queryset = Examen.objects.select_related('matiere', 'professeur').all()
    serializer_class = ExamenSerializer
    permission_classes = [IsAdminOrInstructorOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['matiere', 'professeur', 'date_examen']
    search_fields = ['nom_examen']
    ordering_fields = ['date_examen', 'created_at']
    
    @action(detail=True, methods=['get'])
    def notes(self, request, pk=None):
        """Get all notes for an exam"""
        examen = self.get_object()
        notes = examen.notes.select_related('eleve').all()
        serializer = NoteSerializer(notes, many=True)
        return Response(serializer.data)


class NoteViewSet(viewsets.ModelViewSet):
    """ViewSet for Note model"""
    queryset = Note.objects.select_related('eleve', 'examen__matiere', 'examen__professeur').all()
    serializer_class = NoteSerializer
    permission_classes = [CanEnterMarks]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['eleve', 'examen', 'examen__matiere']
    ordering_fields = ['examen__date_examen', 'value_note', 'created_at']
    
    @action(detail=False, methods=['post'], permission_classes=[CanEnterMarks])
    def bulk_entry(self, request):
        """Bulk entry of notes for an exam"""
        serializer = BulkMarkEntrySerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        
        try:
            with transaction.atomic():
                # Get or create the exam
                matiere = get_object_or_404(Matiere, id_matiere=data['id_matiere'])
                professeur = get_object_or_404(Professeur, id_prof=data['id_prof'])
                
                examen, created = Examen.objects.get_or_create(
                    matiere=matiere,
                    professeur=professeur,
                    date_examen=data['date_examen'],
                    nom_examen=data['nom_examen'],
                    defaults={
                        # Any other defaults
                    }
                )
                
                # Process notes
                created_notes = 0
                updated_notes = 0
                errors = []
                
                for note_data in data['notes']:
                    try:
                        eleve = get_object_or_404(Eleve, id_eleve=int(note_data['id_eleve']))
                        value_note = float(note_data['value_note'])
                        
                        # Create or update note
                        note, note_created = Note.objects.update_or_create(
                            eleve=eleve,
                            examen=examen,
                            defaults={
                                'value_note': value_note
                            }
                        )
                        
                        if note_created:
                            created_notes += 1
                        else:
                            updated_notes += 1
                    
                    except Exception as e:
                        errors.append(f"Eleve {note_data.get('id_eleve')}: {str(e)}")
                
                return Response({
                    'message': 'Notes entry completed',
                    'id_examen': examen.id_examen,
                    'exam_created': created,
                    'notes_created': created_notes,
                    'notes_updated': updated_notes,
                    'errors': errors
                }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response({
                'error': f'Failed to process marks: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)

class StageViewSet(viewsets.ModelViewSet):
    """ViewSet for Stage model"""
    queryset = Stage.objects.all()
    serializer_class = StageSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nom_stage', 'location', 'description']
    ordering_fields = ['start_date', 'created_at']