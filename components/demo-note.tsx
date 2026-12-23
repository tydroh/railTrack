import { TriangleAlert } from 'lucide-react';
export function DemoNote({ small = false }: { small?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-[#ECD9B1] bg-[#FFF8E9] text-[#7C5E29] flex gap-3 ${small ? 'text-xs p-3' : 'text-sm p-4'}`}
    >
      <TriangleAlert className="shrink-0 mt-0.5" size={18} />
      <span>
        <strong>Демонстраційні дані.</strong> Початкові рейси DEMO-* і час руху вигадані для
        перевірки системи. Не використовуйте їх для реальних поїздок. Адміністратор може імпортувати
        підтверджений розклад.
      </span>
    </div>
  );
}
