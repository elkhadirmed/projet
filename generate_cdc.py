# -*- coding: utf-8 -*-
"""
Génère le Cahier de Charges (CDC) du projet "Gestion des Examens"
sous forme de fichier Word (.docx) sur le Bureau de l'utilisateur.
"""
import os
from docx import Document
from docx.shared import Pt, RGBColor, Cm, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# ── Palette ────────────────────────────────────────────────────────────────
NAVY     = RGBColor(0x12, 0x2A, 0x4E)   # bleu marine FAR
BLUE     = RGBColor(0x1F, 0x4E, 0x79)
LIGHT_BG = "DCE6F1"                     # bleu clair (hex sans #)
WHITE    = RGBColor(0xFF, 0xFF, 0xFF)
GREY     = RGBColor(0x59, 0x59, 0x59)
TEXT     = RGBColor(0x20, 0x20, 0x20)

doc = Document()

# Marges
section = doc.sections[0]
section.top_margin    = Cm(2.2)
section.bottom_margin = Cm(2.2)
section.left_margin   = Cm(2.2)
section.right_margin  = Cm(2.2)

# Style de base
normal = doc.styles['Normal']
normal.font.name = 'Calibri'
normal.font.size = Pt(11)
normal.font.color.rgb = TEXT


# ── Helpers ────────────────────────────────────────────────────────────────
def set_cell_bg(cell, hex_color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hex_color)
    tc_pr.append(shd)


def add_title(text, size=18, color=NAVY, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, space_after=10):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.bold = bold
    return p


def add_para(text, size=11, color=TEXT, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY,
             space_after=6, first_line=None):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    if first_line:
        p.paragraph_format.first_line_indent = Cm(first_line)
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.bold = bold
    run.italic = italic
    return p


def add_bullet(text, size=11, indent=0):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.left_indent = Cm(0.6 + 0.6 * indent)
    p.paragraph_format.space_after = Pt(2)
    run = p.runs[0] if p.runs else p.add_run()
    run.text = text
    run.font.size = Pt(size)
    return p


def page_break():
    doc.add_page_break()


def horizontal_rule():
    p = doc.add_paragraph()
    p_pr = p._p.get_or_add_pPr()
    p_bdr = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'),  'single')
    bottom.set(qn('w:sz'),   '6')
    bottom.set(qn('w:space'),'1')
    bottom.set(qn('w:color'),'1F4E79')
    p_bdr.append(bottom)
    p_pr.append(p_bdr)


def add_table(headers, rows, col_widths=None, header_color="1F4E79"):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Light Grid Accent 1'
    table.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # En-tête
    head = table.rows[0]
    for i, txt in enumerate(headers):
        cell = head.cells[i]
        set_cell_bg(cell, header_color)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(txt)
        run.bold = True
        run.font.color.rgb = WHITE
        run.font.size = Pt(10.5)

    # Lignes
    for r, row in enumerate(rows, start=1):
        for c, val in enumerate(row):
            cell = table.rows[r].cells[c]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(str(val))
            run.font.size = Pt(10.5)

    # Largeurs
    if col_widths:
        for c, w in enumerate(col_widths):
            for row in table.rows:
                row.cells[c].width = Cm(w)
    doc.add_paragraph()  # espace après tableau
    return table


def info_box(title, body, fill="EAF1FB"):
    table = doc.add_table(rows=1, cols=1)
    cell = table.rows[0].cells[0]
    set_cell_bg(cell, fill)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(title)
    r.bold = True
    r.font.color.rgb = NAVY
    r.font.size = Pt(11)
    p2 = cell.add_paragraph()
    r2 = p2.add_run(body)
    r2.font.size = Pt(10.5)
    r2.font.color.rgb = GREY
    r2.italic = True
    doc.add_paragraph()


# ════════════════════════════════════════════════════════════════════════════
# COUVERTURE
# ════════════════════════════════════════════════════════════════════════════
add_title("ROYAUME DU MAROC",          size=12, align=WD_ALIGN_PARAGRAPH.CENTER, color=NAVY,  space_after=2)
add_title("FORCES ARMÉES ROYALES",     size=12, align=WD_ALIGN_PARAGRAPH.CENTER, color=NAVY,  space_after=24)
horizontal_rule()
add_para("PROJET DE FIN D'ÉTUDES · 2025 - 2026", size=10, color=GREY, bold=True,
         align=WD_ALIGN_PARAGRAPH.CENTER, space_after=18)

add_title("Gestion des Examens",   size=34, align=WD_ALIGN_PARAGRAPH.CENTER, color=NAVY, space_after=8)
add_title("Plateforme Web",        size=18, align=WD_ALIGN_PARAGRAPH.CENTER, color=BLUE, space_after=24)
horizontal_rule()

add_para(
    "Conception et développement d'une plateforme web de gestion des examens, "
    "des stagiaires et des évaluations pour les établissements de formation des "
    "Forces Armées Royales — saisie des notes, calcul des moyennes pondérées, "
    "archivage des résultats, planification des examens et suivi par stagiaire.",
    size=11, color=GREY, italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=36
)

# Encadrants / Réalisé par
table = doc.add_table(rows=1, cols=2)
table.autofit = True
left, right = table.rows[0].cells

p = left.paragraphs[0]
r = p.add_run("ENCADRÉ PAR")
r.bold = True; r.font.size = Pt(9); r.font.color.rgb = GREY
left.add_paragraph().add_run("COL [Nom Prénom]").font.size = Pt(11)
left.add_paragraph().add_run("LT  [Nom Prénom]").font.size = Pt(11)
left.add_paragraph().add_run("SGT [Nom Prénom]").font.size = Pt(11)

p = right.paragraphs[0]
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = p.add_run("RÉALISÉ PAR")
r.bold = True; r.font.size = Pt(9); r.font.color.rgb = GREY
for nom in ["[Nom Prénom 1]", "[Nom Prénom 2]", "[Nom Prénom 3]"]:
    p2 = right.add_paragraph(); p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p2.add_run(nom).font.size = Pt(11)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# REMERCIEMENTS
