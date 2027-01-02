import { useState } from 'react';

interface InfoModalProps {
  onClose: () => void;
  notes: string;
  onSaveNotes: (notes: string) => void;
}

type Tab = 'historique' | 'options' | 'notes';

interface VersionEntry {
  version: string;
  date: string;
  features: { icon: string; title: string; description: string }[];
}

interface OptionEntry {
  icon: string;
  title: string;
  description: string;
  details: string[];
}

const VERSIONS: VersionEntry[] = [
  {
    version: 'v1.22',
    date: '31 décembre 2026',
    features: [
      {
        icon: '🧭',
        title: 'NAVIGATION DU PLANNING',
        description:
          'Les dates restent alignées avec les barres pendant le défilement. Le mois affiché suit la période visible et, au chargement, le calendrier s’ajuste à l’étendue du planning. Les échelles sont ordonnées de Mois à Heure.',
      },
      {
        icon: '🚫',
        title: 'CALQUE MARQUÉ NON UTILE (N.A.)',
        description:
          'La case « Tâche finalement non utile » s’applique uniquement au calque sélectionné. La prévision reste grise et le Gantt affiche un repère N.A. rouge à 0 %, sans modifier les autres calques.',
      },
      {
        icon: '📈',
        title: 'SUIVI DE L’AVANCEMENT',
        description:
          'Les calques réels et les prévisions non converties ont chacun leur cercle. Pour un élément sans sous-tâches, le résumé liste uniquement les barres réelles quand il y en a, et les prévisions sinon.',
      },
      {
        icon: '🛡️',
        title: 'MARGE DE SÉCURITÉ PAR PROJET',
        description:
          'Dans le Gantt, chaque projet doté d’un drapeau Fin affiche sa propre marge sur son drapeau de fin le plus tardif : 10 % de la durée en jours ouvrés, arrondis au jour supérieur, avec un minimum d’un jour.',
      },
      {
        icon: '🔗',
        title: 'DÉPENDANCES ENTRE PRÉVISION ET RÉEL',
        description:
          'Lors de la conversion d’un calque théorique en réel, les liens entre prévisions sont conservés. Lorsqu’un équivalent réel est disponible, les dépendances réelles sont redirigées vers lui sans doublon.',
      },
      {
        icon: '📅',
        title: 'REPÈRES DU CALENDRIER',
        description:
          'Le repère d’aujourd’hui et les week-ends grisés sont également visibles sur les lignes de projet et du Projet Global.',
      },
      {
        icon: '🖨️',
        title: 'IMPRESSION DEPUIS LE MENU PLUS',
        description:
          'Un clic dans la fenêtre d’impression ne la ferme plus par erreur. La ligne Projet Global se distingue mieux dans le document imprimé.',
      },
    ],
  },
  {
    version: 'v1.21',
    date: '11 Décembre 2026',
    features: [
      {
        icon: '🕒',
        title: 'ZOOM HEURE',
        description:
          'Nouvelle échelle Heures / heures avant la vue Jour. Activez « Planifier à l’heure » dans un calque pour préciser début et fin à l’heure près; la durée minimale est d’une heure.',
      },
    ],
  },
  {
    version: 'v1.20',
    date: '11 Décembre 2026',
    features: [
      {
        icon: '🔎',
        title: 'ZOOM JOUR / SEMAINE / MOIS',
        description:
          'Changez l’échelle du planning sans modifier les dates des tâches. Le mode Jour / jour reste le mode par défaut; en vue Semaine / semaine, chaque colonne affiche le numéro de semaine et sa date de début.',
      },
      {
        icon: '⋯',
        title: 'MENU PLUS',
        description:
          'Barre d’actions allégée : les commandes fréquentes restent visibles et les outils secondaires sont regroupés. Réinitialiser est isolé en rouge et conserve sa confirmation.',
      },
    ],
  },
  {
    version: 'v1.19',
    date: '9 Décembre 2026',
    features: [
      {
        icon: '⬆️⬇️',
        title: 'ORDRE PROJETS',
        description:
          'Flèches Monter/Descendre pour réordonner les projets dans la liste (masquées si premier/dernier)',
      },
      {
        icon: '📋',
        title: 'TÂCHES BROUILLON',
        description:
          'Autorisation des tâches sans calques (layers: []) pour permettre la création avant ajout de barres',
      },
      {
        icon: '🔧',
        title: 'REFACTORING CONTEXT',
        description:
          'Intégration GanttContext pour réduire le prop drilling sur 10 composants (GanttBars, TimelineHeader, ProjectTimelineRow, etc.)',
      },
      {
        icon: '🐛',
        title: 'CORRECTION SAUVEGARDE',
        description:
          'Fix erreur "Données d\'export invalides" lors de la sauvegarde de projets avec tâches sans calques',
      },
    ],
  },
  {
    version: 'v1.18',
    date: '15 Octobre 2026',
    features: [
      {
        icon: '🔴',
        title: 'PASTILLE EN COURS',
        description: 'Déplacée à gauche du bouton "+" dans la sidebar',
      },
      {
        icon: '🎯',
        title: 'FOCUS DATE',
        description: 'Position par défaut dockée, draggable vers une date du calendrier',
      },
    ],
  },
  {
    version: 'v1.17',
    date: '14 Octobre 2026',
    features: [
      {
        icon: '🐛',
        title: 'CORRECTION BUG F5',
        description:
          'Les sous-tâches restent sous leur parent après rechargement (parentId préservé dans normalizeTask)',
      },
      {
        icon: '💾',
        title: 'SAUVEGARDE COMPLÈTE',
        description: 'Sous-tâches, dépendances et marqueurs Start/Finish sauvegardés dans le JSON',
      },
    ],
  },
  {
    version: 'v1.16',
    date: '13 Octobre 2026',
    features: [
      {
        icon: '⬆️',
        title: 'FLÈCHES CONTEXTUELLES',
        description: '↑ masquée si première tâche du projet, ↓ masquée si dernière',
      },
      {
        icon: '🎨',
        title: 'COULEUR SOUS-TÂCHE',
        description:
          'Dans Task Information, seule la couleur du parent est sélectionnable (badge "P" vert)',
      },
    ],
  },
  {
    version: 'v1.15',
    date: '12 Octobre 2026',
    features: [
      {
        icon: '📊',
        title: 'SLIDER PROGRESS %',
        description:
          'Remplacement du champ numérique par une barre draggable avec remplissage bleu et thumb',
      },
      {
        icon: '️',
        title: 'SUPPRESSION BOUTONS',
        description:
          'Retrait de "Cancel" (redondant avec ✕) et "+ même tâche" (redondant avec + de la tâche)',
      },
    ],
  },
  {
    version: 'v1.14',
    date: '11 Octobre 2026',
    features: [
      {
        icon: '🔗',
        title: 'FLÈCHE DÉPENDANCES',
        description: 'Agrandissement de la pointe de flèche (markerWidth 6→10, markerHeight 4→8)',
      },
      {
        icon: '🎨',
        title: 'COULEUR PARENT',
        description:
          'Les sous-tâches sans couleur explicite héritent automatiquement de la couleur du parent',
      },
    ],
  },
  {
    version: 'v1.13',
    date: '10 Octobre 2026',
    features: [
      {
        icon: '◁',
        title: 'CHEVRON SOUS-TÂCHES',
        description:
          'Bouton pour afficher/masquer les options (+ calque, 🗑️ supprimer) des sous-tâches',
      },
      {
        icon: '⬆️⬇️',
        title: 'ORDRE SOUS-TÂCHES',
        description: 'Boutons Monter/Descendre pour réordonner les sous-tâches entre elles',
      },
    ],
  },
  {
    version: 'v1.12',
    date: '9 Octobre 2026',
    features: [
      {
        icon: '📅',
        title: 'PROPAGATION DATES',
        description:
          "Les dates de la tâche parent s'ajustent automatiquement selon ses sous-tâches (min/max)",
      },
      {
        icon: '',
        title: 'DRAG & DROP',
        description: "Propagation automatique après déplacement/redimensionnement d'une sous-tâche",
      },
    ],
  },
  {
    version: 'v1.11',
    date: '8 Octobre 2026',
    features: [
      {
        icon: '🔴',
        title: 'PASTILLE EN COURS',
        description: 'Pastille rouge draggable avec halo animé, focus sur une date du calendrier',
      },
      {
        icon: '📂',
        title: 'DÉPLOIEMENT AUTO',
        description:
          'Projets, tâches et sous-tâches sur la date focus se déploient automatiquement',
      },
      {
        icon: '',
        title: 'COLONNE ROUGE',
        description: 'Colonne visuelle rouge sous la date focus dans le calendrier',
      },
    ],
  },
  {
    version: 'v1.10',
    date: '7 Octobre 2026',
    features: [
      {
        icon: '🌐',
        title: 'FUSION GLOBALE',
        description: 'Fusion des fonctionnalités PROJET GLOBAL + EN COURS sans conflit',
      },
      {
        icon: '📏',
        title: 'TOP OFFSET',
        description: 'Ajustement des dépendances SVG avec topOffset pour la ligne Projet Global',
      },
    ],
  },
  {
    version: 'v1.9',
    date: '6 Octobre 2026',
    features: [
      {
        icon: '🌐',
        title: 'PROJET GLOBAL',
        description:
          'Ligne "Projet Global" en haut avec barre grise (#334155) et drapeaux Start/Finish',
      },
      {
        icon: '🚩',
        title: 'MARQUEURS',
        description: 'Drapeaux verts (début) et rouges (fin) sur la ligne globale',
      },
    ],
  },
  {
    version: 'v1.8',
    date: '5 Octobre 2026',
    features: [
      {
        icon: '📦',
        title: 'BLOC DÉPLACEMENT',
        description:
          'Les tâches se déplacent avec leurs sous-tâches (bloc entier, pas échange simple)',
      },
      {
        icon: '',
        title: 'CORRECTION MOVE',
        description: 'handleMoveTaskUp/Down utilisent getTaskBlock pour préserver la hiérarchie',
      },
    ],
  },
  {
    version: 'v1.7',
    date: '4 Octobre 2026',
    features: [
      {
        icon: '',
        title: 'SOUS-TÂCHES BARRES',
        description:
          'Les sous-tâches ont maintenant des barres dans le calendrier (calque par défaut)',
      },
      {
        icon: '➕',
        title: 'BOUTON + CALQUE',
        description: 'Bouton "+" ajouté dans SubtaskRow pour ajouter des calques aux sous-tâches',
      },
    ],
  },
  {
    version: 'v1.6',
    date: '3 Octobre 2026',
    features: [
      {
        icon: '➕S',
        title: 'CRÉATION SOUS-TÂCHES',
        description: 'Bouton "+S" dans TaskRow pour créer des sous-tâches indentées (└─)',
      },
      {
        icon: '◁▷',
        title: 'PLIAGE SOUS-TÂCHES',
        description: "Chevron pour plier/déplier les sous-tâches d'une tâche",
      },
      {
        icon: '🎨',
        title: 'TASK INFORMATION',
        description: 'Modal complet avec onglets General, Dependency, Resources, Notes',
      },
    ],
  },
  {
    version: 'v1.5',
    date: '2 Octobre 2026',
    features: [
      {
        icon: '🔗',
        title: 'DÉPENDANCES',
        description: 'Liaisons entre calques (FS, SS, FF, SF) avec flèches SVG et offset en jours',
      },
      {
        icon: '📊',
        title: 'TAB DÉPENDENCY',
        description: 'Tableau éditable avec sélection, ajout et suppression de dépendances',
      },
    ],
  },
  {
    version: 'v1.4',
    date: '1 Octobre 2026',
    features: [
      {
        icon: '🚩',
        title: 'MARQUEURS START/FINISH',
        description:
          'Drapeaux verts/rouges collables sur les calques pour marquer début/fin de projet',
      },
      {
        icon: '📌',
        title: 'PLACEMENT MARQUEUR',
        description: 'Mode crosshair pour sélectionner un calque comme marqueur',
      },
    ],
  },
  {
    version: 'v1.3',
    date: '30 Septembre 2026',
    features: [
      {
        icon: '🎨',
        title: 'PALETTE COULEURS',
        description: '10 couleurs automatiques pour les tâches (HSL)',
      },
      {
        icon: '',
        title: 'NOTES PROJET',
        description: 'Onglet Notes dans le modal Informations du projet',
      },
    ],
  },
  {
    version: 'v1.2',
    date: '22 Mars 2026',
    features: [
      {
        icon: '📊',
        title: 'BARRE PROJET',
        description: "Barre grise s'étendant de la 1ère à la dernière date des tâches",
      },
    ],
  },
  {
    version: 'v1.1',
    date: '18 Mars 2026',
    features: [
      {
        icon: '📋',
        title: 'HEADER',
        description: 'Remplacement "Tâche" par "Projet" dans le header',
      },
      { icon: '➕', title: 'BOUTON +', description: "Ajout d'un projet (au lieu d'une tâche)" },
      { icon: '💾', title: 'SAUVEGARDE', description: 'Icône disquette avec nom + date + heure' },
      {
        icon: '',
        title: 'RESTAURATION',
        description: 'Icône restaurer pour charger un fichier JSON',
      },
      {
        icon: '🗑️',
        title: 'RESET',
        description: 'Icône corbeille avec confirmation pour tout réinitialiser',
      },
      { icon: '✏️', title: 'TITRE ÉDITABLE', description: 'Clic sur le titre pour le modifier' },
    ],
  },
  {
    version: 'v1.0',
    date: '15 Mars 2026',
    features: [
      {
        icon: '',
        title: 'DESIGN MODERNE',
        description: 'Barres arrondies avec bordure blanche et ombre portée',
      },
      {
        icon: '📁',
        title: 'PROJETS',
        description: 'Création, suppression, pliage/dépliage de projets',
      },
      {
        icon: '📋',
        title: 'TÂCHES',
        description: 'Ajout, suppression, renommage inline des tâches',
      },
      {
        icon: '',
        title: 'CALQUES',
        description: 'Ajout, suppression, édition via modal (Task Information)',
      },
      {
        icon: '🖱️',
        title: 'DRAG & DROP',
        description: 'Déplacement et redimensionnement des barres',
      },
      {
        icon: '🧭',
        title: 'NAVIGATION',
        description: 'Mois précédent/suivant, retour au mois en cours',
      },
      { icon: '🎨', title: 'PALETTE', description: '10 couleurs automatiques pour les tâches' },
      {
        icon: '',
        title: 'RESPONSIVE',
        description: 'Colonne latérale redimensionnable (180px → 500px)',
      },
    ],
  },
];

