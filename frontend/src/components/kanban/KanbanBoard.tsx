import { useEffect, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, GripVertical, MessageSquare, Paperclip } from "lucide-react";
import type { AssignmentStatus, TaskAssignment } from "../../types";
import { formatDeadlineRelative, STATUS_META, STATUS_ORDER } from "../../utils/format";
import { useToast } from "../ui/Toast";
import { api } from "../../api/client";

function TaskCardContent({
  item,
  onOpen,
  isAdmin,
  dragHandleProps,
  isDragging = false,
}: {
  item: TaskAssignment;
  onOpen: (id: number) => void;
  isAdmin: boolean;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  isDragging?: boolean;
}) {
  const meta = STATUS_META[item.status] || STATUS_META.assigned;

  return (
    <div
      className="glass-kanban-card rounded-2xl p-4 select-none text-white"
      style={
        isDragging
          ? {
              background: meta.colBg,
              border: "1px solid rgba(255, 255, 255, 0.45)",
              boxShadow: `0 18px 42px rgba(0, 0, 0, 0.48), 0 0 28px ${meta.colGlow}`,
            }
          : undefined
      }
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onOpen(item.id)}
          className="flex-1 text-left min-w-0"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{
                backgroundColor: "#FFFFFF",
                boxShadow: `0 0 8px rgba(255, 255, 255, 0.85), 0 0 12px ${meta.dot}`,
              }}
            />
            <span className="text-[11px] font-medium truncate text-white/90">
              {meta.label}
            </span>
          </div>
          <p className="text-[14px] font-semibold leading-snug line-clamp-2 text-white hover:underline">
            {item.task_title}
          </p>
          <p className="text-[12px] mt-1 truncate text-white/80">
            {item.project_name}
            {isAdmin ? ` · ${item.assignee_name}` : ""}
          </p>
        </button>

        {dragHandleProps && (
          <button
            type="button"
            aria-label={`Drag ${item.task_title}`}
            className="p-1.5 rounded-lg shrink-0 cursor-grab active:cursor-grabbing text-white/75 hover:text-white hover:bg-white/15 transition-colors"
            {...dragHandleProps}
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div
        className="mt-3.5 pt-2.5 flex items-center justify-between gap-2 text-[11.5px] text-white/85"
        style={{
          borderTop: "1px solid rgba(255, 255, 255, 0.22)",
        }}
      >
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-white/80" />
          {item.status === "completed" && item.points_awarded !== null
            ? `${item.points_awarded}/${item.max_points} pts`
            : formatDeadlineRelative(item.deadline)}
        </span>
        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
          {item.submission_count > 0 && (
            <span className="inline-flex items-center gap-1 text-white/85">
              <Paperclip className="h-3 w-3" /> {item.submission_count}
            </span>
          )}
          {item.comment_count > 0 && (
            <span className="inline-flex items-center gap-1 text-white/85">
              <MessageSquare className="h-3 w-3" /> {item.comment_count}
            </span>
          )}
          <span className="font-semibold text-white">{item.max_points}p</span>
        </div>
      </div>
    </div>
  );
}