# ════════════════════════════════════════════════════════════════════════════
add_title("Remerciements", size=22, color=NAVY, space_after=14)
horizontal_rule()
add_para(
    "Nous exprimons nos sincères remerciements à nos encadrants pour leur "
    "accompagnement, leurs orientations stratégiques et leurs recommandations "
    "techniques tout au long du développement de cette application web. Leur suivi "
    "rigoureux, leurs retours constructifs et leur encadrement méthodologique ont "
    "été déterminants dans la conception, l'implémentation et la validation du "
    "système.", first_line=0.6
)
add_para(
    "Nous remercions également les membres du groupe pour leur implication active "
    "dans les différentes phases du projet : analyse des besoins, conception "
    "fonctionnelle, modélisation des données, développement backend et frontend "
    "ainsi que les phases de tests et d'intégration. La coordination et la "
    "collaboration technique ont constitué des facteurs clés dans la réussite de "
    "cette plateforme.", first_line=0.6
)
add_para(
    "Nous adressons enfin notre gratitude à l'ensemble du corps professoral pour "
    "la qualité de l'enseignement dispensé, qui nous a permis d'acquérir les "
    "compétences nécessaires à la réalisation d'un projet d'ingénierie logicielle "
    "de cette envergure.", first_line=0.6
)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# RÉSUMÉ
# ════════════════════════════════════════════════════════════════════════════
add_title("Résumé", size=22, color=NAVY, space_after=14)
horizontal_rule()
add_para(
    "Ce projet consiste en la conception et le développement d'une application "
    "web dédiée à la gestion des examens dans les établissements de formation "
    "militaires. L'objectif principal est de proposer une plateforme numérique "
    "permettant la saisie des notes, le calcul des moyennes pondérées par "
    "coefficient, la planification des examens, l'archivage des résultats, ainsi "
    "que le suivi individuel des stagiaires sous forme de bulletin.", first_line=0.6
)
add_para(
    "La réalisation du projet a débuté par une étude conceptuelle comprenant "
    "l'analyse des besoins, la modélisation fonctionnelle et la conception du "
    "modèle de données. Cette étape a permis de structurer l'architecture du "
    "système et d'organiser le processus de développement selon une approche "
    "méthodique basée sur la méthode Merise et une modélisation relationnelle.",
    first_line=0.6
)
add_para(
    "L'application repose sur une architecture web moderne séparant le frontend "
    "et le backend via une API REST. Le backend a été développé en Python à "
    "l'aide de Django REST Framework, avec une base de données relationnelle "
    "MySQL. Le frontend a été implémenté en React.js (Vite) afin d'offrir une "
    "interface utilisateur dynamique, responsive et inspirée de l'esthétique "
    "Google Classroom.", first_line=0.6
)
add_para(
    "La plateforme intègre un mécanisme d'authentification par jeton (Token "
    "Authentication), une hiérarchie de gestion à quatre niveaux "
    "(Catégorie → Stage → Spécialité → Brigade), un import de listes "
    "d'étudiants au format Excel/CSV, le calcul automatique des moyennes "
    "pondérées, un calendrier d'examens avec compte à rebours, et un système "
    "d'archivage final intégrant un Procès-Verbal (PV).", first_line=0.6
)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# TABLE DES MATIÈRES
# ════════════════════════════════════════════════════════════════════════════
add_title("Table des matières", size=22, color=NAVY, space_after=14)
horizontal_rule()
toc = [
    ("Remerciements", "i"),
    ("Résumé", "ii"),
    ("1  Introduction générale", "1"),
    ("2  Cahier de charge et spécifications des besoins", "2"),
    ("    2.1  Présentation du projet", "2"),
    ("    2.2  Spécification des besoins", "4"),
    ("    2.3  Besoins non fonctionnels", "6"),
    ("    2.4  Méthodologie de gestion de projet", "7"),
    ("    2.5  Backlog produit", "8"),
    ("3  Conception fonctionnelle", "9"),
    ("    3.1  Acteurs du système", "9"),
    ("    3.2  Modèle Conceptuel de Données (MCD)", "10"),
    ("4  Conception technique", "12"),
    ("    4.1  Architecture générale", "12"),
    ("    4.2  Technologies utilisées", "13"),
    ("5  Réalisation", "14"),
    ("    5.1  Authentification", "14"),
    ("    5.2  Module Tableau de Bord", "14"),
    ("    5.3  Module Insertion (saisie des notes)", "15"),
    ("    5.4  Module Notes & Calcul des moyennes", "16"),
    ("    5.5  Module Stagiaires (bulletins & classement)", "17"),
    ("    5.6  Module Archive", "17"),
    ("    5.7  Module Calendrier", "18"),
    ("    5.8  Module Paramètres", "18"),
    ("6  Aperçu de l'Interface Utilisateur", "19"),
    ("Glossaire", "21"),
]
for label, page in toc:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)
    tab_stops = p.paragraph_format.tab_stops
    tab_stops.add_tab_stop(Cm(16.5), WD_ALIGN_PARAGRAPH.RIGHT, 2)  # 2 = leader dot
    r = p.add_run(label); r.font.size = Pt(11)
    p.add_run("\t" + page).font.size = Pt(11)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# CHAPITRE 1 — INTRODUCTION
# ════════════════════════════════════════════════════════════════════════════
add_para("CHAPITRE 1", size=9, color=GREY, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, space_after=2)
add_title("Introduction générale", size=24, color=NAVY, space_after=14)
horizontal_rule()
info_box("Contexte et motivations",
         "Transformation numérique des processus d'évaluation pédagogique dans "
         "les établissements de formation militaires.")

add_para(
    "Dans le cadre de la transformation numérique des processus d'évaluation "
    "pédagogique, ce projet vise à concevoir et développer une plateforme web "
    "dédiée à la saisie, au calcul et à l'archivage des notes des stagiaires "
    "des Forces Armées Royales.", first_line=0.6
)
add_para(
    "L'objectif principal est de proposer un système moderne, sécurisé et "
    "évolutif permettant aux enseignants de saisir les notes par import "
    "Excel/CSV, de calculer les moyennes pondérées par coefficient, et de "
    "consulter automatiquement les bulletins individuels et les classements.",
    first_line=0.6
)
add_para(
    "Le projet s'inscrit dans une logique de digitalisation des évaluations au "
    "sein des institutions militaires (écoles de formation, centres "
    "d'instruction, académies). Son architecture orientée API garantit une "
    "forte scalabilité et permet une intégration future avec d'autres systèmes "
    "d'information institutionnels.", first_line=0.6
)
add_para(
    "La plateforme prend en charge les spécificités du contexte militaire : "
    "trois grandes catégories (Officier, Officier du Rang, EODR) avec leurs "
    "stages, leurs spécialités (1ère année, 2ème année, ISTA pour EODR) et "
    "leurs brigades, ainsi que le suivi des matricules, grades et unités des "
    "stagiaires.", first_line=0.6
)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# CHAPITRE 2 — CAHIER DE CHARGE
# ════════════════════════════════════════════════════════════════════════════
add_para("CHAPITRE 2", size=9, color=GREY, bold=True, space_after=2)
add_title("Cahier de charge et spécifications des besoins", size=22, color=NAVY, space_after=14)
horizontal_rule()
info_box("Périmètre fonctionnel et exigences",
         "Analyse des besoins, identification des acteurs, modélisation, "
         "backlog produit et planification.")

