import type { Order } from "@eventhub/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { cancelOrder, fetchOrder } from "../../api/orders";
import { eventKeys, orderKeys, seatKeys } from "../../api/queryKeys";
import { ErrorState, titleOf } from "../catalog/states";
import { money, STATUS_LABEL } from "./format";
import { useCountdown } from "./useCountdown";

function Countdown({ deadline }: { deadline: string }) {
  const seconds = useCountdown(deadline);
  if (seconds === 0) return <p className="state">Час резерву вийшов.</p>;
  return (
    <p className="countdown">
      Місця тримаються ще {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </p>
  );
}

function Details({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => cancelOrder(order.id),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: orderKeys.all }),
        queryClient.invalidateQueries({ queryKey: seatKeys.map(order.eventId) }),
        queryClient.invalidateQueries({ queryKey: eventKeys.detail(order.eventId) }),
      ]),
  });

  return (
    <article className="card">
      <h2>{order.eventTitle}</h2>
      <p>Замовлення: {STATUS_LABEL[order.status]}</p>
      <ul>
        {order.items.map((i) => (
          <li key={i.seatId}>
            Ряд {i.rowLabel}, місце {i.number} — {money(i.price.amount)}
          </li>
        ))}
      </ul>
      <p>
        <strong>Разом: {money(order.total.amount)}</strong>
      </p>
      {order.status === "PENDING" && (
        <>
          <Countdown deadline={order.holdExpiresAt} />
          <button onClick={() => cancel.mutate()} disabled={cancel.isPending}>
            Скасувати
          </button>
        </>
      )}
      {cancel.isError && (
        <p className="state state--error" role="alert">
          {titleOf(cancel.error)}
        </p>
      )}
    </article>
  );
}

export function OrderPage() {
  const { orderId = "" } = useParams<{ orderId: string }>();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => fetchOrder(orderId),
  });

  return (
    <>
      <p>
        <Link to="/orders">← Мої замовлення</Link>
      </p>
      {isPending ? (
        <p>Завантаження…</p>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Details order={data} />
      )}
    </>
  );
}