const PROJECT_OPTIONS: OptionEntry[] = [
  {
    icon: '📁',
    title: 'Projets',
    description: 'Organisez le Gantt en projets indépendants et ordonnez-les selon vos besoins.',
    details: [
      'Le bouton + dans la barre du calendrier crée un projet. Cliquez sur son nom pour le renommer; le nombre entre parenthèses indique ses tâches principales.',
      'Le chevron à gauche replie ou déplie les lignes du projet. Dans ses options, vous pouvez le déplacer, ajouter une tâche, définir ses drapeaux Début/Fin ou le supprimer.',
    ],
  },
  {
    icon: '🌐',
    title: 'Projet Global',
    description: 'La première ligne récapitule la période de tous les projets.',
    details: [
      'La barre globale s’étend de la première date de début à la dernière date de fin détectée dans les projets.',
      'La ligne affiche l’avancement d’ensemble et les drapeaux des projets. Le badge Drapeaux indique la durée entre le premier Début et la dernière Fin.',
    ],
  },
  {
    icon: '📋',
    title: 'Tâches et sous-tâches',
    description: 'Décomposez le travail en éléments suivis séparément dans le calendrier.',
    details: [
      'Les options d’une tâche permettent de la déplacer, d’ajouter une sous-tâche ou un calque, ou de la supprimer. Cliquez sur le nom pour modifier ses informations.',
      'Le chevron d’une tâche replie ou déplie ses sous-tâches. Celles-ci peuvent être réordonnées et disposent de leurs propres calques; les compteurs indiquent le nombre d’éléments enfants.',
      'Les dates de synthèse d’une tâche parent s’étendent selon les dates les plus tôt et les plus tardives de ses sous-tâches.',
    ],
  },
  {
    icon: '🗓️',
    title: 'Calques, dates et barres',
    description: 'Un calque représente une période planifiée ou réalisée pour une tâche.',
    details: [
      'Renseignez le type de calque (théorique ou réel), ses dates, son avancement, sa couleur, ses ressources et ses notes. Activez « Planifier à l’heure » pour saisir les heures de début et de fin (durée minimale : une heure).',
      'Faites glisser une barre pour déplacer sa période ou tirez sur une extrémité pour la redimensionner. La vue Heure permet des ajustements par heure.',
      'Une tâche peut rester sans calque. Vous pouvez aussi indiquer qu’une nouvelle prévision en remplace une ancienne.',
    ],
  },
  {
    icon: '🚫',
    title: 'Calque non utile (N.A.)',
    description: 'Gardez une trace d’une prévision qui ne sera finalement pas réalisée.',
    details: [
      'Dans l’onglet General du calque, cochez « Tâche finalement non utile ». L’avancement est remis à 0 % et le curseur est désactivé tant que la case est cochée.',
      'La prévision reste grise, avec une bande rouge et un cercle N.A. Les autres calques de la tâche ne changent pas.',
    ],
  },
  {
    icon: '🔗',
    title: 'Dépendances',
    description: 'Reliez des calques pour exprimer l’ordre nécessaire entre des activités.',
    details: [
      'Dans l’onglet Dependency, sélectionnez le calque cible, le type de relation et un décalage en jours.',
      'Les relations disponibles sont Fin-Début (FS), Début-Début (SS), Fin-Fin (FF) et Début-Fin (SF). Elles sont représentées par des flèches dans le Gantt.',
      'Quand une prévision passe en réel, ses liens théoriques sont conservés. Les liens réels ciblent l’équivalent réel lorsqu’il est disponible.',
    ],
  },
  {
    icon: '⚠️',
    title: 'Ressources et avertissements',
    description: 'Ajoutez du contexte aux calques sans surcharger les noms des tâches.',
    details: [
      'Assignez une ou plusieurs ressources (par exemple, un nom et un prénom). Les ressources peuvent être réutilisées depuis les suggestions enregistrées.',
      'Ajoutez un avertissement de début ou de fin avec une note; son symbole apparaît sur la date concernée.',
    ],
  },
  {
    icon: '🚩',
    title: 'Drapeaux Début et Fin',
    description: 'Marquez les dates importantes d’un projet et retrouvez-les sur le Projet Global.',
    details: [
      'Choisissez le drapeau vert Début ou le drapeau à damier Fin dans la barre du calendrier ou dans les options d’un projet. Cliquez ensuite sur le calque auquel l’associer.',
      'Les marqueurs s’affichent sur les lignes des projets et du Projet Global. Vous pouvez les retirer depuis les options du projet ou par double-clic sur un marqueur.',
    ],
  },
  {
    icon: '🛡️',
    title: 'Marge de sécurité (S)',
    description: 'Visualisez une réserve de jours ouvrés après la fin de chaque projet.',
    details: [
      'Activez Marge de sécurité dans le menu Plus. Chaque projet qui possède un drapeau Fin affiche une marge rose après son drapeau de fin le plus tardif.',
      'La marge vaut 10 % des jours ouvrés entre le début et la fin, arrondis au jour supérieur (au moins un jour). Sans drapeau Début, le calcul part du premier début de calque du projet.',
      'Les samedis et dimanches sont exclus de ce calcul, même si l’option Week-ends est activée.',
    ],
  },
  {
    icon: '📅',
    title: 'Week-ends (W)',
    description: 'Incluez ou excluez les samedis et dimanches du planning depuis le menu Plus.',
    details: [
      'Par défaut, les week-ends sont grisés et exclus des durées affichées pour les projets. Activez Week-ends pour les inclure (7 jours par semaine).',
      'Si les week-ends sont exclus, la fiche du calque refuse un début ou une fin le samedi ou le dimanche. Ce contrôle s’applique aussi au glisser-déposer hors vue Heure.',
    ],
  },
  {
    icon: '📈',
    title: 'Cercles et barres de progression',
    description: 'Suivez l’avancement directement depuis les lignes et les barres du Gantt.',
    details: [
      'Une tâche sans sous-tâches affiche un cercle par barre réelle et par prévision non convertie en réel.',
      'Le cercle d’une tâche avec sous-tâches résume leur progression. Les cercles des projets et du Projet Global font la moyenne des cercles affichés pour leurs tâches et sous-tâches planifiées.',
    ],
  },
  {
    icon: '📊',
    title: 'Résumé des tâches',
    description: 'Ouvrez le résumé depuis son icône dans la barre supérieure.',
    details: [
      'Done regroupe les éléments à 100 %, In progress ceux à plus de 0 % et moins de 100 %, et To do ceux à 0 %.',
      'Les tâches non planifiées sans sous-tâche planifiée sont ignorées. Une tâche parent affiche une synthèse ; pour les autres, le résumé liste les barres réelles si elles existent, ou les prévisions sinon.',
      'Cliquez sur un élément du résumé pour le retrouver dans le Gantt.',
    ],
  },
  {
    icon: '🖨️',
    title: 'Impression',
    description: 'Préparez une version imprimable complète du calendrier.',
    details: [
      'Dans le menu Plus, ouvrez Imprimer le Gantt, puis choisissez un titre et le format A4 ou A3 en paysage.',
      'Le document inclut le Projet Global, les projets, tâches, sous-tâches, barres, drapeaux et ressources. Si la marge de sécurité est activée, l’impression prolonge le drapeau de fin le plus tardif du planning. Le Gantt est réparti sur plusieurs pages si nécessaire.',
    ],
  },
  {
    icon: '🎯',
    title: 'Repère de date « En cours »',
    description: 'Mettez en évidence une date de suivi dans le calendrier.',
    details: [
      'Faites glisser la pastille grise jusqu’à une date pour l’activer; elle devient orange et une colonne rouge repère cette date.',
      'Les projets et lignes associés à la date se déploient automatiquement. Faites glisser la pastille hors du calendrier pour désactiver le repère.',
    ],
  },
  {
    icon: '🧭',
    title: 'Navigation et affichage',
    description: 'Adaptez la période et le niveau de détail visibles.',
    details: [
      'Utilisez les flèches autour du mois affiché pour changer de mois, ou cliquez sur son nom pour revenir au mois en cours. Le mois affiché se met à jour lorsque vous faites défiler le calendrier.',
      'Cliquez sur l’échelle active pour choisir Mois, Semaine, Jour ou Heure. Jour est l’échelle par défaut. Le zoom change l’affichage sans modifier les dates.',
      'Le repère violet indique aujourd’hui. Le bouton global replie ou déplie les lignes ; faites glisser la séparation pour redimensionner la colonne des noms.',
    ],
  },
  {
    icon: '⋯',
    title: 'Barre d’actions et menu Plus',
    description:
      'Retrouvez rapidement les commandes fréquentes et accédez aux autres outils au besoin.',
    details: [
      'Annuler, Refaire, Résumé des tâches, Tout plier/déplier et Sauvegarder restent visibles dans la barre supérieure.',
      'Le menu Plus regroupe Imprimer, Marge de sécurité, Week-ends, Tri chronologique et Restaurer un projet. Le tri réordonne les projets, tâches et sous-tâches selon leurs dates.',
      'Réinitialiser le Gantt est séparé des autres options, affiché en rouge et demande une confirmation avant d’effacer le planning.',
    ],
  },
  {
    icon: '↶',
    title: 'Annuler et refaire',
    description: 'Corrigez les dernières modifications sans ressaisir vos données.',
    details: [
      'Annulez avec Ctrl+Z (⌘+Z sur Mac). Refaites avec Ctrl+Y ou Ctrl+Maj+Z (⌘+Maj+Z sur Mac).',
      'L’historique conserve jusqu’à 50 actions. Appuyez sur ? pour afficher l’aide des raccourcis clavier.',
    ],
  },
  {
    icon: '💾',
    title: 'Sauvegarder, restaurer et réinitialiser',
    description: 'Exportez votre projet ou rechargez une sauvegarde JSON.',
    details: [
      'Sauvegarder télécharge un fichier JSON avec les projets, tâches, sous-tâches, calques, dépendances, drapeaux et notes. Le statut N.A. n’est pas inclus dans cet export.',
      'Restaurer un projet recharge une sauvegarde sans remplacer les notes déjà enregistrées dans le navigateur. Réinitialiser le Gantt remet le planning à zéro après confirmation.',
    ],
  },
  {
    icon: '📝',
    title: 'Titre et notes du projet',
    description: 'Personnalisez le projet et gardez ses informations à portée de main.',
    details: [
      'Cliquez sur le titre en haut de la page pour le modifier; il peut aussi être utilisé comme titre du document imprimé.',
      'L’onglet Notes permet de saisir et d’enregistrer des notes persistantes propres au projet.',
    ],
  },
];