# 2.1
add_title("2.1  Présentation du projet", size=14, color=BLUE, space_after=8)
add_title("2.1.1  Objectif", size=12, color=NAVY, space_after=6)
add_para("L'objectif du projet « Gestion des Examens » est de développer une application web permettant :")
for b in [
    "La gestion d'un catalogue hiérarchique de stages : Catégorie → Stage → Spécialité → Brigade.",
    "L'import de listes d'étudiants au format Excel ou CSV (format militaire : Prénom, Nom, Grade, Matricule, Unité, Note).",
    "La saisie manuelle ou semi-automatique des notes, avec navigation au clavier (Entrée pour passer au suivant).",
    "Le calcul automatique des moyennes pondérées par coefficient sur plusieurs matières.",
    "L'enregistrement des moyennes calculées en vue de leur réutilisation.",
    "L'archivage final des résultats avec intégration d'un Procès-Verbal (PV).",
    "La planification des examens via un calendrier avec compte à rebours et notifications.",
    "La consultation par stagiaire d'un bulletin individuel et d'un classement (par stage, spécialité ou brigade).",
    "L'export Excel à toutes les étapes (fiches, moyennes, bulletins, archives).",
]:
    add_bullet(b)

add_para("Le système est accessible via navigateur web et conçu selon une "
         "architecture Backend API + Frontend SPA, permettant un déploiement "
         "indépendant des deux couches.", space_after=12)

# 2.1.2 Cible
add_title("2.1.2  Cible et caractéristiques", size=12, color=NAVY, space_after=6)
add_table(
    ["Dimension", "Détail"],
    [
        ["Public cible",      "Établissements militaires (écoles de formation, centres d'instruction, académies). Administrateurs et personnel pédagogique."],
        ["Type d'application","Application web responsive, accessible via navigateur"],
        ["Sécurité",          "Authentification par Token DRF, chiffrement HTTPS, gestion des sessions persistantes"],
        ["Infrastructure",    "Backend Django + base MySQL, frontend Vite (build statique)"],
        ["Architecture",      "Backend API REST (Django REST Framework) + Frontend SPA React.js"],
    ],
    col_widths=[3.5, 13.0]
)

# 2.1.3 Description du contenu
add_title("2.1.3  Description du contenu", size=12, color=NAVY, space_after=6)
add_para("La plateforme se compose des modules suivants :")
for b in [
    "Authentification : connexion par identifiant/mot de passe, jeton stocké en localStorage, déconnexion globale.",
    "Tableau de bord : KPI par catégorie, graphiques (barres + donuts), répartition par spécialité, suivi de la durée des stages avec compte à rebours.",
    "Calendrier : programmation d'examens (date début / date fin / heure / type), affichage mensuel, bandeau de notifications pour les examens à 7 jours.",
    "Insertion : sélection hiérarchique (Catégorie → Stage → Spécialité → Brigade), import de fiche Excel/CSV, saisie des notes en mode tableur, signataires et dates.",
    "Notes : visualisation et gestion des fiches enregistrées, calcul des moyennes par sélection de fiches et coefficients, sauvegarde des moyennes.",
    "Stagiaires : recherche par nom, prénom ou matricule, filtres (stage / spécialité / brigade), bulletin individuel et classement par moyenne.",
    "Archive : composition d'archives finales à partir des moyennes sauvegardées, ajout d'un PV importé, export Excel multi-feuilles.",
    "Paramètres : compte (modification username / email / mot de passe), thème clair / sombre, déconnexion.",
]:
    add_bullet(b)

# 2.1.4 Étude de l'existant
add_title("2.1.4  Étude de l'existant", size=12, color=NAVY, space_after=6)
add_table(
    ["Critère", "Excel manuel", "Moodle", "Notre projet"],
    [
        ["Hiérarchie militaire dédiée",          "Non",   "Non",       "Oui"],
        ["Import Excel/CSV automatisé",          "—",     "Partielle", "Oui"],
        ["Calcul des moyennes pondérées",        "Manuel","Oui",       "Oui"],
        ["Archivage avec PV intégré",            "Non",   "Non",       "Oui"],
        ["Bulletin individuel & classement",     "Non",   "Partiel",   "Oui"],
        ["Calendrier des examens + compte à rebours", "Non", "Partiel", "Oui"],
        ["Interface centralisée pour admin",     "Non",   "Oui",       "Oui"],
    ],
    col_widths=[6.0, 3.0, 3.0, 4.5]
)
info_box("Limites identifiées",
         "Les outils existants (tableurs Excel, plateformes LMS génériques) n'offrent "
         "ni la hiérarchie militaire spécifique (catégorie / stage / spécialité / brigade), "
         "ni la combinaison saisie + calcul de moyennes + archivage + bulletin dans une "
         "interface unique.")

page_break()

# 2.2 Spécification des besoins
add_title("2.2  Spécification des besoins", size=14, color=BLUE, space_after=8)
add_title("2.2.1  Besoins fonctionnels par acteur", size=12, color=NAVY, space_after=6)
add_table(
    ["Acteur", "Besoins fonctionnels"],
    [
        ["Administrateur",
         "Gérer le catalogue des stages (création, suppression, ajout de spécialités et de brigades), "
         "gérer son compte, consulter les statistiques globales, planifier les examens, "
         "saisir les fiches de notes, calculer et enregistrer les moyennes, créer des archives, "
         "consulter les bulletins individuels."],
        ["Stagiaire (consulté)",
         "Le stagiaire est l'objet de l'évaluation. Ses informations sont importées depuis "
         "des listes Excel/CSV produites par les services administratifs des écoles. "
         "Il n'interagit pas directement avec l'application dans cette première version."],
        ["Système",
         "Calculer automatiquement les moyennes pondérées, calculer les compte-à-rebours "
         "des stages et des examens, agréger les notes par stagiaire pour produire le bulletin, "
         "calculer les classements par filtre, persister les données en base MySQL."],
    ],
    col_widths=[3.5, 13.0]
)

