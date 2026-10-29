export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

export function formatLogId(id: number): string {
  return `LOG_${String(id).padStart(3, '0')}`;
}
