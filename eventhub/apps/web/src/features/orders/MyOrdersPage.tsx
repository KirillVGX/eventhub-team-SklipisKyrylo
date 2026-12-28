import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { fetchOrders } from "../../api/orders";
import { orderKeys } from "../../api/queryKeys";
import { ErrorState } from "../catalog/states";
import { money, STATUS_LABEL } from "./format";

export function MyOrdersPage() {
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: orderKeys.all, queryFn: fetchOrders });

  if (isPending) return <p>Завантаження…</p>;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <h2>Мої замовлення</h2>
      {data.length === 0 && <p className="state">Замовлень ще немає.</p>}
      {data.map((order) => (
        <article key={order.id} className="card">
          <h3>
            <Link to={`/orders/${order.id}`}>{order.eventTitle}</Link>
          </h3>
          <p>
            {STATUS_LABEL[order.status]} · квитків: {order.items.length} · {money(order.total.amount)} ·{" "}
            {new Date(order.createdAt).toLocaleString("uk-UA")}
          </p>
        </article>
      ))}
    </>
  );
}
