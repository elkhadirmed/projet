#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MLD Merise — Plateforme « Gestion des Examens »
Dérivé du MCD selon les règles Merise :
  • Association (1,1)/(1,N)  → FK côté (1,1)
  • Association (N,N)        → table de jonction
Génère MLD_Gestion_des_Examens.png sur le Bureau.
"""
import os
import math
import matplotlib.pyplot as plt
import matplotlib.patches as patches

# ── Palette ─────────────────────────────────────────────────────────────────
H_MAIN   = "#1F4380"    # header tables principales
H_JUNCT  = "#1A6B3C"    # header tables de jonction
H_TEXT   = "#FFFFFF"
BODY     = "#FFFFFF"
PK_CLR   = "#0D3B6E"
FK_CLR   = "#B03A2E"
TEXT     = "#1A1A2E"
BORDER   = "#2C3E50"
SOFT_BG  = "#F4F6F8"
ARROW    = "#7F8C8D"

FIG_W, FIG_H = 38, 27
fig, ax = plt.subplots(figsize=(FIG_W, FIG_H), dpi=130)
ax.set_xlim(0, FIG_W)
ax.set_ylim(0, FIG_H)
ax.set_aspect("equal")
ax.axis("off")
fig.patch.set_facecolor(SOFT_BG)

# ── Titre ────────────────────────────────────────────────────────────────────
ax.text(FIG_W/2, FIG_H-0.42,
    "MODÈLE LOGIQUE DE DONNÉES",
    ha="center", va="center", fontsize=17, fontweight="bold", color=H_MAIN)
ax.text(FIG_W/2, FIG_H-0.88,
    "Plateforme « Gestion des Examens » — Méthode MERISE",
    ha="center", va="center", fontsize=10.5, style="italic", color=TEXT)

# ── Constantes layout ────────────────────────────────────────────────────────
LH  = 0.295   # hauteur d'une ligne
HH  = 0.46    # hauteur header
PV  = 0.10    # padding vertical


def table(name, x, y, w, pk_cols, fk_cols, other_cols, junct=False):
    """
    Dessine une table MLD.
    pk_cols   : list[str]           — identifiants primaires
    fk_cols   : list[(str, str)]    — (nom_colonne, ref_table)
    other_cols: list[str]           — attributs simples
    Retourne (x1, y1, x2, y2).
    """
    hcol = H_JUNCT if junct else H_MAIN
    n = len(pk_cols) + len(fk_cols) + len(other_cols)
    body_h = n * LH + PV * 2
    total_h = HH + body_h

    ax.add_patch(patches.Rectangle(
        (x, y-HH), w, HH,
        facecolor=hcol, edgecolor=BORDER, linewidth=1.2, zorder=2))
    ax.text(x+w/2, y-HH/2, name,
        ha="center", va="center", fontsize=9.5, fontweight="bold",
        color=H_TEXT, zorder=3)

    ax.add_patch(patches.Rectangle(
        (x, y-total_h), w, body_h,
        facecolor=BODY, edgecolor=BORDER, linewidth=1.2, zorder=2))

    yy = y - HH - PV - LH * 0.5

    for col in pk_cols:
        ax.text(x+0.13, yy+0.02, col,
            ha="left", va="center",
            fontsize=8, fontweight="bold", color=PK_CLR, zorder=3)
        ul = len(col) * 0.107
        ax.plot([x+0.13, x+0.13+ul], [yy-0.06, yy-0.06],
            color=PK_CLR, linewidth=0.9, zorder=3)
        yy -= LH

    for col, _ref in fk_cols:
        ax.text(x+0.13, yy+0.02, f"# {col}",
            ha="left", va="center",
            fontsize=8, color=FK_CLR, style="italic", zorder=3)
        yy -= LH

    for col in other_cols:
        ax.text(x+0.13, yy+0.02, col,
            ha="left", va="center",
            fontsize=8, color=TEXT, zorder=3)
        yy -= LH

    return (x, y-total_h, x+w, y)


def ep(box, side):
    x1, y1, x2, y2 = box
    cx, cy = (x1+x2)/2, (y1+y2)/2
    pts = {
        "top":    (cx, y2),   "bottom": (cx, y1),
        "left":   (x1, cy),   "right":  (x2, cy),
        "top-l":  (x1+0.25, y2), "top-r":  (x2-0.25, y2),
        "bot-l":  (x1+0.25, y1), "bot-r":  (x2-0.25, y1),
    }
    return pts[side]


def link(p1, p2, waypts=None, label=""):
    """Trace une ligne FK avec flèche vers la table référencée."""
    pts = [p1] + (waypts or []) + [p2]
    for i in range(len(pts)-1):
        a, b = pts[i], pts[i+1]
        if i == len(pts)-2:
            ax.annotate("", xy=b, xytext=a,
                arrowprops=dict(arrowstyle="-|>",
                    color=ARROW, lw=1.05,
                    mutation_scale=10,
                    connectionstyle="arc3,rad=0.0"),
                zorder=1)
        else:
            ax.plot([a[0], b[0]], [a[1], b[1]],
                color=ARROW, linewidth=1.05, zorder=1)
    if label:
        mx = sum(p[0] for p in pts) / len(pts)
        my = sum(p[1] for p in pts) / len(pts)
        ax.text(mx, my+0.14, label, ha="center", va="bottom",
            fontsize=7.2, color=FK_CLR,
            bbox=dict(facecolor="white", edgecolor="none",
                      alpha=0.85, pad=0.1), zorder=5)


# ══════════════════════════════════════════════════════════════════════════════
# LAYOUT — 5 colonnes × 3 lignes
#
#  Col :   C1=0.5   C2=7.5   C3=14.5   C4=21.5   C5=28.5
#  Row 1 : y=24
#  Row 2 : y=16.5
#  Row 3 : y=9
# ══════════════════════════════════════════════════════════════════════════════

TW = 5.4   # table width

C1, C2, C3, C4, C5 = 0.5, 7.5, 14.5, 21.5, 28.5
R1, R2, R3 = 24.5, 17.0, 9.5

# ── Row 1 ────────────────────────────────────────────────────────────────────
b_promo = table("promotions", C1, R1, TW,
    pk_cols=["id_promotion"],
    fk_cols=[],
    other_cols=["nom_promotion", "categorie", "annee_scolaire"])

b_stages = table("stages", C2, R1, TW,
    pk_cols=["id"],
    fk_cols=[],
    other_cols=["categorie", "nom_stage", "nombre_stagiaires",
                "duree_semaines", "start_date", "specialites"])

b_fiches = table("fiches", C3, R1, TW,
    pk_cols=["id"],
    fk_cols=[],
    other_cols=["categorie", "nom_stage", "specialite",
                "coeff", "date_test", "date_remise",
                "correcteur", "chef_module", "dir_formation"])

b_moy = table("moyennes", C4, R1, TW,
    pk_cols=["id"],
    fk_cols=[],
    other_cols=["libelle", "categorie", "stage",
                "brigade", "matieres", "resultats"])

b_arc = table("archives", C5, R1, TW,
    pk_cols=["id"],
    fk_cols=[("id_moyenne", "moyennes")],
    other_cols=["nom_stage", "annee", "libelle_categorie",
                "fichier_pv", "lignes_pv"])

# ── Row 2 ────────────────────────────────────────────────────────────────────
b_stag = table("stagiaires", C1, R2, TW,
    pk_cols=["id_stagiaire"],
    fk_cols=[("id_promotion", "promotions")],
    other_cols=["matricule", "nom", "prenom",
                "grade", "unite", "categorie"])

b_brig = table("brigades", C2, R2, TW,
    pk_cols=["id_brigade"],
    fk_cols=[],
    other_cols=["nom_brigade"])

b_mat = table("matieres", C3, R2, TW,
    pk_cols=["id_matiere"],
    fk_cols=[],
    other_cols=["nom_matiere", "coeff", "volume_horaire"])

b_exam = table("examens", C4, R2, TW,
    pk_cols=["id"],
    fk_cols=[("id_stage", "stages")],
    other_cols=["titre", "date_examen", "date_fin",
                "heure_examen", "type_examen",
                "categorie", "lieu", "description"])

# ── Row 3 — tables de jonction + notes ───────────────────────────────────────
b_sb = table("stage_brigades", C1, R3, TW+0.4,
    pk_cols=["id_stage", "id_brigade"],
    fk_cols=[],
    other_cols=[],
    junct=True)

b_fb = table("fiche_brigades", C2, R3, TW+0.4,
    pk_cols=["id_fiche", "id_brigade"],
    fk_cols=[],
    other_cols=[],
    junct=True)

b_notes = table("notes", C3, R3, TW,
    pk_cols=["id"],
    fk_cols=[
        ("fiche_id",     "fiches"),
        ("stagiaire_id", "stagiaires"),
        ("id_matiere",   "matieres"),
    ],
    other_cols=["prenom", "nom", "grade", "note"])

b_fm = table("fiche_moyennes", C4, R3, TW+0.4,
    pk_cols=["id_fiche", "id_moyenne"],
    fk_cols=[],
    other_cols=[],
    junct=True)


# ══════════════════════════════════════════════════════════════════════════════
# LIENS FK (flèches vers la table référencée)
# ══════════════════════════════════════════════════════════════════════════════

# stagiaires.id_promotion → promotions
link(ep(b_stag, "top"), ep(b_promo, "bottom"), label="id_promotion")

# archives.id_moyenne → moyennes
link(ep(b_arc, "left"), ep(b_moy, "right"), label="id_moyenne")

# examens.id_stage → stages
link(ep(b_exam, "top"),
    ep(b_stages, "bot-r"),
    waypts=[(ep(b_exam,"top")[0], ep(b_stages,"bot-r")[1]+0.3)],
    label="id_stage")

# stage_brigades.id_stage → stages  (col2 row1 → col1 row3)
link(ep(b_sb, "top"),
    ep(b_stages, "bottom"),
    waypts=[(ep(b_sb,"top")[0], ep(b_stages,"bottom")[1]-0.4),
            (ep(b_stages,"bottom")[0], ep(b_stages,"bottom")[1]-0.4)],
    label="id_stage")

# stage_brigades.id_brigade → brigades
link(ep(b_sb, "right"),
    ep(b_brig, "bottom"),
    waypts=[(ep(b_brig,"bottom")[0], ep(b_sb,"right")[1])],
    label="id_brigade")

# fiche_brigades.id_fiche → fiches
link(ep(b_fb, "top"),
    ep(b_fiches, "bottom"),
    waypts=[(ep(b_fb,"top")[0], ep(b_fiches,"bottom")[1]-0.4),
            (ep(b_fiches,"bottom")[0], ep(b_fiches,"bottom")[1]-0.4)],
    label="id_fiche")

# fiche_brigades.id_brigade → brigades
link(ep(b_fb, "top-l"),
    ep(b_brig, "bot-r"),
    label="id_brigade")

# notes.fiche_id → fiches
link(ep(b_notes, "top"),
    ep(b_fiches, "bottom"),
    label="fiche_id")

# notes.stagiaire_id → stagiaires  (bent via left)
link(ep(b_notes, "left"),
    ep(b_stag, "bot-r"),
    waypts=[(ep(b_notes,"left")[0]-0.6, ep(b_notes,"left")[1]),
            (ep(b_notes,"left")[0]-0.6, ep(b_stag,"bot-r")[1]-0.3),
            (ep(b_stag,"bot-r")[0],     ep(b_stag,"bot-r")[1]-0.3)],
    label="stagiaire_id")

# notes.id_matiere → matieres
link(ep(b_notes, "top-l"),
    ep(b_mat, "bottom"),
    label="id_matiere")

# fiche_moyennes.id_fiche → fiches
link(ep(b_fm, "top"),
    ep(b_fiches, "bot-r"),
    waypts=[(ep(b_fm,"top")[0], ep(b_fiches,"bot-r")[1]-0.4),
            (ep(b_fiches,"bot-r")[0], ep(b_fiches,"bot-r")[1]-0.4)],
    label="id_fiche")

# fiche_moyennes.id_moyenne → moyennes
link(ep(b_fm, "top-r"),
    ep(b_moy, "bottom"),
    label="id_moyenne")


# ══════════════════════════════════════════════════════════════════════════════
# LÉGENDE
# ══════════════════════════════════════════════════════════════════════════════
lx, ly = 28.5, 14.0
ax.add_patch(patches.FancyBboxPatch((lx, ly-5.0), 8.5, 5.2,
    boxstyle="round,pad=0.12",
    facecolor="white", edgecolor=H_MAIN, linewidth=1.2, zorder=2))
ax.text(lx+0.28, ly-0.35, "Légende",
    fontsize=11, fontweight="bold", color=H_MAIN, zorder=3)

# table principale
ax.add_patch(patches.Rectangle((lx+0.28, ly-1.05), 1.2, 0.38,
    facecolor=H_MAIN, edgecolor=BORDER, linewidth=0.8, zorder=3))
ax.text(lx+1.6, ly-0.86, "Table principale",
    fontsize=9, va="center", color=TEXT, zorder=3)

# table jonction
ax.add_patch(patches.Rectangle((lx+0.28, ly-1.65), 1.2, 0.38,
    facecolor=H_JUNCT, edgecolor=BORDER, linewidth=0.8, zorder=3))
ax.text(lx+1.6, ly-1.46, "Table de jonction (N,N)",
    fontsize=9, va="center", color=TEXT, zorder=3)

# PK
ax.text(lx+0.40, ly-2.20, "clé_primaire",
    fontsize=8.5, fontweight="bold", color=PK_CLR, va="center", zorder=3)
ul = 1.25
ax.plot([lx+0.40, lx+0.40+ul], [ly-2.33, ly-2.33],
    color=PK_CLR, linewidth=0.9, zorder=3)
ax.text(lx+1.80, ly-2.20, "Clé primaire (soulignée)",
    fontsize=9, va="center", color=TEXT, zorder=3)

# FK
ax.text(lx+0.40, ly-2.75, "# cle_etrangere",
    fontsize=8.5, color=FK_CLR, style="italic", va="center", zorder=3)
ax.text(lx+1.80, ly-2.75, "Clé étrangère (#)",
    fontsize=9, va="center", color=TEXT, zorder=3)

# flèche
ax.annotate("", xy=(lx+1.10, ly-3.28), xytext=(lx+0.40, ly-3.28),
    arrowprops=dict(arrowstyle="-|>", color=ARROW, lw=1.05,
                    mutation_scale=10), zorder=3)
ax.text(lx+1.80, ly-3.28, "Référence FK → PK",
    fontsize=9, va="center", color=TEXT, zorder=3)

ax.text(lx+0.28, ly-3.85,
    "Dérivation Merise :\n"
    "  (1,1)/(1,N) → FK côté (1,1)\n"
    "  (N,N)       → table de jonction",
    fontsize=8.5, va="top", color="#444444",
    linespacing=1.5, zorder=3)

ax.text(lx+0.28, ly-4.85,
    "3 tables de jonction :\n"
    "  stage_brigades | fiche_brigades\n"
    "  fiche_moyennes",
    fontsize=8, va="top", color=H_JUNCT, zorder=3)


# ── Pied de page ─────────────────────────────────────────────────────────────
ax.text(FIG_W/2, 0.40,
    "Forces Armées Royales · Projet de fin d'études 2025-2026 · "
    "Stack : Django REST + MySQL + React.js (Vite)",
    ha="center", va="center", fontsize=9, style="italic", color="#666666")


# ── Export ───────────────────────────────────────────────────────────────────
desktop = os.path.join(
    os.environ.get("USERPROFILE", os.path.expanduser("~")), "Desktop")
output = os.path.join(desktop, "MLD_Gestion_des_Examens.png")
plt.savefig(output, dpi=160, bbox_inches="tight", facecolor=SOFT_BG)
plt.close()
print(f"MLD enregistré : {output}")
