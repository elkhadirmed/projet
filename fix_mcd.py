#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Corrige le fichier MCD PowerAMC : Données conceptuelles_2.mcd
Corrections appliquées :
  1. appartient : relie stagiaire ↔ promotions (pas brigade)
  2. regroupe   : relie stages(0,n) ↔ brigade(0,n) (pas promotions)
  3. Supprime   : association attacher (redondante)
  4. consolide  : archive passe de (1,n) à (1,1)
  5. Ajoute     : association planifie  stages(1,n) ↔ examen(0,1)
  6. Ajoute     : attribut annee_scolaire dans promotions
  7. Corrige    : anne → annee  (DataItem o84, archive)
  8. Supprime   : attributs stage et brigade dans moyenne (dénormalisés)
"""
import re, shutil, uuid, os

SRC  = r"C:\Users\ELKHADIR\Desktop\Données conceptuelles_2.mcd"
DEST = r"C:\Users\ELKHADIR\Desktop\Données conceptuelles_corrige.mcd"

shutil.copy2(SRC, DEST)
with open(DEST, encoding='utf-8') as f:
    c = f.read()

# ─────────────────────────────────────────────────────────────────────────────
# 1. appartient — Link o10 : brigade(o65) → promotions(o60)
# ─────────────────────────────────────────────────────────────────────────────
c = c.replace(
    '<o:AssociationLink Id="o10">\n<a:ObjectID>979B89D7-FF71-404E-901A-C7EA9BB29E6E</a:ObjectID>',
    '<o:AssociationLink Id="o10">\n<a:ObjectID>979B89D7-FF71-404E-901A-C7EA9BB29E6E</a:ObjectID>'
)
# Change entity ref in link o10
old_o10 = re.search(
    r'(<o:AssociationLink Id="o10">.*?<c:Object2>\s*)<o:Entity Ref="o65"/>',
    c, re.DOTALL)
if old_o10:
    c = c[:old_o10.start(1)] + old_o10.group(1) + '<o:Entity Ref="o60"/>' + c[old_o10.end():]

# Update AssociationLinkSymbol o8 : source entity sym o9(brigade) → o15(promotions)
# and update ListOfPoints to connect promotions to appartient diamond
# promotions sym center-bottom ≈ (-23403, 18585), appartient sym center ≈ (-16947, 8660)
c = c.replace(
    '<o:AssociationLinkSymbol Id="o8">\n<a:CreationDate>1778534471</a:CreationDate>\n<a:ModificationDate>1778570218</a:ModificationDate>\n<a:Rect>((-16945,8204), (-8741,9378))</a:Rect>\n<a:ListOfPoints>((-8741,9378),(-10256,9378),(-10256,8204),(-16945,8204))</a:ListOfPoints>',
    '<o:AssociationLinkSymbol Id="o8">\n<a:CreationDate>1778534471</a:CreationDate>\n<a:ModificationDate>1778570218</a:ModificationDate>\n<a:Rect>((-23403,8660), (-16945,21761))</a:Rect>\n<a:ListOfPoints>((-23403,21761),(-23403,8660),(-16945,8660))</a:ListOfPoints>'
)
c = c.replace(
    '<o:AssociationLinkSymbol Id="o8">\n<a:CreationDate>1778534471</a:CreationDate>',
    '<o:AssociationLinkSymbol Id="o8">\n<a:CreationDate>1778534471</a:CreationDate>'
)
# Simpler: just swap entity symbol ref in o8
c = re.sub(
    r'(<o:AssociationLinkSymbol Id="o8">.*?<c:SourceSymbol>\s*)<o:EntitySymbol Ref="o9"/>',
    lambda m: m.group(1) + '<o:EntitySymbol Ref="o15"/>',
    c, flags=re.DOTALL
)
# Move appartient diamond symbol between stagiaire and promotions
c = re.sub(
    r'(<o:AssociationSymbol Id="o6">.*?<a:Rect>)\(\(-21105,6288\), \(-12788,9031\)\)',
    r'\1((-27500,14000), (-22500,17500))',
    c, flags=re.DOTALL
)

# ─────────────────────────────────────────────────────────────────────────────
# 2. regroupe — link o13 : cardinality 1,1 → 0,n
#              link o16 : entity o60(promotions) → o61(stages), card 1,n → 0,n
# ─────────────────────────────────────────────────────────────────────────────
c = re.sub(
    r'(<o:AssociationLink Id="o13">.*?<a:Cardinality>)1,1(</a:Cardinality>)',
    r'\g<1>0,n\2',
    c, flags=re.DOTALL
)
c = re.sub(
    r'(<o:AssociationLink Id="o16">.*?<a:Cardinality>)1,n(</a:Cardinality>)',
    r'\g<1>0,n\2',
    c, flags=re.DOTALL
)
c = re.sub(
    r'(<o:AssociationLink Id="o16">.*?<c:Object2>\s*)<o:Entity Ref="o60"/>',
    lambda m: m.group(1) + '<o:Entity Ref="o61"/>',
    c, flags=re.DOTALL
)
# Update symbol o14 : source entity sym o15(promotions) → o57(stages)
c = re.sub(
    r'(<o:AssociationLinkSymbol Id="o14">.*?<c:SourceSymbol>\s*)<o:EntitySymbol Ref="o15"/>',
    lambda m: m.group(1) + '<o:EntitySymbol Ref="o57"/>',
    c, flags=re.DOTALL
)
# Move regroupe diamond between stages and brigade
c = re.sub(
    r'(<o:AssociationSymbol Id="o12">.*?<a:Rect>)\(\(-9777,14341\), \(-4456,17860\)\)',
    r'\1((-2500,16000), (2500,19500))',
    c, flags=re.DOTALL
)

# ─────────────────────────────────────────────────────────────────────────────
# 3. Supprimer attacher : Association o77, Links o55/o58, Symbols o53/o56/o54
# ─────────────────────────────────────────────────────────────────────────────
for pattern in [
    r'<o:Association Id="o77">.*?</o:Association>\n',
    r'<o:AssociationLink Id="o55">.*?</o:AssociationLink>\n',
    r'<o:AssociationLink Id="o58">.*?</o:AssociationLink>\n',
    r'<o:AssociationLinkSymbol Id="o53">.*?</o:AssociationLinkSymbol>\n',
    r'<o:AssociationLinkSymbol Id="o56">.*?</o:AssociationLinkSymbol>\n',
    r'<o:AssociationSymbol Id="o54">.*?</o:AssociationSymbol>\n',
]:
    c = re.sub(pattern, '', c, flags=re.DOTALL)

# ─────────────────────────────────────────────────────────────────────────────
# 4. consolide — link o35 : archive cardinality 1,n → 1,1
# ─────────────────────────────────────────────────────────────────────────────
c = re.sub(
    r'(<o:AssociationLink Id="o35">.*?<a:Cardinality>)1,n(</a:Cardinality>)',
    r'\g<1>1,1\2',
    c, flags=re.DOTALL
)

# ─────────────────────────────────────────────────────────────────────────────
# 5. Ajouter planifie : stages(1,n) ↔ examen(0,1)
#    stages sym o57 center ≈ (211, 29153)
#    examen sym o47 center ≈ (-32495, -92)
#    planifie diamond ≈ midpoint (-16142, 14531)
# ─────────────────────────────────────────────────────────────────────────────
PLAN_ASSC_ID   = "oP1"
PLAN_LINK1_ID  = "oP2"   # stages (1,n)
PLAN_LINK2_ID  = "oP3"   # examen (0,1)
PLAN_ASYM_ID   = "oP4"
PLAN_ALSYM1_ID = "oP5"
PLAN_ALSYM2_ID = "oP6"

planifie_assoc = f'''<o:Association Id="{PLAN_ASSC_ID}">
<a:ObjectID>{str(uuid.uuid4()).upper()}</a:ObjectID>
<a:Name>planifie</a:Name>
<a:Code>PLANIFIE</a:Code>
<a:CreationDate>1778580000</a:CreationDate>
<a:Creator>ELKHADIR</a:Creator>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Modifier>ELKHADIR</a:Modifier>
</o:Association>
'''
planifie_link1 = f'''<o:AssociationLink Id="{PLAN_LINK1_ID}">
<a:ObjectID>{str(uuid.uuid4()).upper()}</a:ObjectID>
<a:CreationDate>1778580000</a:CreationDate>
<a:Creator>ELKHADIR</a:Creator>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Modifier>ELKHADIR</a:Modifier>
<a:Cardinality>1,n</a:Cardinality>
<c:Object1>
<o:Association Ref="{PLAN_ASSC_ID}"/>
</c:Object1>
<c:Object2>
<o:Entity Ref="o61"/>
</c:Object2>
</o:AssociationLink>
'''
planifie_link2 = f'''<o:AssociationLink Id="{PLAN_LINK2_ID}">
<a:ObjectID>{str(uuid.uuid4()).upper()}</a:ObjectID>
<a:CreationDate>1778580000</a:CreationDate>
<a:Creator>ELKHADIR</a:Creator>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Modifier>ELKHADIR</a:Modifier>
<a:Cardinality>0,1</a:Cardinality>
<c:Object1>
<o:Association Ref="{PLAN_ASSC_ID}"/>
</c:Object1>
<c:Object2>
<o:Entity Ref="o67"/>
</c:Object2>
</o:AssociationLink>
'''

# Diamond symbol for planifie (between stages and examen)
planifie_asym = f'''<o:AssociationSymbol Id="{PLAN_ASYM_ID}">
<a:CreationDate>1778580000</a:CreationDate>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Rect>((-19000,12500), (-13500,16000))</a:Rect>
<a:LineColor>16744576</a:LineColor>
<a:ShadowColor>12632256</a:ShadowColor>
<a:FontList>SYMB 0 Arial,9,B</a:FontList>
<c:Object>
<o:Association Ref="{PLAN_ASSC_ID}"/>
</c:Object>
</o:AssociationSymbol>
'''
planifie_alsym1 = f'''<o:AssociationLinkSymbol Id="{PLAN_ALSYM1_ID}">
<a:CreationDate>1778580000</a:CreationDate>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Rect>((-16250,14250), (211,29153))</a:Rect>
<a:ListOfPoints>((211,29153),(-16250,14250))</a:ListOfPoints>
<a:CornerStyle>1</a:CornerStyle>
<a:ArrowStyle>0</a:ArrowStyle>
<a:LineColor>16744576</a:LineColor>
<a:ShadowColor>12632256</a:ShadowColor>
<a:FontList>ROLE 0 Arial,8,N
CARD 0 Arial,8,N</a:FontList>
<c:SourceSymbol>
<o:EntitySymbol Ref="o57"/>
</c:SourceSymbol>
<c:DestinationSymbol>
<o:AssociationSymbol Ref="{PLAN_ASYM_ID}"/>
</c:DestinationSymbol>
<c:Object>
<o:AssociationLink Ref="{PLAN_LINK1_ID}"/>
</c:Object>
</o:AssociationLinkSymbol>
'''
planifie_alsym2 = f'''<o:AssociationLinkSymbol Id="{PLAN_ALSYM2_ID}">
<a:CreationDate>1778580000</a:CreationDate>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Rect>((-32495,-92), (-16250,14250))</a:Rect>
<a:ListOfPoints>((-32495,-92),(-16250,14250))</a:ListOfPoints>
<a:CornerStyle>1</a:CornerStyle>
<a:ArrowStyle>0</a:ArrowStyle>
<a:LineColor>16744576</a:LineColor>
<a:ShadowColor>12632256</a:ShadowColor>
<a:FontList>ROLE 0 Arial,8,N
CARD 0 Arial,8,N</a:FontList>
<c:SourceSymbol>
<o:EntitySymbol Ref="o47"/>
</c:SourceSymbol>
<c:DestinationSymbol>
<o:AssociationSymbol Ref="{PLAN_ASYM_ID}"/>
</c:DestinationSymbol>
<c:Object>
<o:AssociationLink Ref="{PLAN_LINK2_ID}"/>
</c:Object>
</o:AssociationLinkSymbol>
'''

# Insert association before </c:Associations>
c = c.replace('</c:Associations>\n<c:AssociationsLinks>',
              planifie_assoc + '</c:Associations>\n<c:AssociationsLinks>')
# Insert links before </c:AssociationsLinks>
c = c.replace('</c:AssociationsLinks>',
              planifie_link1 + planifie_link2 + '</c:AssociationsLinks>')
# Insert symbols before </o:ConceptualDiagram>
c = c.replace('</o:ConceptualDiagram>',
              planifie_asym + planifie_alsym1 + planifie_alsym2 + '</o:ConceptualDiagram>')

# ─────────────────────────────────────────────────────────────────────────────
# 6. Ajouter annee_scolaire dans promotions (entity o60)
#    Nouveau DataItem oAS1, EntityAttribute oAS2
# ─────────────────────────────────────────────────────────────────────────────
new_di_annee = f'''<o:DataItem Id="oAS1">
<a:ObjectID>{str(uuid.uuid4()).upper()}</a:ObjectID>
<a:Name>annee_scolaire</a:Name>
<a:Code>ANNEE_SCOLAIRE</a:Code>
<a:CreationDate>1778580000</a:CreationDate>
<a:Creator>ELKHADIR</a:Creator>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Modifier>ELKHADIR</a:Modifier>
<a:DataType>VA9</a:DataType>
<a:Length>9</a:Length>
</o:DataItem>
'''
new_attr_annee = f'''<o:EntityAttribute Id="oAS2">
<a:ObjectID>{str(uuid.uuid4()).upper()}</a:ObjectID>
<a:CreationDate>1778580000</a:CreationDate>
<a:Creator>ELKHADIR</a:Creator>
<a:ModificationDate>1778580000</a:ModificationDate>
<a:Modifier>ELKHADIR</a:Modifier>
<c:DataItem>
<o:DataItem Ref="oAS1"/>
</c:DataItem>
</o:EntityAttribute>
'''
# Insert DataItem after the last existing DataItem in DataItems section
c = c.replace('</c:DataItems>', new_di_annee + '</c:DataItems>')
# Insert EntityAttribute into promotions (o60) before </c:Attributes>
# Find promotions entity and add attribute
promo_end = c.find('</c:Attributes>\n</o:Entity>', c.find('<o:Entity Id="o60">'))
if promo_end != -1:
    c = c[:promo_end] + new_attr_annee + c[promo_end:]

# ─────────────────────────────────────────────────────────────────────────────
# 7. Corriger anne → annee dans DataItem o84 (archive)
# ─────────────────────────────────────────────────────────────────────────────
c = re.sub(
    r'(<o:DataItem Id="o84">.*?<a:Name>)anne(</a:Name>)',
    r'\g<1>annee\2',
    c, flags=re.DOTALL
)
c = re.sub(
    r'(<o:DataItem Id="o84">.*?<a:Code>)ANNE(</a:Code>)',
    r'\g<1>ANNEE\2',
    c, flags=re.DOTALL
)

# ─────────────────────────────────────────────────────────────────────────────
# 8. Supprimer stage(o128/o127) et brigade(o130/o129) de moyenne(o63)
# ─────────────────────────────────────────────────────────────────────────────
# Remove EntityAttributes o127 and o129 from moyenne entity
for attr_id in ['o127', 'o129']:
    c = re.sub(
        r'<o:EntityAttribute Id="' + attr_id + r'">.*?</o:EntityAttribute>\n',
        '', c, flags=re.DOTALL
    )
# Remove DataItems o128 and o130 (stage, brigade dénormalisés)
for di_id in ['o128', 'o130']:
    c = re.sub(
        r'<o:DataItem Id="' + di_id + r'">.*?</o:DataItem>\n',
        '', c, flags=re.DOTALL
    )

# ─────────────────────────────────────────────────────────────────────────────
# Save
# ─────────────────────────────────────────────────────────────────────────────
with open(DEST, 'w', encoding='utf-8') as f:
    f.write(c)

print(f"Fichier corrige sauvegarde : {DEST}")
print()
print("Corrections appliquees :")
print("  [1] appartient  : stagiaire(1,1) <-> promotions(1,n)  [etait brigade]")
print("  [2] regroupe    : stages(0,n) <-> brigade(0,n)        [etait promotions(1,n)]")
print("  [3] attacher    : SUPPRIME                             [redondant]")
print("  [4] consolide   : archive passe a (1,1)               [etait (1,n)]")
print("  [5] planifie    : AJOUTE stages(1,n) <-> examen(0,1)")
print("  [6] annee_scolaire AJOUTE dans promotions")
print("  [7] anne -> annee corrige dans archive")
print("  [8] stage, brigade SUPPRIMES de moyenne (denormalises)")
