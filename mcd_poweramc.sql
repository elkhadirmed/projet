-- ============================================================
--  Script PDM → MCD  —  PowerAMC / MySQL 5
--  Gestion des Examens
--
--  Import dans PowerAMC :
--    Fichier > Reverse Engineer > Database…
--    SGBD : MySQL 5.0   Script file : ce fichier
--    Puis : Tools > Generate Conceptual Data Model
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- ── promotions ───────────────────────────────────────────────────────────────
CREATE TABLE promotions (
    id_promotion    INT           NOT NULL AUTO_INCREMENT,
    nom_promotion   VARCHAR(100)  NOT NULL,
    categorie       VARCHAR(20)   NOT NULL COMMENT 'OFFICIER | ODR | EODR',
    annee_scolaire  VARCHAR(9)    NOT NULL,
    CONSTRAINT pk_promotions PRIMARY KEY (id_promotion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── brigades ─────────────────────────────────────────────────────────────────
CREATE TABLE brigades (
    id_brigade   INT          NOT NULL AUTO_INCREMENT,
    nom_brigade  VARCHAR(50)  NOT NULL,
    CONSTRAINT pk_brigades PRIMARY KEY (id_brigade),
    CONSTRAINT uq_brigades_nom UNIQUE (nom_brigade)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── matieres ─────────────────────────────────────────────────────────────────
CREATE TABLE matieres (
    id_matiere     INT           NOT NULL AUTO_INCREMENT,
    nom_matiere    VARCHAR(80)   NOT NULL,
    coeff          DECIMAL(4,2)  NOT NULL DEFAULT 1.00,
    volume_horaire DECIMAL(5,2)      NULL,
    CONSTRAINT pk_matieres PRIMARY KEY (id_matiere),
    CONSTRAINT uq_matieres_nom UNIQUE (nom_matiere)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── stages ───────────────────────────────────────────────────────────────────
CREATE TABLE stages (
    id                 INT           NOT NULL AUTO_INCREMENT,
    nom_stage          VARCHAR(200)  NOT NULL,
    categorie          VARCHAR(20)   NOT NULL COMMENT 'OFFICIER | ODR | EODR',
    nombre_stagiaires  INT           NOT NULL DEFAULT 0,
    duree_semaines     INT           NOT NULL DEFAULT 0,
    date_debut         DATE              NULL,
    CONSTRAINT pk_stages PRIMARY KEY (id),
    CONSTRAINT uq_stages UNIQUE (categorie, nom_stage)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── stagiaires ───────────────────────────────────────────────────────────────
CREATE TABLE stagiaires (
    id_stagiaire  INT          NOT NULL AUTO_INCREMENT,
    matricule     VARCHAR(20)  NOT NULL,
    nom           VARCHAR(50)  NOT NULL,
    prenom        VARCHAR(50)  NOT NULL,
    grade         VARCHAR(20)      NULL,
    unite         VARCHAR(100)     NULL,
    categorie     VARCHAR(20)  NOT NULL COMMENT 'OFFICIER | ODR | EODR',
    id_promotion  INT          NOT NULL,
    CONSTRAINT pk_stagiaires  PRIMARY KEY (id_stagiaire),
    CONSTRAINT uq_stagiaires_mat UNIQUE (matricule),
    CONSTRAINT fk_stag_promo  FOREIGN KEY (id_promotion)
        REFERENCES promotions (id_promotion) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── fiches ───────────────────────────────────────────────────────────────────
CREATE TABLE fiches (
    id                INT           NOT NULL AUTO_INCREMENT,
    categorie         VARCHAR(20)   NOT NULL,
    libelle_categorie VARCHAR(100)  NOT NULL DEFAULT '',
    nom_stage         VARCHAR(200)  NOT NULL DEFAULT '',
    specialite        VARCHAR(200)  NOT NULL DEFAULT '',
    coeff             DECIMAL(5,2)  NOT NULL DEFAULT 1.00,
    date_test         DATE              NULL,
    date_remise       DATE              NULL,
    correcteur        VARCHAR(200)  NOT NULL DEFAULT '',
    chef_module       VARCHAR(200)  NOT NULL DEFAULT '',
    dir_formation     VARCHAR(200)  NOT NULL DEFAULT '',
    enregistre_le     DATETIME      NOT NULL,
    CONSTRAINT pk_fiches PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── notes ────────────────────────────────────────────────────────────────────
CREATE TABLE notes (
    id           INT           NOT NULL AUTO_INCREMENT,
    fiche_id     INT           NOT NULL,
    stagiaire_id INT               NULL,
    id_matiere   INT               NULL,
    prenom       VARCHAR(100)  NOT NULL DEFAULT '',
    nom          VARCHAR(100)  NOT NULL DEFAULT '',
    grade        VARCHAR(50)   NOT NULL DEFAULT '',
    note         DECIMAL(5,2)      NULL,
    CONSTRAINT pk_notes       PRIMARY KEY (id),
    CONSTRAINT fk_note_fiche  FOREIGN KEY (fiche_id)
        REFERENCES fiches (id)           ON DELETE CASCADE,
    CONSTRAINT fk_note_stag   FOREIGN KEY (stagiaire_id)
        REFERENCES stagiaires (id_stagiaire) ON DELETE SET NULL,
    CONSTRAINT fk_note_mat    FOREIGN KEY (id_matiere)
        REFERENCES matieres (id_matiere) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── examens ──────────────────────────────────────────────────────────────────
CREATE TABLE examens (
    id                INT           NOT NULL AUTO_INCREMENT,
    id_stage          INT               NULL,
    titre             VARCHAR(255)  NOT NULL,
    date_examen       DATE          NOT NULL,
    date_fin          DATE              NULL,
    heure_examen      TIME              NULL,
    type_examen       VARCHAR(20)   NOT NULL DEFAULT 'final'
                          COMMENT 'final | partiel | devoir | autre',
    categorie         VARCHAR(20)   NOT NULL DEFAULT '',
    lieu              VARCHAR(200)  NOT NULL DEFAULT '',
    description       TEXT          NOT NULL,
    cree_le           DATETIME      NOT NULL,
    CONSTRAINT pk_examens      PRIMARY KEY (id),
    CONSTRAINT fk_exam_stage   FOREIGN KEY (id_stage)
        REFERENCES stages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── moyennes ─────────────────────────────────────────────────────────────────
CREATE TABLE moyennes (
    id                INT           NOT NULL AUTO_INCREMENT,
    libelle           VARCHAR(255)  NOT NULL DEFAULT '',
    categorie         VARCHAR(20)   NOT NULL DEFAULT '',
    libelle_categorie VARCHAR(100)  NOT NULL DEFAULT '',
    stage             VARCHAR(200)  NOT NULL DEFAULT '',
    brigade           VARCHAR(200)  NOT NULL DEFAULT '',
    enregistre_le     DATETIME      NOT NULL,
    CONSTRAINT pk_moyennes PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── archives ─────────────────────────────────────────────────────────────────
CREATE TABLE archives (
    id                INT           NOT NULL AUTO_INCREMENT,
    id_moyenne        INT               NULL,
    nom_stage         VARCHAR(200)  NOT NULL,
    annee             VARCHAR(20)   NOT NULL,
    libelle_categorie VARCHAR(100)  NOT NULL DEFAULT '',
    fichier_pv        VARCHAR(255)  NOT NULL DEFAULT '',
    cree_le           DATETIME      NOT NULL,
    CONSTRAINT pk_archives     PRIMARY KEY (id),
    CONSTRAINT fk_arc_moyenne  FOREIGN KEY (id_moyenne)
        REFERENCES moyennes (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ════════════════════════════════════════════════════════════════════════════
-- TABLES DE JONCTION  (associations N,N du MCD)
-- ════════════════════════════════════════════════════════════════════════════

-- ── regroupe : stages (0,N) ── brigades (0,N) ────────────────────────────────
CREATE TABLE stage_brigades (
    id_stage   INT  NOT NULL,
    id_brigade INT  NOT NULL,
    CONSTRAINT pk_stage_brigades   PRIMARY KEY (id_stage, id_brigade),
    CONSTRAINT fk_sb_stage   FOREIGN KEY (id_stage)
        REFERENCES stages  (id)         ON DELETE CASCADE,
    CONSTRAINT fk_sb_brigade FOREIGN KEY (id_brigade)
        REFERENCES brigades (id_brigade) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── affecte : fiches (0,N) ── brigades (0,N) ─────────────────────────────────
CREATE TABLE fiche_brigades (
    id_fiche   INT  NOT NULL,
    id_brigade INT  NOT NULL,
    CONSTRAINT pk_fiche_brigades   PRIMARY KEY (id_fiche, id_brigade),
    CONSTRAINT fk_fb_fiche   FOREIGN KEY (id_fiche)
        REFERENCES fiches   (id)         ON DELETE CASCADE,
    CONSTRAINT fk_fb_brigade FOREIGN KEY (id_brigade)
        REFERENCES brigades (id_brigade) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


-- ── agrège : fiches (1,N) ── moyennes (1,N) ──────────────────────────────────
CREATE TABLE fiche_moyennes (
    id_fiche   INT  NOT NULL,
    id_moyenne INT  NOT NULL,
    CONSTRAINT pk_fiche_moyennes   PRIMARY KEY (id_fiche, id_moyenne),
    CONSTRAINT fk_fm_fiche   FOREIGN KEY (id_fiche)
        REFERENCES fiches   (id)      ON DELETE CASCADE,
    CONSTRAINT fk_fm_moyenne FOREIGN KEY (id_moyenne)
        REFERENCES moyennes (id)      ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;


SET FOREIGN_KEY_CHECKS = 1;
