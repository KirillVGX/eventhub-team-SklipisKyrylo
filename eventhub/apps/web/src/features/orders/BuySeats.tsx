import type { Problem } from "@eventhub/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createOrder, fetchSeats } from "../../api/orders";
import { eventKeys, orderKeys, seatKeys } from "../../api/queryKeys";
import { useAuth } from "../auth/useAuth";
import { ErrorState, titleOf } from "../catalog/states";
import { money } from "./format";
import { SeatMap } from "./SeatMap";

export function BuySeats({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const seatMap = useQuery({ queryKey: seatKeys.map(eventId), queryFn: () => fetchSeats(eventId) });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: seatKeys.map(eventId) }),
      queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) }),
      queryClient.invalidateQueries({ queryKey: orderKeys.all }),
    ]);

  const order = useMutation({
    mutationFn: createOrder,
    onSuccess: async (created) => {
      await refresh();
      navigate(`/orders/${created.id}`);
    },
    onError: (error: unknown) => {
      // зайняті місця прибираємо з вибору й перечитуємо карту
      const taken = (error as Problem).seatIds ?? [];
      setSelected((now) => new Set([...now].filter((id) => !taken.includes(id))));
      void refresh();
    },
  });

  if (seatMap.isPending) return <p>Завантаження карти місць…</p>;
  if (seatMap.isError) return <ErrorState error={seatMap.error} onRetry={() => void seatMap.refetch()} />;
  const { seats } = seatMap.data;
  if (seats.length === 0) return <p className="state">У цієї події немає нумерованих місць.</p>;

  const problem = order.error as Problem | null;
  const total = seats.filter((s) => selected.has(s.id)).reduce((sum, s) => sum + s.price.amount, 0);

  const toggle = (id: string) =>
    setSelected((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // ключ народжується тут, у натисканні: повтор того самого запиту несе той самий ключ
  const buy = () => order.mutate({ eventId, seatIds: [...selected], idempotencyKey: crypto.randomUUID() });

  return (
    <section className="card">
      <h3>Оберіть місця</h3>
      <SeatMap seats={seats} selected={selected} failed={new Set(problem?.seatIds ?? [])} onToggle={toggle} />
      {problem && (
        <p className="state state--error" role="alert">
          {titleOf(problem)}
          {problem.detail ? `. ${problem.detail}` : ""}
        </p>
      )}
      <p>
        Обрано: {selected.size} · разом {money(total)}
      </p>
      {user ? (
        <button onClick={buy} disabled={selected.size === 0 || order.isPending}>
          {order.isPending ? "Бронюємо…" : "Замовити"}
        </button>
      ) : (
        <p>
          <Link to="/login">Увійдіть</Link>, щоб замовити квитки.
        </p>
      )}
    </section>
  );
}
