import { TrainFront } from 'lucide-react';
export default function Loading() {
  return (
    <div className="container-page py-24 flex flex-col items-center justify-center text-center gap-4">
      <div className="h-14 w-14 bg-moss text-forest rounded-2xl flex items-center justify-center animate-pulse">
        <TrainFront size={28} />
      </div>
      <p className="text-muted text-sm">Готуємо інформацію про поїзди...</p>
    </div>
  );
}