# 2.2.2 MCC (description textuelle simplifiée)
add_title("2.2.2  Modèle Conceptuel de Communication (MCC)", size=12, color=NAVY, space_after=6)
add_para("Le MCC ci-dessous récapitule les flux principaux entre l'administrateur et le domaine fonctionnel « Gestion des Examens » :")
add_table(
    ["Flux", "Émetteur", "Récepteur", "Description"],
    [
        ["F1",  "Administrateur", "Domaine", "Création / suppression de stages, spécialités, brigades"],
        ["F2",  "Administrateur", "Domaine", "Import d'une fiche Excel/CSV de notes"],
        ["F3",  "Administrateur", "Domaine", "Saisie / modification des notes"],
        ["F4",  "Domaine", "Administrateur", "Confirmation d'enregistrement + retour des données"],
        ["F5",  "Administrateur", "Domaine", "Calcul des moyennes (sélection des fiches + coefficients)"],
        ["F6",  "Domaine", "Administrateur", "Tableau des moyennes calculées"],
        ["F7",  "Administrateur", "Domaine", "Sauvegarde des moyennes calculées"],
        ["F8",  "Administrateur", "Domaine", "Création d'une archive (stage + année + PV + moyennes)"],
        ["F9",  "Administrateur", "Domaine", "Programmation d'un examen sur le calendrier"],
        ["F10", "Domaine", "Administrateur", "Notifications d'examens à venir (≤ 7 jours)"],
    ],
    col_widths=[1.5, 3.5, 3.5, 8.0]
)

page_break()

# 2.3 Besoins non fonctionnels
add_title("2.3  Besoins non fonctionnels", size=14, color=BLUE, space_after=8)
add_table(
    ["Exigence", "Détail"],
    [
        ["Sécurité",       "Authentification par jeton (Django REST Framework Token Authentication), "
                           "endpoints protégés par IsAuthenticated, mots de passe hachés avec PBKDF2, "
                           "CORS configuré strictement (origines de confiance)."],
        ["Performance",    "Requêtes paginées (50 par page), prefetch_related sur les fiches et leurs lignes, "
                           "build Vite optimisé (≈ 743 ms), bundle compressé < 1 Mo."],
        ["Scalabilité",    "Architecture API REST modulaire, séparation totale frontend/backend, "
                           "base MySQL transactionnelle utf8mb4, possibilité de déploiement "
                           "containerisé."],
        ["Maintenabilité", "Code modulaire (un seul App.jsx pour le frontend, organisation par "
                           "ViewSets côté backend), migrations Django séquentielles, "
                           "DEFAULT_AUTO_FIELD = BigAutoField."],
        ["Ergonomie",      "Interface inspirée de Google Classroom, thèmes clair / sombre, "
                           "lectures Excel-style des tableaux, palette catégorielle "
                           "(vert / jaune / blanc), responsive."],
        ["Disponibilité",  "Persistence MySQL, sauvegardes JSON exportables depuis l'interface "
                           "(configurable côté admin), token persistant en localStorage."],
        ["Internationalisation", "Interface entièrement en français, prête pour l'adaptation arabe."],
    ],
    col_widths=[3.5, 13.0]
)

# 2.4 Méthodologie
add_title("2.4  Méthodologie de gestion de projet", size=14, color=BLUE, space_after=8)
add_para(
    "Le projet a été développé selon une approche itérative et incrémentale, "
    "avec livraison de fonctionnalités complètes à chaque itération hebdomadaire. "
    "Chaque module a été conçu, implémenté et validé séparément avant intégration "
    "à l'application principale.")
for b in [
    "Découpage en itérations hebdomadaires couvrant un module fonctionnel.",
    "Priorisation par valeur métier : authentification, dashboard, insertion, calcul, archive.",
    "Validation continue avec l'encadrement (revues de fin d'itération).",
    "Intégration continue : build automatique du frontend à chaque modification.",
]:
    add_bullet(b)

page_break()

# 2.5 Backlog produit
add_title("2.5  Backlog produit", size=14, color=BLUE, space_after=8)
add_table(
    ["ID", "Épique", "Fonctionnalité", "Itération", "Priorité"],
    [
        ["F-01", "Authentification", "Login / Logout par token DRF",                       "S1", "Haute"],
        ["F-02", "Dashboard",        "KPI par catégorie + graphiques (barres + donuts)",    "S2", "Haute"],
        ["F-03", "Catalogue",        "Catégories → Stages → Spécialités → Brigades",        "S2", "Haute"],
        ["F-04", "Insertion",        "Sélection hiérarchique + import Excel/CSV",           "S3", "Haute"],
        ["F-05", "Insertion",        "Saisie manuelle des notes + signataires + dates",     "S3", "Haute"],
        ["F-06", "Notes",            "Liste et expansion des fiches enregistrées",          "S4", "Moyenne"],
        ["F-07", "Notes",            "Calcul des moyennes pondérées par coefficient",       "S4", "Haute"],
        ["F-08", "Notes",            "Sauvegarde des moyennes calculées",                   "S5", "Haute"],
        ["F-09", "Stagiaires",       "Recherche + filtres + bulletin + classement",         "S5", "Moyenne"],
        ["F-10", "Archive",          "Création archive (stage + année + PV + moyennes)",    "S6", "Haute"],
        ["F-11", "Archive",          "Export Excel multi-feuilles (Moyennes + PV)",         "S6", "Moyenne"],
        ["F-12", "Calendrier",       "Programmation d'examens (multi-jours, types)",        "S7", "Moyenne"],
        ["F-13", "Calendrier",       "Compte à rebours + bandeau J-7",                      "S7", "Moyenne"],
        ["F-14", "Stages",           "Compte à rebours dynamique sur les durées de stage",  "S8", "Moyenne"],
        ["F-15", "Paramètres",       "Compte admin (modification + déconnexion + thème)",   "S8", "Moyenne"],
    ],
    col_widths=[1.2, 2.5, 8.0, 1.7, 2.1]
)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# CHAPITRE 3 — CONCEPTION FONCTIONNELLE
# ════════════════════════════════════════════════════════════════════════════
add_para("CHAPITRE 3", size=9, color=GREY, bold=True, space_after=2)
add_title("Conception fonctionnelle", size=22, color=NAVY, space_after=14)
horizontal_rule()
info_box("Modélisation des données et acteurs",
         "Identification des acteurs et présentation du Modèle Conceptuel de "
         "Données (MCD) issu de la méthode Merise.")

