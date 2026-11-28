import {useSortable} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';
import {GripVertical, X} from 'lucide-react';
import React from 'react';
import {LabelImageItem} from '../types/image';
import {formatFileSize} from '../utils/validation';

interface ImageCardProps {
  item: LabelImageItem;
  index: number;
  onRemove: (id: string) => void;
  isDragOverlay?: boolean;
}

export const ImageCard: React.FC<ImageCardProps> = ({
  item,
  index,
  onRemove,
  isDragOverlay = false,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({id: item.id, disabled: isDragOverlay});

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`group relative flex flex-col overflow-hidden rounded-xl border bg-white transition-shadow ${
        isDragging
          ? 'z-10 border-orange-400 opacity-40'
          : isDragOverlay
            ? 'border-orange-500 shadow-xl ring-2 ring-orange-500/20'
            : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Top control strip with order index, drag grip, and delete button */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-2.5 py-2">
        <div
          {...attributes}
          {...listeners}
          className="flex min-w-0 flex-1 cursor-grab items-center gap-1.5 active:cursor-grabbing"
          title="Kéo để thay đổi thứ tự in"
        >
          <GripVertical className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-600" />
          <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
            #{index + 1}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(item.id);
          }}
          aria-label={`Xóa ảnh ${item.name}`}
          title="Xóa ảnh này"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Thumbnail container (draggable as well) */}
      <div
        {...attributes}
        {...listeners}
        className="flex aspect-[4/5] w-full cursor-grab items-center justify-center bg-slate-50 p-2.5 active:cursor-grabbing"
      >
        <img
          src={item.previewUrl}
          alt={item.name}
          draggable={false}
          loading="lazy"
          className="max-h-full max-w-full rounded-sm object-contain select-none"
        />
      </div>

      {/* File info footer */}
      <div className="border-t border-slate-100 px-3 py-2.5">
        <p
          className="truncate text-xs font-medium text-slate-800"
          title={item.name}
        >
          {item.name}
        </p>
        <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
          {item.width} × {item.height} px · {formatFileSize(item.fileSize)}
        </p>
      </div>
    </article>
  );
};
