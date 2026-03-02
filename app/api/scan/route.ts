import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  try {
    const { image, mediaType } = await req.json()

    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType || 'image/png',
                data: image,
              },
            },
            {
              type: 'text',
              text: `This is a screenshot of a Rainbow Six Siege game lobby. Extract ALL visible player gamertags/usernames from this image.

Return ONLY a JSON array of the usernames with no extra text, like this:
["Player1", "Player2", "Player3"]

Rules:
- Include every visible username/gamertag in the lobby
- Preserve exact capitalization and special characters
- Do NOT include clan tags in square brackets [CLAN] — just the player name
- If you see "Uplay" or platform indicators, exclude those
- Return an empty array [] if no usernames are found
- Return ONLY the JSON array, nothing else`,
            },
          ],
        },
      ],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : ''

    // Parse the JSON array from the response
    const match = text.match(/\[[\s\S]*\]/)
    if (!match) {
      return NextResponse.json({ usernames: [] })
    }

    const usernames: string[] = JSON.parse(match[0])
    return NextResponse.json({ usernames })

  } catch (err) {
    console.error('Scan error:', err)
    return NextResponse.json({ error: 'Failed to scan image' }, { status: 500 })
  }
}
