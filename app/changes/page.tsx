import type { Metadata } from "next";
import { getPublicChanges } from "@/lib/public-changes";
import { ScheduleChanges } from "@/components/schedule-changes";
export const metadata: Metadata = { title: "Зміни розкладу" };
export const dynamic = "force-dynamic";
export default async function ChangesPage() {
  const changes = await getPublicChanges().catch(() => null);
  return (
    <div className="container-page py-10">
      <div className="eyebrow">Актуальні повідомлення</div>
      <h1 className="section-heading mt-2">Зміни в розкладі</h1>
      <p className="text-sm text-muted mt-3 mb-7">
        Відкрийте повідомлення, щоб побачити змінені зупинки й години та перейти
        до офіційного джерела. Показано чинні повідомлення та зміни на найближчі
        7 днів.
      </p>
      {changes === null ? (
        <div className="surface border-amber-200 bg-amber-50 p-7 text-sm text-amber-950">
          <h2 className="text-base font-bold">
            Сервіс даних тимчасово недоступний
          </h2>
          <p className="mt-2 max-w-2xl leading-6">
            Не вдалося отримати повідомлення з бази даних. Це не означає, що
            змін у розкладі немає — спробуйте оновити сторінку пізніше.
          </p>
        </div>
      ) : changes.length ? (
        <ScheduleChanges notices={changes} full />
      ) : (
        <div className="surface p-7 text-sm text-muted">
          Підтверджених актуальних змін у наявних даних немає.
        </div>
      )}
    </div>
  );
}
