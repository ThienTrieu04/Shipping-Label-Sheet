import {
  closestCenter,
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import {ArrowDownUp, Images} from 'lucide-react';
import React, {useState} from 'react';
import {LabelImageItem} from '../types/image';
import {ImageCard} from './ImageCard';

interface ImageGridProps {
  images: LabelImageItem[];
  onReorder: (activeId: string, overId: string) => void;
  onRemove: (id: string) => void;
}

export const ImageGrid: React.FC<ImageGridProps> = ({
  images,
  onReorder,
  onRemove,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const activeIndex = activeId
    ? images.findIndex((item) => item.id === activeId)
    : -1;
  const activeItem = activeIndex >= 0 ? images[activeIndex] : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const {active, over} = event;
    setActiveId(null);
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  if (images.length === 0) {
    return (
      <section
        aria-label="Danh sách ảnh đơn hàng"
        className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
          <Images className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">
          Chưa có ảnh đơn hàng nào
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-slate-500">
          Dán ảnh chụp từ Zalo, Snipping Tool bằng{' '}
          <span className="font-medium text-slate-700">Ctrl + V</span> hoặc tải
          nhiều file ảnh nhãn vận chuyển cùng lúc để bắt đầu ghép trang A4.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Danh sách ảnh đơn hàng" className="@container space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Danh sách nhãn vận chuyển
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            ({images.length} ảnh)
          </span>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <ArrowDownUp className="h-3.5 w-3.5 text-slate-400" />
          <span>Kéo thả để sắp xếp đúng thứ tự in PDF</span>
        </p>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext
          items={images.map((item) => item.id)}
          strategy={rectSortingStrategy}
        >
          <div className="grid grid-cols-2 gap-3.5 @md:grid-cols-3 @xl:grid-cols-4">
            {images.map((item, index) => (
              <ImageCard
                key={item.id}
                item={item}
                index={index}
                onRemove={onRemove}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeItem ? (
            <ImageCard
              item={activeItem}
              index={activeIndex}
              onRemove={() => {}}
              isDragOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
};
