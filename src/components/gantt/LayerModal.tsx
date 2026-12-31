import { useState, useEffect, useRef, useCallback } from 'react';
import type { TaskLayer, LayerType, Dependency, DependencyType, Task as TaskType } from './types';
import { getSubtaskSummary } from './utils/subtaskUtils';
import { useGanttContext } from './useGanttContext';
import { useSavedResources } from '../../hooks/useSavedResources';

interface LayerModalProps {
  layer: TaskLayer | null;
  taskId?: string; // ✅ NOUVEAU : ID de la tâche (pour nouveau calque)
  initialStartDate?: Date;
  initialEndDate?: Date;
  onSave: (layer: TaskLayer) => void;
  onClose: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onCreateRevision?: () => void;
}

const LAYER_TYPES: { value: LayerType; label: string }[] = [
  { value: 'theoretique', label: 'Théorique' },
  { value: 'reel', label: 'Réel' },
];

const COLORS = [
  { name: 'Bleu', value: '#3b82f6' },
  { name: 'Rouge', value: '#ef4444' },
  { name: 'Vert', value: '#22c55e' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Violet', value: '#a855f7' },
  { name: 'Cyan', value: '#06b6d4' },
  { name: 'Rose', value: '#ec4899' },
  { name: 'Jaune', value: '#eab308' },
];

type Tab = 'general' | 'dependency' | 'warning' | 'resources' | 'notes';

const formatDateForInput = (date: Date): string => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTimeForInput = (date: Date): string => `${String(date.getHours()).padStart(2, '0')}:00`;

// ✅ MODIFICATION 1 : Composant ProgressSlider avec barre de remplissage visuelle
const ProgressSlider = ({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) => {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updateValue = useCallback(
    (clientX: number) => {
      if (!sliderRef.current) return;
      const rect = sliderRef.current.getBoundingClientRect();
      const percent = Math.max(
        0,
        Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100))
      );
      onChange(percent);
    },
    [onChange]
  );

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => updateValue(e.clientX);
    const handleUp = () => setIsDragging(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, updateValue]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
      {/* Barre de progression visuelle */}
      <div
        ref={sliderRef}
        onMouseDown={e => {
          if (disabled) return;
          setIsDragging(true);
          updateValue(e.clientX);
        }}
        style={{
          position: 'relative',
          width: '100%',
          height: '1.5rem',
          backgroundColor: '#e5e7eb',
          opacity: disabled ? 0.55 : 1,
          pointerEvents: disabled ? 'none' : 'auto',
          borderRadius: '0.375rem',
          cursor: 'pointer',
          overflow: 'hidden',
          border: '1px solid #cbd5e1',
          transition: 'border-color 0.15s',
        }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = '#64748b')}
        onMouseLeave={e => (e.currentTarget.style.borderColor = '#cbd5e1')}
      >
        {/* Remplissage coloré */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${value}%`,
            background: 'linear-gradient(to right, #94a3b8, #475569)',
            transition: 'width 0.05s',
          }}
        />

        {/* Thumb (poignée) */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            transform: 'translateY(-50%)',
            left: `calc(${value}% - 8px)`,
            width: '16px',
            height: '20px',
            backgroundColor: 'white',
            border: '2px solid #64748b',
            borderRadius: '4px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            transition: 'left 0.05s',
            pointerEvents: 'none',
          }}
        />

        {/* Pourcentage affiché au centre */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              fontSize: '0.875rem',
              fontWeight: 700,
              color: value > 50 ? 'white' : '#374151',
              textShadow: value > 50 ? '0 1px 2px rgba(0,0,0,0.3)' : 'none',
            }}
          >
            {value}%
          </span>
        </div>
      </div>

      {/* Indicateurs 0% - 25% - 50% - 75% - 100% */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.675rem',
          color: '#9ca3af',
          padding: '0 0.25rem',
        }}
      >
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>100%</span>
      </div>
    </div>
  );
};

// ✅ MODIFICATION 3 : Palette et fonctions pour couleur parent
const TASK_COLORS_PALETTE = [
  { h: 220, s: 80, l: 65 },
  { h: 340, s: 75, l: 60 },
  { h: 150, s: 70, l: 45 },
  { h: 30, s: 85, l: 55 },
  { h: 270, s: 70, l: 60 },
  { h: 190, s: 80, l: 50 },
  { h: 45, s: 90, l: 55 },
  { h: 0, s: 75, l: 55 },
  { h: 120, s: 60, l: 45 },
  { h: 200, s: 70, l: 55 },
];

// Convertit HSL → Hex pour comparaison
const hslToHex = (h: number, s: number, l: number): string => {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

// Convertit une couleur (hex ou hsl) en RGB pour comparaison
const colorToRgb = (color: string): { r: number; g: number; b: number } | null => {
  if (color.startsWith('#')) {
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    return { r, g, b };
  }
  const match = color.match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
  if (match) {
    const h = parseInt(match[1]);
    const s = parseInt(match[2]);
    const l = parseInt(match[3]);
    const hex = hslToHex(h, s, l);
    return colorToRgb(hex);
  }
  return null;
};

// Trouve la couleur COLORS la plus proche d'une couleur cible
const findClosestColor = (targetColor: string): string => {
  const targetRgb = colorToRgb(targetColor);
  if (!targetRgb) return '#3b82f6';

  let closest = COLORS[0].value;
  let minDistance = Infinity;

  COLORS.forEach(c => {
    const cRgb = colorToRgb(c.value);
    if (cRgb) {
      const distance = Math.sqrt(
        Math.pow(targetRgb.r - cRgb.r, 2) +
          Math.pow(targetRgb.g - cRgb.g, 2) +
          Math.pow(targetRgb.b - cRgb.b, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        closest = c.value;
      }
    }
  });

  return closest;
};

// Calcule la couleur du parent (même logique que getTaskColor)
const getParentColor = (parentTask: TaskType | null, allTasks: TaskType[]): string => {
  if (!parentTask) return '#3b82f6';
  const primaryLayer =
    parentTask.layers.find(l => l.type === 'theoretique') || parentTask.layers[0];
  if (primaryLayer?.color) return primaryLayer.color;
  const idx = allTasks.findIndex(t => t.id === parentTask.id);
  const color = TASK_COLORS_PALETTE[idx % TASK_COLORS_PALETTE.length];
  return `hsl(${color.h}, ${color.s}%, ${color.l}%)`;
};

export const LayerModal = ({
  layer,
  taskId, // ✅ NOUVEAU
  initialStartDate: initialLayerStartDate,
  initialEndDate: initialLayerEndDate,
  onSave,
  onClose,
  onDelete,
  onDuplicate,
  onCreateRevision,
}: LayerModalProps) => {
  const { tasks, layersHooks, weekendEnabled } = useGanttContext();
  const allTasks = tasks;
  const currentTaskProjectId = layersHooks.editingLayer?.taskId
    ? allTasks.find(t => t.id === layersHooks.editingLayer?.taskId)?.projectId
    : undefined;
  const currentLayerId = layersHooks.editingLayer?.layer?.id;

  const currentTask = layer
    ? allTasks.find(t => t.layers.some(l => l.id === layer.id))
    : taskId
      ? allTasks.find(t => t.id === taskId)
      : null;
  const revisionChainIds = new Set<string>();
  if (layer && currentTask) {
    let predecessorId = layer.supersedesLayerId;
    while (predecessorId && !revisionChainIds.has(predecessorId)) {
      revisionChainIds.add(predecessorId);
      predecessorId = currentTask.layers.find(item => item.id === predecessorId)?.supersedesLayerId;
    }

    let successorId = layer.id;
    while (!revisionChainIds.has(successorId)) {
      revisionChainIds.add(successorId);
      const successor = currentTask.layers.find(item => item.supersedesLayerId === successorId);
      if (!successor) break;
      successorId = successor.id;
    }
  }
  const replacementSources =
    currentTask?.layers.filter(candidate => {
      if (candidate.type !== 'theoretique' || candidate.id === layer?.id) return false;
      if (revisionChainIds.has(candidate.id) && candidate.id !== layer?.supersedesLayerId) {
        return false;
      }
      const hasSuccessor = currentTask.layers.some(
        other => other.supersedesLayerId === candidate.id && other.id !== layer?.id
      );
      return !hasSuccessor || candidate.id === layer?.supersedesLayerId;
    }) ?? [];

  const isSubtask = !!currentTask?.parentId;
  const isNewLayerForTask = !layer && !!taskId; // ✅ Nouveau calque pour une tâche existante
  const taskSubtaskSummary =
    currentTask && !currentTask.parentId ? getSubtaskSummary(currentTask.id, allTasks) : null;
  const primaryTheoreticalLayerId = currentTask?.layers.find(
    item => item.type === 'theoretique'
  )?.id;
  const shouldPromoteParentLayer =
    !!layer &&
    layer.id === primaryTheoreticalLayerId &&
    taskSubtaskSummary?.hasRealProgress === true;

  const parentTask = isSubtask
    ? (allTasks.find(t => t.id === currentTask?.parentId) ?? null)
    : null;
  const dependencyTargetTasks = allTasks.filter(
    task =>
      task.projectId === currentTaskProjectId &&
      task.layers.some(item => item.id !== currentLayerId)
  );

  // Tâche de référence (parent pour sous-tâche, tâche elle-même pour nouveau calque)
  const referenceTask = isSubtask ? parentTask : currentTask;
  const referenceColor = referenceTask
    ? findClosestColor(getParentColor(referenceTask, allTasks))
    : '#3b82f6';

  // Filtrer les couleurs selon le contexte
  const isColorRestricted = isSubtask || isNewLayerForTask;
  const availableColors = COLORS;
  const initialProgress = shouldPromoteParentLayer
    ? (taskSubtaskSummary?.progress ?? 0)
    : (layer?.progress ?? 0);
  const initialStartDate = layer
    ? shouldPromoteParentLayer && taskSubtaskSummary
      ? taskSubtaskSummary.startDate
      : layer.startDate
    : initialLayerStartDate;
  const initialEndDate = layer
    ? shouldPromoteParentLayer && taskSubtaskSummary
      ? taskSubtaskSummary.endDate
      : layer.endDate
    : initialLayerEndDate;

  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [type, setType] = useState<LayerType>(
    shouldPromoteParentLayer ? 'reel' : layer?.type || 'theoretique'
  );
  const [supersedesLayerId, setSupersedesLayerId] = useState(layer?.supersedesLayerId ?? '');
  const [startDate, setStartDate] = useState(
    initialStartDate ? formatDateForInput(initialStartDate) : ''
  );
  const [endDate, setEndDate] = useState(initialEndDate ? formatDateForInput(initialEndDate) : '');
  const [hourly, setHourly] = useState(layer?.hourly ?? false);
  const [startTime, setStartTime] = useState(
    initialStartDate ? formatTimeForInput(initialStartDate) : '00:00'
  );
  const [endTime, setEndTime] = useState(
    initialEndDate
      ? formatDateForInput(initialEndDate) ===
          formatDateForInput(initialStartDate ?? initialEndDate) && !layer?.hourly
        ? '01:00'
        : formatTimeForInput(initialEndDate)
      : '01:00'
  );
  const [dateError, setDateError] = useState('');
  const [progress, setProgress] = useState(initialProgress);
  const [notUseful, setNotUseful] = useState(!!layer?.notUseful);
  const [color, setColor] = useState(
    layer?.color || (isColorRestricted ? referenceColor : '#3b82f6')
  );
  const [notes, setNotes] = useState(layer?.notes || '');
  const [warningStartDate, setWarningStartDate] = useState(
    layer?.warningStartDate ? formatDateForInput(layer.warningStartDate) : ''
  );
  const [warningEndDate, setWarningEndDate] = useState(
    layer?.warningEndDate ? formatDateForInput(layer.warningEndDate) : ''
  );
  const [warningNote, setWarningNote] = useState(layer?.warningNote || '');
  const [dependencies, setDependencies] = useState<Dependency[]>(layer?.dependencies || []);
  const [selectedDepIndex, setSelectedDepIndex] = useState(-1);
  const [resources, setResources] = useState<string[]>(
    layer?.resources?.length ? layer.resources : ['']
  );

  // ✅ Ressources sauvegardées (persistées dans localStorage)
  const { savedResources, addResource: saveResource } = useSavedResources();
  const availableSavedResources = savedResources.filter(
    savedName =>
      !resources.some(resource => resource.trim().toLowerCase() === savedName.toLowerCase())
  );

  // ✅ État pour l'autocomplétion des ressources
  const [resourceSuggestions, setResourceSuggestions] = useState<string[][]>(
    (layer?.resources?.length ? layer.resources : ['']).map(() => [])
  );
  const [focusedResourceIndex, setFocusedResourceIndex] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;

    const parsedStart = hourly ? new Date(`${startDate}T${startTime}:00`) : new Date(startDate);
    const parsedEnd = hourly ? new Date(`${endDate}T${endTime}:00`) : new Date(endDate);
    if (hourly && parsedEnd.getTime() - parsedStart.getTime() < 60 * 60 * 1000) {
      setDateError('La durée minimale d’une tâche est d’une heure.');
      return;
    }

    // ✅ Validation weekend : si W DÉSACTIVÉ, interdire samedi/dimanche pour début/fin
    if (!weekendEnabled) {
      const startDay = parsedStart.getDay(); // 0 = dimanche, 6 = samedi
      const endDay = parsedEnd.getDay();
      if (startDay === 0 || startDay === 6) {
        setDateError(
          'Week-ends masqués : la date de début ne peut pas être un samedi ou un dimanche.'
        );
        return;
      }
      if (endDay === 0 || endDay === 6) {
        setDateError(
          'Week-ends masqués : la date de fin ne peut pas être un samedi ou un dimanche.'
        );
        return;
      }
    }
    setDateError('');

    // ✅ Sauvegarder les nouvelles ressources dans la mémoire
    resources.forEach(r => {
      const trimmed = r.trim();
      if (trimmed) saveResource(trimmed);
    });

    // Non utile = reste théorique (gris) + flag ; pas de conversion en réel
    const savedType = notUseful ? 'theoretique' : progress !== initialProgress ? 'reel' : type;
    const newLayer: TaskLayer = {
      id: layer?.id || `layer-${Date.now()}`,
      type: savedType,
      startDate: parsedStart,
      endDate: parsedEnd,
      hourly: hourly || undefined,
      progress: notUseful ? 0 : progress,
      color,
      notes,
      dependencies: dependencies.filter(dependency => dependency.targetLayerId.length > 0),
      resources,
      warningStartDate: warningStartDate ? new Date(warningStartDate) : undefined,
      warningEndDate: warningEndDate ? new Date(warningEndDate) : undefined,
      warningNote: warningNote.trim() || undefined,
      supersedesLayerId: savedType === 'theoretique' ? supersedesLayerId || undefined : undefined,
      notUseful: notUseful || undefined,
    };
    onSave(newLayer);
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'general', label: 'General', icon: 'G' },
    { id: 'dependency', label: 'Dependency', icon: 'D' },
    { id: 'warning', label: 'Warning', icon: 'W' },
    { id: 'resources', label: 'Ressources', icon: 'R' },
    { id: 'notes', label: 'Notes', icon: 'N' },
  ];

  const getDepTypeName = (type: DependencyType): string => {
    switch (type) {
      case 'FS':
        return 'Finish-Start';
      case 'SS':
        return 'Start-Start';
      case 'FF':
        return 'Finish-Finish';
      case 'SF':
        return 'Start-Finish';
    }
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: 500,
    marginBottom: '0.25rem',
    color: '#374151',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.4rem 0.65rem',
    backgroundColor: 'white',
    border: '1px solid #d1d5db',
    borderRadius: '0.5rem',
    fontSize: '0.875rem',
    color: '#1f2937',
    boxSizing: 'border-box',
  };

  const selectStyle: React.CSSProperties = {
    ...inputStyle,
    cursor: 'pointer',
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] grid place-items-center bg-black/45 p-3 sm:p-4"
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="layer-modal-title"
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-5">
          <h2
            id="layer-modal-title"
            className="min-w-0 truncate text-base font-semibold sm:text-lg"
          >
            Task Information{currentTask ? ` - ${currentTask.name} -` : ''}
          </h2>
          <button
            onClick={onClose}
            className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Fermer les informations de la tâche"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          </button>
        </header>

        <nav
          className="flex shrink-0 border-b border-border bg-muted/30 px-2"
          role="tablist"
          aria-label="Informations de la tâche"
        >
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-label={tab.label}
              title={tab.label}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 border-b-2 px-1.5 py-2 text-xs transition-colors sm:gap-2 sm:px-2 sm:text-sm ${
                activeTab === tab.id
                  ? 'border-foreground bg-card font-semibold text-foreground'
                  : 'border-transparent text-muted-foreground hover:bg-card/70 hover:text-foreground'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                  activeTab === tab.id
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {tab.icon}
              </span>
              <span className="hidden truncate sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Contenu */}
        <form
          onSubmit={handleSubmit}
          className="layer-modal-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-5"
        >
          {activeTab === 'general' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label style={labelStyle}>Type de calque</label>
                <select
                  value={type}
                  onChange={e => {
                    const selectedType = e.target.value as LayerType;
                    setType(selectedType);
                    if (selectedType !== 'theoretique') setSupersedesLayerId('');
                  }}
                  style={selectStyle}
                >
                  {LAYER_TYPES.map(t => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              {type === 'theoretique' && replacementSources.length > 0 && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="supersedes-layer" style={labelStyle}>
                    Cette prévision remplace
                  </label>
                  <select
                    id="supersedes-layer"
                    value={supersedesLayerId}
                    onChange={event => setSupersedesLayerId(event.target.value)}
                    style={selectStyle}
                  >
                    <option value="">Aucune — échéance théorique distincte</option>
                    {replacementSources.map(source => (
                      <option key={source.id} value={source.id}>
                        {source.customLabel || 'Prévision'} —{' '}
                        {source.startDate.toLocaleDateString('fr-FR')} →{' '}
                        {source.endDate.toLocaleDateString('fr-FR')}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choisissez une ancienne prévision seulement si celle-ci est abandonnée.
                  </p>
                </div>
              )}
              <div>
                <label style={labelStyle}>Start</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>End</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label
                  style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <input
                    type="checkbox"
                    checked={hourly}
                    onChange={event => {
                      setHourly(event.target.checked);
                      setDateError('');
                    }}
                  />
                  Planifier à l’heure (durée minimale : 1 heure)
                </label>
                {hourly && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label style={labelStyle}>Heure de début</label>
                      <input
                        type="time"
                        step="3600"
                        value={startTime}
                        onChange={event => setStartTime(event.target.value)}
                        required
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Heure de fin</label>
                      <input
                        type="time"
                        step="3600"
                        value={endTime}
                        onChange={event => setEndTime(event.target.value)}
                        required
                        style={inputStyle}
                      />
                    </div>
                  </div>
                )}
                {dateError && (
                  <p role="alert" style={{ color: '#b91c1c', fontSize: '0.8rem' }}>
                    {dateError}
                  </p>
                )}
              </div>
              <div>
                <label style={labelStyle}>
                  Progress %
                  {isSubtask && (
                    <span
                      style={{
                        marginLeft: '0.5rem',
                        fontSize: '0.75rem',
                        color: '#9ca3af',
                        fontWeight: 400,
                      }}
                    >
                      (sous-tâche)
                    </span>
                  )}
                </label>
                {/* ✅ MODIFICATION 1 : Slider avec barre de remplissage */}
                <ProgressSlider value={progress} onChange={setProgress} disabled={notUseful} />
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                    marginTop: '0.85rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    color: '#374151',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={notUseful}
                    onChange={e => setNotUseful(e.target.checked)}
                    style={{
                      marginTop: '0.2rem',
                      width: '1rem',
                      height: '1rem',
                      accentColor: '#ef4444',
                    }}
                  />
                  <span>
                    <strong style={{ color: '#b91c1c' }}>Tâche finalement non utile</strong>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.75rem',
                        color: '#6b7280',
                        marginTop: '0.15rem',
                      }}
                    >
                      Concerne uniquement ce calque / cette barre. Le théorique reste gris ; une
                      bande N.A. rouge (réel 0&nbsp;%) s&apos;affiche en dessous, avec un cercle
                      N.A. Les autres barres de la tâche ne sont pas modifiées.
                    </span>
                  </span>
                </label>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>
                  Color
                  {isSubtask && (
                    <span
                      style={{
                        marginLeft: '0.5rem',
                        fontSize: '0.75rem',
                        color: '#9ca3af',
                        fontWeight: 400,
                      }}
                    >
                      (couleur de la tâche parent : {parentTask?.name || '—'})
                    </span>
                  )}
                  {isNewLayerForTask && (
                    <span
                      style={{
                        marginLeft: '0.5rem',
                        fontSize: '0.75rem',
                        color: '#9ca3af',
                        fontWeight: 400,
                      }}
                    >
                      (couleur de la tâche : {currentTask?.name || '—'})
                    </span>
                  )}
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {availableColors.map(c => {
                    const isReferenceColor = isColorRestricted && c.value === referenceColor;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setColor(c.value)}
                        style={{
                          width: '1.75rem',
                          height: '1.75rem',
                          borderRadius: '0.375rem',
                          backgroundColor: c.value,
                          border:
                            color === c.value
                              ? '3px solid #334155'
                              : isReferenceColor
                                ? '3px solid #10b981'
                                : '2px solid #e5e7eb',
                          cursor: 'pointer',
                          padding: 0,
                          position: 'relative',
                        }}
                        title={isReferenceColor ? `Couleur de référence (${c.name})` : c.name}
                      >
                        {isReferenceColor && (
                          <span
                            style={{
                              position: 'absolute',
                              top: -4,
                              right: -4,
                              fontSize: '10px',
                              background: '#10b981',
                              color: 'white',
                              borderRadius: '50%',
                              width: '14px',
                              height: '14px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 'bold',
                              lineHeight: 1,
                            }}
                          >
                            P
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dependency' && (
            <div>
              {/* Boutons Add / Delete */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.5rem',
                  marginBottom: '1rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setDependencies([
                      ...dependencies,
                      { targetLayerId: '', type: 'FS', offset: 0 },
                    ]);
                    setSelectedDepIndex(dependencies.length);
                  }}
                  style={{
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.8rem',
                    color: '#374151',
                    backgroundColor: 'white',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <span style={{ fontSize: '1rem' }}>+</span> Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const newDeps = dependencies.filter((_, i) => i !== selectedDepIndex);
                    setDependencies(newDeps);
                    setSelectedDepIndex(
                      newDeps.length > 0 ? Math.min(selectedDepIndex, newDeps.length - 1) : -1
                    );
                  }}
                  disabled={selectedDepIndex === -1}
                  style={{
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.8rem',
                    color: selectedDepIndex === -1 ? '#9ca3af' : '#dc2626',
                    backgroundColor: 'white',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    cursor: selectedDepIndex === -1 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  🗑 Delete
                </button>
              </div>

              {/* Tableau */}
              {dependencies.length > 0 && (
                <table
                  style={{
                    width: '100%',
                    tableLayout: 'fixed',
                    borderCollapse: 'collapse',
                    fontSize: '0.8rem',
                    overflowWrap: 'anywhere',
                  }}
                >
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                      <th style={{ textAlign: 'left', padding: '0.5rem', color: '#6b7280' }}>ID</th>
                      <th style={{ textAlign: 'left', padding: '0.5rem', color: '#6b7280' }}>
                        Name
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.5rem', color: '#6b7280' }}>
                        Type
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.5rem', color: '#6b7280' }}>
                        Offset
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dependencies.map((dep, idx) => {
                      const targetTask = allTasks.find(t =>
                        t.layers.some(l => l.id === dep.targetLayerId)
                      );
                      const targetLayer = targetTask?.layers.find(l => l.id === dep.targetLayerId);
                      const isSelected = selectedDepIndex === idx;
                      return (
                        <tr
                          key={idx}
                          onClick={() => setSelectedDepIndex(idx)}
                          style={{
                            borderBottom: '1px solid #e5e7eb',
                            backgroundColor: isSelected ? '#f1f5f9' : 'white',
                            cursor: 'pointer',
                          }}
                        >
                          <td style={{ padding: '0.5rem' }}>{idx + 1}</td>
                          <td style={{ padding: '0.5rem' }}>
                            {targetLayer?.customLabel || targetTask?.name || '—'}
                          </td>
                          <td style={{ padding: '0.5rem' }}>{getDepTypeName(dep.type)}</td>
                          <td style={{ padding: '0.5rem' }}>
                            {dep.offset} day{dep.offset !== 1 ? 's' : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {/* Formulaire d'édition */}
              {selectedDepIndex >= 0 && dependencies[selectedDepIndex] && (
                <div
                  style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    backgroundColor: '#f9fafb',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                  }}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label style={labelStyle}>Tâche cible</label>
                      <select
                        value={dependencies[selectedDepIndex].targetLayerId}
                        onChange={e => {
                          const newDeps = [...dependencies];
                          newDeps[selectedDepIndex] = {
                            ...newDeps[selectedDepIndex],
                            targetLayerId: e.target.value,
                          };
                          setDependencies(newDeps);
                        }}
                        style={selectStyle}
                      >
                        <option value="">— Sélectionner —</option>
                        {dependencyTargetTasks.map(task => {
                          const targetLayers = task.layers.filter(
                            item => item.id !== currentLayerId
                          );
                          if (targetLayers.length === 0) return null;

                          return (
                            <optgroup
                              key={task.id}
                              label={`${task.parentId ? '↳ ' : ''}${task.name}`}
                            >
                              {targetLayers.map(targetLayer => (
                                <option key={targetLayer.id} value={targetLayer.id}>
                                  {targetLayer.customLabel ||
                                    (targetLayer.type === 'theoretique' ? 'Théorique' : 'Réel')}
                                  {' — '}
                                  {targetLayer.startDate.toLocaleDateString('fr-FR')}
                                  {' → '}
                                  {targetLayer.endDate.toLocaleDateString('fr-FR')}
                                </option>
                              ))}
                            </optgroup>
                          );
                        })}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Type</label>
                      <select
                        value={dependencies[selectedDepIndex].type}
                        onChange={e => {
                          const newDeps = [...dependencies];
                          newDeps[selectedDepIndex] = {
                            ...newDeps[selectedDepIndex],
                            type: e.target.value as DependencyType,
                          };
                          setDependencies(newDeps);
                        }}
                        style={selectStyle}
                      >
                        <option value="FS">Finish-Start</option>
                        <option value="SS">Start-Start</option>
                        <option value="FF">Finish-Finish</option>
                        <option value="SF">Start-Finish</option>
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Offset (jours)</label>
                      <input
                        type="number"
                        value={dependencies[selectedDepIndex].offset}
                        onChange={e => {
                          const newDeps = [...dependencies];
                          newDeps[selectedDepIndex] = {
                            ...newDeps[selectedDepIndex],
                            offset: Number(e.target.value),
                          };
                          setDependencies(newDeps);
                        }}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                </div>
              )}

              {dependencies.length === 0 && (
                <p style={{ textAlign: 'center', color: '#9ca3af', padding: '2rem' }}>
                  Aucune dépendance. Cliquez sur "Add" pour en créer une.
                </p>
              )}
            </div>
          )}

          {activeTab === 'warning' && (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <div>
                <label style={labelStyle}>Warning début</label>
                <input
                  type="date"
                  value={warningStartDate}
                  onChange={e => setWarningStartDate(e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Warning fin</label>
                <input
                  type="date"
                  value={warningEndDate}
                  onChange={e => setWarningEndDate(e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Note explicative du warning</label>
                <textarea
                  value={warningNote}
                  onChange={e => setWarningNote(e.target.value)}
                  rows={3}
                  placeholder="Décrire le warning..."
                  style={{ ...inputStyle, resize: 'vertical', minHeight: '4.5rem' }}
                />
              </div>
            </div>
          )}

          {activeTab === 'resources' && (
            <div>
              <label style={labelStyle}>Ressources assignées</label>
              <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem', color: '#6b7280' }}>
                Ajoutez un ou plusieurs noms (ex: "Jean Dupont", "Marie Martin"). Laissez vide si
                aucune ressource.
                {savedResources.length > 0 && (
                  <span style={{ marginLeft: '0.5rem', color: '#64748b' }}>
                    ({savedResources.length} en mémoire)
                  </span>
                )}
              </div>
              {resources.map((resource, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                    marginBottom: '0.5rem',
                    position: 'relative',
                  }}
                >
                  {/* Suggestions rapides pour les ressources mémorisées non assignées */}
                  {availableSavedResources.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                      {availableSavedResources.slice(0, 6).map((r, ri) => (
                        <button
                          key={ri}
                          type="button"
                          onClick={() => {
                            const newResources = [...resources];
                            newResources[index] = r;
                            setResources(newResources);
                            setResourceSuggestions(prev => {
                              const next = [...prev];
                              next[index] = [];
                              return next;
                            });
                            setFocusedResourceIndex(null);
                          }}
                          style={{
                            padding: '0.25rem 0.5rem',
                            fontSize: '0.75rem',
                            backgroundColor: '#f0fdf4',
                            color: '#166534',
                            border: '1px solid #bbf7d0',
                            borderRadius: '9999px',
                            cursor: 'pointer',
                            transition: 'background-color 0.1s',
                            whiteSpace: 'nowrap',
                          }}
                          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#dcfce7')}
                          onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#f0fdf4')}
                        >
                          {r}
                        </button>
                      ))}
                      {availableSavedResources.length > 6 && (
                        <span style={{ fontSize: '0.7rem', color: '#6b7280', alignSelf: 'center' }}>
                          +{availableSavedResources.length - 6} autre
                          {availableSavedResources.length > 7 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  )}
                  {/* Champ de saisie + bouton supprimer */}
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      value={resource}
                      onChange={e => {
                        const value = e.target.value;
                        const newResources = [...resources];
                        newResources[index] = value;
                        setResources(newResources);

                        // ✅ Filtrer les suggestions basées sur la saisie
                        if (value.trim()) {
                          const suggestions = savedResources
                            .filter(
                              r =>
                                r.toLowerCase().includes(value.toLowerCase()) &&
                                r.toLowerCase() !== value.trim().toLowerCase() &&
                                !resources.some(res => res.trim().toLowerCase() === r.toLowerCase())
                            )
                            .slice(0, 8);
                          setResourceSuggestions(prev => {
                            const next = [...prev];
                            next[index] = suggestions;
                            return next;
                          });
                          setFocusedResourceIndex(index);
                        } else {
                          setResourceSuggestions(prev => {
                            const next = [...prev];
                            next[index] = savedResources
                              .filter(
                                r =>
                                  !resources.some(
                                    res => res.trim().toLowerCase() === r.toLowerCase()
                                  )
                              )
                              .slice(0, 8);
                            return next;
                          });
                          setFocusedResourceIndex(index);
                        }
                      }}
                      onFocus={() => {
                        const suggestions = savedResources
                          .filter(
                            r =>
                              !resources.some(res => res.trim().toLowerCase() === r.toLowerCase())
                          )
                          .slice(0, 8);
                        setResourceSuggestions(prev => {
                          const next = [...prev];
                          next[index] = suggestions;
                          return next;
                        });
                        setFocusedResourceIndex(index);
                      }}
                      onBlur={() => {
                        // Délai pour permettre le clic sur une suggestion
                        setTimeout(() => setFocusedResourceIndex(null), 150);
                      }}
                      placeholder="Nom Prénom"
                      style={{ ...inputStyle, flex: 1 }}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const newResources = resources.filter((_, i) => i !== index);
                        setResources(newResources);
                        setResourceSuggestions(prev => prev.filter((_, i) => i !== index));
                      }}
                      style={{
                        padding: '0.5rem 0.75rem',
                        backgroundColor: '#fef2f2',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        borderRadius: '0.375rem',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        flexShrink: 0,
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                  {/* Dropdown de suggestions (quand on tape ou focus) */}
                  {focusedResourceIndex === index && resourceSuggestions[index]?.length > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: '90px',
                        zIndex: 50,
                        backgroundColor: 'white',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.375rem',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        marginTop: '2px',
                      }}
                    >
                      {resourceSuggestions[index].map((suggestion, si) => (
                        <button
                          key={si}
                          type="button"
                          onClick={() => {
                            const newResources = [...resources];
                            newResources[index] = suggestion;
                            setResources(newResources);
                            setResourceSuggestions(prev => {
                              const next = [...prev];
                              next[index] = [];
                              return next;
                            });
                            setFocusedResourceIndex(null);
                          }}
                          style={{
                            width: '100%',
                            padding: '0.5rem 0.75rem',
                            textAlign: 'left',
                            fontSize: '0.875rem',
                            color: '#1f2937',
                            backgroundColor: 'white',
                            border: 'none',
                            borderBottom:
                              si < resourceSuggestions[index].length - 1
                                ? '1px solid #f3f4f6'
                                : 'none',
                            cursor: 'pointer',
                            transition: 'background-color 0.1s',
                          }}
                          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'white')}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setResources([...resources, '']);
                  setResourceSuggestions(prev => [...prev, []]);
                }}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#f8fafc',
                  color: '#334155',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.375rem',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                }}
              >
                + Ajouter une ressource
              </button>
              {/* ✅ Sauvegarder les ressources saisies à la soumission */}
            </div>
          )}

          {activeTab === 'notes' && (
            <div>
              <label style={labelStyle}>Notes</label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={4}
                placeholder="Ajouter des notes..."
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  minHeight: '6rem',
                }}
              />
            </div>
          )}

          {/* Footer avec boutons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '0.75rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid #e5e7eb',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {onDuplicate && (
                <button
                  type="button"
                  onClick={onDuplicate}
                  style={{
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#334155',
                    backgroundColor: 'white',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                  }}
                  title="Créer une nouvelle barre pour cette même tâche"
                >
                  + Même tâche
                </button>
              )}
              {onCreateRevision && type === 'theoretique' && layer?.type === 'theoretique' && (
                <button
                  type="button"
                  onClick={onCreateRevision}
                  style={{
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#92400e',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #f59e0b',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                  }}
                  title="Créer une nouvelle prévision théorique qui remplace celle-ci"
                >
                  Replanifier
                </button>
              )}
            </div>

            {/* Boutons à droite */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {onDelete && layer && (
                <button
                  type="button"
                  onClick={onDelete}
                  style={{
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: 'white',
                    backgroundColor: '#dc2626',
                    border: 'none',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                  }}
                >
                  Supprimer
                </button>
              )}

              {/* Bouton OK */}
              <button
                type="submit"
                style={{
                  padding: '0.4rem 1rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: 'white',
                  backgroundColor: '#334155',
                  border: 'none',
                  borderRadius: '0.375rem',
                  cursor: 'pointer',
                }}
              >
                OK
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