add_title("3.1  Acteurs du système", size=14, color=BLUE, space_after=8)
for b in [
    "Administrateur (super-utilisateur Django) : gestion complète de la plateforme, "
    "des stages, spécialités et brigades, saisie des notes, calcul et sauvegarde "
    "des moyennes, archivage des résultats, planification des examens et gestion "
    "de son propre compte.",
    "Stagiaire (entité passive) : représenté en base par son matricule, prénom, nom, "
    "grade et unité. Il est rattaché à une brigade, donc à une spécialité, donc à un "
    "stage, donc à une catégorie. Ses notes sont importées depuis des listes Excel/CSV.",
    "Système : applique automatiquement la correction des moyennes pondérées, "
    "agrège les notes par stagiaire, calcule les classements et le compte à rebours "
    "des examens et des stages, et auto-peuple les tables de référence "
    "(Promotion, Matiere, Brigade) lors de la sauvegarde d'une fiche.",
]:
    add_bullet(b)

# 3.2 MCD
add_title("3.2  Modèle Conceptuel de Données (MCD)", size=14, color=BLUE, space_after=8)
add_para(
    "Le MCD ci-dessous présente les entités principales de la plateforme et "
    "leurs associations. Le schéma couvre l'ensemble des modèles métier : "
    "catalogue de stages, fiches de notes saisies, moyennes calculées, archives, "
    "examens programmés, ainsi que les entités de référence (stagiaires, "
    "matières, brigades).")

add_para("Liste des entités principales :", bold=True, space_after=4)
add_table(
    ["Entité", "Description", "Cardinalités principales"],
    [
        ["StageEntry",      "Stage du catalogue (par catégorie). Contient le compteur d'élèves, la durée en semaines, la date de début et la liste hiérarchique des spécialités/brigades.", "1 stage → N spécialités → N brigades"],
        ["FicheInsertion",  "Fiche de notes saisie pour une session (catégorie + stage + spécialité + brigade + matière + coefficient + dates + signataires).", "1 fiche → N notes"],
        ["FicheNote",       "Note individuelle d'un stagiaire dans une fiche. Lien optionnel vers Stagiaire.",                                  "N notes → 1 fiche / 0..1 stagiaire"],
        ["SavedAverage",    "Moyenne calculée et sauvegardée à partir d'une sélection de fiches et coefficients.",                              "1 moyenne → N fiches référencées"],
        ["ArchiveEntry",    "Archive finale (nom du stage + année + catégorie + brigade + moyennes + PV).",                                     "1 archive → 1 PV importé / N moyennes"],
        ["ScheduledExam",   "Examen programmé sur le calendrier (date début, date fin, heure, type).",                                          "1 examen → 1 stage / 1 brigade"],
        ["Stagiaire",       "Étudiant militaire (matricule unique, nom, prénom, grade, unité, catégorie, promotion).",                           "1 stagiaire → 1 promotion / N notes"],
        ["Promotion",       "Regroupement annuel par catégorie (auto-créé : « Promotion OFFICIER 2025-2026 »).",                                 "1 promotion → N stagiaires / N stages"],
        ["Matiere",         "Matière (auto-créée à partir du sujet de chaque fiche, avec coefficient).",                                         "1 matière → N examens"],
        ["Brigade",         "Brigade (auto-créée à partir du nom saisi).",                                                                       "1 brigade → N stagiaires"],
    ],
    col_widths=[3.0, 9.5, 4.0]
)

add_para("Associations principales (cardinalités) :", bold=True, space_after=4)
for b in [
    "Une catégorie (énumération : OFFICIER, OFFICIER_DU_RANG, EODR) regroupe plusieurs stages.",
    "Un stage appartient à une catégorie et possède 0..N spécialités.",
    "Une spécialité appartient à un stage et possède 0..N brigades.",
    "Une brigade appartient à une spécialité (via le stage) et regroupe 0..N stagiaires.",
    "Un stagiaire appartient à une promotion (1,1) et possède 0..N notes (FicheNote).",
    "Une fiche d'insertion (FicheInsertion) est rattachée à 1 catégorie / stage / spécialité / brigade / matière, "
    "et contient 1..N FicheNote (une par stagiaire de la liste).",
    "Une moyenne sauvegardée (SavedAverage) référence N fiches d'insertion (par leurs IDs) et leurs coefficients.",
    "Une archive (ArchiveEntry) référence N moyennes calculées et associe 1 fichier PV importé.",
    "Un examen programmé (ScheduledExam) référence 1 stage et optionnellement 1 spécialité / brigade.",
]:
    add_bullet(b)

info_box("Note d'auto-peuplement",
         "Lorsqu'une fiche est sauvegardée, les serializers Django créent ou "
         "retrouvent automatiquement les Stagiaires (par matricule), les "
         "Matières (par nom), les Brigades (par nom) et la Promotion par "
         "défaut de la catégorie — afin de garantir l'intégrité référentielle "
         "sans exiger une saisie préalable des entités.")

page_break()


# ════════════════════════════════════════════════════════════════════════════
# CHAPITRE 4 — CONCEPTION TECHNIQUE
# ════════════════════════════════════════════════════════════════════════════
add_para("CHAPITRE 4", size=9, color=GREY, bold=True, space_after=2)
add_title("Conception technique", size=22, color=NAVY, space_after=14)
horizontal_rule()
info_box("Stack technologique et architecture système",
         "Description des choix techniques et des technologies retenues pour "
         "le backend, le frontend et la base de données.")

add_title("4.1  Architecture générale", size=14, color=BLUE, space_after=8)
add_para("Le système repose sur une architecture en trois couches clairement séparées :")
for b in [
    "Frontend : React.js avec Vite, recharts (graphiques), SheetJS / xlsx (import / export Excel).",
    "Backend : Django + Django REST Framework, organisation par ViewSets, sérializers automatiques.",
    "Base de données : MySQL (utf8mb4_unicode_ci), gérée par l'ORM Django avec migrations séquentielles.",
]:
    add_bullet(b)

