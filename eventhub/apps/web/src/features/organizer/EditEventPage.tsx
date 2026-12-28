import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchOwnEvent, updateEvent } from "../../api/organizer";
import { eventKeys, organizerKeys } from "../../api/queryKeys";
import { ErrorState, EventListSkeleton, titleOf } from "../catalog/states";

export function EditEventPage() {
  const { eventId = "" } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: organizerKeys.detail(eventId),
    queryFn: () => fetchOwnEvent(eventId),
  });
  const save = useMutation({
    mutationFn: (body: { title: string; description: string }) => updateEvent(eventId, body),
    // інвалідація за префіксом: оновляться і списки, і сторінка події
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
      void queryClient.invalidateQueries({ queryKey: organizerKeys.all });
    },
  });

  if (isPending) return <EventListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    save.mutate({ title: String(form.get("title")), description: String(form.get("description")) });
  }

  return (
    <>
      <p>
        <Link to="/organizer">← Мої події</Link>
      </p>
      <form className="card auth" onSubmit={submit}>
        <h2>Редагування події</h2>
        <input name="title" aria-label="Назва" defaultValue={data.title} minLength={3} maxLength={200} required />
        <textarea name="description" aria-label="Опис" defaultValue={data.description ?? ""} maxLength={2000} rows={4} />
        <button disabled={save.isPending}>Зберегти</button>
        {save.isSuccess && <p>Збережено</p>}
        {save.isError && <p role="alert">{titleOf(save.error)}</p>}
      </form>
    </>
  );
}
