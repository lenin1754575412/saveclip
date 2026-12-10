import { addEntry, filterEntries } from '../historyPolicy';

describe('addEntry', () => {
  it('pone lo más reciente primero y reemplaza duplicados por id', () => {
    let entries: { id: string; title?: string }[] = [];
    entries = addEntry(entries, { id: 'a', title: 'uno' }, 10);
    entries = addEntry(entries, { id: 'b', title: 'dos' }, 10);
    entries = addEntry(entries, { id: 'a', title: 'uno v2' }, 10);
    expect(entries.map((e) => e.id)).toEqual(['a', 'b']);
    expect(entries[0]!.title).toBe('uno v2');
  });
  it('respeta el máximo de entradas descartando las más antiguas', () => {
    let entries: { id: string }[] = [];
    for (let i = 0; i < 25; i += 1) entries = addEntry(entries, { id: String(i) }, 20);
    expect(entries.length).toBe(20);
    expect(entries[0]!.id).toBe('24');
  });
});

describe('filterEntries', () => {
  const entries = [
    { id: '1', title: 'Receta Ramen', platform: 'instagram', mediaType: 'video' },
    { id: '2', title: 'Supercar Drift', platform: 'youtube', mediaType: 'audio' },
    { id: '3', title: 'Ramen en casa', platform: 'youtube', mediaType: 'video' },
  ];
  it('filtra por texto sin distinguir mayúsculas', () => {
    expect(filterEntries(entries, { query: 'RAMEN' }).map((e) => e.id)).toEqual(['1', '3']);
  });
  it('filtra por plataforma y combina con el texto', () => {
    expect(filterEntries(entries, { platform: 'youtube' }).map((e) => e.id)).toEqual(['2', '3']);
    expect(
      filterEntries(entries, { platform: 'youtube', query: 'ramen' }).map((e) => e.id),
    ).toEqual(['3']);
  });
  it('sin filtros devuelve todo', () => {
    expect(filterEntries(entries).length).toBe(3);
  });
  it('filtra por audio o video y combina con la plataforma', () => {
    expect(filterEntries(entries, { mediaType: 'audio' }).map((e) => e.id)).toEqual(['2']);
    expect(filterEntries(entries, { platform: 'youtube', mediaType: 'video' }).map((e) => e.id)).toEqual(['3']);
  });
  it('trata las entradas antiguas sin tipo como videos', () => {
    const legacy = [{ id: 'legacy', title: 'Video antiguo', platform: 'youtube' }];
    expect(filterEntries(legacy, { mediaType: 'video' })).toEqual(legacy);
    expect(filterEntries(legacy, { mediaType: 'audio' })).toEqual([]);
  });
});