add_para("Schéma de l'architecture :", bold=True, space_after=4)
add_para(
    "Navigateur (Browser)  ⟶  index.html / main.jsx (Vite)  ⟶  App.jsx  ⟶  api.js "
    "(Authorization: Token <token>)  ⟶  Django (urls.py)  ⟶  api/urls.py  ⟶  ViewSet "
    "⟶  Serializer  ⟶  Model (ORM)  ⟶  MySQL.",
    italic=True, space_after=10, align=WD_ALIGN_PARAGRAPH.LEFT
)

add_title("4.2  Technologies utilisées", size=14, color=BLUE, space_after=8)
add_table(
    ["Couche", "Technologie", "Rôle"],
    [
        ["Backend",  "Python 3 / Django",                     "Framework web, gestion ORM, admin"],
        ["Backend",  "Django REST Framework",                 "API REST, ViewSets, permissions, pagination"],
        ["Backend",  "MySQL + mysqlclient",                   "Base de données relationnelle (utf8mb4)"],
        ["Backend",  "Token Authentication (DRF)",            "Authentification par jeton persistant"],
        ["Backend",  "django-cors-headers",                   "CORS pour l'accès cross-origin du frontend"],
        ["Frontend", "React 18 + JSX",                        "Interface utilisateur (composants)"],
        ["Frontend", "Vite",                                  "Bundler & serveur de développement"],
        ["Frontend", "recharts",                              "Graphiques (BarChart, PieChart, donuts)"],
        ["Frontend", "xlsx (SheetJS)",                        "Import / export Excel binaire & CSV"],
        ["Frontend", "Fetch API (api.js)",                    "Client HTTP avec injection automatique du token"],
        ["Style",    "CSS variables (Google Classroom-inspired)", "Thème clair / sombre, palette catégorielle"],
        ["Outils",   "Git, ESLint, Vite-reporter",            "Versioning et qualité de code"],
    ],
    col_widths=[2.8, 5.5, 8.2]
)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# CHAPITRE 5 — RÉALISATION
# ════════════════════════════════════════════════════════════════════════════
add_para("CHAPITRE 5", size=9, color=GREY, bold=True, space_after=2)
add_title("Réalisation", size=22, color=NAVY, space_after=14)
horizontal_rule()
info_box("Fonctionnalités implémentées et points techniques notables",
         "Présentation des modules livrés et des choix d'implémentation qui "
         "distinguent cette plateforme.")

# 5.1 Auth
add_title("5.1  Authentification", size=14, color=BLUE, space_after=8)
add_para(
    "L'authentification s'appuie sur le mécanisme TokenAuthentication fourni "
    "par Django REST Framework. À la connexion (POST /api/token/), le backend "
    "vérifie les identifiants et renvoie un jeton unique persistant, stocké "
    "côté client dans localStorage. Toutes les requêtes ultérieures incluent "
    "l'en-tête Authorization: Token <token>. La déconnexion supprime "
    "le jeton local et recharge l'application sur l'écran de connexion."
)
add_para("Une page de connexion dédiée, inspirée de Google Classroom (logo en "
         "blanc sur fond bleu, formulaire centré, message d'erreur intégré), "
         "est affichée tant qu'aucun jeton valide n'est trouvé. Elle pointe vers "
         "le compte super-utilisateur Django créé en amont via createsuperuser.")

# 5.2 Dashboard
add_title("5.2  Module Tableau de Bord", size=14, color=BLUE, space_after=8)
add_para("Le tableau de bord agrège l'information clé du système :")
for b in [
    "Cartes KPI par catégorie (Officier, Officier du Rang, EODR) : effectif et nombre de stages.",
    "Graphique en barres : répartition des étudiants par stage et par catégorie (barres juxtaposées).",
    "Donut « Répartition des étudiants » : part de chaque catégorie sur l'effectif global.",
    "Donut « Durée des stages » : volume horaire (en semaines) cumulé par stage.",
    "Panneau « Répartition par spécialité » : nombre d'étudiants uniques par spécialité, calculé à "
    "partir des matricules présents dans les fiches sauvegardées.",
    "Tableau « Stages » : pour chaque stage, saisie du nombre d'élèves, de la durée et de la date "
    "de début, gestion in-line des spécialités et des brigades.",
    "Compte à rebours dynamique : pour chaque stage doté d'une date de début, affichage de l'état "
    "(à venir / en cours / terminé) avec barre de progression et nombre de semaines restantes.",
]:
    add_bullet(b)

# 5.3 Insertion
add_title("5.3  Module Insertion (saisie des notes)", size=14, color=BLUE, space_after=8)
add_para("Le module Insertion suit un workflow guidé en quatre étapes :")
add_table(
    ["Étape", "Action"],
    [
        ["1", "Sélection hiérarchique : Catégorie → Stage → Spécialité → Brigade (combo-box avec saisie libre, "
              "permettant d'ajouter une nouvelle spécialité ou brigade à la volée)."],
        ["2", "Saisie de la matière (libre) et de son coefficient (par défaut : 1)."],
        ["3", "Import d'une liste Excel (.xlsx) ou CSV via SheetJS — détection automatique des colonnes "
              "(Prénom, Nom, Grade, Matricule, Unité, Note) avec gestion de l'encodage et des en-têtes."],
        ["4", "Saisie des notes au clavier (touche Entrée pour passer à l'élève suivant), des dates "
              "(test, remise DF), des signataires (correcteur, chef de module, directeur de formation), "
              "puis enregistrement."],
    ],
    col_widths=[1.5, 14.5]
)
add_para(
    "À la sauvegarde, le serializer Django crée la FicheInsertion, ses FicheNote, "
    "et auto-peuple les tables Stagiaire (par matricule), Matiere (par nom + coefficient), "
    "Brigade (par nom) et Promotion (par défaut de la catégorie). Les stagiaires existants "
    "ne sont pas dupliqués : une recherche par matricule est effectuée avant création."
)

