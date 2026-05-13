-- ============================================================
--  Schéma de la base de données — Gestion des Examens
--  Généré d'après backend/api/models.py (Django ORM)
--  Compatible MySQL / MariaDB
-- ============================================================

-- ── promotions ───────────────────────────────────────────────
CREATE TABLE promotions (
    id_promotion     INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nom_promotion    VARCHAR(100)  NOT NULL,
    categorie        VARCHAR(20)   NOT NULL,   -- 'OFFICIER' | 'ODR' | 'EODR'
    annee_scolaire   VARCHAR(9)    NOT NULL,
    cree_le          DATETIME      NOT NULL,
    modifie_le       DATETIME      NOT NULL
);

-- ── stagiaires ───────────────────────────────────────────────
CREATE TABLE stagiaires (
    id_stagiaire     INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    matricule        VARCHAR(20)   NOT NULL UNIQUE,
    nom              VARCHAR(50)   NOT NULL,
    prenom           VARCHAR(50)   NOT NULL,
    grade            VARCHAR(20)       NULL,
    unite            VARCHAR(100)      NULL,
    dogme            TEXT              NULL,
    discipline       VARCHAR(50)       NULL,
    sous_discipline  VARCHAR(50)       NULL,
    categorie        VARCHAR(20)   NOT NULL,
    id_promotion     INT           NOT NULL,
    cree_le          DATETIME      NOT NULL,
    modifie_le       DATETIME      NOT NULL,

    FOREIGN KEY (id_promotion) REFERENCES promotions(id_promotion)
        ON DELETE CASCADE
);

-- ── brigades ─────────────────────────────────────────────────
CREATE TABLE brigades (
    id_brigade       INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nom_brigade      VARCHAR(50)   NOT NULL UNIQUE,
    cree_le          DATETIME      NOT NULL,
    modifie_le       DATETIME      NOT NULL
);

-- ── matieres ─────────────────────────────────────────────────
CREATE TABLE matieres (
    id_matiere       INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nom_matiere      VARCHAR(80)   NOT NULL UNIQUE,
    coeff            DECIMAL(4,2)  NOT NULL,
    volume_horaire   DECIMAL(5,2)      NULL,
    cree_le          DATETIME      NOT NULL,
    modifie_le       DATETIME      NOT NULL
);

-- ── stages ───────────────────────────────────────────────────
CREATE TABLE stages (
    id                  INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    categorie           VARCHAR(20)  NOT NULL,
    nom_stage           VARCHAR(200) NOT NULL,
    nombre_stagiaires   INT          NOT NULL DEFAULT 0,
    duree_semaines      INT          NOT NULL DEFAULT 0,
    date_debut          DATE             NULL,
    brigades            JSON         NOT NULL,
    specialites         JSON         NOT NULL,

    UNIQUE KEY uq_stage (categorie, nom_stage)
);

-- ── fiches (FicheInsertion) ───────────────────────────────────
CREATE TABLE fiches (
    id                  INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    categorie           VARCHAR(20)  NOT NULL,
    libelle_categorie   VARCHAR(100) NOT NULL DEFAULT '',
    nom_stage           VARCHAR(200) NOT NULL DEFAULT '',
    specialite          VARCHAR(200) NOT NULL DEFAULT '',
    brigade             VARCHAR(200) NOT NULL DEFAULT '',
    matiere             VARCHAR(200) NOT NULL DEFAULT '',
    coeff               DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    date_test           DATE             NULL,
    date_remise         DATE             NULL,
    correcteur          VARCHAR(200) NOT NULL DEFAULT '',
    chef_module         VARCHAR(200) NOT NULL DEFAULT '',
    dir_formation       VARCHAR(200) NOT NULL DEFAULT '',
    enregistre_le       DATETIME     NOT NULL
);

-- ── notes (FicheNote) ────────────────────────────────────────
CREATE TABLE notes (
    id               INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    fiche_id         INT          NOT NULL,
    stagiaire_id     INT              NULL,
    prenom           VARCHAR(100) NOT NULL DEFAULT '',
    nom              VARCHAR(100) NOT NULL DEFAULT '',
    grade            VARCHAR(50)  NOT NULL DEFAULT '',
    matricule        VARCHAR(50)  NOT NULL DEFAULT '',
    unite            VARCHAR(100) NOT NULL DEFAULT '',
    note             DECIMAL(5,2)     NULL,

    FOREIGN KEY (fiche_id)     REFERENCES fiches(id)      ON DELETE CASCADE,
    FOREIGN KEY (stagiaire_id) REFERENCES stagiaires(id_stagiaire) ON DELETE SET NULL
);

-- ── examens (ScheduledExam) ───────────────────────────────────
CREATE TABLE examens (
    id                  INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    titre               VARCHAR(255) NOT NULL,
    date_examen         DATE         NOT NULL,
    date_fin            DATE             NULL,
    heure_examen        TIME             NULL,
    type_examen         VARCHAR(20)  NOT NULL DEFAULT 'final',
    categorie           VARCHAR(20)  NOT NULL DEFAULT '',
    libelle_categorie   VARCHAR(100) NOT NULL DEFAULT '',
    stage               VARCHAR(200) NOT NULL DEFAULT '',
    specialite          VARCHAR(200) NOT NULL DEFAULT '',
    brigade             VARCHAR(200) NOT NULL DEFAULT '',
    matiere             VARCHAR(200) NOT NULL DEFAULT '',
    lieu                VARCHAR(200) NOT NULL DEFAULT '',
    description         TEXT         NOT NULL DEFAULT '',
    cree_le             DATETIME     NOT NULL
);

-- ── moyennes (SavedAverage) ───────────────────────────────────
CREATE TABLE moyennes (
    id                  INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    libelle             VARCHAR(255) NOT NULL DEFAULT '',
    categorie           VARCHAR(20)  NOT NULL DEFAULT '',
    libelle_categorie   VARCHAR(100) NOT NULL DEFAULT '',
    stage               VARCHAR(200) NOT NULL DEFAULT '',
    brigade             VARCHAR(200) NOT NULL DEFAULT '',
    matieres            JSON         NOT NULL,
    resultats           JSON         NOT NULL,
    enregistre_le       DATETIME     NOT NULL
);

-- ── archives (ArchiveEntry) ───────────────────────────────────
CREATE TABLE archives (
    id                  INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nom_stage           VARCHAR(200) NOT NULL,
    annee               VARCHAR(20)  NOT NULL,
    libelle_categorie   VARCHAR(100) NOT NULL DEFAULT '',
    stage               VARCHAR(200) NOT NULL DEFAULT '',
    brigade             VARCHAR(200) NOT NULL DEFAULT '',
    matieres            JSON         NOT NULL,
    resultats           JSON         NOT NULL,
    fichier_pv          VARCHAR(255) NOT NULL DEFAULT '',
    lignes_pv           JSON         NOT NULL,
    cree_le             DATETIME     NOT NULL
);
