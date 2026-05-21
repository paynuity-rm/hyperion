export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="p-8">
      <div className="max-w-md border rounded-lg p-6 bg-card text-card-foreground shadow-sm">
        <h2 className="text-xl font-semibold mb-2">{title}</h2>
        <p className="text-muted-foreground">This page has not been implemented yet.</p>
      </div>
    </div>
  );
}
