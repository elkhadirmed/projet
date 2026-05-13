#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MCD Merise minimaliste — noms réels des tables/colonnes.
Génère MCD_Examens.png sur le Bureau.
"""
import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

# ── Palette minimaliste ──────────────────────────────────────────────────────
ACCENT   = "#2C3E6B"   # bleu marine
ACC_SOFT = "#3D5A9A"   # bleu moyen (header)
ACC_LITE = "#EEF2FA"   # bleu très clair (diamond)
WHITE    = "#FFFFFF"
GRAY1    = "#F7F8FA"   # fond global
GRAY2    = "#D0D7E3"   # bordure
PK_CLR   = "#1A336B"
TEXT     = "#1C2130"
SUB      = "#5A6580"   # couleur attributs

LH = 0.285   # line height
HH = 0.44    # header height
PV = 0.10    # padding vertical

FIG_W, FIG_H = 30, 22
fig, ax = plt.subplots(figsize=(FIG_W, FIG_H), dpi=150)
ax.set_xlim(0, FIG_W); ax.set_ylim(0, FIG_H)
ax.set_aspect("equal"); ax.axis("off")
fig.patch.set_facecolor(WHITE)

# titre
ax.text(FIG_W/2, FIG_H-0.38,
    "MODÈLE CONCEPTUEL DE DONNÉES",
    ha="center", va="center", fontsize=15, fontweight="bold", color=ACCENT)
ax.text(FIG_W/2, FIG_H-0.78,
    "Gestion des Examens  ·  Merise",
    ha="center", va="center", fontsize=9.5, color=SUB)

# ligne de titre
ax.plot([1.0, FIG_W-1.0], [FIG_H-1.02, FIG_H-1.02],
    color=GRAY2, linewidth=0.8)


# ── Helper entité ─────────────────────────────────────────────────────────────
def entity(name, x, y, w, pk, attrs):
    """(x,y) = coin haut-gauche. Retourne (x1,y1,x2,y2)."""
    rows = len(pk) + len(attrs)
    body_h = rows * LH + PV * 2
    total_h = HH + body_h

    # ombre légère
    ax.add_patch(patches.FancyBboxPatch(
        (x+0.07, y-total_h-0.07), w, total_h,
        boxstyle="round,pad=0", facecolor="#DADFE8",
        edgecolor="none", zorder=1))

    # header
    ax.add_patch(patches.FancyBboxPatch(
        (x, y-HH), w, HH,
        boxstyle="round,pad=0",
        facecolor=ACC_SOFT, edgecolor=ACCENT, linewidth=1.1, zorder=2))
    ax.text(x+w/2, y-HH/2, name,
        ha="center", va="center", fontsize=9, fontweight="bold",
        color=WHITE, zorder=3, family="monospace")

    # body
    ax.add_patch(patches.FancyBboxPatch(
        (x, y-total_h), w, body_h,
        boxstyle="round,pad=0",
        facecolor=WHITE, edgecolor=ACCENT, linewidth=1.1, zorder=2))

    yy = y - HH - PV - LH*0.5

    for col in pk:
        ax.text(x+0.18, yy+0.02, col,
            ha="left", va="center",
            fontsize=7.8, fontweight="bold", color=PK_CLR, zorder=3,
            family="monospace")
        ul = len(col)*0.098 + 0.02
        ax.plot([x+0.18, x+0.18+ul], [yy-0.055, yy-0.055],
            color=PK_CLR, linewidth=0.85, zorder=3)
        yy -= LH

    if pk and attrs:
        ax.plot([x+0.1, x+w-0.1], [yy+LH*0.7, yy+LH*0.7],
            color=GRAY2, linewidth=0.5, linestyle="--", zorder=3)

    for col in attrs:
        ax.text(x+0.18, yy+0.02, col,
            ha="left", va="center",
            fontsize=7.5, color=SUB, zorder=3, family="monospace")
        yy -= LH

    return (x, y-total_h, x+w, y)


def ep(box, side):
    x1,y1,x2,y2 = box; cx,cy = (x1+x2)/2,(y1+y2)/2
    return {"top":(cx,y2),"bottom":(cx,y1),"left":(x1,cy),"right":(x2,cy),
            "top-l":(x1+0.25,y2),"top-r":(x2-0.25,y2),
            "bot-l":(x1+0.25,y1),"bot-r":(x2-0.25,y1)}[side]


# ── Helper association ────────────────────────────────────────────────────────
def assoc(name, p1, c1, p2, c2, mid=None, w1=None, w2=None):
    if mid is None:
        mid = ((p1[0]+p2[0])/2, (p1[1]+p2[1])/2)
    mx, my = mid

    dw = max(0.80, len(name)*0.075+0.28)
    dh = 0.34

    def path(a, pts, b):
        seg = [a]+(pts or [])+[b]
        ax.plot([p[0] for p in seg],[p[1] for p in seg],
            color=GRAY2, linewidth=1.0, zorder=1, solid_capstyle="round")

    path(p1, w1, (mx, my))
    path(p2, w2, (mx, my))

    ax.add_patch(patches.Polygon([
        (mx-dw,my),(mx,my+dh),(mx+dw,my),(mx,my-dh)],
        facecolor=ACC_LITE, edgecolor=ACCENT, linewidth=1.0, zorder=4))
    ax.text(mx, my, name,
        ha="center", va="center",
        fontsize=7.5, fontweight="bold", color=ACCENT, zorder=5)

    def cpos(start, pts, frac=0.30):
        chain = [start]+(pts or [])+[(mx,my)]
        a,b = chain[0],chain[1]
        return (a[0]+(b[0]-a[0])*frac, a[1]+(b[1]-a[1])*frac)

    cb = dict(boxstyle="round,pad=0.12", facecolor=WHITE,
              edgecolor=GRAY2, linewidth=0.6)
    for p,w,c in [(p1,w1,c1),(p2,w2,c2)]:
        cp = cpos(p, w)
        ax.text(cp[0], cp[1], c,
            ha="center", va="center", fontsize=7.2, color=TEXT,
            bbox=cb, zorder=6)


# ════════════════════════════════════════════════════════════════════════════
# ENTITÉS
# Colonnes : noms RÉELS de la base (db_column / nom SQL)
# Timestamps omis (cree_le, modifie_le, enregistre_le) — non conceptuels
# ════════════════════════════════════════════════════════════════════════════

EW = 4.2

#                         name           x     y     w
# ── Ligne 1 (y=20) ──────────────────────────────────
e_promo = entity("promotions",   0.5, 20.0, EW,
    pk=["id_promotion"],
    attrs=["nom_promotion", "categorie", "annee_scolaire"])

e_stage = entity("stages",       6.2, 20.0, EW,
    pk=["id"],
    attrs=["nom_stage", "categorie", "nombre_stagiaires",
           "duree_semaines", "date_debut"])

e_fiche = entity("fiches",      12.8, 20.0, EW+0.6,
    pk=["id"],
    attrs=["categorie", "nom_stage", "specialite",
           "coeff", "date_test", "date_remise",
           "correcteur", "chef_module"])

e_moy = entity("moyennes",      20.2, 20.0, EW+0.4,
    pk=["id"],
    attrs=["libelle", "categorie", "stage", "brigade"])

# ── Ligne 2 (y=12.5) ────────────────────────────────
e_stag = entity("stagiaires",    0.5, 12.5, EW,
    pk=["id_stagiaire"],
    attrs=["matricule", "nom", "prenom",
           "grade", "unite", "categorie"])

e_brig = entity("brigades",      6.2, 12.5, EW,
    pk=["id_brigade"],
    attrs=["nom_brigade"])

e_note = entity("notes",        12.8, 12.5, EW+0.6,
    pk=["id"],
    attrs=["prenom", "nom", "grade", "note"])

e_arc = entity("archives",      20.2, 12.5, EW+0.4,
    pk=["id"],
    attrs=["nom_stage", "annee", "libelle_categorie",
           "fichier_pv"])

# ── Ligne 3 (y=5.5) ─────────────────────────────────
e_mat = entity("matieres",       0.5,  5.5, EW,
    pk=["id_matiere"],
    attrs=["nom_matiere", "coeff", "volume_horaire"])

e_exam = entity("examens",      11.0,  5.5, EW+0.6,
    pk=["id"],
    attrs=["titre", "date_examen", "type_examen",
           "categorie", "lieu"])


# ════════════════════════════════════════════════════════════════════════════
# ASSOCIATIONS
# ════════════════════════════════════════════════════════════════════════════

# 1. appartient : promotions(1,N) — stagiaires(1,1)
assoc("appartient",
    ep(e_promo,"bottom"), "(1,N)",
    ep(e_stag, "top"),    "(1,1)")

# 2. regroupe : stages(0,N) — brigades(0,N)
assoc("regroupe",
    ep(e_stage,"bottom"), "(0,N)",
    ep(e_brig, "top"),    "(0,N)")

# 3. contient : fiches(1,N) — notes(1,1)
assoc("contient",
    ep(e_fiche,"bottom"), "(1,N)",
    ep(e_note, "top"),    "(1,1)")

# 4. consolide : moyennes(1,N) — archives(1,1)
assoc("consolide",
    ep(e_moy,"bottom"), "(1,N)",
    ep(e_arc,"top"),    "(1,1)")

# 5. concerne : stagiaires(0,N) — notes(0,1)  [ligne horizontale sous ligne 2]
cm = (9.8, 9.8)
assoc("concerne",
    ep(e_stag,"right"), "(0,N)",
    ep(e_note,"left"),  "(0,1)",
    mid=cm,
    w1=[(ep(e_stag,"right")[0], cm[1])],
    w2=[(ep(e_note,"left")[0],  cm[1])])

# 6. affecte : fiches(0,N) — brigades(0,N)  [diagonal]
am = (10.8, 15.5)
assoc("affecte",
    ep(e_fiche,"left"), "(0,N)",
    ep(e_brig, "right"), "(0,N)",
    mid=am)

# 7. porte sur : matieres(0,N) — notes(0,1)  [bent bas]
pm = (8.5, 4.2)
assoc("porte sur",
    ep(e_mat,  "right"),  "(0,N)",
    ep(e_note, "bot-l"),  "(0,1)",
    mid=pm,
    w2=[(ep(e_note,"bot-l")[0], pm[1])])

# 8. agrège : fiches(1,N) — moyennes(1,N)  [horizontal ligne 1]
hm = ((ep(e_fiche,"right")[0]+ep(e_moy,"left")[0])/2, 18.4)
assoc("agrège",
    ep(e_fiche,"right"), "(1,N)",
    ep(e_moy,  "left"),  "(1,N)",
    mid=hm)

# 9. planifie : stages(1,N) — examens(0,1)  [bent vers bas]
plm = (10.2, 8.6)
assoc("planifie",
    ep(e_stage,"bottom"), "(1,N)",
    ep(e_exam, "top"),    "(0,1)",
    mid=plm,
    w1=[(ep(e_stage,"bottom")[0], plm[1])],
    w2=[(ep(e_exam, "top")[0],    plm[1])])


# ── Pied de page ─────────────────────────────────────────────────────────────
ax.plot([1.0, FIG_W-1.0], [0.80, 0.80], color=GRAY2, linewidth=0.6)
ax.text(FIG_W/2, 0.46,
    "Forces Armées Royales  ·  Projet de fin d'études 2025-2026",
    ha="center", va="center", fontsize=8, color=SUB)


# ── Export ───────────────────────────────────────────────────────────────────
desktop = os.path.join(
    os.environ.get("USERPROFILE", os.path.expanduser("~")), "Desktop")
output = os.path.join(desktop, "MCD_Examens.png")
plt.savefig(output, dpi=160, bbox_inches="tight", facecolor=WHITE)
plt.close()
print(f"MCD saved: {output}")