# 5.4 Notes
add_title("5.4  Module Notes & Calcul des moyennes", size=14, color=BLUE, space_after=8)
add_para("Le module Notes regroupe deux sous-onglets :")
for b in [
    "Fiches : tableau Excel-style des fiches enregistrées (catégorie, stage, spécialité, brigade, matière, "
    "nombre d'élèves, date). Chaque ligne est dépliable pour afficher les notes individuelles, "
    "et propose les actions « Voir », « Excel » et « Supprimer ».",
    "Calculer moyennes : sélection de fiches via cases à cocher, ajustement du coefficient par fiche, "
    "calcul de la moyenne pondérée par stagiaire (clé d'agrégation : matricule, sinon prénom_nom). "
    "Les résultats sont affichés en tableau et exportables ; ils peuvent être enregistrés "
    "(SavedAverage) pour réutilisation dans une archive.",
]:
    add_bullet(b)
add_para(
    "Formule de calcul de la moyenne pondérée : pour chaque stagiaire, "
    "moyenne = Σ (note × coeff) / Σ (coeff), en ne prenant en compte que les "
    "notes effectivement présentes (les valeurs manquantes ne sont ni comptabilisées "
    "au numérateur ni au dénominateur). Le résultat est arrondi à deux décimales.",
    italic=True
)

# 5.5 Stagiaires
add_title("5.5  Module Stagiaires (bulletins & classement)", size=14, color=BLUE, space_after=8)
for b in [
    "Recherche en temps réel par nom, prénom ou matricule.",
    "Filtres dépendants : Stage → Spécialité → Brigade ; les options des niveaux inférieurs s'ajustent "
    "automatiquement au filtre du niveau supérieur.",
    "Tri : par nom (alphabétique) ou par moyenne (descendante). En tri par moyenne, les trois premiers "
    "rangs sont distingués par badges colorés (or, argent, bronze).",
    "Bulletin individuel : tableau des matières avec note et coefficient, calcul de la moyenne générale, "
    "export Excel du bulletin individuel.",
    "Tableau Excel-style : index, prénom, nom, matricule, grade, unité, moyenne — accent de catégorie "
    "appliqué sur la colonne d'index (vert / jaune / gris).",
]:
    add_bullet(b)

# 5.6 Archive
add_title("5.6  Module Archive", size=14, color=BLUE, space_after=8)
add_para("Le module Archive matérialise la finalisation d'un stage :")
for b in [
    "Saisie du nom du stage et de l'année académique (ex : 2025-2026).",
    "Sélection d'une moyenne précédemment sauvegardée (SavedAverage).",
    "Import optionnel d'un fichier PV (Excel / CSV) qui sera embarqué dans la même archive.",
    "Création de l'ArchiveEntry en base, avec stockage en JSON des moyennes, des matières "
    "et de leurs coefficients, ainsi que du nom et des lignes du PV.",
    "Liste des archives sous forme de tableau Excel-style, avec dépliage de la table de moyennes "
    "et export Excel multi-feuilles (Moyennes + PV).",
]:
    add_bullet(b)

# 5.7 Calendrier
add_title("5.7  Module Calendrier", size=14, color=BLUE, space_after=8)
for b in [
    "Programmation d'un examen avec : titre, date de début, date de fin (pour les examens finaux pluri-jours), "
    "heure, type (Examen final / Partiel / Devoir / Autre), et contexte hiérarchique (catégorie, stage, "
    "spécialité, brigade, matière, lieu).",
    "Vue mensuelle (grille 7 colonnes) avec mise en évidence du jour courant et des examens (un bandeau "
    "coloré par catégorie traverse plusieurs jours pour les examens pluri-jours).",
    "Tableau « À venir » avec compte à rebours par examen (J-N, ou « Aujourd'hui » à J-0) ; l'affichage "
    "passe en orange pour les examens à 7 jours ou moins.",
    "Bandeau de notification global dans toute l'application lorsqu'au moins un examen est "
    "à 7 jours ou moins, avec lien direct vers le calendrier.",
]:
    add_bullet(b)

# 5.8 Settings
add_title("5.8  Module Paramètres", size=14, color=BLUE, space_after=8)
for b in [
    "Compte : modification du nom d'utilisateur, de l'email, du prénom, du nom et du mot de passe "
    "(le changement de mot de passe exige le mot de passe actuel et passe par les validateurs Django).",
    "Apparence : commutateur thème clair / sombre.",
    "Session : bouton « Se déconnecter » (suppression du jeton et rechargement).",
]:
    add_bullet(b)

page_break()


# ════════════════════════════════════════════════════════════════════════════
# CHAPITRE 6 — APERÇU UI
# ════════════════════════════════════════════════════════════════════════════
add_para("CHAPITRE 6", size=9, color=GREY, bold=True, space_after=2)
add_title("Aperçu de l'Interface Utilisateur", size=22, color=NAVY, space_after=14)
horizontal_rule()
info_box("Démonstration visuelle des fonctionnalités principales",
         "Parcours illustré des principales interfaces : authentification, "
         "tableau de bord, insertion, calcul des moyennes, stagiaires, archive et calendrier.")

screens = [
    ("6.1  Authentification",            "Page de connexion — saisie des identifiants administrateur",                                "screenshots/login.png"),
    ("6.2  Tableau de bord",             "Vue d'ensemble : KPI catégories, graphiques, répartition par spécialité, durée des stages",  "screenshots/dashboard.png"),
    ("6.3  Insertion (1/2)",             "Sélection hiérarchique : Catégorie → Stage → Spécialité → Brigade",                          "screenshots/insertion-1.png"),
    ("6.4  Insertion (2/2)",             "Saisie des notes après import Excel/CSV — tableau type tableur",                              "screenshots/insertion-2.png"),
    ("6.5  Notes — Fiches",              "Liste Excel-style des fiches enregistrées avec dépliage des notes",                          "screenshots/notes-fiches.png"),
    ("6.6  Notes — Calcul de moyennes",  "Sélection des fiches, ajustement des coefficients, table des résultats",                     "screenshots/notes-moyennes.png"),
    ("6.7  Stagiaires",                  "Recherche, filtres et tableau Excel-style avec moyenne et accents catégoriels",              "screenshots/stagiaires.png"),
    ("6.8  Bulletin individuel",         "Bulletin d'un stagiaire avec moyenne générale et export Excel",                              "screenshots/bulletin.png"),
    ("6.9  Archive",                     "Création d'une archive (stage + année + moyennes + PV) et liste des archives",               "screenshots/archive.png"),
    ("6.10 Calendrier",                  "Vue mensuelle des examens programmés avec compte à rebours et notifications",                "screenshots/calendrier.png"),
    ("6.11 Paramètres",                  "Gestion du compte administrateur, thème clair/sombre, déconnexion",                          "screenshots/settings.png"),
]
for title, caption, path in screens:
    add_title(title, size=13, color=BLUE, space_after=6)
    # cadre de placeholder
    table = doc.add_table(rows=3, cols=1)
    for cell in [table.rows[0].cells[0], table.rows[1].cells[0], table.rows[2].cells[0]]:
        set_cell_bg(cell, "F4F8FC")
    p1 = table.rows[0].cells[0].paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p1.add_run("[Capture d'écran à insérer]")
    r1.bold = True; r1.font.color.rgb = NAVY; r1.font.size = Pt(11)
    p2 = table.rows[1].cells[0].paragraphs[0]
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r2 = p2.add_run(caption); r2.italic = True; r2.font.color.rgb = GREY; r2.font.size = Pt(10)
    p3 = table.rows[2].cells[0].paragraphs[0]
    p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r3 = p3.add_run(path); r3.font.name = 'Consolas'; r3.font.size = Pt(9); r3.font.color.rgb = GREY
    doc.add_paragraph()

