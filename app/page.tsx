'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlayerStats {
  username: string
  avatar: string | null
  currentRank: string
  currentRankImg: string | null
  peakRank: string | null
  peakRankImg: string | null
  mmr: number | null
  mmrDisplay: string | null
  ranked: {
    kd?: number | null
    kdDisplay?: string | null
    winPct?: number | null
    winPctDisplay?: string | null
    kills?: number | null
    wins?: number | null
    losses?: number | null
    timePlayed?: string | null
    headshotPct?: string | null
  }
  overall: {
    kd?: number | null
    kdDisplay?: string | null
    winPct?: number | null
    winPctDisplay?: string | null
    timePlayed?: string | null
    headshotPct?: string | null
  }
  profileUrl: string
  error?: string
  loading?: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getRankTier(rank: string): string {
  const r = rank.toLowerCase()
  if (r.includes('champion')) return 'champion'
  if (r.includes('diamond')) return 'diamond'
  if (r.includes('emerald')) return 'emerald'
  if (r.includes('platinum')) return 'platinum'
  if (r.includes('gold')) return 'gold'
  if (r.includes('silver')) return 'silver'
  if (r.includes('bronze')) return 'bronze'
  if (r.includes('copper')) return 'copper'
  return 'unranked'
}

function getRankColor(rank: string): string {
  const tier = getRankTier(rank)
  switch (tier) {
    case 'champion': return '#f5c842'
    case 'diamond': return '#a78bfa'
    case 'emerald': return '#34d399'
    case 'platinum': return '#67e8f9'
    case 'gold': return '#fbbf24'
    case 'silver': return '#94a3b8'
    case 'bronze': return '#d97706'
    case 'copper': return '#b45309'
    default: return '#6b7280'
  }
}

function getThreatColor(kd: number | null | undefined): string {
  if (kd == null) return '#6b7280'
  if (kd >= 2.0) return '#ef4444'    // scary
  if (kd >= 1.4) return '#f97316'    // solid
  if (kd >= 1.0) return '#eab308'    // average
  if (kd >= 0.6) return '#22c55e'    // beatable
  return '#6b7280'                    // fodder
}

function getThreatLabel(kd: number | null | undefined, rank: string): string {
  if (kd == null) return '?'
  const tier = getRankTier(rank)
  if (kd >= 2.0 || tier === 'champion' || tier === 'diamond') return 'THREAT'
  if (kd >= 1.4 || tier === 'emerald' || tier === 'platinum') return 'SOLID'
  if (kd >= 1.0) return 'AVERAGE'
  if (kd >= 0.6) return 'WEAK'
  return 'BOT'
}

