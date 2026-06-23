import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { templates, templateSets, users } from '@/lib/api';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, FolderPlus, Zap, Calendar, FolderOpen, Settings2, GripVertical } from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import { cn, getTagColor } from '@/lib/utils';
import type { TaskTemplate, PlanType, TemplateSet, TriggerType, User } from '@/lib/types';

// Sortable subtask item component
function SortableSubtaskItem({
  id,
  value,
  index,
  onChange,
  onDelete,
}: {
  id: string;
  value: string;
  index: number;
  onChange: (value: string) => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 bg-background',
        isDragging && 'opacity-50 z-50'
      )}
    >
      <button
        type="button"
        className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground touch-none"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Subtask ${index + 1}`}
        className="flex-1"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-destructive shrink-0"
        onClick={onDelete}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

// Subtasks editor with drag-and-drop
function SubtasksEditor({
  subtasks,
  setSubtasks,
}: {
  subtasks: string[];
  setSubtasks: (subtasks: string[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Generate stable IDs for subtasks
  const subtaskIds = subtasks.map((_, index) => `subtask-${index}`);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = subtaskIds.indexOf(active.id as string);
      const newIndex = subtaskIds.indexOf(over.id as string);
      setSubtasks(arrayMove(subtasks, oldIndex, newIndex));
    }
  };

  return (
    <div className="space-y-2">
      <Label>Subtasks</Label>
      <div className="space-y-2">
        {subtasks.length > 0 && (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={subtaskIds} strategy={verticalListSortingStrategy}>
              {subtasks.map((subtask, index) => (
                <SortableSubtaskItem
                  key={subtaskIds[index]}
                  id={subtaskIds[index]}
                  value={subtask}
                  index={index}
                  onChange={(value) => {
                    const newSubtasks = [...subtasks];
                    newSubtasks[index] = value;
                    setSubtasks(newSubtasks);
                  }}
                  onDelete={() => setSubtasks(subtasks.filter((_, i) => i !== index))}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setSubtasks([...subtasks, ''])}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Subtask
        </Button>
      </div>
    </div>
  );
}

const PLAN_TYPES: { value: PlanType; label: string }[] = [
  { value: 'lvl1_basic', label: 'Tier 1 (Entry)' },
  { value: 'lvl1_advanced', label: 'Tier 2 (Standard)' },
  { value: 'lvl2_basic', label: 'Tier 3 (Professional)' },
  { value: 'lvl2_advanced', label: 'Tier 4 (Premium)' },
  { value: 'hosting_plus', label: 'Tier 5 (Optional)' },
  { value: 'hosting_unlimited', label: 'Tier 6 (Optional)' },
];

const TAGS = ['web', 'admin', 'gbp', 'ads'];

const TRIGGER_TYPES: { value: TriggerType; label: string; description: string; icon: typeof Zap }[] = [
  { value: 'manual', label: 'Manual', description: 'Triggered manually when needed', icon: Settings2 },
  { value: 'new_project', label: 'New Project', description: 'When a new project is created', icon: FolderOpen },
  { value: 'subscription_change', label: 'Subscription Change', description: 'When subscription status changes', icon: Zap },
  { value: 'schedule', label: 'Scheduled', description: 'Runs on a recurring schedule', icon: Calendar },
];

export function TemplatesPage() {
  const queryClient = useQueryClient();

  const { data: allTemplates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => templates.list(),
  });

  const { data: allTemplateSets = [] } = useQuery({
    queryKey: ['template-sets'],
    queryFn: templateSets.list,
  });

  const { data: allUsers = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: users.list,
  });

  // Template dialog state
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<TaskTemplate | null>(null);

  // Template Set dialog state
  const [showSetDialog, setShowSetDialog] = useState(false);
  const [editingSet, setEditingSet] = useState<TemplateSet | null>(null);

  // Template form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [templateType, setTemplateType] = useState<'onboarding' | 'recurring' | 'custom'>('onboarding');
  const [selectedPlanTypes, setSelectedPlanTypes] = useState<PlanType[]>([]);
  const [defaultAssigneeEmails, setDefaultAssigneeEmails] = useState<string[]>([]);
  const [dueInDays, setDueInDays] = useState('7');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [subtasks, setSubtasks] = useState<string[]>([]);

  // Template Set form state
  const [tsName, setTsName] = useState('');
  const [tsDescription, setTsDescription] = useState('');
  const [tsTriggerType, setTsTriggerType] = useState<TriggerType>('manual');
  const [tsTriggerRules, setTsTriggerRules] = useState<Record<string, unknown>>({});
  const [tsPlanTypes, setTsPlanTypes] = useState<PlanType[]>([]);
  const [tsActive, setTsActive] = useState(true);

  // Mutations
  const createTemplate = useMutation({
    mutationFn: templates.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      resetTemplateForm();
      setShowTemplateDialog(false);
      toast({ title: 'Template created' });
    },
  });

  const updateTemplate = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<TaskTemplate> }) =>
      templates.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      resetTemplateForm();
      setShowTemplateDialog(false);
      toast({ title: 'Template updated' });
    },
  });

  const deleteTemplate = useMutation({
    mutationFn: templates.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      toast({ title: 'Template deleted' });
    },
  });

  const createTemplateSet = useMutation({
    mutationFn: templateSets.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['template-sets'] });
      resetSetForm();
      setShowSetDialog(false);
      toast({ title: 'Template set created' });
    },
  });

  const updateTemplateSet = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<TemplateSet> }) =>
      templateSets.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['template-sets'] });
      resetSetForm();
      setShowSetDialog(false);
      toast({ title: 'Template set updated' });
    },
  });

  const deleteTemplateSet = useMutation({
    mutationFn: templateSets.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['template-sets'] });
      toast({ title: 'Template set deleted' });
    },
  });

  const resetTemplateForm = () => {
    setTitle('');
    setDescription('');
    setTemplateType('onboarding');
    setSelectedPlanTypes([]);
    setDefaultAssigneeEmails([]);
    setDueInDays('7');
    setSelectedTags([]);
    setSubtasks([]);
    setEditingTemplate(null);
  };

  const resetSetForm = () => {
    setTsName('');
    setTsDescription('');
    setTsTriggerType('manual');
    setTsTriggerRules({});
    setTsPlanTypes([]);
    setTsActive(true);
    setEditingSet(null);
  };

  const openEditTemplateDialog = (template: TaskTemplate) => {
    setEditingTemplate(template);
    setTitle(template.title);
    setDescription(template.description || '');
    setTemplateType(template.templateType);
    setSelectedPlanTypes(template.planTypes);
    setDefaultAssigneeEmails(template.defaultAssigneeEmails || []);
    setDueInDays(template.dueInDays.toString());
    setSelectedTags(template.tags);
    setSubtasks(template.subtasks?.map(s => s.title) || []);
    setShowTemplateDialog(true);
  };

  const openEditSetDialog = (set: TemplateSet) => {
    setEditingSet(set);
    setTsName(set.name);
    setTsDescription(set.description || '');
    setTsTriggerType(set.triggerType);
    setTsTriggerRules(set.triggerRules);
    setTsPlanTypes(set.planTypes);
    setTsActive(set.active);
    setShowSetDialog(true);
  };

  const handleTemplateSubmit = () => {
    if (!title || selectedPlanTypes.length === 0) {
      toast({ title: 'Please fill in required fields', variant: 'destructive' });
      return;
    }

    const data = {
      title,
      description: description || undefined,
      templateType,
      planTypes: selectedPlanTypes,
      defaultAssigneeEmails: defaultAssigneeEmails.length > 0 ? defaultAssigneeEmails : undefined,
      dueInDays: parseInt(dueInDays),
      tags: selectedTags,
      subtasks: subtasks.filter(s => s.trim()).map(title => ({ title })),
    };

    if (editingTemplate) {
      updateTemplate.mutate({ id: editingTemplate.id, data: data as any });
    } else {
      createTemplate.mutate(data as any);
    }
  };

  const handleSetSubmit = () => {
    if (!tsName) {
      toast({ title: 'Please enter a name', variant: 'destructive' });
      return;
    }

    const data = {
      name: tsName,
      description: tsDescription || undefined,
      triggerType: tsTriggerType,
      triggerRules: tsTriggerRules,
      planTypes: tsPlanTypes,
      active: tsActive,
    };

    if (editingSet) {
      updateTemplateSet.mutate({ id: editingSet.id, data });
    } else {
      createTemplateSet.mutate(data);
    }
  };

  const togglePlanType = (planType: PlanType) => {
    setSelectedPlanTypes((prev) =>
      prev.includes(planType)
        ? prev.filter((p) => p !== planType)
        : [...prev, planType]
    );
  };

  const toggleSetPlanType = (planType: PlanType) => {
    setTsPlanTypes((prev) =>
      prev.includes(planType)
        ? prev.filter((p) => p !== planType)
        : [...prev, planType]
    );
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const onboardingTemplates = allTemplates.filter((t) => t.templateType === 'onboarding');
  const recurringTemplates = allTemplates.filter((t) => t.templateType === 'recurring');
  const customTemplates = allTemplates.filter((t) => t.templateType === 'custom');

  const headerActions = (
    <div className="flex items-center gap-2">
      {/* New Template Set Button */}
      <Dialog open={showSetDialog} onOpenChange={(open) => {
        setShowSetDialog(open);
        if (!open) resetSetForm();
      }}>
        <DialogTrigger asChild>
          <Button variant="outline">
            <FolderPlus className="h-4 w-4 mr-2" />
            New Template Set
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader className="pb-2">
            <DialogTitle>
              {editingSet ? 'Edit Template Set' : 'Create Template Set'}
            </DialogTitle>
            <DialogDescription>
              Template sets group related templates and define when they should be triggered.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2 max-h-[60vh] overflow-y-auto px-1 -mx-1">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={tsName}
                onChange={(e) => setTsName(e.target.value)}
                placeholder="e.g., Website Launch Checklist"
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={tsDescription}
                onChange={(e) => setTsDescription(e.target.value)}
                placeholder="What is this template set for?"
                rows={2}
              />
            </div>

            <div className="space-y-2" data-guide="template-triggers">
              <Label>Trigger Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {TRIGGER_TYPES.map((trigger) => {
                  const Icon = trigger.icon;
                  return (
                    <div
                      key={trigger.value}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                        tsTriggerType === trigger.value
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)]/5'
                          : 'border-slate-200 hover:border-slate-300'
                      )}
                      onClick={() => setTsTriggerType(trigger.value)}
                    >
                      <Icon className={cn(
                        'h-5 w-5 mt-0.5',
                        tsTriggerType === trigger.value ? 'text-[var(--theme-primary)]' : 'text-slate-400'
                      )} />
                      <div>
                        <p className="text-sm font-medium">{trigger.label}</p>
                        <p className="text-xs text-muted-foreground">{trigger.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Trigger Rules based on type */}
            {tsTriggerType === 'new_project' && (
              <div className="space-y-2 p-3 bg-slate-50 rounded-lg">
                <Label className="text-sm font-medium">Trigger Rules</Label>
                <p className="text-xs text-muted-foreground">
                  Select which plan types should trigger this set when a project is created.
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {PLAN_TYPES.map((plan) => (
                    <Badge
                      key={plan.value}
                      variant={tsPlanTypes.includes(plan.value) ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() => toggleSetPlanType(plan.value)}
                    >
                      {plan.label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {tsTriggerType === 'schedule' && (
              <div className="space-y-2 p-3 bg-slate-50 rounded-lg">
                <Label className="text-sm font-medium">Schedule</Label>
                <p className="text-xs text-muted-foreground">
                  Configure when this template set should run automatically.
                </p>
                <Select
                  value={(tsTriggerRules as any)?.schedule || 'monthly'}
                  onValueChange={(v) => setTsTriggerRules({ ...tsTriggerRules, schedule: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly (Monday)</SelectItem>
                    <SelectItem value="monthly">Monthly (1st)</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <div>
                <Label className="text-sm font-medium">Active</Label>
                <p className="text-xs text-muted-foreground">Enable or disable this template set</p>
              </div>
              <Switch checked={tsActive} onCheckedChange={setTsActive} />
            </div>

            <Button onClick={handleSetSubmit} className="w-full">
              {editingSet ? 'Update Template Set' : 'Create Template Set'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Template Button */}
      <Dialog open={showTemplateDialog} onOpenChange={(open) => {
        setShowTemplateDialog(open);
        if (!open) resetTemplateForm();
      }}>
        <DialogTrigger asChild>
          <Button data-guide="create-template">
            <Plus className="h-4 w-4 mr-2" />
            New Template
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader className="pb-2">
            <DialogTitle>
              {editingTemplate ? 'Edit Template' : 'Create Template'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2 max-h-[60vh] overflow-y-auto px-1 -mx-1">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Task description"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Type *</Label>
              <Select value={templateType} onValueChange={(v) => setTemplateType(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="onboarding">Onboarding</SelectItem>
                  <SelectItem value="recurring">Recurring (Monthly)</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Plan Types *</Label>
              <div className="flex flex-wrap gap-2">
                {PLAN_TYPES.map((plan) => (
                  <Badge
                    key={plan.value}
                    variant={selectedPlanTypes.includes(plan.value) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => togglePlanType(plan.value)}
                  >
                    {plan.label}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Default Assignees</Label>
              <div className="flex flex-wrap gap-2 p-2 border rounded-md max-h-32 overflow-y-auto">
                {allUsers.map((user) => (
                  <Badge
                    key={user.id}
                    className="cursor-pointer"
                    variant={defaultAssigneeEmails.includes(user.email) ? 'default' : 'outline'}
                    onClick={() => {
                      if (defaultAssigneeEmails.includes(user.email)) {
                        setDefaultAssigneeEmails(defaultAssigneeEmails.filter(e => e !== user.email));
                      } else {
                        setDefaultAssigneeEmails([...defaultAssigneeEmails, user.email]);
                      }
                    }}
                  >
                    {user.name}
                  </Badge>
                ))}
              </div>
              {defaultAssigneeEmails.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {defaultAssigneeEmails.length} assignee{defaultAssigneeEmails.length !== 1 ? 's' : ''} selected
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Due in Days</Label>
              <Input
                type="number"
                min="1"
                value={dueInDays}
                onChange={(e) => setDueInDays(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Tags</Label>
              <div className="flex flex-wrap gap-2">
                {TAGS.map((tag) => (
                  <Badge
                    key={tag}
                    className={`cursor-pointer ${selectedTags.includes(tag) ? getTagColor(tag) : ''}`}
                    variant={selectedTags.includes(tag) ? 'default' : 'outline'}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>

            <SubtasksEditor subtasks={subtasks} setSubtasks={setSubtasks} />

            <Button onClick={handleTemplateSubmit} className="w-full">
              {editingTemplate ? 'Update Template' : 'Create Template'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Task Templates"
        subtitle="Manage template sets and individual templates"
        actions={headerActions}
      />

      <div className="p-6">
        {/* Template Sets Section */}
        {allTemplateSets.length > 0 && (
          <div className="mb-6" data-guide="template-sets">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
              Template Sets
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allTemplateSets.map((set) => {
                const triggerInfo = TRIGGER_TYPES.find((t) => t.value === set.triggerType);
                const Icon = triggerInfo?.icon || Settings2;
                return (
                  <Card key={set.id} className={cn(!set.active && 'opacity-60')}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            'p-2 rounded-lg',
                            set.active ? 'bg-[var(--theme-primary)]/10 text-[var(--theme-primary)]' : 'bg-slate-100 text-slate-400'
                          )}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{set.name}</CardTitle>
                            <CardDescription className="text-xs">
                              {triggerInfo?.label || set.triggerType}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          {!set.isSystem && (
                            <>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditSetDialog(set)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteTemplateSet.mutate(set.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {set.description && (
                        <p className="text-sm text-muted-foreground mb-2">{set.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <Badge variant={set.active ? 'default' : 'secondary'}>
                          {set._count?.templates || 0} templates
                        </Badge>
                        {set.planTypes.length > 0 && (
                          <div className="flex gap-1">
                            {set.planTypes.slice(0, 2).map((p) => (
                              <Badge key={p} variant="outline" className="text-xs">
                                {p.replace('_', ' ')}
                              </Badge>
                            ))}
                            {set.planTypes.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{set.planTypes.length - 2}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Templates Tabs */}
        <Tabs defaultValue="onboarding">
          <TabsList>
            <TabsTrigger value="onboarding">
              Onboarding ({onboardingTemplates.length})
            </TabsTrigger>
            <TabsTrigger value="recurring">
              Recurring ({recurringTemplates.length})
            </TabsTrigger>
            {customTemplates.length > 0 && (
              <TabsTrigger value="custom">
                Custom ({customTemplates.length})
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="onboarding" className="mt-4 min-h-[300px]">
            <TemplateList
              templates={onboardingTemplates}
              onEdit={openEditTemplateDialog}
              onDelete={(id) => deleteTemplate.mutate(id)}
              allUsers={allUsers}
            />
          </TabsContent>

          <TabsContent value="recurring" className="mt-4 min-h-[300px]">
            <TemplateList
              templates={recurringTemplates}
              onEdit={openEditTemplateDialog}
              onDelete={(id) => deleteTemplate.mutate(id)}
              allUsers={allUsers}
            />
          </TabsContent>

          {customTemplates.length > 0 && (
            <TabsContent value="custom" className="mt-4 min-h-[300px]">
              <TemplateList
                templates={customTemplates}
                onEdit={openEditTemplateDialog}
                onDelete={(id) => deleteTemplate.mutate(id)}
                allUsers={allUsers}
              />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}

// Store column widths outside component to persist across tab switches
const storedColumnWidths = {
  title: 250,
  planTypes: 180,
  assignee: 150,
  dueIn: 80,
  tags: 120,
  actions: 100,
};

// Column order for adjacent resize logic
const columnOrder = ['title', 'planTypes', 'assignee', 'dueIn', 'tags', 'actions'] as const;

function TemplateList({
  templates,
  onEdit,
  onDelete,
  allUsers,
}: {
  templates: TaskTemplate[];
  onEdit: (t: TaskTemplate) => void;
  onDelete: (id: string) => void;
  allUsers: User[];
}) {
  const [columnWidths, setColumnWidths] = useState(storedColumnWidths);
  const [resizing, setResizing] = useState<string | null>(null);
  const startX = useRef(0);
  const startLeftWidth = useRef(0);
  const startRightWidth = useRef(0);
  const rightColumn = useRef<string | null>(null);

  const handleMouseDown = (e: React.MouseEvent, column: string) => {
    e.preventDefault();
    const colIndex = columnOrder.indexOf(column as typeof columnOrder[number]);
    const nextCol = columnOrder[colIndex + 1];
    if (!nextCol) return; // Can't resize the last column

    setResizing(column);
    startX.current = e.clientX;
    startLeftWidth.current = columnWidths[column as keyof typeof columnWidths];
    startRightWidth.current = columnWidths[nextCol as keyof typeof columnWidths];
    rightColumn.current = nextCol;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizing || !rightColumn.current) return;
      const diff = e.clientX - startX.current;

      // Calculate new widths - left column grows/shrinks, right column does opposite
      const newLeftWidth = Math.max(60, startLeftWidth.current + diff);
      const newRightWidth = Math.max(60, startRightWidth.current - diff);

      // Only apply if both columns stay above minimum
      if (newLeftWidth >= 60 && newRightWidth >= 60) {
        setColumnWidths(prev => {
          const updated = {
            ...prev,
            [resizing]: newLeftWidth,
            [rightColumn.current!]: newRightWidth
          };
          // Store widths for persistence
          Object.assign(storedColumnWidths, updated);
          return updated;
        });
      }
    };

    const handleMouseUp = () => {
      setResizing(null);
      rightColumn.current = null;
    };

    if (resizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing]);

  if (templates.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8 bg-white rounded-lg border">
        No templates in this category
      </div>
    );
  }

  const ResizeHandle = ({ column }: { column: string }) => (
    <div
      className="absolute right-0 top-0 bottom-0 flex items-center cursor-col-resize group"
      onMouseDown={(e) => handleMouseDown(e, column)}
    >
      {/* Visible divider line */}
      <div className="w-px h-4 bg-white/40" />
      {/* Wider hover/drag area */}
      <div
        className={cn(
          "absolute -left-1 -right-1 top-0 bottom-0 transition-colors",
          resizing === column ? "bg-white/20" : "group-hover:bg-white/10"
        )}
      />
    </div>
  );

  return (
    <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
      <table className="w-full" style={{ tableLayout: 'fixed' }}>
        <colgroup>
          <col style={{ width: columnWidths.title }} />
          <col style={{ width: columnWidths.planTypes }} />
          <col style={{ width: columnWidths.assignee }} />
          <col style={{ width: columnWidths.dueIn }} />
          <col style={{ width: columnWidths.tags }} />
          <col style={{ width: columnWidths.actions }} />
        </colgroup>
        <thead>
          <tr className="bg-[var(--theme-primary-dark)]">
            <th className="text-center px-4 py-3 text-xs font-medium text-white uppercase tracking-wide relative">
              Title
              <ResizeHandle column="title" />
            </th>
            <th className="text-center px-4 py-3 text-xs font-medium text-white uppercase tracking-wide relative">
              Plan Types
              <ResizeHandle column="planTypes" />
            </th>
            <th className="text-center px-4 py-3 text-xs font-medium text-white uppercase tracking-wide relative">
              Assignee
              <ResizeHandle column="assignee" />
            </th>
            <th className="text-center px-4 py-3 text-xs font-medium text-white uppercase tracking-wide relative">
              Due In
              <ResizeHandle column="dueIn" />
            </th>
            <th className="text-center px-4 py-3 text-xs font-medium text-white uppercase tracking-wide relative">
              Tags
              <ResizeHandle column="tags" />
            </th>
            <th className="text-center px-4 py-3 text-xs font-medium text-white uppercase tracking-wide">Actions</th>
          </tr>
        </thead>
        <tbody>
          {templates.map((template) => (
            <tr
              key={template.id}
              className="border-b last:border-b-0 hover:bg-slate-50 transition-colors"
            >
              <td className="px-4 py-3 overflow-hidden">
                <div className="truncate">
                  <p className="font-medium text-sm truncate">{template.title}</p>
                  {template.description && (
                    <p className="text-xs text-muted-foreground truncate">
                      {template.description}
                    </p>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 overflow-hidden">
                <div className="flex flex-wrap gap-1">
                  {template.planTypes.map((plan) => (
                    <Badge key={plan} variant="outline" className="text-xs">
                      {plan.replace('_', ' ')}
                    </Badge>
                  ))}
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-muted-foreground overflow-hidden">
                {template.defaultAssigneeEmails && template.defaultAssigneeEmails.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {template.defaultAssigneeEmails.map((email, i) => {
                      const user = allUsers.find(u => u.email === email);
                      return (
                        <Badge key={i} variant="outline" className="text-xs">
                          {user?.name || email.split('@')[0]}
                        </Badge>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </td>
              <td className="px-4 py-3 text-sm text-muted-foreground">
                {template.dueInDays} days
              </td>
              <td className="px-4 py-3 overflow-hidden">
                <div className="flex flex-wrap gap-1">
                  {template.tags.map((tag) => (
                    <Badge key={tag} className={getTagColor(tag)} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(template)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => onDelete(template.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