function DraggableCard({
  item,
  onOpen,
  isAdmin,
}: {
  item: TaskAssignment;
  onOpen: (id: number) => void;
  isAdmin: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `assignment-${item.id}`,
    data: { assignment: item },
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskCardContent
        item={item}
        onOpen={onOpen}
        isAdmin={isAdmin}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function DroppableColumn({
  status,
  items,
  onOpen,
  isAdmin,
}: {
  status: AssignmentStatus;
  items: TaskAssignment[];
  onOpen: (id: number) => void;
  isAdmin: boolean;
}) {
  const meta = STATUS_META[status];
  const { isOver, setNodeRef } = useDroppable({
    id: status,
  });

  return (
    <div
      ref={setNodeRef}
      className="glass-kanban-col flex flex-col w-full rounded-2xl p-4 text-white"
      style={{
        background: meta.colBg,
        border: `1px solid ${isOver ? "rgba(255, 255, 255, 0.72)" : meta.colBorder}`,
        boxShadow: isOver
          ? `inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 18px 44px ${meta.colGlow}, 0 0 32px ${meta.colGlow}`
          : `inset 0 1px 0 rgba(255, 255, 255, 0.36), 0 14px 36px ${meta.colGlow}, 0 4px 20px rgba(0, 0, 0, 0.24)`,
        minHeight: "340px",
      }}
    >
      <div className="px-0.5 pb-3 mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-white">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.92)",
              boxShadow: `0 0 10px rgba(255, 255, 255, 0.85)`,
            }}
          />
          {meta.label}
        </span>
        <span
          className="text-[11px] font-semibold min-w-[24px] h-6 px-2 rounded-full inline-flex items-center justify-center tabular-nums text-white"
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.22)",
            border: "1px solid rgba(255, 255, 255, 0.32)",
          }}
        >
          {items.length}
        </span>
      </div>

      <div className="flex flex-col gap-3 flex-1">
        {items.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed py-10 text-center text-xs text-white/80 flex-1 flex items-center justify-center"
            style={{
              borderColor: "rgba(255, 255, 255, 0.28)",
              backgroundColor: "rgba(255, 255, 255, 0.06)",
            }}
          >
            Drop tasks here
          </div>
        ) : (
          items.map((item) => (
            <DraggableCard key={item.id} item={item} onOpen={onOpen} isAdmin={isAdmin} />
          ))
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
  assignments,
  isAdmin,
  onOpen,
  onRefresh,
  visibleStatuses = STATUS_ORDER,
}: {
  assignments: TaskAssignment[];
  isAdmin: boolean;
  onOpen: (id: number) => void;
  onRefresh: () => void;
  visibleStatuses?: AssignmentStatus[];
}) {
  const toast = useToast();
  const [items, setItems] = useState<TaskAssignment[]>(assignments);
  const [activeItem, setActiveItem] = useState<TaskAssignment | null>(null);

  useEffect(() => {
    setItems(assignments);
  }, [assignments]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragStart = (event: DragStartEvent) => {
    const assignment = event.active.data.current?.assignment as TaskAssignment | undefined;
    if (assignment) setActiveItem(assignment);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveItem(null);
    const { active, over } = event;
    if (!over) return;

    const item = active.data.current?.assignment as TaskAssignment | undefined;
    const targetStatus = over.id as AssignmentStatus;
    if (!item || item.status === targetStatus) return;

    // Enforce workflow rules without bypassing submissions, reviews, or declines
    if (targetStatus === "under_review") {
      toast.info("Open the task to submit a validated output URL for review.");
      onOpen(item.id);
      return;
    }
    if (targetStatus === "completed") {
      toast.info(
        isAdmin
          ? "Open the task to approve the submission and calculate final points."
          : "Only an administrator can approve and complete a task."
      );
      if (isAdmin && item.status === "under_review") onOpen(item.id);
      return;
    }
    if (targetStatus === "improvement_required") {
      toast.info(
        isAdmin
          ? "Open the task to provide required improvement feedback."
          : "Only administrators can request improvements."
      );
      if (isAdmin && item.status === "under_review") onOpen(item.id);
      return;
    }
    if (targetStatus === "decline_requested" || targetStatus === "declined") {
      toast.info("Declines require the Request to Decline flow and admin approval.");
      onOpen(item.id);
      return;
    }

    // Immediate visual status & column update, persisted to DB (reverts on failure)
    const previousItems = items;
    setItems((prev) =>
      prev.map((a) => (a.id === item.id ? { ...a, status: targetStatus } : a))
    );

    try {
      await api.post(`/assignments/${item.id}/transition/`, { status: targetStatus });
      toast.success("Task status updated.");
      onRefresh();
    } catch (err) {
      setItems(previousItems);
      toast.error(err instanceof Error ? err.message : "Status change not permitted.");
    }
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
        {visibleStatuses.map((status) => (
          <DroppableColumn
            key={status}
            status={status}
            items={items.filter((a) => a.status === status)}
            onOpen={onOpen}
            isAdmin={isAdmin}
          />
        ))}
      </div>

      <DragOverlay>
        {activeItem ? (
          <div className="w-80">
            <TaskCardContent item={activeItem} onOpen={() => {}} isAdmin={isAdmin} isDragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
