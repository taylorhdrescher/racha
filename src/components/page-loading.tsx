/** Esqueleto mostrado enquanto a página busca os dados no servidor. */
export function PageLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Carregando">
      <div className="h-9 w-64 rounded-lg bg-zinc-200" />
      <div className="h-32 rounded-2xl bg-zinc-200" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-24 rounded-2xl bg-zinc-200" />
        <div className="h-24 rounded-2xl bg-zinc-200" />
      </div>
    </div>
  );
}
