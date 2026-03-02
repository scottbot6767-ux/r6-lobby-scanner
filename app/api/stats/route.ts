import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const username = req.nextUrl.searchParams.get('username')
  const apiKey = req.headers.get('x-trn-api-key')

  if (!username) return NextResponse.json({ error: 'No username' }, { status: 400 })
  if (!apiKey) return NextResponse.json({ error: 'No TRN API key' }, { status: 401 })

  try {
    const encodedName = encodeURIComponent(username)
    const url = `https://public-api.tracker.gg/v2/r6siege/standard/profile/ubi/${encodedName}`

    const res = await fetch(url, {
      headers: {
        'TRN-Api-Key': apiKey,
        'User-Agent': 'R6LobbyScanner/1.0',
        'Accept': 'application/json',
      },
      next: { revalidate: 300 }, // cache 5 min
    })

    if (res.status === 404) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }

    if (res.status === 429) {
      return NextResponse.json({ error: 'Rate limited — try again shortly' }, { status: 429 })
    }

    if (!res.ok) {
      const text = await res.text()
      console.error(`TRN API error for ${username}:`, res.status, text)
      return NextResponse.json({ error: `API error: ${res.status}` }, { status: res.status })
    }

    const data = await res.json()
    const profile = data?.data

    if (!profile) {
      return NextResponse.json({ error: 'No data returned' }, { status: 404 })
    }

    // Extract the stats we care about from the ranked segment
    const segments = profile.segments || []
    const overallSeg = segments.find((s: { type: string }) => s.type === 'overview') || segments[0]
    const rankedSeg = segments.find((s: { type: string; attributes?: { playlist?: string } }) =>
      s.type === 'playlist' && s.attributes?.playlist === 'ranked'
    )

    const getStats = (seg: { stats?: Record<string, { value?: number; displayValue?: string }> } | null) => {
      if (!seg?.stats) return {}
      const s = seg.stats
      return {
        kd: s.kd?.value ?? s.kdRatio?.value ?? null,
        kdDisplay: s.kd?.displayValue ?? s.kdRatio?.displayValue ?? null,
        winPct: s.wlRatio?.value ?? null,
        winPctDisplay: s.wlRatio?.displayValue ?? null,
        kills: s.kills?.value ?? null,
        wins: s.wins?.value ?? null,
        losses: s.losses?.value ?? null,
        timePlayed: s.timePlayed?.displayValue ?? null,
        headshotPct: s.headshotPct?.displayValue ?? null,
        killsPerRound: s.killsPerRound?.value ?? null,
      }
    }

    const rankedStats = rankedSeg ? getStats(rankedSeg) : {}
    const overallStats = getStats(overallSeg)

    // Current and peak rank from ranked segment
    const currentRank = rankedSeg?.stats?.rank?.displayValue ?? 'Unranked'
    const currentRankImg = rankedSeg?.stats?.rank?.metadata?.imageUrl ?? null
    const peakRank = rankedSeg?.stats?.highestRank?.displayValue ?? rankedSeg?.stats?.rankPoints?.metadata?.peakRank ?? null
    const peakRankImg = rankedSeg?.stats?.highestRank?.metadata?.imageUrl ?? null
    const mmr = rankedSeg?.stats?.rankPoints?.value ?? rankedSeg?.stats?.mmr?.value ?? null
    const mmrDisplay = rankedSeg?.stats?.rankPoints?.displayValue ?? null

    return NextResponse.json({
      username: profile.platformInfo?.platformUserHandle ?? username,
      avatar: profile.platformInfo?.avatarUrl ?? null,
      currentRank,
      currentRankImg,
      peakRank,
      peakRankImg,
      mmr,
      mmrDisplay,
      ranked: rankedStats,
      overall: overallStats,
      profileUrl: `https://r6.tracker.network/r6siege/profile/ubi/${encodedName}/overview`,
    })

  } catch (err) {
    console.error('Stats fetch error:', err)
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}