export const InfoModal = ({ onClose, notes, onSaveNotes }: InfoModalProps) => {
  const [activeTab, setActiveTab] = useState<Tab>('historique');
  const [tempNotes, setTempNotes] = useState(notes);

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'historique', label: 'Historique', icon: 'H' },
    { id: 'options', label: 'Options', icon: 'O' },
    { id: 'notes', label: 'Notes', icon: 'N' },
  ];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          maxWidth: '40rem',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
        }}
      >
        {/* Header bleu */}
        <div
          style={{
            backgroundColor: '#007bff',
            color: 'white',
            padding: '1rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <h2
            style={{
              fontSize: '1.25rem',
              fontWeight: 600,
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span>📋</span>
            Informations du projet
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'white',
              fontSize: '1.5rem',
              padding: '0',
              lineHeight: 1,
            }}
          ></button>
        </div>

        {/* Onglets */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #e5e7eb',
            backgroundColor: '#f8f9fa',
            position: 'sticky',
            top: '3.75rem',
            zIndex: 9,
          }}
        >
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.75rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: activeTab === tab.id ? 600 : 400,
                color: activeTab === tab.id ? '#007bff' : '#6b7280',
                backgroundColor: activeTab === tab.id ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #007bff' : '2px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.15s',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <span
                style={{
                  width: '1.5rem',
                  height: '1.5rem',
                  borderRadius: '50%',
                  backgroundColor: activeTab === tab.id ? '#007bff' : '#e5e7eb',
                  color: activeTab === tab.id ? 'white' : '#6b7280',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                {tab.icon}
              </span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Contenu */}
        <div style={{ padding: '1.25rem' }}>
          {activeTab === 'historique' && (
            <div>
              <h3
                style={{
                  fontSize: '1.125rem',
                  fontWeight: 700,
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span></span>
                Historique des versions
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {VERSIONS.map((v, idx) => (
                  <div
                    key={v.version}
                    style={{
                      position: 'relative',
                      paddingLeft: '1rem',
                      borderLeft: idx < VERSIONS.length - 1 ? '2px solid #e5e7eb' : 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '0.75rem',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <span style={{ fontSize: '1.125rem', fontWeight: 700, color: '#007bff' }}>
                        {v.version}
                      </span>
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{v.date}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {v.features.map((f, fIdx) => (
                        <div
                          key={fIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.5rem',
                            fontSize: '0.875rem',
                            paddingLeft: '0.5rem',
                          }}
                        >
                          <span>{f.icon}</span>
                          <div>
                            <strong style={{ color: '#374151' }}>{f.title}</strong>
                            <span style={{ color: '#6b7280' }}> — {f.description}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'options' && (
            <div>
              <h3
                style={{
                  fontSize: '1.125rem',
                  fontWeight: 700,
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>⚙️</span>
                Options du projet
              </h3>
              <p style={{ margin: '-0.5rem 0 1rem', color: '#6b7280', fontSize: '0.875rem' }}>
                Guide détaillé des fonctions disponibles et de leur utilisation.
              </p>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  fontSize: '0.875rem',
                  color: '#374151',
                }}
              >
                {PROJECT_OPTIONS.map(option => (
                  <section
                    key={option.title}
                    style={{
                      padding: '1rem',
                      backgroundColor: '#f9fafb',
                      borderRadius: '0.5rem',
                      border: '1px solid #e5e7eb',
                    }}
                  >
                    <strong>
                      {option.icon} {option.title}
                    </strong>
                    <p style={{ margin: '0.5rem 0 0', color: '#6b7280' }}>{option.description}</p>
                    <ul
                      style={{
                        margin: '0.5rem 0 0',
                        paddingLeft: '1.25rem',
                        color: '#4b5563',
                      }}
                    >
                      {option.details.map(detail => (
                        <li key={detail} style={{ marginTop: '0.35rem' }}>
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div>
              <h3
                style={{
                  fontSize: '1.125rem',
                  fontWeight: 700,
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span></span>
                Notes du projet
              </h3>
              <textarea
                value={tempNotes}
                onChange={e => setTempNotes(e.target.value)}
                rows={10}
                placeholder="Ajouter des notes sur le projet..."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                  color: '#1f2937',
                  boxSizing: 'border-box',
                  resize: 'vertical',
                  minHeight: '12rem',
                  fontFamily: 'inherit',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button
                  onClick={() => onSaveNotes(tempNotes)}
                  style={{
                    padding: '0.5rem 1.25rem',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: 'white',
                    backgroundColor: '#007bff',
                    border: 'none',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                  }}
                >
                  Sauvegarder les notes
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '1rem',
            borderTop: '1px solid #e5e7eb',
            backgroundColor: '#f9fafb',
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: '0.5rem 1.25rem',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: 'white',
              backgroundColor: '#007bff',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: 'pointer',
            }}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