function StatBox({ label, value, color }: { label: string; value: string | null | undefined; color?: string }) {
  return (
    <div style={{
      background: '#0a0c0f',
      border: '1px solid #2a2f38',
      borderRadius: 6,
      padding: '8px 12px',
      textAlign: 'center',
      flex: 1,
    }}>
      <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: color ?? '#e8eaed', fontVariantNumeric: 'tabular-nums' }}>
        {value ?? '—'}
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div style={{
      background: '#111418',
      border: '1px solid #2a2f38',
      borderRadius: 10,
      padding: 20,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#1a1e24' }} />
        <div>
          <div style={{ width: 120, height: 14, background: '#1a1e24', borderRadius: 4, marginBottom: 6 }} />
          <div style={{ width: 80, height: 12, background: '#1a1e24', borderRadius: 4 }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {[1,2,3,4].map(i => <div key={i} style={{ flex: 1, height: 54, background: '#1a1e24', borderRadius: 6 }} />)}
      </div>
    </div>
  )
}

function PlayerCard({ player, index }: { player: PlayerStats; index: number }) {
  const kd = player.ranked?.kd ?? player.overall?.kd
  const kdDisplay = player.ranked?.kdDisplay ?? player.overall?.kdDisplay
  const winPctDisplay = player.ranked?.winPctDisplay ?? player.overall?.winPctDisplay
  const rankColor = getRankColor(player.currentRank)
  const threatColor = getThreatColor(kd)
  const threatLabel = getThreatLabel(kd, player.currentRank)

  if (player.error) {
    return (
      <div className="card-enter" style={{
        animationDelay: `${index * 60}ms`,
        background: '#111418',
        border: '1px solid #2a2f38',
        borderRadius: 10,
        padding: 20,
        opacity: 0.6,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: '#1a1e24',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16,
          }}>?</div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{player.username}</div>
            <div style={{ fontSize: 12, color: '#ef4444' }}>{player.error}</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card-enter" style={{
      animationDelay: `${index * 60}ms`,
      background: '#111418',
      border: `1px solid ${rankColor}33`,
      borderRadius: 10,
      padding: 20,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Rank color accent line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: rankColor,
        opacity: 0.8,
      }} />

      {/* Threat badge */}
      <div style={{
        position: 'absolute', top: 12, right: 12,
        background: `${threatColor}20`,
        border: `1px solid ${threatColor}50`,
        borderRadius: 4,
        padding: '2px 8px',
        fontSize: 10,
        fontWeight: 700,
        color: threatColor,
        letterSpacing: '0.1em',
      }}>{threatLabel}</div>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          {player.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={player.avatar} alt="" width={40} height={40} style={{ borderRadius: '50%', border: `2px solid ${rankColor}` }} />
          ) : (
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: '#1a1e24',
              border: `2px solid ${rankColor}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 700, color: rankColor,
            }}>{player.username[0]?.toUpperCase()}</div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <a href={player.profileUrl} target="_blank" rel="noopener noreferrer" style={{
            fontWeight: 700, fontSize: 14, color: '#e8eaed',
            textDecoration: 'none', display: 'block', marginBottom: 2,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}
            onMouseEnter={e => (e.currentTarget.style.color = '#00b4d8')}
            onMouseLeave={e => (e.currentTarget.style.color = '#e8eaed')}
          >
            {player.username}
          </a>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {player.currentRankImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={player.currentRankImg} alt="" width={18} height={18} />
            )}
            <span style={{ fontSize: 12, color: rankColor, fontWeight: 600 }}>{player.currentRank}</span>
            {player.mmrDisplay && (
              <span style={{ fontSize: 11, color: '#6b7280' }}>• {player.mmrDisplay} MMR</span>
            )}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 8, marginBottom: player.peakRank ? 10 : 0 }}>
        <StatBox label="K/D" value={kdDisplay} color={getThreatColor(kd)} />
        <StatBox label="Win %" value={winPctDisplay} />
        <StatBox label="HS %" value={player.ranked?.headshotPct ?? player.overall?.headshotPct} />
        <StatBox label="Time" value={player.overall?.timePlayed ?? player.ranked?.timePlayed} />
      </div>

      {/* Peak rank */}
      {player.peakRank && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '6px 10px',
          background: '#0a0c0f',
          borderRadius: 6,
          border: '1px solid #2a2f38',
          marginTop: 8,
        }}>
          <span style={{ fontSize: 11, color: '#6b7280', marginRight: 2 }}>PEAK</span>
          {player.peakRankImg && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={player.peakRankImg} alt="" width={16} height={16} />
          )}
          <span style={{ fontSize: 12, fontWeight: 600, color: getRankColor(player.peakRank) }}>
            {player.peakRank}
          </span>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Home() {
  const [apiKey, setApiKey] = useState('')
  const [savedApiKey, setSavedApiKey] = useState('')
  const [showKeyInput, setShowKeyInput] = useState(false)
  const [players, setPlayers] = useState<PlayerStats[]>([])
  const [scanning, setScanning] = useState(false)
  const [scanStatus, setScanStatus] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [usernames, setUsernames] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  // Load saved API key
  useEffect(() => {
    const saved = localStorage.getItem('r6_trn_key') ?? ''
    setSavedApiKey(saved)
    setApiKey(saved)
  }, [])

  const saveKey = () => {
    localStorage.setItem('r6_trn_key', apiKey)
    setSavedApiKey(apiKey)
    setShowKeyInput(false)
  }

  const processImage = useCallback(async (file: File) => {
    if (!savedApiKey && !apiKey) {
      setShowKeyInput(true)
      return
    }
    const key = savedApiKey || apiKey

    setScanning(true)
    setScanStatus('Reading image...')
    setPlayers([])
    setUsernames([])

    // Preview
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)

    // Convert to base64
    const b64 = await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = (e) => {
        const result = e.target?.result as string
        resolve(result.split(',')[1])
      }
      r.onerror = reject
      r.readAsDataURL(file)
    })

    const mediaType = file.type as 'image/png' | 'image/jpeg' | 'image/webp'

    // Step 1: Extract gamertags
    setScanStatus('Scanning for gamertags...')
    let names: string[] = []
    try {
      const scanRes = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: b64, mediaType }),
      })
      const scanData = await scanRes.json()
      names = scanData.usernames ?? []
    } catch {
      setScanStatus('Failed to scan image')
      setScanning(false)
      return
    }

    if (names.length === 0) {
      setScanStatus('No gamertags found — try a clearer screenshot')
      setScanning(false)
      return
    }

    setUsernames(names)
    setScanStatus(`Found ${names.length} player${names.length > 1 ? 's' : ''} — fetching stats...`)

    // Step 2: Initialize skeleton cards
    const initial: PlayerStats[] = names.map(name => ({
      username: name,
      avatar: null,
      currentRank: 'Loading...',
      currentRankImg: null,
      peakRank: null,
      peakRankImg: null,
      mmr: null,
      mmrDisplay: null,
      ranked: {},
      overall: {},
      profileUrl: '',
      loading: true,
    }))
    setPlayers(initial)

    // Step 3: Fetch stats for each player concurrently
    const results = await Promise.allSettled(
      names.map(async (username) => {
        const res = await fetch(`/api/stats?username=${encodeURIComponent(username)}`, {
          headers: { 'x-trn-api-key': key },
        })
        if (!res.ok) {
          const err = await res.json()
          return { username, error: err.error ?? 'Not found', loading: false, avatar: null, currentRank: 'Unknown', currentRankImg: null, peakRank: null, peakRankImg: null, mmr: null, mmrDisplay: null, ranked: {}, overall: {}, profileUrl: '' }
        }
        const data = await res.json()
        return { ...data, loading: false }
      })
    )

    const finalPlayers = results.map((r) => {
      if (r.status === 'fulfilled') return r.value
      return { username: '?', error: 'Request failed', loading: false, avatar: null, currentRank: 'Unknown', currentRankImg: null, peakRank: null, peakRankImg: null, mmr: null, mmrDisplay: null, ranked: {}, overall: {}, profileUrl: '' }
    })

    setPlayers(finalPlayers as PlayerStats[])
    setScanStatus(`${names.length} player${names.length > 1 ? 's' : ''} loaded`)
    setScanning(false)
  }, [savedApiKey, apiKey])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) processImage(file)
  }, [processImage])

  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items ?? [])
    const img = items.find(i => i.type.startsWith('image/'))
    if (img) {
      const file = img.getAsFile()
      if (file) processImage(file)
    }
  }, [processImage])

  useEffect(() => {
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handlePaste])

  const sortedPlayers = [...players].sort((a, b) => {
    const kdA = a.ranked?.kd ?? a.overall?.kd ?? 0
    const kdB = b.ranked?.kd ?? b.overall?.kd ?? 0
    return (kdB as number) - (kdA as number)
  })

  return (
    <div style={{ minHeight: '100vh', background: '#0a0c0f' }}>
      {scanning && <div className="scan-line" />}

      {/* Header */}
      <header style={{
        borderBottom: '1px solid #2a2f38',
        padding: '0 24px',
        height: 56,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        background: '#0a0c0fa0',
        backdropFilter: 'blur(12px)',
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* R6 hex logo */}
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <polygon points="14,2 25,8 25,20 14,26 3,20 3,8" stroke="#00b4d8" strokeWidth="1.5" fill="#00b4d815"/>
            <text x="14" y="19" textAnchor="middle" fill="#00b4d8" fontSize="12" fontWeight="700" fontFamily="monospace">R6</text>
          </svg>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#e8eaed', letterSpacing: '0.05em' }}>LOBBY SCANNER</div>
            <div style={{ fontSize: 10, color: '#6b7280', letterSpacing: '0.1em' }}>RAINBOW SIX SIEGE</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {scanStatus && (
            <span style={{ fontSize: 12, color: '#6b7280' }}>{scanStatus}</span>
          )}
          <button
            onClick={() => setShowKeyInput(v => !v)}
            style={{
              padding: '6px 12px',
              background: savedApiKey ? '#1a1e24' : '#00b4d820',
              border: `1px solid ${savedApiKey ? '#2a2f38' : '#00b4d8'}`,
              borderRadius: 6,
              color: savedApiKey ? '#6b7280' : '#00b4d8',
              fontSize: 12,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>{savedApiKey ? '🔑 API Key Set' : '⚠ Set API Key'}</span>
          </button>
        </div>
      </header>

      {/* API Key modal */}
      {showKeyInput && (
        <div style={{
          position: 'fixed', inset: 0, background: '#000000a0', zIndex: 50,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }} onClick={e => { if (e.target === e.currentTarget) setShowKeyInput(false) }}>
          <div style={{
            background: '#111418', border: '1px solid #2a2f38',
            borderRadius: 12, padding: 32, width: 440, maxWidth: '90vw',
          }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Tracker Network API Key</div>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20, lineHeight: 1.6 }}>
              Get a free API key at{' '}
              <a href="https://tracker.gg/developers" target="_blank" rel="noopener noreferrer"
                style={{ color: '#00b4d8' }}>tracker.gg/developers</a>.
              Free tier = 100 requests/day. Saved locally in your browser.
            </p>
            <input
              type="text"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="Paste your TRN API key..."
              style={{
                width: '100%', padding: '10px 14px',
                background: '#0a0c0f', border: '1px solid #2a2f38',
                borderRadius: 8, color: '#e8eaed', fontSize: 14,
                marginBottom: 14, outline: 'none',
                fontFamily: 'monospace',
              }}
              onKeyDown={e => { if (e.key === 'Enter') saveKey() }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowKeyInput(false)} style={{
                flex: 1, padding: '10px', background: 'transparent',
                border: '1px solid #2a2f38', borderRadius: 8,
                color: '#6b7280', cursor: 'pointer', fontSize: 14,
              }}>Cancel</button>
              <button onClick={saveKey} style={{
                flex: 1, padding: '10px', background: '#00b4d8',
                border: 'none', borderRadius: 8,
                color: '#0a0c0f', fontWeight: 700, cursor: 'pointer', fontSize: 14,
              }}>Save Key</button>
            </div>
          </div>
        </div>
      )}

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>

        {/* Upload area */}
        {players.length === 0 && (
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={dragOver ? 'drop-zone-active' : ''}
            style={{
              border: `2px dashed ${dragOver ? '#00b4d8' : '#2a2f38'}`,
              borderRadius: 16,
              padding: '60px 40px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s',
              background: dragOver ? '#00b4d808' : 'transparent',
              marginBottom: 40,
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 16 }}>
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none" style={{ margin: '0 auto' }}>
                <rect width="56" height="56" rx="12" fill="#1a1e24"/>
                <path d="M20 36V32C20 28.686 22.686 26 26 26H30" stroke="#00b4d8" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M36 26L36 22M36 22L32 26M36 22L40 26" stroke="#00b4d8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <rect x="18" y="18" width="20" height="14" rx="2" stroke="#2a2f38" strokeWidth="1.5"/>
                <circle cx="24" cy="24" r="2" fill="#2a2f38"/>
                <path d="M18 28L22 24L26 27L30 23L38 28" stroke="#2a2f38" strokeWidth="1" strokeLinecap="round"/>
              </svg>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#e8eaed', marginBottom: 8 }}>
              Drop lobby screenshot here
            </div>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 24 }}>
              or paste with Ctrl+V · or click to browse
            </div>
            <div style={{
              display: 'inline-block',
              padding: '10px 24px',
              background: '#00b4d815',
              border: '1px solid #00b4d840',
              borderRadius: 8,
              color: '#00b4d8',
              fontSize: 13,
              fontWeight: 600,
            }}>
              Browse Files
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) processImage(f) }}
            />
          </div>
        )}

        {/* Scanning state with preview */}
        {scanning && preview && (
          <div style={{ marginBottom: 32 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%', background: '#00b4d8',
                animation: 'pulse 1s ease-in-out infinite',
              }} />
              <span style={{ fontSize: 13, color: '#00b4d8', fontWeight: 600 }}>{scanStatus}</span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" style={{ maxWidth: 400, maxHeight: 300, objectFit: 'contain', borderRadius: 8, border: '1px solid #2a2f38', opacity: 0.6 }} />
          </div>
        )}

        {/* Results header */}
        {players.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
                Lobby — {usernames.length} Players
              </div>
              <div style={{ fontSize: 13, color: '#6b7280' }}>
                Sorted by K/D ratio · Ranked stats shown where available
              </div>
            </div>
            <button
              onClick={() => {
                setPlayers([])
                setUsernames([])
                setPreview(null)
                setScanStatus('')
              }}
              style={{
                padding: '8px 16px',
                background: 'transparent',
                border: '1px solid #2a2f38',
                borderRadius: 8,
                color: '#6b7280',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              New Scan
            </button>
          </div>
        )}

        {/* Player grid */}
        {players.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}>
            {scanning
              ? usernames.map((_, i) => <SkeletonCard key={i} />)
              : sortedPlayers.map((player, i) => (
                  <PlayerCard key={player.username + i} player={player} index={i} />
                ))
            }
          </div>
        )}

        {/* Legend */}
        {!scanning && players.length > 0 && (
          <div style={{
            display: 'flex', gap: 16, marginTop: 32, flexWrap: 'wrap',
            padding: '14px 18px',
            background: '#111418',
            borderRadius: 8,
            border: '1px solid #2a2f38',
          }}>
            <span style={{ fontSize: 12, color: '#6b7280', marginRight: 8 }}>K/D THREAT LEVELS</span>
            {[
              { label: 'THREAT', color: '#ef4444', desc: '2.0+' },
              { label: 'SOLID', color: '#f97316', desc: '1.4+' },
              { label: 'AVERAGE', color: '#eab308', desc: '1.0+' },
              { label: 'WEAK', color: '#22c55e', desc: '0.6+' },
              { label: 'BOT', color: '#6b7280', desc: 'Below 0.6' },
            ].map(t => (
              <div key={t.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: t.color }} />
                <span style={{ fontSize: 12, color: t.color, fontWeight: 600 }}>{t.label}</span>
                <span style={{ fontSize: 11, color: '#6b7280' }}>{t.desc}</span>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {players.length === 0 && !scanning && (
          <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
            Stats powered by{' '}
            <a href="https://tracker.gg" target="_blank" rel="noopener noreferrer" style={{ color: '#00b4d8' }}>
              Tracker Network
            </a>
            {' '}· Vision by Claude · Requires a free{' '}
            <a href="https://tracker.gg/developers" target="_blank" rel="noopener noreferrer" style={{ color: '#00b4d8' }}>
              TRN API key
            </a>
          </p>
        )}
      </main>
    </div>
  )
}
