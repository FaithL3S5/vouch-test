import { useState } from 'react';
import { fetchHandover, fetchSampleFeed, type HotelFeed } from './api/handover-api';
import { HandoverView } from './components/HandoverView';
import { RequestStatus } from './components/RequestStatus';
import { useRequest } from './hooks/useRequest';

export function App() {
  const [chosenDate, setChosenDate] = useState<string | null>(null);
  const sample = useRequest('sample', fetchSampleFeed);
  const feed = sample.request.status === 'ready' ? sample.request.data : null;
  const morningDate = chosenDate ?? (feed ? latestEventDate(feed) : '');
  const handover = useRequest(feed && morningDate ? morningDate : null, (signal) =>
    fetchHandover(feed!, morningDate, signal),
  );
  const active = feed ? handover : sample;

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1>Night-shift handover</h1>
          <p className="muted">{feed?.hotel.name ?? 'Loading hotel'}</p>
        </div>
        <label className="date-picker">
          Morning of
          <input
            type="date"
            value={morningDate}
            disabled={!feed}
            onChange={({ target }) => target.value && setChosenDate(target.value)}
          />
        </label>
      </header>
      {handover.request.status === 'ready' ? (
        <HandoverView handover={handover.request.data} />
      ) : (
        <RequestStatus
          errorMessage={active.request.status === 'failed' ? active.request.message : null}
          onRetry={active.retry}
        />
      )}
    </main>
  );
}

function latestEventDate({ events }: HotelFeed): string {
  return events.map(({ timestamp }) => timestamp.slice(0, 10)).sort().at(-1) ?? '';
}