page_break()


# ════════════════════════════════════════════════════════════════════════════
# GLOSSAIRE
# ════════════════════════════════════════════════════════════════════════════
add_title("Glossaire", size=22, color=NAVY, space_after=14)
horizontal_rule()
info_box("Définitions des termes techniques",
         "Concepts informatiques, méthodologiques et métier utilisés dans ce rapport.")

add_table(
    ["Terme", "Domaine", "Définition"],
    [
        ["API REST",        "Architecture", "Application Programming Interface de style Representational State Transfer. "
                                            "Interface standardisée permettant la communication entre le frontend et le backend "
                                            "via des requêtes HTTP (GET, POST, PATCH, DELETE) et des réponses JSON."],
        ["CRUD",            "Architecture", "Acronyme de Create, Read, Update, Delete. Quatre opérations fondamentales de "
                                            "gestion des données dans une base relationnelle."],
        ["Django",          "Backend",      "Framework web Python orienté « batteries incluses » : ORM, admin, migrations, "
                                            "authentification, sécurité par défaut."],
        ["DRF",             "Backend",      "Django REST Framework. Surcouche de Django dédiée à la construction d'API REST "
                                            "(ViewSets, Serializers, permissions, pagination)."],
        ["Token Auth.",     "Sécurité",     "Authentification par jeton persistant : à la connexion, le serveur émet un token "
                                            "unique stocké côté client, transmis dans l'en-tête Authorization à chaque requête."],
        ["MySQL",           "Backend",      "Système de gestion de bases de données relationnel utilisé par la plateforme "
                                            "(encodage utf8mb4_unicode_ci, contraintes de clé étrangère gérées par Django)."],
        ["ORM",             "Backend",      "Object-Relational Mapping. Couche d'abstraction (l'ORM Django) permettant de "
                                            "manipuler les données comme des objets Python, sans écrire directement de SQL."],
        ["Migrations",      "Backend",      "Fichiers numérotés générés par makemigrations qui décrivent les modifications "
                                            "incrémentales du schéma SQL. Appliqués séquentiellement par migrate."],
        ["React.js",        "Frontend",     "Bibliothèque JavaScript permettant de construire des interfaces utilisateur "
                                            "interactives via un système de composants réutilisables et un rendu optimisé "
                                            "par DOM virtuel."],
        ["Vite",            "Frontend",     "Outil de build moderne pour le développement web : serveur de développement "
                                            "ultra-rapide (HMR) et bundler de production (rollup)."],
        ["SPA",             "Architecture", "Single Page Application. Application web dont tout le rendu s'effectue dans une "
                                            "seule page HTML, les transitions étant gérées côté client sans rechargement complet."],
        ["recharts",        "Frontend",     "Bibliothèque de graphiques React fondée sur D3 : BarChart, PieChart, "
                                            "LineChart, etc. Utilisée pour les visualisations du tableau de bord."],
        ["SheetJS / xlsx",  "Frontend",     "Bibliothèque JavaScript de lecture / écriture des fichiers Excel (.xlsx) et "
                                            "CSV. Utilisée à l'import des listes d'élèves et à l'export des résultats."],
        ["Merise",          "Méthode",      "Méthode française d'analyse et de conception des systèmes d'information, "
                                            "structurée autour de la séparation données/traitements. Produit les modèles "
                                            "MCD (entités-associations) et MLD (relationnel)."],
        ["MCD",             "Conception",   "Modèle Conceptuel de Données. Représentation graphique issue de la méthode "
                                            "Merise des entités du système et de leurs relations, avec cardinalités."],
        ["MCC",             "Conception",   "Modèle Conceptuel de Communication. Décrit les flux d'information entre les "
                                            "acteurs externes et le domaine fonctionnel du système."],
        ["JSON",            "Format",       "JavaScript Object Notation. Format de données léger utilisé pour les requêtes "
                                            "et réponses de l'API REST."],
        ["CSV",             "Format",       "Comma-Separated Values. Format texte simple utilisé pour l'import/export "
                                            "tabulaire."],
        ["Excel (.xlsx)",   "Format",       "Format de tableur Microsoft Excel. Lu/écrit côté frontend par SheetJS."],
        ["CORS",            "Sécurité",     "Cross-Origin Resource Sharing. Mécanisme HTTP permettant à un frontend hébergé "
                                            "sur un domaine distinct du backend d'effectuer des requêtes vers son API. "
                                            "Géré ici par django-cors-headers."],
        ["localStorage",    "Frontend",     "Mécanisme de persistance par paire clé/valeur du navigateur, utilisé pour "
                                            "stocker le jeton d'authentification entre deux sessions."],
    ],
    col_widths=[3.0, 2.5, 11.0]
)


# ════════════════════════════════════════════════════════════════════════════
# SAUVEGARDE → BUREAU
# ════════════════════════════════════════════════════════════════════════════
desktop = os.path.join(os.environ.get('USERPROFILE', os.path.expanduser('~')), 'Desktop')
if not os.path.isdir(desktop):
    desktop = os.path.expanduser('~/Desktop')
output = os.path.join(desktop, 'CDC_Gestion_des_Examens.docx')
doc.save(output)
print(f"Document généré : {output}")
