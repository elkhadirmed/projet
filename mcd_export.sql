-- ============================================================================
--  PLATEFORME « GESTION DES EXAMENS »
--  Schéma MySQL — destiné au Reverse Engineering PowerAMC / PowerDesigner
--
--  Procédure dans PowerAMC (PowerDesigner) :
--    1. File → Reverse Engineer → Database…
--    2. DBMS = MySQL 5.x / 8.x
--    3. Source = "Using script files"  →  sélectionner ce fichier .sql
--    4. OK  →  Le MCD est généré automatiquement avec les entités, les
--       identifiants, les associations (clés étrangères) et les cardinalités.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `fiches_notes`;
DROP TABLE IF EXISTS `fiches_insertion`;
DROP TABLE IF EXISTS `archives`;
DROP TABLE IF EXISTS `saved_averages`;
DROP TABLE IF EXISTS `scheduled_exams`;
DROP TABLE IF EXISTS `stage_entries`;
DROP TABLE IF EXISTS `stagiaires`;
DROP TABLE IF EXISTS `promotions`;
DROP TABLE IF EXISTS `brigades`;
DROP TABLE IF EXISTS `matieres`;

SET FOREIGN_KEY_CHECKS = 1;


-- ─────────────────────────────────────────────────────────────────────────────
--  PROMOTION  (groupe pédagogique annuel par catégorie)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `promotions` (
    `id_promotion`   BIGINT       NOT NULL AUTO_INCREMENT      COMMENT 'Identifiant de la promotion',
    `nom_promotion`  VARCHAR(100) NOT NULL                     COMMENT 'Nom usuel (ex : Promotion OFFICIER 2025-2026)',
    `categorie`      VARCHAR(20)  NOT NULL                     COMMENT 'OFFICIER | ODR | EODR',
    `annee_scolaire` VARCHAR(9)   NOT NULL                     COMMENT 'Année académique (ex : 2025-2026)',
    `created_at`     DATETIME(6)  NOT NULL,
    `updated_at`     DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id_promotion`),
    UNIQUE KEY `uq_promotion_cat_annee` (`categorie`, `annee_scolaire`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Promotion académique d''une catégorie pour une année donnée';


-- ─────────────────────────────────────────────────────────────────────────────
--  STAGIAIRE  (étudiant militaire)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `stagiaires` (
    `id_stagiaire`     BIGINT       NOT NULL AUTO_INCREMENT    COMMENT 'Identifiant interne du stagiaire',
    `matricule`        VARCHAR(20)  NOT NULL                   COMMENT 'Matricule militaire (unique)',
    `nom`              VARCHAR(50)  NOT NULL,
    `prenom`           VARCHAR(50)  NOT NULL,
    `grade`            VARCHAR(20)      NULL,
    `unite`            VARCHAR(100)     NULL                   COMMENT 'Unité d''affectation',
    `dogme`            TEXT             NULL,
    `discipline`       VARCHAR(50)      NULL,
    `sous_discipline`  VARCHAR(50)      NULL,
    `categorie`        VARCHAR(20)  NOT NULL                   COMMENT 'OFFICIER | ODR | EODR',
    `id_promotion`     BIGINT       NOT NULL                   COMMENT 'Promotion de rattachement',
    `created_at`       DATETIME(6)  NOT NULL,
    `updated_at`       DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id_stagiaire`),
    UNIQUE KEY `uq_stagiaire_matricule` (`matricule`),
    KEY `idx_stagiaire_promotion` (`id_promotion`),
    CONSTRAINT `fk_stagiaire_promotion`
        FOREIGN KEY (`id_promotion`) REFERENCES `promotions` (`id_promotion`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Étudiant militaire évalué par la plateforme';


-- ─────────────────────────────────────────────────────────────────────────────
--  BRIGADE  (table de référence)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `brigades` (
    `id_brigade`  BIGINT      NOT NULL AUTO_INCREMENT          COMMENT 'Identifiant de la brigade',
    `nom_brigade` VARCHAR(50) NOT NULL                         COMMENT 'Nom officiel de la brigade',
    `created_at`  DATETIME(6) NOT NULL,
    `updated_at`  DATETIME(6) NOT NULL,
    PRIMARY KEY (`id_brigade`),
    UNIQUE KEY `uq_brigade_nom` (`nom_brigade`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Brigade — peuplée automatiquement à la sauvegarde des fiches';


-- ─────────────────────────────────────────────────────────────────────────────
--  MATIERE  (table de référence)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `matieres` (
    `id_matiere`     BIGINT       NOT NULL AUTO_INCREMENT      COMMENT 'Identifiant de la matière',
    `nom_matiere`    VARCHAR(80)  NOT NULL                     COMMENT 'Libellé de la matière',
    `coeff`          DECIMAL(4,2) NOT NULL                     COMMENT 'Coefficient par défaut',
    `volume_horaire` DECIMAL(5,2)     NULL                     COMMENT 'Volume horaire hebdomadaire (optionnel)',
    `created_at`     DATETIME(6)  NOT NULL,
    `updated_at`     DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id_matiere`),
    UNIQUE KEY `uq_matiere_nom` (`nom_matiere`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Matière enseignée — peuplée à partir des fiches';


-- ─────────────────────────────────────────────────────────────────────────────
--  STAGE_ENTRY  (catalogue des stages du tableau de bord)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `stage_entries` (
    `id`              BIGINT       NOT NULL AUTO_INCREMENT     COMMENT 'Identifiant du stage',
    `category`        VARCHAR(20)  NOT NULL                    COMMENT 'OFFICIER | OFFICIER_DU_RANG | EODR',
    `nom_stage`       VARCHAR(200) NOT NULL                    COMMENT 'Nom du stage (ex : BCM, BE, info1)',
    `student_count`   INT          NOT NULL DEFAULT 0          COMMENT 'Effectif',
    `duration_weeks`  INT          NOT NULL DEFAULT 0          COMMENT 'Durée en semaines',
    `start_date`      DATE             NULL                    COMMENT 'Date de début (pour le compte à rebours)',
    `brigades`        JSON         NOT NULL                    COMMENT 'Liste plate de brigades (legacy)',
    `specialities`    JSON         NOT NULL                    COMMENT '[{name, brigades:[...]}, ...]',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_stage_entry_cat_nom` (`category`, `nom_stage`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Catalogue des stages affiché dans le tableau de bord';


-- ─────────────────────────────────────────────────────────────────────────────
--  FICHE_INSERTION  (feuille de notes saisie pour une session)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `fiches_insertion` (
    `id`             BIGINT       NOT NULL AUTO_INCREMENT      COMMENT 'Identifiant de la fiche',
    `category`       VARCHAR(20)  NOT NULL                     COMMENT 'OFFICIER | OFFICIER_DU_RANG | EODR',
    `cat_label`      VARCHAR(100)     NULL                     COMMENT 'Libellé lisible de la catégorie',
    `nom_stage`      VARCHAR(200)     NULL                     COMMENT 'Stage concerné',
    `speciality`     VARCHAR(200)     NULL                     COMMENT 'Spécialité (ex : 1ère année, ISTA)',
    `brigade`        VARCHAR(200)     NULL                     COMMENT 'Brigade concernée',
    `subject`        VARCHAR(200)     NULL                     COMMENT 'Matière (ex : Mathématiques)',
    `coeff`          DECIMAL(5,2) NOT NULL DEFAULT 1.00        COMMENT 'Coefficient de la matière',
    `date_test`      DATE             NULL,
    `date_remise`    DATE             NULL                     COMMENT 'Date remise à la DF',
    `correcteur`     VARCHAR(200)     NULL,
    `chef_module`    VARCHAR(200)     NULL,
    `dir_formation`  VARCHAR(200)     NULL,
    `saved_at`       DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_fiche_cat_stage` (`category`, `nom_stage`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Feuille de notes saisie ou importée par l''administrateur';


-- ─────────────────────────────────────────────────────────────────────────────
--  FICHE_NOTE  (note individuelle d''un stagiaire dans une fiche)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `fiches_notes` (
    `id`            BIGINT       NOT NULL AUTO_INCREMENT       COMMENT 'Identifiant de la note',
    `id_fiche`      BIGINT       NOT NULL                      COMMENT 'Fiche d''appartenance',
    `id_stagiaire`  BIGINT           NULL                      COMMENT 'Stagiaire concerné (FK nullable, lien par matricule)',
    `prenom`        VARCHAR(100) NOT NULL,
    `nom`           VARCHAR(100) NOT NULL,
    `grade`         VARCHAR(50)      NULL,
    `matricule`     VARCHAR(50)      NULL,
    `unite`         VARCHAR(100)     NULL,
    `note`          DECIMAL(5,2)     NULL                      COMMENT 'Note sur 20 (NULL si non renseignée)',
    PRIMARY KEY (`id`),
    KEY `idx_fnote_fiche`     (`id_fiche`),
    KEY `idx_fnote_stagiaire` (`id_stagiaire`),
    CONSTRAINT `fk_fnote_fiche`
        FOREIGN KEY (`id_fiche`) REFERENCES `fiches_insertion` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_fnote_stagiaire`
        FOREIGN KEY (`id_stagiaire`) REFERENCES `stagiaires` (`id_stagiaire`)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Note individuelle d''un stagiaire dans une fiche d''insertion';


-- ─────────────────────────────────────────────────────────────────────────────
--  SAVED_AVERAGE  (moyenne calculée et sauvegardée)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `saved_averages` (
    `id`         BIGINT       NOT NULL AUTO_INCREMENT          COMMENT 'Identifiant de la moyenne',
    `label`      VARCHAR(255)     NULL                         COMMENT 'Étiquette (ex : Officier — BCM · 1ère année)',
    `category`   VARCHAR(20)      NULL,
    `cat_label`  VARCHAR(100)     NULL,
    `stage`      VARCHAR(200)     NULL,
    `brigade`    VARCHAR(200)     NULL,
    `subjects`   JSON         NOT NULL                         COMMENT '[{fiche_id, subject, coeff}, ...]',
    `results`    JSON         NOT NULL                         COMMENT '[{prenom, nom, ..., moyenne}, ...]',
    `saved_at`   DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Moyenne calculée à partir d''une sélection de fiches';


-- ─────────────────────────────────────────────────────────────────────────────
--  ARCHIVE_ENTRY  (archive finale d''un stage)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `archives` (
    `id`           BIGINT       NOT NULL AUTO_INCREMENT        COMMENT 'Identifiant de l''archive',
    `stage_name`   VARCHAR(200) NOT NULL                       COMMENT 'Nom du stage archivé',
    `year`         VARCHAR(20)  NOT NULL                       COMMENT 'Année académique (ex : 2025-2026)',
    `cat_label`    VARCHAR(100)     NULL,
    `stage`        VARCHAR(200)     NULL,
    `brigade`      VARCHAR(200)     NULL,
    `subjects`     JSON         NOT NULL                       COMMENT 'Matières incluses + coefficients',
    `averages`     JSON         NOT NULL                       COMMENT 'Moyennes consolidées',
    `pv_filename`  VARCHAR(255)     NULL                       COMMENT 'Nom du PV importé',
    `pv_rows`      JSON         NOT NULL                       COMMENT 'Contenu du PV (lignes parsées)',
    `created_at`   DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Archive finale d''un stage (stage + année + moyennes + PV)';


-- ─────────────────────────────────────────────────────────────────────────────
--  SCHEDULED_EXAM  (examen programmé sur le calendrier)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE `scheduled_exams` (
    `id`           BIGINT       NOT NULL AUTO_INCREMENT        COMMENT 'Identifiant de l''examen programmé',
    `title`        VARCHAR(255) NOT NULL                       COMMENT 'Titre affiché sur le calendrier',
    `exam_date`    DATE         NOT NULL                       COMMENT 'Date de début',
    `end_date`     DATE             NULL                       COMMENT 'Date de fin (examens pluri-jours)',
    `exam_time`    TIME             NULL,
    `kind`         VARCHAR(20)  NOT NULL DEFAULT 'final'       COMMENT 'final | partiel | devoir | autre',
    `category`     VARCHAR(20)      NULL,
    `cat_label`    VARCHAR(100)     NULL,
    `stage`        VARCHAR(200)     NULL,
    `speciality`   VARCHAR(200)     NULL,
    `brigade`      VARCHAR(200)     NULL,
    `subject`      VARCHAR(200)     NULL,
    `location`     VARCHAR(200)     NULL,
    `description`  TEXT             NULL,
    `created_at`   DATETIME(6)  NOT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_exam_date` (`exam_date`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT 'Examen programmé sur le calendrier (avec compte à rebours)';


-- ============================================================================
--  Notes complémentaires pour le MCD
-- ----------------------------------------------------------------------------
--  Les associations FORTES (clés étrangères) déclarées :
--    • Stagiaire   N --- 1   Promotion       (fk_stagiaire_promotion)
--    • FicheNote   N --- 1   FicheInsertion  (fk_fnote_fiche)
--    • FicheNote   N --- 0,1 Stagiaire       (fk_fnote_stagiaire — nullable)
--
--  Les associations LOGIQUES (à compléter manuellement dans PowerAMC après
--  reverse-engineering, car portées par des champs texte ou JSON) :
--    • FicheInsertion (subject)            ←→ Matiere (nom_matiere)
--    • FicheInsertion (brigade)            ←→ Brigade (nom_brigade)
--    • FicheInsertion (category, nom_stage)←→ StageEntry (category, nom_stage)
--    • SavedAverage   (subjects.fiche_id)  ←→ FicheInsertion (id)
--    • ArchiveEntry   (subjects.fiche_id)  ←→ FicheInsertion (id)
--    • ScheduledExam  (category, stage)    ←→ StageEntry (category, nom_stage)
-- ============================================================================
