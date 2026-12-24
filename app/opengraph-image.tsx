import { ImageResponse } from 'next/og';

export const alt = 'PIXELFORGETH — 100% Client-Side File Forge';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const anvilRows: string[][] = [
  ['#1d1f29', '#1d1f29', '#ffd780', '#1d1f29', '#99ff88'],
  ['#a7b1c1', '#ffffff', '#ffffff', '#ffffff', '#a7b1c1'],
  ['#1d1f29', '#6b7280', '#8b95a5', '#6b7280', '#1d1f29'],
  ['#a7b1c1', '#a7b1c1', '#a7b1c1', '#a7b1c1', '#a7b1c1'],
  ['#4b5563', '#4b5563', '#4b5563', '#4b5563', '#4b5563'],
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#1d1f29',
          color: '#f8fafc',
          padding: '56px 64px',
          border: '12px solid #36384a',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {anvilRows.map((row, rowIndex) => (
                <div key={rowIndex} style={{ display: 'flex', gap: '4px' }}>
                  {row.map((color, colIndex) => (
                    <div
                      key={colIndex}
                      style={{ width: 16, height: 16, backgroundColor: color }}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#ffd780',
                color: '#1d1f29',
                padding: '12px 20px',
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              16-BIT FILE FORGE
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              border: '3px solid #99ff88',
              color: '#99ff88',
              padding: '12px 20px',
              fontSize: 20,
              letterSpacing: 2,
            }}
          >
            100% CLIENT-SIDE
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 104,
              fontWeight: 700,
              letterSpacing: 6,
              color: '#ffd780',
              lineHeight: 1,
            }}
          >
            PIXELFORGETH
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: '#e2e8f0', letterSpacing: 1 }}>
            Images · PDF · Video — forged in your browser
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ display: 'flex', width: 120, height: 12, backgroundColor: '#ffd780' }} />
            <div style={{ display: 'flex', width: 120, height: 12, backgroundColor: '#42a5f5' }} />
            <div style={{ display: 'flex', width: 120, height: 12, backgroundColor: '#7ee4e3' }} />
            <div style={{ display: 'flex', width: 120, height: 12, backgroundColor: '#99ff88' }} />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 22,
              color: '#a7b1c1',
            }}
          >
            <div style={{ display: 'flex' }}>NO UPLOADS · NO ACCOUNTS · NO TRACKING</div>
            <div style={{ display: 'flex', color: '#7ee4e3' }}>pixelforgeth.com</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
